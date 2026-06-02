import django_filters as filters

from smpv.maintenance.models import Pieza, Vehiculo


class PiezaFilter(filters.FilterSet):
    codigo = filters.CharFilter(lookup_expr="icontains")
    cantidad_disponible__gte = filters.NumberFilter(
        field_name="cantidad_disponible", lookup_expr="gte"
    )
    economico = filters.NumberFilter(field_name="economico__id")

    class Meta:
        model = Pieza
        fields = ["codigo", "cantidad_disponible", "economico"]


class VehiculoFilter(filters.FilterSet):
    """FilterSet for VehiculoViewSet — advanced + backward-compat filters.

    Query param -> model field mapping:
      tipo    -> type  (the DB field is `type`, query param is `tipo`)
      year_min -> year, lookup_expr="gte"
      year_max -> year, lookup_expr="lte"
      estado  -> estado (backward-compat exact match)
    """

    tipo = filters.ChoiceFilter(field_name="type", choices=Vehiculo.TipoVehiculo.choices)
    year_min = filters.NumberFilter(field_name="year", lookup_expr="gte")
    year_max = filters.NumberFilter(field_name="year", lookup_expr="lte")
    estado = filters.ChoiceFilter(field_name="estado", choices=Vehiculo.Estado.choices)

    class Meta:
        model = Vehiculo
        fields = ["tipo", "year_min", "year_max", "estado"]
