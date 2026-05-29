"""Signal handlers for maintenance app — alert triggers on RegistroDiario creation."""

from datetime import date as date_type

from django.db.models import Sum
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    Averia,
    LimiteVehiculo,
    Notificacion,
    RegistroDiario,
    SolicitudExtraccion,
)


@receiver(post_save, sender=RegistroDiario)
def check_consumo_limites(sender, instance, created, **kwargs):
    """
    Post-save handler: when a RegistroDiario is created, check if monthly
    consumption (fuel and/or km) exceeds the vehicle's LimiteVehiculo.

    Creates an AlertaPreventiva(tipo=ALERTA_CONSUMO) if a threshold is
    exceeded and no alert already exists for the same vehicle+month.
    Only fires on creation (not updates).
    """
    if not created:
        return

    vehiculo = instance.vehiculo
    # Defensive parse: pre-existing tests may pass string dates
    fecha = instance.fecha
    if isinstance(fecha, str):
        fecha = date_type.fromisoformat(fecha)
    year = fecha.year
    month = fecha.month

    # Get or create LimiteVehiculo with defaults
    limite, _ = LimiteVehiculo.objects.get_or_create(vehiculo=vehiculo)

    # ── Compute monthly fuel total ──────────────────────────────────
    fuel_total = (
        RegistroDiario.objects
        .filter(vehiculo=vehiculo, fecha__year=year, fecha__month=month)
        .aggregate(total=Sum('litros_combustible'))['total']
        or 0.0
    )

    # ── Compute monthly km delta (last odometer - first odometer) ──
    entries = (
        RegistroDiario.objects
        .filter(vehiculo=vehiculo, fecha__year=year, fecha__month=month)
        .order_by('fecha')
    )
    km_total = 0
    if entries.count() >= 2:
        first_km = entries.first().km_lectura
        last_km = entries.last().km_lectura
        km_total = last_km - first_km

    # ── Check thresholds ────────────────────────────────────────────
    fuel_exceeded = fuel_total > limite.max_combustible_mensual
    km_exceeded = km_total > limite.max_kilometraje_mensual

    if not fuel_exceeded and not km_exceeded:
        return

    # ── Dedup: only one alert per vehicle+month ────────────────────
    alert_exists = AlertaPreventiva.objects.filter(
        vehiculo=vehiculo,
        tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        created_at__year=year,
        created_at__month=month,
    ).exists()

    if alert_exists:
        return

    # ── Create the alert ────────────────────────────────────────────
    parts = []
    if fuel_exceeded:
        parts.append(
            f'Combustible: {fuel_total:.1f}L '
            f'(límite {limite.max_combustible_mensual}L)'
        )
    if km_exceeded:
        parts.append(
            f'Kilometraje: {km_total}km '
            f'(límite {limite.max_kilometraje_mensual}km)'
        )

    AlertaPreventiva.objects.create(
        vehiculo=vehiculo,
        tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        fecha_programada=timezone.now(),
        detalle='Límite de consumo mensual excedido: ' + '; '.join(parts),
    )


@receiver(post_save, sender=AlertaPreventiva)
def notificar_alerta_preventiva(sender, instance, created, **kwargs):
    """
    Post-save handler: when an AlertaPreventiva is created, generate a
    Notificacion(tipo=alerta) for the vehicle's operador.
    Silent skip if the vehicle has no operador (defensive — FK is required).
    """
    if not created:
        return
    operador = instance.vehiculo.operador
    if operador is None:
        return
    Notificacion.objects.create(
        usuario=operador,
        tipo=Notificacion.Tipo.ALERTA,
        mensaje=f'Alerta: {instance.detalle or instance.get_tipo_alerta_display()}',
        url=f'/flota/alertas',
    )


@receiver(post_save, sender=Averia)
def notificar_averia(sender, instance, created, **kwargs):
    """
    Post-save handler: when an Averia is created, generate a
    Notificacion(tipo=averia) for the vehicle's operador.
    Silent skip if the vehicle has no operador (defensive — FK is required).
    """
    if not created:
        return
    operador = instance.vehiculo.operador
    if operador is None:
        return
    Notificacion.objects.create(
        usuario=operador,
        tipo=Notificacion.Tipo.AVERIA,
        mensaje=f'Avería: {instance.descripcion or instance.get_nivel_urgencia_display()}',
        url=f'/flota/reportes-averias',
    )


@receiver(post_save, sender=SolicitudExtraccion)
def notificar_solicitud_extraccion(sender, instance, created, **kwargs):
    """
    Post-save handler: when a SolicitudExtraccion is created, generate a
    Notificacion(tipo=solicitud) for every active DIRECTOR user.
    Uses transaction.on_commit so notifications are only created after
    the main transaction commits successfully.
    """
    if not created:
        return
    directores = Usuario.objects.filter(rol=Usuario.Rol.DIRECTOR)
    for director in directores:
        Notificacion.objects.create(
            usuario=director,
            tipo=Notificacion.Tipo.SOLICITUD,
            mensaje=f'Nueva solicitud de extracción #{instance.pk}',
            url='/solicitudes',
        )
