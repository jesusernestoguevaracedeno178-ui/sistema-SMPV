from datetime import datetime, timedelta, timezone as dt_timezone

from django.db.models import Avg, Count, OuterRef, Q, Subquery
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from smpv.maintenance.filters import PiezaFilter
from smpv.maintenance.models import (
    AlertaPreventiva,
    Averia,
    InformeMantenimiento,
    Pieza,
    RegistroDiario,
    Vehiculo,
)

from smpv.maintenance.serializers import (
    AlertaPreventivaSerializer,
    AveriaCreateSerializer,
    AveriaSerializer,
    AveriaUpdateSerializer,
    DashboardSerializer,
    InformeMantenimientoSerializer,
    PiezaCreateSerializer,
    PiezaSerializer,
    PiezaUpdateSerializer,
    RegistroDiarioCreateSerializer,
    RegistroDiarioReadSerializer,
    VehiculoSerializer,
    VehiculoWriteSerializer,
)
from smpv.maintenance.permissions import (
    CanCreateAveria,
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
    filterset_fields = ['estado']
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


class AveriaViewSet(mixins.CreateModelMixin,
                     mixins.RetrieveModelMixin,
                     mixins.ListModelMixin,
                     mixins.UpdateModelMixin,
                     viewsets.GenericViewSet):
    """
    GET    /api/averias/        — lista paginada y filtrable
    GET    /api/averias/{id}/   — detalle de una avería
    POST   /api/averias/        — crear avería (OPE, TEC, DIR)
    PATCH  /api/averias/{id}/   — cambiar estado (solo TEC, DIR)
    """

    queryset = Averia.objects.all()
    pagination_class = VehiculoPagination
    permission_classes = [CanCreateAveria]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['vehiculo', 'nivel_urgencia', 'estado']

    def get_serializer_class(self):
        if self.action == 'create':
            return AveriaCreateSerializer
        if self.action in ('update', 'partial_update'):
            return AveriaUpdateSerializer
        return AveriaSerializer

    def get_queryset(self):
        return Averia.objects.all().select_related('vehiculo').order_by('id')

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
    GET  /api/alertas/          — lista paginada y filtrable
    GET  /api/alertas/{id}/     — detalle de una alerta
    POST /api/alertas/{id}/informe/  — crear informe (TEC, DIR)
    """

    queryset = AlertaPreventiva.objects.all().select_related('vehiculo')
    serializer_class = AlertaPreventivaSerializer
    pagination_class = VehiculoPagination
    permission_classes = [CanManageAlerta]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['estado', 'vehiculo__id']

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

        serializer = InformeMantenimientoSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        informe = serializer.save(
            alerta_preventiva=alerta,
            tecnico=request.user,
        )

        alerta.estado = AlertaPreventiva.Estado.EN_CURSO
        alerta.save(update_fields=['estado'])

        return Response(
            InformeMantenimientoSerializer(informe).data,
            status=status.HTTP_201_CREATED,
        )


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


class DashboardView(APIView):
    """Aggregates dashboard KPI, fleet status, recent activity, and vehicle data."""

    # Uses default IsAuthenticated permission from REST_FRAMEWORK settings.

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

        vehicles_qs = Vehiculo.objects.annotate(
            last_maint_date=Subquery(last_maint_subq),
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
            })

        # ── Serialize and respond ─────────────────────────────────
        serializer = DashboardSerializer(instance={
            'kpi': kpi,
            'fleet_status': fleet_status,
            'recent_activity': recent_activity,
            'vehicles': vehicles,
        })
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
