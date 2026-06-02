from decimal import Decimal
from decimal import ROUND_HALF_UP

from rest_framework import serializers

from core.models import Usuario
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
    Vehiculo,
)


class VehiculoSerializer(serializers.ModelSerializer):
    """Serializes Vehiculo for read operations with computed maintenance dates."""

    fuel_consumption = serializers.FloatField(source='fuelConsumption')
    last_maint_date = serializers.DateField(read_only=True, allow_null=True)
    next_maint_date = serializers.DateTimeField(read_only=True, allow_null=True)
    operador_id = serializers.IntegerField(read_only=True)
    operador_nombre = serializers.CharField(source='operador.username', read_only=True)

    class Meta:
        model = Vehiculo
        fields = [
            'id', 'matricula', 'modelo', 'brand', 'year', 'type',
            'estado', 'kilometraje_actual', 'fuel_consumption',
            'last_maint_date', 'next_maint_date',
            'operador_id', 'operador_nombre',
        ]


class VehiculoWriteSerializer(serializers.ModelSerializer):
    """Serializes Vehiculo for create/update operations."""

    fuelConsumption = serializers.FloatField(required=False, default=0.0)

    class Meta:
        model = Vehiculo
        fields = [
            'matricula', 'modelo', 'brand', 'year', 'type',
            'estado', 'kilometraje_actual', 'fuelConsumption',
            'operador',
        ]
        extra_kwargs = {
            'matricula': {'required': True},
            'estado': {'required': True},
            'operador': {'required': True},
        }

    def validate_matricula(self, value):
        """Prevent duplicate matrículas."""
        queryset = Vehiculo.objects.filter(matricula=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError(
                "Ya existe un vehículo con esta matrícula."
            )
        return value


class DashboardSerializer(serializers.Serializer):
    """Validates and structures the dashboard aggregate response."""

    class KPI(serializers.Serializer):
        totalVehicles = serializers.IntegerField(source='total_vehicles', min_value=0)
        activeAlerts = serializers.IntegerField(source='active_alerts', min_value=0)
        pendingMaintenance = serializers.IntegerField(source='pending_maintenance', min_value=0)
        completedMaintenance = serializers.IntegerField(source='completed_maintenance', min_value=0)

    class FleetStatusItem(serializers.Serializer):
        label = serializers.CharField()
        count = serializers.IntegerField(min_value=0)

    class ActivityItem(serializers.Serializer):
        id = serializers.IntegerField()
        type = serializers.CharField()
        description = serializers.CharField()
        vehicleId = serializers.IntegerField(source='vehicle_id')
        timestamp = serializers.CharField()

    class VehicleItem(serializers.Serializer):
        id = serializers.IntegerField()
        plate = serializers.CharField()
        model = serializers.CharField(allow_blank=True)
        status = serializers.CharField()
        lastMaintenanceDate = serializers.CharField(source='last_maintenance_date', allow_null=True)
        nextMaintenance = serializers.CharField(source='next_maintenance_date', allow_null=True)

    class ConsumoMensualItem(serializers.Serializer):
        month = serializers.CharField()
        consumo = serializers.FloatField(min_value=0)

    kpi = KPI()
    fleetStatus = FleetStatusItem(source='fleet_status', many=True)
    recentActivity = ActivityItem(source='recent_activity', many=True)
    vehicles = VehicleItem(many=True)
    consumoMensual = ConsumoMensualItem(source='consumo_mensual', many=True)


# ─── Pieza Serializers ────────────────────────────────────────────────


class PiezaSerializer(serializers.ModelSerializer):
    """Read serializer for Pieza — includes nested economico info."""

    economico_id = serializers.IntegerField(source='economico.id', read_only=True)
    economico_nombre = serializers.CharField(source='economico.username', read_only=True)

    class Meta:
        model = Pieza
        fields = [
            'id', 'codigo', 'descripcion', 'cantidad_disponible',
            'economico_id', 'economico_nombre', 'created_at',
        ]


class PiezaCreateSerializer(serializers.ModelSerializer):
    """Write serializer for creating Pieza."""

    class Meta:
        model = Pieza
        fields = ['codigo', 'descripcion', 'cantidad_disponible', 'economico']
        extra_kwargs = {
            'codigo': {'required': True},
            'economico': {'required': True},
        }

    def validate_cantidad_disponible(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "La cantidad disponible no puede ser negativa."
            )
        return value


class PiezaUpdateSerializer(serializers.ModelSerializer):
    """Write serializer for updating Pieza (partial updates supported)."""

    class Meta:
        model = Pieza
        fields = ['codigo', 'descripcion', 'cantidad_disponible', 'economico']
        extra_kwargs = {
            'codigo': {'required': False},
            'economico': {'required': False},
        }

    def validate_cantidad_disponible(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "La cantidad disponible no puede ser negativa."
            )
        return value


# ─── Registro Diario Serializers ─────────────────────────────────────────

class RegistroDiarioReadSerializer(serializers.ModelSerializer):
    """Read serializer for RegistroDiario — includes created_by_name."""

    created_by_name = serializers.CharField(
        source='created_by.username', read_only=True, allow_null=True,
    )

    class Meta:
        model = RegistroDiario
        fields = [
            'id', 'vehiculo', 'fecha', 'km_lectura',
            'litros_combustible', 'created_by', 'created_by_name',
            'created_at',
        ]


class RegistroDiarioCreateSerializer(serializers.ModelSerializer):
    """Write serializer for RegistroDiario — validates km, litros, duplicates."""

    class Meta:
        model = RegistroDiario
        fields = ['vehiculo', 'fecha', 'km_lectura', 'litros_combustible']

    def validate_litros_combustible(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "La cantidad de combustible debe ser mayor a cero."
            )
        return value

    def validate(self, attrs):
        vehiculo = attrs.get('vehiculo')
        fecha = attrs.get('fecha')
        km_lectura = attrs.get('km_lectura')

        # Check duplicate date for same vehicle
        if vehiculo and fecha:
            if RegistroDiario.objects.filter(
                vehiculo=vehiculo, fecha=fecha,
            ).exists():
                raise serializers.ValidationError(
                    "Ya existe un registro para esta fecha en este vehículo."
                )

        # Check km_lectura is not lower than last record
        if vehiculo and km_lectura is not None:
            last_record = RegistroDiario.objects.filter(
                vehiculo=vehiculo,
            ).order_by('-fecha').first()
            if last_record and km_lectura < last_record.km_lectura:
                raise serializers.ValidationError({
                    'km_lectura': (
                        f"El kilometraje no puede ser menor al último registro "
                        f"({last_record.km_lectura} km)."
                    ),
                })

        return attrs


# ─── Avería Serializers ────────────────────────────────────────────────


class VehiculoSimpleSerializer(serializers.ModelSerializer):
    """Nested vehiculo with id, matricula and modelo."""

    class Meta:
        model = Vehiculo
        fields = ['id', 'matricula', 'modelo']


class AveriaSerializer(serializers.ModelSerializer):
    """Read serializer for Averia — includes display, nested fields, and creator info."""

    vehiculo_matricula = serializers.CharField(source='vehiculo.matricula', read_only=True)
    vehiculo_modelo = serializers.CharField(source='vehiculo.modelo', read_only=True)
    nivel_urgencia_display = serializers.CharField(
        source='get_nivel_urgencia_display', read_only=True,
    )
    estado_display = serializers.CharField(source='get_estado_display', read_only=True)
    creado_por_nombre = serializers.CharField(
        source='creado_por.username', read_only=True, allow_null=True,
    )

    class Meta:
        model = Averia
        fields = [
            'id', 'vehiculo', 'vehiculo_matricula', 'vehiculo_modelo',
            'nivel_urgencia', 'nivel_urgencia_display', 'estado',
            'estado_display', 'descripcion', 'fecha_reporte',
            'creado_por', 'creado_por_nombre', 'created_at', 'updated_at',
        ]
        read_only_fields = ['fecha_reporte', 'creado_por', 'created_at', 'updated_at']


class AveriaCreateSerializer(serializers.ModelSerializer):
    """Write serializer for creating an Averia."""

    class Meta:
        model = Averia
        fields = ['vehiculo', 'nivel_urgencia', 'descripcion']


class AveriaUpdateSerializer(serializers.ModelSerializer):
    """PATCH-only serializer — only allows changing 'estado'."""

    class Meta:
        model = Averia
        fields = ['estado']


class AveriaFullEditSerializer(serializers.ModelSerializer):
    """PUT serializer — allows full edit of all writable fields."""

    class Meta:
        model = Averia
        fields = ['vehiculo', 'nivel_urgencia', 'descripcion', 'estado']


# ─── Alerta Preventiva Serializers ──────────────────────────────────────


class AlertaPreventivaSerializer(serializers.ModelSerializer):
    """Read serializer for AlertaPreventiva — nested vehiculo, camelCase fecha_creacion."""

    fecha_creacion = serializers.DateTimeField(source='created_at', read_only=True)
    vehiculo = VehiculoSimpleSerializer(read_only=True)

    class Meta:
        model = AlertaPreventiva
        fields = [
            'id', 'vehiculo', 'tipo_alerta', 'estado',
            'detalle', 'fecha_programada', 'fecha_creacion',
        ]


class UserBasicSerializer(serializers.ModelSerializer):
    """Nested serializer with basic user info."""

    class Meta:
        model = Usuario
        fields = ['id', 'username']


# ─── Solicitud Extracción Serializers ──────────────────────────────


class AprobacionSerializer(serializers.ModelSerializer):
    """Nested serializer for Aprobacion dentro de solicitud detail."""

    estado = serializers.CharField(source='decision', read_only=True)
    director_nombre = serializers.CharField(source='director.username', read_only=True)
    documento_url = serializers.SerializerMethodField()

    class Meta:
        model = Aprobacion
        fields = [
            'estado', 'observaciones', 'documento_url',
            'director_nombre', 'fecha_decision',
        ]

    def get_documento_url(self, obj):
        if obj.documento and hasattr(obj.documento, 'url'):
            return obj.documento.url
        return None


class PiezaSolicitadaSerializer(serializers.Serializer):
    """Nested pieza within solicitud detail — flattened from SEP."""
    codigo = serializers.CharField(source='pieza.codigo')
    descripcion = serializers.CharField(source='pieza.descripcion')
    cantidad_solicitada = serializers.IntegerField()


class VehiculoSolicitudSerializer(serializers.Serializer):
    """Nested vehiculo for solicitud detail."""
    id = serializers.IntegerField()
    dominio = serializers.CharField(source='matricula')
    modelo = serializers.CharField()


class SolicitudExtraccionListSerializer(serializers.ModelSerializer):
    """List serializer for SolicitudExtraccion — flat fields only."""

    tecnico_nombre = serializers.CharField(
        source='informe_mantenimiento.tecnico.username', read_only=True,
    )
    vehiculo_dominio = serializers.CharField(
        source='informe_mantenimiento.alerta_preventiva.vehiculo.matricula',
        read_only=True,
    )
    piezas_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = SolicitudExtraccion
        fields = [
            'id', 'estado', 'fecha_solicitud',
            'tecnico_nombre', 'vehiculo_dominio', 'piezas_count',
        ]


class SolicitudExtraccionDetailSerializer(serializers.ModelSerializer):
    """Detail serializer for SolicitudExtraccion — full nested data."""

    piezas = PiezaSolicitadaSerializer(
        source='piezas_solicitadas', many=True, read_only=True,
    )
    tecnico = UserBasicSerializer(
        source='informe_mantenimiento.tecnico', read_only=True,
    )
    vehiculo = VehiculoSolicitudSerializer(
        source='informe_mantenimiento.alerta_preventiva.vehiculo',
        read_only=True,
    )
    aprobacion = AprobacionSerializer(read_only=True, allow_null=True)

    class Meta:
        model = SolicitudExtraccion
        fields = [
            'id', 'estado', 'fecha_solicitud',
            'piezas', 'tecnico', 'vehiculo', 'aprobacion',
        ]


# ─── Informe Mantenimiento Serializers ─────────────────────────────


class SolicitudExtraccionInfoSerializer(serializers.ModelSerializer):
    """Nested serializer for solicitud_extraccion within Informe detail."""

    aprobacion = AprobacionSerializer(read_only=True, allow_null=True)

    class Meta:
        model = SolicitudExtraccion
        fields = [
            'id', 'estado', 'fecha_solicitud', 'aprobacion',
        ]


class InformeMantenimientoSerializer(serializers.ModelSerializer):
    """Read/write serializer for InformeMantenimiento.

    - `tecnico` is nested read-only (auto-set on create).
    - `created_by` is nested read-only (auto-set on create).
    - `alerta_preventiva` is writable but not required (PUT/PATCH may omit).
    - `estado` is read-write with default 'en_curso'.
    - `estado_display` is read-only human-readable label.
    """

    vehiculo_info = VehiculoSimpleSerializer(
        source='alerta_preventiva.vehiculo', read_only=True, allow_null=True,
    )
    tecnico = UserBasicSerializer(read_only=True)
    created_by = UserBasicSerializer(read_only=True)
    estado_display = serializers.CharField(
        source='get_estado_display', read_only=True,
    )

    solicitud_extraccion = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = InformeMantenimiento
        fields = ['id', 'alerta_preventiva', 'tecnico', 'estado',
                  'estado_display', 'observaciones',
                  'fecha_mantenimiento', 'created_by', 'vehiculo_info',
                  'solicitud_extraccion']
        read_only_fields = ['id', 'tecnico', 'created_by']
        extra_kwargs = {
            'alerta_preventiva': {'required': False},
            'estado': {'required': False},
        }

    def get_solicitud_extraccion(self, obj):
        solicitud = obj.solicitudes_extraccion.first()
        if solicitud is None:
            return None
        return SolicitudExtraccionInfoSerializer(solicitud).data


class InformeProgresoSerializer(serializers.ModelSerializer):
    """PATCH-only serializer for InformeMantenimiento progress updates.

    Only allows updating `estado` and `observaciones`.
    """

    class Meta:
        model = InformeMantenimiento
        fields = ['estado', 'observaciones']
        extra_kwargs = {
            'estado': {'required': False},
            'observaciones': {'required': False},
        }


class SolicitudExtraccionCreateSerializer(serializers.Serializer):
    """Serializer for creating a SolicitudExtraccion with piezas.

    Accepts:
        piezas: list of {pieza_id: int, cantidad_solicitada: int}
    """

    piezas = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False,
    )

    def validate_piezas(self, value):
        seen_pieza_ids = set()
        for item in value:
            pieza_id = item.get('pieza_id')
            cantidad = item.get('cantidad_solicitada', 0)

            if not pieza_id:
                raise serializers.ValidationError(
                    "Cada pieza debe tener un 'pieza_id'."
                )
            if cantidad <= 0:
                raise serializers.ValidationError(
                    "La cantidad solicitada debe ser mayor a cero."
                )
            if pieza_id in seen_pieza_ids:
                raise serializers.ValidationError(
                    f"La pieza con id {pieza_id} está duplicada."
                )
            seen_pieza_ids.add(pieza_id)
        return value


# ─── Reliability / PeriodoMantenimiento Serializers ─────────────────────


class ReliabilityPeriodSerializer(serializers.ModelSerializer):
    """Serializes a PeriodoMantenimiento with computed KPI fields."""

    mtbf = serializers.SerializerMethodField()
    mttr = serializers.SerializerMethodField()
    disponibilidad = serializers.SerializerMethodField()

    class Meta:
        model = PeriodoMantenimiento
        fields = [
            'nombre', 'horas_operacion', 'horas_reparacion',
            'numero_fallas', 'mtbf', 'mttr', 'disponibilidad',
        ]

    def get_mtbf(self, obj):
        """MTBF = horas_operacion / numero_fallas (null when fallas=0)."""
        if obj.numero_fallas == 0:
            return None
        value = obj.horas_operacion / obj.numero_fallas
        return str(value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def get_mttr(self, obj):
        """MTTR = horas_reparacion / numero_fallas (null when fallas=0)."""
        if obj.numero_fallas == 0:
            return None
        value = obj.horas_reparacion / obj.numero_fallas
        return str(value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def get_disponibilidad(self, obj):
        """Availability = op / (op + rep) * 100, with 1 decimal place."""
        total = obj.horas_operacion + obj.horas_reparacion
        if total == 0:
            return 100.0
        value = (obj.horas_operacion / total) * Decimal('100')
        return float(value.quantize(Decimal('0.1'), rounding=ROUND_HALF_UP))


class GlobalReliabilitySerializer(serializers.Serializer):
    """Global aggregates across all periods."""

    mtbf = serializers.SerializerMethodField()
    mttr = serializers.SerializerMethodField()
    disponibilidad = serializers.SerializerMethodField()
    total_horas_operacion = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_horas_reparacion = serializers.DecimalField(max_digits=12, decimal_places=2)
    total_fallas = serializers.IntegerField()
    periodos_count = serializers.IntegerField()

    def get_mtbf(self, obj):
        """Global MTBF = sum(op) / sum(fallas)."""
        if obj['total_fallas'] == 0:
            return None
        value = obj['total_horas_operacion'] / obj['total_fallas']
        return str(value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def get_mttr(self, obj):
        """Global MTTR = sum(rep) / sum(fallas)."""
        if obj['total_fallas'] == 0:
            return None
        value = obj['total_horas_reparacion'] / obj['total_fallas']
        return str(value.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

    def get_disponibilidad(self, obj):
        """Global Avail = sum(op) / (sum(op) + sum(rep)) * 100."""
        total = obj['total_horas_operacion'] + obj['total_horas_reparacion']
        if total == 0:
            return 100.0
        value = (obj['total_horas_operacion'] / total) * Decimal('100')
        return float(value.quantize(Decimal('0.1'), rounding=ROUND_HALF_UP))


# ─── LimiteVehiculo Serializer ─────────────────────────────────────────


class LimiteVehiculoSerializer(serializers.ModelSerializer):
    """Read/write serializer for LimiteVehiculo — validates positive values."""

    class Meta:
        model = LimiteVehiculo
        fields = ['max_combustible_mensual', 'max_kilometraje_mensual']

    def validate_max_combustible_mensual(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "El límite de combustible mensual debe ser mayor a cero."
            )
        return value

    def validate_max_kilometraje_mensual(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "El límite de kilometraje mensual debe ser mayor a cero."
            )
        return value


# ─── Notificacion Serializers ─────────────────────────────────────────


class NotificacionSerializer(serializers.ModelSerializer):
    """Read+PATCH serializer for Notificacion.

    Used for listing unread notifications and dismissing (PATCH leida=true).
    id and fecha_creacion are read-only.
    """

    class Meta:
        model = Notificacion
        fields = [
            'id', 'usuario', 'tipo', 'mensaje',
            'url', 'leida', 'fecha_creacion',
        ]
        read_only_fields = ['id', 'fecha_creacion']
