from rest_framework import serializers

from smpv.maintenance.models import Pieza, Vehiculo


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

    kpi = KPI()
    fleetStatus = FleetStatusItem(source='fleet_status', many=True)
    recentActivity = ActivityItem(source='recent_activity', many=True)
    vehicles = VehicleItem(many=True)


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
