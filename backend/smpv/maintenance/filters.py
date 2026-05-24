import django_filters as filters

from smpv.maintenance.models import Pieza


class PiezaFilter(filters.FilterSet):
    codigo = filters.CharFilter(lookup_expr="icontains")
    cantidad_disponible__gte = filters.NumberFilter(
        field_name="cantidad_disponible", lookup_expr="gte"
    )
    economico = filters.NumberFilter(field_name="economico__id")

    class Meta:
        model = Pieza
        fields = ["codigo", "cantidad_disponible", "economico"]
