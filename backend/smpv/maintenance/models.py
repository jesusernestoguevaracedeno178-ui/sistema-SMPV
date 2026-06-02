from decimal import Decimal

from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from core.models import TimeStampedModel


class PeriodoMantenimiento(models.Model):
    """Represents a maintenance tracking period with aggregate KPI data.

    Each period stores total operation hours, repair hours, and failure
    count, used to compute MTBF, MTTR, and Availability.
    """

    nombre = models.CharField(max_length=100, unique=True)
    horas_operacion = models.DecimalField(
        max_digits=10, decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    horas_reparacion = models.DecimalField(
        max_digits=10, decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    numero_fallas = models.IntegerField(
        validators=[MinValueValidator(0)],
    )

    class Meta:
        verbose_name = 'Período de Mantenimiento'
        verbose_name_plural = 'Períodos de Mantenimiento'
        ordering = ['-id']

    def __str__(self):
        return self.nombre


class Vehiculo(TimeStampedModel):
    class Estado(models.TextChoices):
        ACTIVO = 'activo', 'Activo'
        EN_TALLER = 'en_taller', 'En Taller'
        FUERA_DE_SERVICIO = 'fuera_de_servicio', 'Fuera de Servicio'

    class TipoVehiculo(models.TextChoices):
        SEDAN = 'sedan', 'Sedan'
        SUV = 'suv', 'SUV'
        CAMIONETA = 'camioneta', 'Camioneta'
        PICKUP = 'pickup', 'Pickup'
        FURGONETA = 'furgoneta', 'Furgoneta'

    matricula = models.CharField(max_length=20, unique=True)
    modelo = models.CharField(max_length=100, blank=True, default='')
    brand = models.CharField(max_length=50, blank=True, default='')
    year = models.PositiveIntegerField(null=True, blank=True)
    type = models.CharField(max_length=20, choices=TipoVehiculo.choices, blank=True, default='')
    fuelConsumption = models.FloatField(default=0.0)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.ACTIVO)
    kilometraje_actual = models.PositiveIntegerField(default=0)
    anio = models.IntegerField(default=2024, validators=[MinValueValidator(1900), MaxValueValidator(2099)])
    operador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        limit_choices_to={'rol': 'operador'},
        related_name='vehiculos_asignados',
    )

    def __str__(self):
        return f'{self.matricula} ({self.get_estado_display()})'


class Averia(TimeStampedModel):
    class NivelUrgencia(models.TextChoices):
        BAJA = 'baja', 'Baja'
        MEDIA = 'media', 'Media'
        ALTA = 'alta', 'Alta'
        CRITICA = 'critica', 'Crítica'

    class Estado(models.TextChoices):
        REPORTADA = 'reportada', 'Reportada'
        EN_PROCESO = 'en_proceso', 'En Proceso'
        RESUELTA = 'resuelta', 'Resuelta'

    vehiculo = models.ForeignKey(Vehiculo, on_delete=models.CASCADE, related_name='averias')
    nivel_urgencia = models.CharField(max_length=20, choices=NivelUrgencia.choices)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.REPORTADA)
    descripcion = models.TextField(blank=True)
    fecha_reporte = models.DateTimeField(auto_now_add=True)
    creado_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='averias_reportadas',
    )

    def __str__(self):
        return f'Avería #{self.pk} - {self.vehiculo.matricula} ({self.get_nivel_urgencia_display()})'


class AlertaPreventiva(TimeStampedModel):
    class TipoAlerta(models.TextChoices):
        MANTENIMIENTO = 'mantenimiento', 'Mantenimiento'
        REVISION = 'revision', 'Revisión'
        CAMBIO_PIEZA = 'cambio_pieza', 'Cambio de Pieza'
        ALERTA_CONSUMO = 'alerta_consumo', 'Alerta de Consumo'

    class Estado(models.TextChoices):
        PENDIENTE = 'pendiente', 'Pendiente'
        EN_CURSO = 'en_curso', 'En Curso'
        COMPLETADA = 'completada', 'Completada'
        CANCELADA = 'cancelada', 'Cancelada'

    vehiculo = models.ForeignKey(Vehiculo, on_delete=models.CASCADE, related_name='alertas_preventivas')
    tipo_alerta = models.CharField(max_length=20, choices=TipoAlerta.choices)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PENDIENTE)
    fecha_programada = models.DateTimeField()
    detalle = models.TextField(blank=True)

    def __str__(self):
        return f'Alerta #{self.pk} - {self.vehiculo.matricula} ({self.get_tipo_alerta_display()})'


class InformeMantenimiento(TimeStampedModel):
    class Estado(models.TextChoices):
        EN_CURSO = 'en_curso', 'En Curso'
        COMPLETADO = 'completado', 'Completado'
        CANCELADO = 'cancelado', 'Cancelado'

    alerta_preventiva = models.ForeignKey(AlertaPreventiva, on_delete=models.CASCADE, related_name='informes')
    tecnico = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        limit_choices_to={'rol': 'tecnico'},
        related_name='informes_realizados',
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='informes_creados',
    )
    estado = models.CharField(
        max_length=20, choices=Estado.choices, default=Estado.EN_CURSO,
    )
    observaciones = models.TextField(blank=True)
    fecha_mantenimiento = models.DateField()

    def __str__(self):
        return f'Informe #{self.pk} - Alerta #{self.alerta_preventiva.pk}'


class SolicitudExtraccion(TimeStampedModel):
    class Estado(models.TextChoices):
        PENDIENTE = 'pendiente', 'Pendiente'
        APROBADA = 'aprobada', 'Aprobada'
        RECHAZADA = 'rechazada', 'Rechazada'
        CANCELADA = 'cancelada', 'Cancelada'
        COMPLETADA = 'completada', 'Completada'

    informe_mantenimiento = models.ForeignKey(InformeMantenimiento, on_delete=models.CASCADE, related_name='solicitudes_extraccion')
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PENDIENTE)
    fecha_solicitud = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Solicitud #{self.pk} - Informe #{self.informe_mantenimiento.pk}'


class SolicitudExtraccionPieza(models.Model):
    solicitud_extraccion = models.ForeignKey(
        SolicitudExtraccion, on_delete=models.CASCADE, related_name='piezas_solicitadas',
    )
    pieza = models.ForeignKey('Pieza', on_delete=models.CASCADE)
    cantidad_solicitada = models.PositiveIntegerField()

    class Meta:
        unique_together = [('solicitud_extraccion', 'pieza')]
        verbose_name = 'Pieza solicitada'
        verbose_name_plural = 'Piezas solicitadas'

    def __str__(self):
        return f'{self.pieza.codigo} x{self.cantidad_solicitada}'


class Pieza(TimeStampedModel):
    codigo = models.CharField(max_length=50, unique=True)
    economico = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        limit_choices_to={'rol': 'economico'},
        related_name='piezas_gestionadas',
    )
    cantidad_disponible = models.PositiveIntegerField(default=0)
    descripcion = models.TextField(blank=True)

    def __str__(self):
        return f'{self.codigo} ({self.cantidad_disponible} disponibles)'


class RegistroDiario(TimeStampedModel):
    vehiculo = models.ForeignKey(Vehiculo, on_delete=models.CASCADE, related_name='registros_diarios')
    fecha = models.DateField()
    km_lectura = models.PositiveIntegerField()
    litros_combustible = models.FloatField()
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='registros_diarios_creados',
    )

    class Meta:
        verbose_name = 'Registro Diario'
        verbose_name_plural = 'Registros Diarios'
        ordering = ['-fecha']

    def __str__(self):
        return f'Registro #{self.pk} - {self.vehiculo.matricula} ({self.fecha})'


class LimiteVehiculo(TimeStampedModel):
    vehiculo = models.OneToOneField(Vehiculo, on_delete=models.CASCADE, related_name='limite')
    max_combustible_mensual = models.FloatField(default=500.0)
    max_kilometraje_mensual = models.FloatField(default=5000.0)

    class Meta:
        verbose_name = 'Límite de Vehículo'
        verbose_name_plural = 'Límites de Vehículos'

    def __str__(self):
        return f'Límites - {self.vehiculo.matricula}'


class Notificacion(models.Model):
    """Intra-app notification for maintenance events.

    Auto-generated via signals on AlertaPreventiva and Averia post-save.
    Users view notifications in the dashboard header dropdown.
    """

    class Tipo(models.TextChoices):
        ALERTA = 'alerta', 'Alerta'
        AVERIA = 'averia', 'Avería'
        INFORME = 'informe', 'Informe'
        SOLICITUD = 'solicitud', 'Solicitud'
        SISTEMA = 'sistema', 'Sistema'

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notificaciones',
    )
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    mensaje = models.TextField()
    url = models.CharField(max_length=500, blank=True, default='')
    leida = models.BooleanField(default=False)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Notificación'
        verbose_name_plural = 'Notificaciones'
        ordering = ['-fecha_creacion']

    def __str__(self):
        return self.mensaje


class Aprobacion(TimeStampedModel):
    class Decision(models.TextChoices):
        APROBADA = 'aprobada', 'Aprobada'
        RECHAZADA = 'rechazada', 'Rechazada'

    solicitud = models.OneToOneField(SolicitudExtraccion, on_delete=models.CASCADE, related_name='aprobacion')
    director = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        limit_choices_to={'rol': 'director'},
        related_name='aprobaciones_realizadas',
    )
    decision = models.CharField(max_length=20, choices=Decision.choices)
    documento = models.FileField(upload_to='aprobaciones/', blank=True, null=True)
    fecha_decision = models.DateTimeField(auto_now_add=True)
    observaciones = models.TextField(blank=True)

    def __str__(self):
        return f'Aprobación #{self.pk} - Solicitud #{self.solicitud.pk} ({self.get_decision_display()})'
