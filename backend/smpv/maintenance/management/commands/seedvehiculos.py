from django.core.management.base import BaseCommand, CommandError

from core.models import Usuario
from smpv.maintenance.models import Vehiculo

# Realistic vehicle data from frontend mock-data.ts
VEHICULOS_DATA = [
    ('Toyota', 'Hilux'),
    ('Ford', 'Ranger'),
    ('Volkswagen', 'Amarok'),
    ('Toyota', 'Corolla'),
    ('Fiat', 'Cronos'),
    ('Chevrolet', 'S10'),
    ('Hyundai', 'Tucson'),
    ('Renault', 'Sandero'),
    ('Nissan', 'Frontier'),
    ('Chevrolet', 'Onix'),
    ('Volkswagen', 'Gol'),
    ('Renault', 'Duster'),
    ('Fiat', 'Toro'),
    ('Ford', 'F-150'),
    ('Toyota', 'Etios'),
    ('Hyundai', 'HB20'),
    ('Nissan', 'Versa'),
    ('Ford', 'Focus'),
    ('Fiat', 'Strada'),
    ('Renault', 'Kangoo'),
    ('Peugeot', '208'),
    ('Peugeot', 'Partner'),
    ('Chevrolet', 'Cruze'),
    ('Chevrolet', 'Spin'),
    ('Fiat', 'Uno'),
    ('Volkswagen', 'Saveiro'),
    ('Volkswagen', 'Polo'),
    ('Renault', 'Logan'),
    ('Toyota', 'Yaris'),
    ('Ford', 'Ecosport'),
]

ESTADOS = ['activo', 'activo', 'activo', 'activo', 'activo',
           'activo', 'activo', 'en_taller', 'en_taller', 'fuera_de_servicio']


class Command(BaseCommand):
    help = 'Crea datos de prueba para vehiculos y operadores.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--count',
            type=int,
            default=30,
            help='Cantidad de vehículos a crear (default: 30)',
        )

    def handle(self, *args, **options):
        try:
            count = int(options['count'])
        except (TypeError, ValueError):
            raise CommandError('--count debe ser un número entero.')

        if count < 0:
            raise CommandError('--count debe ser un número no negativo.')

        max_allowed = len(VEHICULOS_DATA)  # 30
        if count > max_allowed:
            raise CommandError(
                f'--count no puede superar {max_allowed}. '
                f'Usá seed_complete_data --force si necesitás un reseed completo.'
            )

        operadores = self._get_or_create_operadores()

        # Delete stale SEED records from before migrations 0003/0004
        stale_filter = {
            'matricula__startswith': 'SEED-',
            'brand': '',
            'year__isnull': True,
            'type': '',
            'fuelConsumption': 0.0,
        }
        deleted_count, _ = Vehiculo.objects.filter(**stale_filter).delete()
        if deleted_count:
            self.stdout.write(f'Deleted {deleted_count} stale vehicle(s).')

        existing_seed_qs = Vehiculo.objects.filter(matricula__startswith='SEED-')
        existing_count = existing_seed_qs.count()

        if existing_count >= count:
            self.stdout.write(
                f'Created 0 vehicles, skipped {count}, '
                f'{len(operadores)} operadores ready.'
            )
            return

        to_create = count - existing_count
        max_seed = self._get_max_seed_number(existing_seed_qs)

        vehicles_to_create = [
            self._build_vehiculo(max_seed + i + 1, operadores)
            for i in range(to_create)
        ]

        Vehiculo.objects.bulk_create(vehicles_to_create)
        self.stdout.write(
            f'Created {len(vehicles_to_create)} vehicles, skipped {existing_count}, '
            f'{len(operadores)} operadores ready.'
        )

    @staticmethod
    def _get_or_create_operadores():
        operadores = list(Usuario.objects.filter(rol='operador'))
        if not operadores:
            for i in range(1, 4):
                op = Usuario.objects.create_user(
                    username=f'operador{i}',
                    email=f'operador{i}@seed.local',
                    password='password123',
                    rol='operador',
                )
                operadores.append(op)
        return operadores

    @staticmethod
    def _get_max_seed_number(queryset):
        max_seed = 0
        for matricula in queryset.values_list('matricula', flat=True):
            try:
                num = int(matricula.replace('SEED-', ''))
                max_seed = max(max_seed, num)
            except ValueError:
                pass
        return max_seed

    @staticmethod
    def _build_vehiculo(seed_num, operadores):
        brand, model = VEHICULOS_DATA[seed_num % len(VEHICULOS_DATA)]
        # Deterministic but varied values for new fields
        year = 2015 + (seed_num % 10)  # 2015-2024
        type_map = ['sedan', 'suv', 'camioneta', 'pickup', 'furgoneta']
        vtype = type_map[seed_num % len(type_map)]
        fuel_consumption = 5.0 + (seed_num % 15)  # 5.0-19.9 L/100km
        
        return Vehiculo(
            matricula=f'SEED-{seed_num:04d}',
            modelo=f'{brand} {model}',
            brand=brand,
            year=year,
            type=vtype,
            fuelConsumption=fuel_consumption,
            estado=ESTADOS[seed_num % len(ESTADOS)],
            kilometraje_actual=(seed_num * 7123 + 5000) % 250000 + 1000,
            operador=operadores[(seed_num - 1) % len(operadores)],
        )
