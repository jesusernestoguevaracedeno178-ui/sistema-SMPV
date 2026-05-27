from decimal import Decimal

from django.core.management.base import BaseCommand

from smpv.maintenance.models import PeriodoMantenimiento

PERIODOS_DATA = [
    ('Ene-Mar 2025', Decimal('1200.00'), Decimal('45.00'), 6),
    ('Abr-Jun 2025', Decimal('1100.00'), Decimal('60.00'), 8),
    ('Jul-Sep 2025', Decimal('1300.00'), Decimal('55.00'), 5),
    ('Oct-Dic 2025', Decimal('1250.00'), Decimal('70.00'), 7),
    ('Ene-Mar 2026', Decimal('1400.00'), Decimal('50.00'), 4),
]


class Command(BaseCommand):
    help = 'Crea datos de prueba para PeriodoMantenimiento (períodos con KPIs de confiabilidad).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Elimina todos los períodos existentes antes de crear los nuevos.',
        )

    def handle(self, *args, **options):
        if options['force']:
            deleted, _ = PeriodoMantenimiento.objects.all().delete()
            self.stdout.write(f'Eliminados {deleted} períodos existentes.')
        else:
            existing = PeriodoMantenimiento.objects.count()
            if existing > 0:
                self.stdout.write(
                    self.style.WARNING(
                        f'Ya existen {existing} períodos. Usa --force para reemplazar.'
                    )
                )
                return

        created = 0
        for nombre, op, rep, fallas in PERIODOS_DATA:
            PeriodoMantenimiento.objects.get_or_create(
                nombre=nombre,
                defaults={
                    'horas_operacion': op,
                    'horas_reparacion': rep,
                    'numero_fallas': fallas,
                },
            )
            created += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Creados {created} períodos de mantenimiento.'
            )
        )
