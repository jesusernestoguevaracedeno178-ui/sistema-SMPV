from datetime import date, datetime, timedelta, timezone as dt_timezone
from decimal import Decimal

from django.db.models import Avg, Count, OuterRef, Q, Subquery, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsDirector
from smpv.maintenance.filters import PiezaFilter, VehiculoFilter
from smpv.maintenance.models import (
    AlertaPreventiva,
    Aprobacion,
    Averia,
    InformeMantenimiento,
    LimiteVehiculo,
    Notificacion,
    PeriodoMantenimiento,
    Pieza,
    RegistroDiario,
    SolicitudExtraccion,
    SolicitudExtraccionPieza,
    Vehiculo,
)

from smpv.maintenance.serializers import (
    AlertaPreventivaSerializer,
    AprobacionSerializer,
    AveriaCreateSerializer,
    AveriaFullEditSerializer,
    AveriaSerializer,
    AveriaUpdateSerializer,
    DashboardSerializer,
    GlobalReliabilitySerializer,
    InformeMantenimientoSerializer,
    InformeProgresoSerializer,
    LimiteVehiculoSerializer,
    SolicitudExtraccionCreateSerializer,
    NotificacionSerializer,
    PiezaCreateSerializer,
    PiezaSerializer,
    PiezaUpdateSerializer,
    RegistroDiarioCreateSerializer,
    RegistroDiarioReadSerializer,
    ReliabilityPeriodSerializer,
    SolicitudExtraccionDetailSerializer,
    SolicitudExtraccionListSerializer,
    VehiculoSerializer,
    VehiculoWriteSerializer,
)
from smpv.maintenance.permissions import (
    CanManageAveria,
    CanManageAlerta,
    CanManageInforme,
    CanManagePieza,
    CanManageVehiculo,
)


HISTORIAL_MAX_ITEMS = 1000

# TODO: historial: approved parts chain (Pieza → SolicitudExtraccion → InformeMantenimiento
# → AlertaPreventiva → Vehiculo) deferred until schema change for direct FK.


class VehiculoPagination(PageNumberPagination):
    """Pagination for /api/vehiculos/ — 20 per page (up to 200 via ?page_size=)."""
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 200


class VehiculoViewSet(mixins.CreateModelMixin,
                      mixins.RetrieveModelMixin,
                      mixins.ListModelMixin,
                      mixins.UpdateModelMixin,
                      mixins.DestroyModelMixin,
                      viewsets.GenericViewSet):
    """
    GET    /api/vehiculos/        — lista paginada, filtrable y buscable
    GET    /api/vehiculos/:id/    — detalle de un vehículo
    POST   /api/vehiculos/        — crear un nuevo vehículo
    PUT    /api/vehiculos/:id/    — actualizar vehículo (DIRECTOR, OPERADOR)
    PATCH  /api/vehiculos/:id/    — actualización parcial (DIRECTOR, OPERADOR)
    DELETE /api/vehiculos/:id/    — eliminar vehículo (DIRECTOR, OPERADOR)
    """

    queryset = Vehiculo.objects.all()
    pagination_class = VehiculoPagination
    permission_classes = [CanManageVehiculo]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    ordering = ['id']
    filterset_class = VehiculoFilter
    search_fields = ['matricula', 'modelo']

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return VehiculoWriteSerializer
        return VehiculoSerializer

    def get_queryset(self):
        """Annotate computed maintenance dates via Subquery (read operations only)."""
        qs = Vehiculo.objects.all()
        if self.action in ('list', 'retrieve'):
            last_maint_subq = InformeMantenimiento.objects.filter(
                alerta_preventiva__vehiculo=OuterRef('pk'),
            ).order_by('-fecha_mantenimiento').values('fecha_mantenimiento')[:1]

            next_maint_subq = AlertaPreventiva.objects.filter(
                vehiculo=OuterRef('pk'),
                estado='pendiente',
            ).order_by('fecha_programada').values('fecha_programada')[:1]

            qs = qs.annotate(
                last_maint_date=Subquery(last_maint_subq),
                next_maint_date=Subquery(next_maint_subq),
            ).select_related('operador')
        return qs.order_by('id')

    @action(detail=False, methods=["get"])
    def kpi(self, request):
        """Aggregate fleet KPIs: counts by estado, avg fuel, upcoming maintenance."""
        total = Vehiculo.objects.count()

        estados = Vehiculo.objects.aggregate(
            vehiculosActivos=Count("pk", filter=Q(estado="activo")),
            enMantenimiento=Count("pk", filter=Q(estado="en_taller")),
            fueraDeServicio=Count("pk", filter=Q(estado="fuera_de_servicio")),
        )

        consumo_avg = Vehiculo.objects.aggregate(avg=Avg("fuelConsumption"))["avg"]

        now = timezone.now()
        treinta_dias = now + timedelta(days=30)
        prox_mant = AlertaPreventiva.objects.filter(
            estado="pendiente",
            fecha_programada__gte=now,
            fecha_programada__lte=treinta_dias,
        ).count()

        disponibilidad = 100.0 if total == 0 else round(
            (estados["vehiculosActivos"] / total) * 100, 1,
        )
        consumo = round(consumo_avg or 0.0, 1)

        return Response({
            "vehiculosActivos": estados["vehiculosActivos"],
            "enMantenimiento": estados["enMantenimiento"],
            "fueraDeServicio": estados["fueraDeServicio"],
            "disponibilidadOperativa": disponibilidad,
            "consumoPromedio": consumo,
            "proximosMantenimientos": prox_mant,
        })

    @action(detail=True, methods=["get"], url_path="historial")
    def historial(self, request, pk=None):
        """Per-vehicle unified timeline: registros (combustible), averias, alertas.

        Merges 3 querysets sorted by fecha DESC, paginated 20/page,
        capped at HISTORIAL_MAX_ITEMS items total.
        """
        self.get_object()  # 404 if vehicle doesn't exist

        # ── Fetch all 3 querysets ────────────────────────────────────
        registros = RegistroDiario.objects.filter(vehiculo_id=pk).values(
            "id", "fecha", "km_lectura", "litros_combustible",
        )[:2000]

        averias = Averia.objects.filter(vehiculo_id=pk).only(
            "id", "nivel_urgencia", "estado", "descripcion", "fecha_reporte",
        )[:2000]

        alertas = AlertaPreventiva.objects.filter(vehiculo_id=pk).only(
            "id", "tipo_alerta", "estado", "detalle", "fecha_programada",
        )[:2000]

        # ── Normalise to unified items ───────────────────────────────
        merged = []

        for r in registros:
            fecha_dt = datetime.combine(
                r["fecha"], datetime.min.time(), tzinfo=dt_timezone.utc,
            )
            merged.append({
                "id": r["id"],
                "tipo": "combustible",
                "fecha": fecha_dt.isoformat(),
                "resumen": f'{r["litros_combustible"]:.1f}L — {r["km_lectura"]}km',
                "detalle": {
                    "km_lectura": r["km_lectura"],
                    "litros_combustible": r["litros_combustible"],
                },
            })

        for a in averias:
            nivel_display = a.get_nivel_urgencia_display()
            estado_averia_display = a.get_estado_display()
            merged.append({
                "id": a.id,
                "tipo": "averia",
                "fecha": a.fecha_reporte.isoformat(),
                "resumen": a.descripcion or f'Avería {nivel_display}',
                "detalle": {
                    "nivel_urgencia": a.nivel_urgencia,
                    "nivel_urgencia_display": nivel_display,
                    "estado": a.estado,
                    "estado_display": estado_averia_display,
                    "descripcion": a.descripcion,
                    "fecha_reporte": a.fecha_reporte.isoformat(),
                },
            })

        for a in alertas:
            tipo_display = a.get_tipo_alerta_display()
            merged.append({
                "id": a.id,
                "tipo": "alerta",
                "fecha": a.fecha_programada.isoformat(),
                "resumen": a.detalle or f'Alerta {tipo_display}',
                "detalle": {
                    "tipo_alerta": a.tipo_alerta,
                    "tipo_alerta_display": tipo_display,
                    "estado": a.estado,
                    "detalle": a.detalle,
                    "fecha_programada": a.fecha_programada.isoformat(),
                },
            })

        # ── Sort & cap ───────────────────────────────────────────────
        merged.sort(key=lambda x: x["fecha"], reverse=True)
        merged = merged[:HISTORIAL_MAX_ITEMS]
        count = len(merged)

        # ── Manual pagination ────────────────────────────────────────
        page_size = 20
        page = int(request.query_params.get("page", 1))
        start = (page - 1) * page_size
        end = start + page_size
        results = merged[start:end]

        return Response({
            "count": count,
            "next": f"?page={page + 1}" if end < count else None,
            "previous": f"?page={page - 1}" if page > 1 else None,
            "results": results,
        })

    @action(detail=True, methods=["get", "post"], url_path="registros",
            permission_classes=[IsAuthenticated])
    def registros(self, request, pk=None):
        """GET/POST /api/vehiculos/{id}/registros/ — per-vehicle daily records.

        GET:  paginated list sorted by fecha DESC
        POST: create a new daily record (OP, TEC, DIR only)
        """
        self.get_object()  # 404 if vehicle doesn't exist

        if request.method == "POST":
            # Only OPERADOR, TECNICO, DIRECTOR can create
            user = request.user
            if user.rol not in ("operador", "tecnico", "director"):
                return Response(
                    {"detail": "No tienes permiso para crear registros diarios."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            data = request.data.copy()
            data["vehiculo"] = pk
            serializer = RegistroDiarioCreateSerializer(data=data)
            if serializer.is_valid():
                serializer.save(created_by=user)
                read_serializer = RegistroDiarioReadSerializer(serializer.instance)
                return Response(read_serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        # GET — paginated list sorted by fecha DESC
        queryset = RegistroDiario.objects.filter(
            vehiculo_id=pk,
        ).select_related("created_by").order_by("-fecha")

        paginator = VehiculoPagination()
        page = paginator.paginate_queryset(queryset, request)
        if page is not None:
            serializer = RegistroDiarioReadSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        serializer = RegistroDiarioReadSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=["get"], url_path="consumo-mensual",
            permission_classes=[IsAuthenticated])
    def consumo_mensual(self, request, pk=None):
        """GET /api/vehiculos/{id}/consumo-mensual/ — monthly fuel/ km aggregation.

        Query params: ?year=&month= (defaults to current year/month).
        Returns year_month, combustible_total, km_total, limits, alerts.
        """
        self.get_object()  # 404 if vehicle doesn't exist

        year = request.query_params.get('year')
        month = request.query_params.get('month')
        today = timezone.now().date()
        try:
            y = int(year) if year else today.year
            m = int(month) if month else today.month
        except (ValueError, TypeError):
            return Response(
                {"detail": "Invalid year or month query params."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Get or create limits with defaults
        limite, _ = LimiteVehiculo.objects.get_or_create(vehiculo_id=pk)

        # RegistroDiario entries for the given month
        entries = RegistroDiario.objects.filter(
            vehiculo_id=pk, fecha__year=y, fecha__month=m,
        ).order_by('fecha')

        combustible_total = entries.aggregate(
            total=Sum('litros_combustible'),
        )['total'] or 0.0

        km_total = 0
        entry_list = list(entries)
        if len(entry_list) >= 2:
            km_total = entry_list[-1].km_lectura - entry_list[0].km_lectura
        elif len(entry_list) == 1:
            km_total = 0  # single entry, no delta

        excede_limite = combustible_total > limite.max_combustible_mensual

        # Alertas scoped to this vehicle and month (by created_at)
        alertas_qs = AlertaPreventiva.objects.filter(
            vehiculo_id=pk,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
            created_at__year=y,
            created_at__month=m,
        ).values('id', 'tipo_alerta')

        return Response({
            'year_month': f'{y:04d}-{m:02d}',
            'combustible_total': float(combustible_total),
            'km_total': km_total,
            'limite_combustible': float(limite.max_combustible_mensual),
            'limite_km': float(limite.max_kilometraje_mensual),
            'excede_limite': excede_limite,
            'alertas': list(alertas_qs),
        })

    @action(detail=True, methods=["delete"],
            url_path="registros/(?P<registro_id>[^/.]+)",
            permission_classes=[IsAuthenticated])
    def delete_registro(self, request, pk=None, registro_id=None):
        """DELETE /api/vehiculos/{id}/registros/{registro_id}/

        Operador can delete own today's entries.
        Director can delete any entry.
        Others are forbidden.
        """
        self.get_object()  # 404 if vehicle doesn't exist
        try:
            registro = RegistroDiario.objects.get(pk=registro_id, vehiculo_id=pk)
        except RegistroDiario.DoesNotExist:
            return Response(
                {"detail": "Registro no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )

        user = request.user
        if user.rol == 'director':
            registro.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        if registro.created_by == user and registro.fecha == date.today():
            registro.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

        return Response(
            {"detail": "No tienes permiso para eliminar este registro."},
            status=status.HTTP_403_FORBIDDEN,
        )

    @action(detail=True, methods=["get", "put", "patch"],
            url_path="limites",
            permission_classes=[IsAuthenticated])
    def limites(self, request, pk=None):
        """GET/PUT/PATCH /api/vehiculos/{id}/limites/

        GET:   200 with existing limits, 404 if no LimiteVehiculo.
        PUT:   create (201) or replace (200) limits.
        PATCH: partial update (200).
        """
        self.get_object()  # 404 if vehicle doesn't exist

        if request.method == "GET":
            try:
                limite = LimiteVehiculo.objects.get(vehiculo_id=pk)
            except LimiteVehiculo.DoesNotExist:
                return Response(
                    {"detail": "No se encontraron límites para este vehículo."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            serializer = LimiteVehiculoSerializer(limite)
            return Response(serializer.data, status=status.HTTP_200_OK)

        # PUT or PATCH — only operadores can modify limits
        user = request.user
        if user.rol != 'operador':
            return Response(
                {"detail": "No tienes permiso para modificar los límites."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            limite = LimiteVehiculo.objects.get(vehiculo_id=pk)
            existing = True
        except LimiteVehiculo.DoesNotExist:
            limite = None
            existing = False

        partial = request.method == "PATCH"
        serializer = LimiteVehiculoSerializer(
            limite, data=request.data, partial=partial,
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        if limite is None:
            limite = serializer.save(vehiculo_id=pk)
        else:
            limite = serializer.save()

        status_code = status.HTTP_201_CREATED if not existing else status.HTTP_200_OK
        return Response(serializer.data, status=status_code)

    @action(detail=True, methods=["get"],
            url_path="consumo",
            permission_classes=[IsAuthenticated])
    def consumo(self, request, pk=None):
        """GET /api/vehiculos/{id}/consumo/

        Returns aggregated fuel consumption data for the vehicle.
        """
        self.get_object()  # 404 if vehicle doesn't exist

        records = RegistroDiario.objects.filter(
            vehiculo_id=pk,
        ).order_by('fecha')

        accumulated_total = records.aggregate(
            total=Sum('litros_combustible'),
        )['total'] or 0.0

        record_list = list(records)
        km_difference = 0
        current_stretch_liters = 0.0

        if record_list:
            first_km = record_list[0].km_lectura
            last_km = record_list[-1].km_lectura
            km_difference = last_km - first_km if last_km >= first_km else 0

            # Current stretch: sum of liters since last km drop
            current_stretch_liters = record_list[-1].litros_combustible
            for i in range(len(record_list) - 2, -1, -1):
                if record_list[i].km_lectura <= record_list[i + 1].km_lectura:
                    current_stretch_liters += record_list[i].litros_combustible
                else:
                    break

        return Response({
            'current_stretch_liters': float(current_stretch_liters),
            'accumulated_total': float(accumulated_total),
            'km_difference': km_difference,
        })


class AveriaViewSet(mixins.CreateModelMixin,
                     mixins.RetrieveModelMixin,
                     mixins.ListModelMixin,
                     mixins.UpdateModelMixin,
                     mixins.DestroyModelMixin,
                     viewsets.GenericViewSet):
    """
    GET    /api/averias/        — lista paginada y filtrable
    GET    /api/averias/{id}/   — detalle de una avería
    POST   /api/averias/        — crear avería (OPE, TEC, DIR)
    PUT    /api/averias/{id}/   — full-edit (DIR, OPE)
    PATCH  /api/averias/{id}/   — cambiar estado (solo TEC, DIR)
    DELETE /api/averias/{id}/   — eliminar (DIR, OPE)
    """

    queryset = Averia.objects.all()
    pagination_class = VehiculoPagination
    permission_classes = [CanManageAveria]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['vehiculo', 'nivel_urgencia', 'estado']
    search_fields = ['descripcion', 'vehiculo__matricula']

    def get_serializer_class(self):
        if self.action == 'create':
            return AveriaCreateSerializer
        if self.action == 'update':
            return AveriaFullEditSerializer
        if self.action == 'partial_update':
            return AveriaUpdateSerializer
        return AveriaSerializer

    def get_queryset(self):
        return Averia.objects.all().select_related('vehiculo').order_by('id')

    def perform_create(self, serializer):
        serializer.save(creado_por=self.request.user)

    def create(self, request, *args, **kwargs):
        """Override to return full read serializer data after creation."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        read_serializer = AveriaSerializer(serializer.instance)
        return Response(read_serializer.data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        """Only 'estado' field is allowed for PATCH."""
        if set(request.data.keys()) - {'estado'}:
            return Response(
                {"detail": "Solo se permite modificar el campo 'estado'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().partial_update(request, *args, **kwargs)


class AlertaPreventivaViewSet(mixins.RetrieveModelMixin,
                              mixins.ListModelMixin,
                              viewsets.GenericViewSet):
    """
    GET  /api/alertas/          — lista paginada, filtrable y buscable
    GET  /api/alertas/{id}/     — detalle de una alerta
    POST /api/alertas/{id}/informe/  — crear informe (TEC, DIR)
    """

    queryset = AlertaPreventiva.objects.all().select_related('vehiculo')
    serializer_class = AlertaPreventivaSerializer
    pagination_class = VehiculoPagination
    permission_classes = [CanManageAlerta]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['estado', 'vehiculo__id']
    search_fields = ['vehiculo__matricula', 'detalle']

    def get_queryset(self):
        return AlertaPreventiva.objects.all().select_related('vehiculo').order_by('-created_at')

    @action(detail=True, methods=["post"], url_path="informe")
    def informe(self, request, pk=None):
        """Create InformeMantenimiento for a pendiente alerta."""
        alerta = self.get_object()

        if alerta.estado != AlertaPreventiva.Estado.PENDIENTE:
            return Response(
                {"detail": "La alerta debe estar en estado 'pendiente'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Extract solicitud_extraccion from request data before serializer
        solicitud_data = request.data.get('solicitud_extraccion')
        if solicitud_data is not None:
            piezas_data = solicitud_data.get('piezas', [])
            if not piezas_data:
                return Response(
                    {"solicitud_extraccion": ["Debe incluir al menos una pieza."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            seen_pieza_ids = set()
            for item in piezas_data:
                pieza_id = item.get('pieza_id')
                cantidad = item.get('cantidad_solicitada', 0)

                if not Pieza.objects.filter(id=pieza_id).exists():
                    return Response(
                        {"solicitud_extraccion": [
                            f"La pieza con id {pieza_id} no existe."]},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if cantidad <= 0:
                    return Response(
                        {"solicitud_extraccion": [
                            "La cantidad solicitada debe ser mayor a cero."]},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if pieza_id in seen_pieza_ids:
                    return Response(
                        {"solicitud_extraccion": [
                            f"La pieza con id {pieza_id} está duplicada."]},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                seen_pieza_ids.add(pieza_id)

        serializer = InformeMantenimientoSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        informe = serializer.save(
            alerta_preventiva=alerta,
            tecnico=request.user,
        )

        # Create SolicitudExtraccion + SEP rows after saving informe
        if solicitud_data is not None:
            solicitud = SolicitudExtraccion.objects.create(
                informe_mantenimiento=informe,
            )
            for item in solicitud_data['piezas']:
                SolicitudExtraccionPieza.objects.create(
                    solicitud_extraccion=solicitud,
                    pieza_id=item['pieza_id'],
                    cantidad_solicitada=item['cantidad_solicitada'],
                )

        alerta.estado = AlertaPreventiva.Estado.EN_CURSO
        alerta.save(update_fields=['estado'])

        return Response(
            InformeMantenimientoSerializer(informe).data,
            status=status.HTTP_201_CREATED,
        )


class SolicitudExtraccionViewSet(mixins.ListModelMixin,
                                  mixins.RetrieveModelMixin,
                                  viewsets.GenericViewSet):
    """
    GET    /api/solicitudes/                    — lista paginada, filtrable y buscable por estado
    GET    /api/solicitudes/{id}/               — detalle con piezas, tecnico, vehiculo, aprobacion
    POST   /api/solicitudes/{id}/aprobar/       — aprobar (DIRECTOR only)
    POST   /api/solicitudes/{id}/rechazar/      — rechazar (DIRECTOR only)
    POST   /api/solicitudes/{id}/cancelar/      — cancelar aprobación (DIRECTOR only)
    POST   /api/solicitudes/{id}/reabrir/       — reabrir cancelada → pendiente (DIRECTOR only)
    DELETE /api/solicitudes/{id}/eliminar/      — eliminar cancelada (DIRECTOR only)
    """

    queryset = SolicitudExtraccion.objects.all()
    pagination_class = VehiculoPagination
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['estado']
    search_fields = [
        'informe_mantenimiento__alerta_preventiva__vehiculo__matricula',
        'informe_mantenimiento__tecnico__username',
    ]

    def get_serializer_class(self):
        if self.action == 'list':
            return SolicitudExtraccionListSerializer
        return SolicitudExtraccionDetailSerializer

    def get_queryset(self):
        qs = SolicitudExtraccion.objects.select_related(
            'informe_mantenimiento__tecnico',
            'informe_mantenimiento__alerta_preventiva__vehiculo',
        )

        if self.action == 'list':
            qs = qs.annotate(
                piezas_count=Count('piezas_solicitadas'),
            )
        elif self.action == 'retrieve':
            qs = qs.prefetch_related('piezas_solicitadas__pieza')

        return qs.order_by('-created_at')

    @action(
        detail=True, methods=['post'],
        permission_classes=[IsAuthenticated, IsDirector],
        parser_classes=[MultiPartParser, FormParser, JSONParser],
    )
    def aprobar(self, request, pk=None):
        """Approve a pending extraction request."""
        solicitud = self.get_object()

        if solicitud.estado == SolicitudExtraccion.Estado.APROBADA:
            return Response(
                {"detail": "La solicitud ya está aprobada."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        observaciones = request.data.get('observaciones', '')
        documento = request.FILES.get('documento', None)

        Aprobacion.objects.create(
            solicitud=solicitud,
            director=request.user,
            decision=Aprobacion.Decision.APROBADA,
            observaciones=observaciones,
            documento=documento,
        )

        solicitud.estado = SolicitudExtraccion.Estado.APROBADA
        solicitud.save(update_fields=['estado'])

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(
        detail=True, methods=['post'],
        permission_classes=[IsAuthenticated, IsDirector],
    )
    def rechazar(self, request, pk=None):
        """Reject a pending extraction request — observaciones required."""
        solicitud = self.get_object()

        observaciones = request.data.get('observaciones', '')

        if not observaciones or not observaciones.strip():
            return Response(
                {"detail": "Las observaciones son requeridas para rechazar."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        Aprobacion.objects.create(
            solicitud=solicitud,
            director=request.user,
            decision=Aprobacion.Decision.RECHAZADA,
            observaciones=observaciones,
        )

        solicitud.estado = SolicitudExtraccion.Estado.RECHAZADA
        solicitud.save(update_fields=['estado'])

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(
        detail=True, methods=['post'],
        permission_classes=[IsAuthenticated, IsDirector],
    )
    def cancelar(self, request, pk=None):
        """Cancel an approved extraction request.

        Director can cancel an approved solicitud if they regret the decision.
        Deletes the associated Aprobacion record and sets estado to CANCELADA.
        """
        solicitud = self.get_object()

        if solicitud.estado != SolicitudExtraccion.Estado.APROBADA:
            return Response(
                {"detail": "Solo se puede cancelar una solicitud aprobada."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Delete the associated approval record
        if hasattr(solicitud, 'aprobacion') and solicitud.aprobacion is not None:
            solicitud.aprobacion.delete()

        solicitud.estado = SolicitudExtraccion.Estado.CANCELADA
        solicitud.save(update_fields=['estado'])

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(
        detail=True, methods=['post'],
        permission_classes=[IsAuthenticated, IsDirector],
    )
    def reabrir(self, request, pk=None):
        """Reopen a cancelled extraction request — back to PENDIENTE."""
        solicitud = self.get_object()

        if solicitud.estado != SolicitudExtraccion.Estado.CANCELADA:
            return Response(
                {"detail": "Solo se puede reabrir una solicitud cancelada."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        solicitud.estado = SolicitudExtraccion.Estado.PENDIENTE
        solicitud.save(update_fields=['estado'])

        serializer = self.get_serializer(solicitud)
        return Response(serializer.data)

    @action(
        detail=True, methods=['delete'],
        permission_classes=[IsAuthenticated, IsDirector],
    )
    def eliminar(self, request, pk=None):
        """Delete a cancelled extraction request permanently."""
        solicitud = self.get_object()

        if solicitud.estado != SolicitudExtraccion.Estado.CANCELADA:
            return Response(
                {"detail": "Solo se puede eliminar una solicitud cancelada."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        solicitud.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class InformeViewSet(mixins.CreateModelMixin,
                     mixins.RetrieveModelMixin,
                     mixins.ListModelMixin,
                     mixins.UpdateModelMixin,
                     mixins.DestroyModelMixin,
                     viewsets.GenericViewSet):
    """
    GET    /api/informes/        — lista paginada
    GET    /api/informes/{id}/   — detalle
    POST   /api/informes/        — crear (TECNICO, DIRECTOR)
    PUT    /api/informes/{id}/   — actualizar (TECNICO, DIRECTOR)
    PATCH  /api/informes/{id}/   — actualización parcial (TECNICO, DIRECTOR)
    DELETE /api/informes/{id}/   — eliminar (409 si tiene solicitudes)
    """

    queryset = InformeMantenimiento.objects.select_related(
        'tecnico', 'alerta_preventiva__vehiculo',
    ).order_by('-created_at')
    serializer_class = InformeMantenimientoSerializer
    pagination_class = VehiculoPagination
    permission_classes = [CanManageInforme]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    search_fields = [
        'observaciones',
        'alerta_preventiva__vehiculo__matricula',
        'alerta_preventiva__vehiculo__modelo',
        'tecnico__username',
        'estado',
    ]

    def perform_create(self, serializer):
        serializer.save(
            tecnico=self.request.user,
            created_by=self.request.user,
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.solicitudes_extraccion.exists():
            return Response(
                {"detail": "No se puede eliminar un informe con "
                           "solicitudes de extracción asociadas."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)

    def get_serializer_class(self):
        if self.action == 'partial_update':
            return InformeProgresoSerializer
        if self.action == 'solicitudes':
            return SolicitudExtraccionCreateSerializer
        return InformeMantenimientoSerializer

    def partial_update(self, request, *args, **kwargs):
        """Only 'estado' and 'observaciones' fields allowed.
        Validates estado transitions: en_curso→completado, en_curso→cancelado.
        Reverse transitions rejected. Same estado idempotent.
        """
        if set(request.data.keys()) - {'estado', 'observaciones'}:
            return Response(
                {"detail": "Solo se permite modificar los campos 'estado' y 'observaciones'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        if 'estado' in serializer.validated_data:
            new_estado = serializer.validated_data['estado']
            current_estado = instance.estado

            # Same estado → idempotent (200)
            if new_estado == current_estado:
                pass
            # Valid forward transitions: en_curso → completado/cancelado
            elif current_estado == InformeMantenimiento.Estado.EN_CURSO and new_estado in (
                InformeMantenimiento.Estado.COMPLETADO,
                InformeMantenimiento.Estado.CANCELADO,
            ):
                pass
            # Invalid reverse transition
            else:
                return Response(
                    {
                        "detail": (
                            f"No se puede cambiar el estado de "
                            f"'{current_estado}' a '{new_estado}'."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        self.perform_update(serializer)
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def completar(self, request, pk=None):
        """Mark informe as COMPLETADO and linked alerta as COMPLETADA."""
        informe = self.get_object()

        if informe.estado == InformeMantenimiento.Estado.COMPLETADO:
            return Response(
                {"detail": "El informe ya está completado."},
                status=status.HTTP_200_OK,
            )

        if informe.estado != InformeMantenimiento.Estado.EN_CURSO:
            return Response(
                {"detail": "Solo se puede completar un informe en curso."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        informe.estado = InformeMantenimiento.Estado.COMPLETADO
        informe.save(update_fields=['estado'])

        # Mark linked alerta as COMPLETADA
        alerta = informe.alerta_preventiva
        if alerta.estado != AlertaPreventiva.Estado.COMPLETADA:
            alerta.estado = AlertaPreventiva.Estado.COMPLETADA
            alerta.save(update_fields=['estado'])

        return Response({"detail": "Informe completado exitosamente."})

    @action(detail=True, methods=["get", "post"])
    def solicitudes(self, request, pk=None):
        """GET: list solicitudes. POST: create solicitud with piezas."""
        informe = self.get_object()

        if request.method == "POST":
            # Validate informe is not completed or cancelled
            if informe.estado in (
                InformeMantenimiento.Estado.COMPLETADO,
                InformeMantenimiento.Estado.CANCELADO,
            ):
                return Response(
                    {
                        "detail": (
                            "No se pueden agregar solicitudes a un informe "
                            f"'{informe.estado}'."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            serializer = SolicitudExtraccionCreateSerializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

            # Create SolicitudExtraccion
            solicitud = SolicitudExtraccion.objects.create(
                informe_mantenimiento=informe,
            )

            # Create SolicitudExtraccionPieza rows
            for item in serializer.validated_data['piezas']:
                SolicitudExtraccionPieza.objects.create(
                    solicitud_extraccion=solicitud,
                    pieza_id=item['pieza_id'],
                    cantidad_solicitada=item['cantidad_solicitada'],
                )

            return Response(
                SolicitudExtraccionDetailSerializer(solicitud).data,
                status=status.HTTP_201_CREATED,
            )

        # GET — return list of solicitudes for this informe
        queryset = SolicitudExtraccion.objects.filter(
            informe_mantenimiento=informe,
        )
        serializer = SolicitudExtraccionListSerializer(queryset, many=True)
        return Response(serializer.data)


class DashboardView(APIView):
    """Aggregates dashboard KPI, fleet status, recent activity, and vehicle data."""

    # Uses default IsAuthenticated permission from REST_FRAMEWORK settings.

    def _get_consumo_mensal_data(self):
        """Aggregate monthly fuel consumption across all vehicles for the last 12 months."""
        twelve_months_ago = timezone.now().date() - timedelta(days=365)
        aggregator = RegistroDiario.objects.filter(
            fecha__gte=twelve_months_ago,
        ).annotate(
            month=TruncMonth('fecha'),
        ).values('month').annotate(
            consumo=Sum('litros_combustible'),
        ).order_by('month')

        return [
            {
                'month': item['month'].strftime('%Y-%m'),
                'consumo': float(item['consumo']),
            }
            for item in aggregator
        ]

    def get(self, request):
        # ── KPI Aggregation ──────────────────────────────────────
        total_vehicles = Vehiculo.objects.count()
        active_alerts = Averia.objects.exclude(estado='resuelta').count()
        pending_maintenance = AlertaPreventiva.objects.filter(
            estado__in=('pendiente', 'en_curso'),
        ).count()
        thirty_days_ago = timezone.now().date() - timedelta(days=30)
        completed_maintenance = InformeMantenimiento.objects.filter(
            fecha_mantenimiento__gte=thirty_days_ago,
        ).count()

        kpi = {
            'total_vehicles': total_vehicles,
            'active_alerts': active_alerts,
            'pending_maintenance': pending_maintenance,
            'completed_maintenance': completed_maintenance,
        }

        # ── Fleet Status ─────────────────────────────────────────
        status_choices = dict(Vehiculo.Estado.choices)
        fleet_qs = (
            Vehiculo.objects.values('estado')
            .annotate(count=Count('id'))
            .order_by('estado')
        )
        fleet_status = [
            {'label': status_choices[item['estado']], 'count': item['count']}
            for item in fleet_qs
        ]

        # ── Recent Activity ──────────────────────────────────────
        activities = []

        for averia in Averia.objects.select_related('vehiculo').order_by('-fecha_reporte')[:10]:
            activities.append({
                'id': averia.id,
                'type': 'averia',
                'description': (
                    averia.descripcion
                    or f'Avería {averia.get_nivel_urgencia_display()}'
                ),
                'vehicle_id': averia.vehiculo_id,
                'timestamp': averia.fecha_reporte.isoformat(),
            })

        for alerta in AlertaPreventiva.objects.select_related('vehiculo').order_by('-created_at')[:10]:
            activities.append({
                'id': alerta.id,
                'type': 'alerta',
                'description': (
                    alerta.detalle
                    or f'Alerta {alerta.get_tipo_alerta_display()}'
                ),
                'vehicle_id': alerta.vehiculo_id,
                'timestamp': alerta.created_at.isoformat(),
            })

        for informe in InformeMantenimiento.objects.select_related(
            'alerta_preventiva__vehiculo',
        ).order_by('-fecha_mantenimiento')[:10]:
            activities.append({
                'id': informe.id,
                'type': 'informe',
                'description': (
                    informe.observaciones
                    or f'Informe #{informe.id}'
                ),
                'vehicle_id': informe.alerta_preventiva.vehiculo_id,
                'timestamp': informe.fecha_mantenimiento.isoformat(),
            })

        activities.sort(key=lambda x: x['timestamp'], reverse=True)
        recent_activity = activities[:10]

        # ── Vehicles ─────────────────────────────────────────────
        last_maint_subq = InformeMantenimiento.objects.filter(
            alerta_preventiva__vehiculo=OuterRef('pk'),
        ).order_by('-fecha_mantenimiento').values('fecha_mantenimiento')[:1]

        next_maint_subq = AlertaPreventiva.objects.filter(
            vehiculo=OuterRef('pk'),
            estado='pendiente',
            fecha_programada__gte=timezone.now(),
        ).order_by('fecha_programada').values('fecha_programada')[:1]

        vehicles_qs = Vehiculo.objects.annotate(
            last_maint_date=Subquery(last_maint_subq),
            next_maint_date=Subquery(next_maint_subq),
        )[:20]

        vehicles = []
        for v in vehicles_qs:
            vehicles.append({
                'id': v.id,
                'plate': v.matricula,
                'model': v.modelo,
                'status': v.get_estado_display(),
                'last_maintenance_date': (
                    v.last_maint_date.isoformat()
                    if v.last_maint_date
                    else None
                ),
                'next_maintenance_date': (
                    v.next_maint_date.date().isoformat()
                    if v.next_maint_date
                    else None
                ),
            })

        # ── Monthly Consumption ───────────────────────────────────
        consumo_mensual = self._get_consumo_mensal_data()

        # ── Serialize and respond ─────────────────────────────────
        serializer = DashboardSerializer(instance={
            'kpi': kpi,
            'fleet_status': fleet_status,
            'recent_activity': recent_activity,
            'vehicles': vehicles,
            'consumo_mensual': consumo_mensual,
        })
        return Response(serializer.data)


class ReliabilityView(APIView):
    """GET /api/dashboard/reliability/ — per-period and global MTBF/MTTR/Availability."""

    def get(self, request):
        periods = PeriodoMantenimiento.objects.all()

        # ── Global aggregates ───────────────────────────────────────
        aggregates = PeriodoMantenimiento.objects.aggregate(
            total_horas_operacion=Sum('horas_operacion'),
            total_horas_reparacion=Sum('horas_reparacion'),
            total_fallas=Sum('numero_fallas'),
            periodos_count=Count('id'),
        )

        global_data = {
            'total_horas_operacion': aggregates['total_horas_operacion'] or Decimal('0.00'),
            'total_horas_reparacion': aggregates['total_horas_reparacion'] or Decimal('0.00'),
            'total_fallas': aggregates['total_fallas'] or 0,
            'periodos_count': aggregates['periodos_count'],
        }

        return Response({
            'periods': ReliabilityPeriodSerializer(periods, many=True).data,
            'global': GlobalReliabilitySerializer(global_data).data,
        })


class NotificacionPagination(PageNumberPagination):
    """Pagination for /api/notificaciones/ — 20 per page."""
    page_size = 20
    page_size_query_param = None
    max_page_size = 100


class NotificacionViewSet(mixins.ListModelMixin,
                           mixins.UpdateModelMixin,
                           viewsets.GenericViewSet):
    """
    GET   /api/notificaciones/        — lista de no leídas del usuario autenticado
    PATCH /api/notificaciones/{id}/   — marcar como leída (dismiss)

    Response includes `unread_count` alongside paginated results.
    Returns 409 if notification was already dismissed.
    """

    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = NotificacionPagination

    def get_queryset(self):
        """Only return the authenticated user's own notifications."""
        return Notificacion.objects.filter(
            usuario=self.request.user,
        ).select_related('usuario').order_by('-fecha_creacion')

    def list(self, request, *args, **kwargs):
        """Return unread notifications with unread_count."""
        queryset = self.get_queryset()
        unread_qs = queryset.filter(leida=False)

        page = self.paginate_queryset(unread_qs)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response = self.get_paginated_response(serializer.data)
            response.data["unread_count"] = unread_qs.count()
            return response

        serializer = self.get_serializer(unread_qs, many=True)
        return Response({
            "results": serializer.data,
            "unread_count": unread_qs.count(),
        })

    def partial_update(self, request, *args, **kwargs):
        """PATCH dismiss — set leida=true. 409 if already read, 404 if not owner."""
        try:
            instance = Notificacion.objects.get(pk=kwargs.get("pk"))
        except Notificacion.DoesNotExist:
            return Response(
                {"detail": "Notificación no encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Owner check — return 404 (not 403) to avoid leaking existence
        if instance.usuario != request.user:
            return Response(
                {"detail": "Notificación no encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Already dismissed check
        if instance.leida:
            return Response(
                {"detail": "La notificación ya fue marcada como leída."},
                status=status.HTTP_409_CONFLICT,
            )

        instance.leida = True
        instance.save(update_fields=["leida"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class PiezaPagination(PageNumberPagination):
    """Pagination for /api/piezas/ — 20 per page."""
    page_size = 20
    page_size_query_param = None
    max_page_size = 100


class PiezaView(APIView):
    """
    GET    /api/piezas/       — lista paginada y filtrable
    POST   /api/piezas/       — crear pieza (ECONOMICO/DIRECTOR)
    PUT    /api/piezas/{id}/  — actualizar pieza (ECONOMICO/DIRECTOR)
    PATCH  /api/piezas/{id}/  — actualización parcial (ECONOMICO/DIRECTOR)
    DELETE /api/piezas/{id}/  — eliminar (409 si stock > 0)
    """

    permission_classes = [CanManagePieza]
    pagination_class = PiezaPagination

    def get(self, request, pk=None):
        if pk is not None:
            try:
                pieza = Pieza.objects.get(pk=pk)
            except Pieza.DoesNotExist:
                return Response({"detail": "Pieza no encontrada."}, status=404)
            return Response(PiezaSerializer(pieza).data, status=200)

        queryset = Pieza.objects.all().select_related('economico').order_by('id')
        filterset = PiezaFilter(request.GET, queryset=queryset)
        if filterset.is_valid():
            queryset = filterset.qs

        page, paginator = self._paginate(queryset)
        if page is not None:
            serializer = PiezaSerializer(page, many=True)
            return paginator.get_paginated_response(serializer.data)

        serializer = PiezaSerializer(queryset, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = PiezaCreateSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                PiezaSerializer(serializer.instance).data,
                status=201,
            )
        return Response(serializer.errors, status=400)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def _update(self, request, pk, partial):
        try:
            pieza = Pieza.objects.get(pk=pk)
        except Pieza.DoesNotExist:
            return Response({"detail": "Pieza no encontrada."}, status=404)

        serializer = PiezaUpdateSerializer(
            pieza, data=request.data, partial=partial,
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                PiezaSerializer(serializer.instance).data,
                status=200,
            )
        return Response(serializer.errors, status=400)

    def delete(self, request, pk):
        try:
            pieza = Pieza.objects.get(pk=pk)
        except Pieza.DoesNotExist:
            return Response({"detail": "Pieza no encontrada."}, status=404)

        if pieza.cantidad_disponible > 0:
            return Response(
                {"detail": "No se puede eliminar una pieza con stock disponible. "
                           "Debe tener cantidad_disponible = 0."},
                status=409,
            )

        pieza.delete()
        return Response(status=204)

    def _paginate(self, queryset):
        """Apply pagination and return (page, paginator)."""
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, self.request)
        return page, paginator
