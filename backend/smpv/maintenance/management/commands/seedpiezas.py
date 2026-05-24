from django.core.management.base import BaseCommand

from core.models import Usuario
from smpv.maintenance.models import Pieza

# 10 automotive piezas in Spanish
PIEZAS_DATA = [
    ("ACEITE", "Filtro de aceite"),
    ("FRENO", "Pastillas de freno"),
    ("CORREA", "Correa de distribución"),
    ("BATERIA", "Batería 12V"),
    ("BUJIA", "Bujía de encendido"),
    ("EMBRAGUE", "Disco de embrague"),
    ("RADIADOR", "Radiador de refrigeración"),
    ("AMORTIGUADOR", "Amortiguador trasero"),
    ("ALTERNADOR", "Alternador 120A"),
    ("BOMBA", "Bomba de agua"),
]


class Command(BaseCommand):
    help = 'Crea datos de prueba para piezas/repuestos y un usuario ECONÓMICO.'

    def handle(self, *args, **options):
        economico = self._get_or_create_economico()

        created_count = 0
        skipped_count = 0

        for i, (code_prefix, descripcion) in enumerate(PIEZAS_DATA, start=1):
            codigo = f"{code_prefix}-{i:03d}"
            pieza, created = Pieza.objects.get_or_create(
                codigo=codigo,
                defaults={
                    'descripcion': descripcion,
                    'cantidad_disponible': i * 5,
                    'economico': economico,
                },
            )
            if created:
                created_count += 1
            else:
                skipped_count += 1

        self.stdout.write(
            f'Created {created_count} piezas, skipped {skipped_count}, '
            f'{Usuario.objects.filter(rol="economico").count()} económicos ready.'
        )

    @staticmethod
    def _get_or_create_economico():
        economico = Usuario.objects.filter(rol='economico').first()
        if not economico:
            economico = Usuario.objects.create_user(
                username='economico1',
                email='economico1@seed.local',
                password='password123',
                rol='economico',
            )
        return economico
