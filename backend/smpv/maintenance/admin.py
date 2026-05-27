from django.contrib import admin
from .models import (
    Vehiculo,
    Averia,
    AlertaPreventiva,
    InformeMantenimiento,
    SolicitudExtraccion,
    Pieza,
    PeriodoMantenimiento,
    RegistroDiario,
    LimiteVehiculo,
    Aprobacion,
)


@admin.register(Vehiculo)
class VehiculoAdmin(admin.ModelAdmin):
    list_display = ('matricula', 'modelo', 'brand', 'estado', 'operador', 'kilometraje_actual')
    list_filter = ('estado', 'type')
    search_fields = ('matricula', 'modelo', 'brand')


@admin.register(Averia)
class AveriaAdmin(admin.ModelAdmin):
    list_display = ('pk', 'vehiculo', 'nivel_urgencia', 'estado', 'fecha_reporte')
    list_filter = ('estado', 'nivel_urgencia')
    search_fields = ('vehiculo__matricula', 'descripcion')


@admin.register(AlertaPreventiva)
class AlertaPreventivaAdmin(admin.ModelAdmin):
    list_display = ('pk', 'vehiculo', 'tipo_alerta', 'estado', 'fecha_programada')
    list_filter = ('estado', 'tipo_alerta')
    search_fields = ('vehiculo__matricula', 'detalle')


@admin.register(InformeMantenimiento)
class InformeMantenimientoAdmin(admin.ModelAdmin):
    list_display = ('pk', 'alerta_preventiva', 'tecnico', 'fecha_mantenimiento')
    list_filter = ('fecha_mantenimiento',)
    search_fields = ('observaciones',)


@admin.register(SolicitudExtraccion)
class SolicitudExtraccionAdmin(admin.ModelAdmin):
    list_display = ('pk', 'informe_mantenimiento', 'estado', 'fecha_solicitud')
    list_filter = ('estado',)
    search_fields = ('informe_mantenimiento__observaciones',)


@admin.register(Pieza)
class PiezaAdmin(admin.ModelAdmin):
    list_display = ('codigo', 'cantidad_disponible', 'economico')
    list_filter = ('economico',)
    search_fields = ('codigo', 'descripcion')


@admin.register(RegistroDiario)
class RegistroDiarioAdmin(admin.ModelAdmin):
    list_display = ('pk', 'vehiculo', 'fecha', 'km_lectura', 'litros_combustible')
    list_filter = ('fecha',)
    search_fields = ('vehiculo__matricula',)


@admin.register(LimiteVehiculo)
class LimiteVehiculoAdmin(admin.ModelAdmin):
    list_display = ('vehiculo', 'max_combustible_mensual', 'max_kilometraje_mensual')
    search_fields = ('vehiculo__matricula',)


@admin.register(Aprobacion)
class AprobacionAdmin(admin.ModelAdmin):
    list_display = ('pk', 'solicitud', 'director', 'decision', 'fecha_decision')
    list_filter = ('decision',)


@admin.register(PeriodoMantenimiento)
class PeriodoMantenimientoAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'horas_operacion', 'horas_reparacion', 'numero_fallas')
    search_fields = ('nombre',)
