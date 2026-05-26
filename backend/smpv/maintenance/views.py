from datetime import timedelta

from django.db.models import Avg, Count, OuterRef, Q, Subquery
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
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
    Vehiculo,
)
from smpv.maintenance.serializers import (
    DashboardSerializer,
    PiezaCreateSerializer,
    PiezaSerializer,
    PiezaUpdateSerializer,
    VehiculoSerializer,
    VehiculoWriteSerializer,
)
from smpv.maintenance.permissions import CanCreateVehiculo, CanManagePieza


class VehiculoPagination(PageNumberPagination):
    """Pagination for /api/vehiculos/ — 20 per page."""
    page_size = 20
    page_size_query_param = None
    max_page_size = 100


class VehiculoViewSet(mixins.CreateModelMixin,
                      mixins.RetrieveModelMixin,
                      mixins.ListModelMixin,
                      viewsets.GenericViewSet):
    """
    GET  /api/vehiculos/      — lista paginada, filtrable y buscable
    GET  /api/vehiculos/:id/  — detalle de un vehículo
    POST /api/vehiculos/      — crear un nuevo vehículo
    """

    queryset = Vehiculo.objects.all()
    pagination_class = VehiculoPagination
    permission_classes = [CanCreateVehiculo]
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

    def get(self, request):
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
