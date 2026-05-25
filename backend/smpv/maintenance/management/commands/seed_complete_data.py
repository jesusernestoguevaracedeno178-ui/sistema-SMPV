from datetime import date, timedelta

from django.core.management.base import BaseCommand

from core.models import Usuario
from smpv.maintenance.models import Vehiculo, RegistroDiario, LimiteVehiculo
from smpv.maintenance.management.commands.seedvehiculos import VEHICULOS_DATA, ESTADOS

DAYS_TO_GENERATE = 15


class Command(BaseCommand):
    help = (
        'Creates complete seed data: 30 vehicles with ~15 daily records each, '
        '3 operadores, and 30 monthly limits. Requires --force to proceed.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Confirm destructive delete of all existing Vehiculo data.',
        )

    def handle(self, *args, **options):
        if not options['force']:
            self.stdout.write(
                self.style.WARNING(
                    'WARNING: Destructive operation. Use --force to confirm.'
                )
            )
            return

        # ── 1. Delete all Vehiculo — CASCADE handles children ────────
        Vehiculo.objects.all().delete()

        # ── 2. Create or reuse operadores ────────────────────────────
        operadores = self._get_or_create_operadores()

        # ── 3. Build and bulk-create 30 vehicles ────────────────────
        vehicles = [
            self._build_vehiculo(n + 1, operadores)
            for n in range(30)
        ]
        Vehiculo.objects.bulk_create(vehicles)

        # Reload with PKs
        vehicles_qs = list(Vehiculo.objects.order_by('matricula'))

        # ── 4. Generate RegistroDiario entries ──────────────────────
        registros = self._build_registros(vehicles_qs, operadores)
        RegistroDiario.objects.bulk_create(registros)

        # ── 5. Create LimiteVehiculo per vehicle ────────────────────
        limites = self._build_limites(vehicles_qs)
        LimiteVehiculo.objects.bulk_create(limites)

        # ── 6. Summary ──────────────────────────────────────────────
        self.stdout.write(
            f'Created {len(vehicles_qs)} vehicles, '
            f'{len(operadores)} operadores, '
            f'{len(registros)} daily records, '
            f'{len(limites)} monthly limits.'
        )

    @staticmethod
    def _get_or_create_operadores():
        """Return existing operadores or create 3 defaults."""
        operadores = list(Usuario.objects.filter(rol='operador'))
        if not operadores:
            for i in range(1, 4):
                operadores.append(
                    Usuario.objects.create_user(
                        username=f'operador{i}',
                        email=f'operador{i}@seed.local',
                        password='password123',
                        rol='operador',
                    )
                )
        return operadores

    @staticmethod
    def _build_vehiculo(n, operadores):
        """Build a single Vehiculo instance (matches seedvehiculos pattern)."""
        brand, model = VEHICULOS_DATA[n % len(VEHICULOS_DATA)]
        type_map = ['sedan', 'suv', 'camioneta', 'pickup', 'furgoneta']
        return Vehiculo(
            matricula=f'SEED-{n:04d}',
            modelo=f'{brand} {model}',
            brand=brand,
            year=2015 + (n % 10),
            type=type_map[n % len(type_map)],
            fuelConsumption=5.0 + (n % 15),
            estado=ESTADOS[n % len(ESTADOS)],
            kilometraje_actual=(n * 7123 + 5000) % 250000 + 1000,
            operador=operadores[(n - 1) % len(operadores)],
        )

    @staticmethod
    def _build_registros(vehicles, operadores):
        """Build ~15 sequential RegistroDiario entries per vehicle."""
        today = date.today()
        registros = []
        created_by = operadores[0] if operadores else None

        for v in vehicles:
            n = int(v.matricula.replace('SEED-', ''))
            # Deterministic daily km between 100 and 180
            daily_km = 100 + (n * 7) % 81
            base_km = v.kilometraje_actual
            start_km = max(base_km - DAYS_TO_GENERATE * daily_km, 0)

            prev_km = start_km
            for i in range(DAYS_TO_GENERATE):
                km_lectura = start_km + (i + 1) * daily_km
                fecha = today - timedelta(days=DAYS_TO_GENERATE - 1 - i)
                km_driven = km_lectura - prev_km
                fuel_rate = v.fuelConsumption / 100.0
                # Deterministic jitter between -1.0 and +1.5
                fuel_jitter = ((n * 11 + i * 23) % 26) / 10.0 - 1.0
                litros = km_driven * fuel_rate + fuel_jitter
                litros = max(8.0, min(round(litros, 1), 18.0))

                registros.append(
                    RegistroDiario(
                        vehiculo=v,
                        fecha=fecha,
                        km_lectura=km_lectura,
                        litros_combustible=litros,
                        created_by=created_by,
                    )
                )
                prev_km = km_lectura

        return registros

    @staticmethod
    def _build_limites(vehicles):
        """Build one LimiteVehiculo per vehicle with default limits."""
        return [
            LimiteVehiculo(
                vehiculo=v,
                max_combustible_mensual=500.0,
                max_kilometraje_mensual=5000.0,
            )
            for v in vehicles
        ]
