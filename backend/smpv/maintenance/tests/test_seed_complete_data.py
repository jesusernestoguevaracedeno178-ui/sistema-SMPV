from io import StringIO

from django.core.management import call_command
from django.db.models import Avg
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import Vehiculo, RegistroDiario, LimiteVehiculo


class TestSeedCompleteData(TestCase):
    """Tests for the `seed_complete_data` management command."""

    def test_without_force_prints_warning_and_does_not_mutate(self):
        """Without --force prints warning and exits without changing data."""
        out = StringIO()
        call_command('seed_complete_data', stdout=out)

        self.assertIn('WARNING', out.getvalue().upper())
        self.assertEqual(Vehiculo.objects.count(), 0)
        self.assertEqual(RegistroDiario.objects.count(), 0)
        self.assertEqual(LimiteVehiculo.objects.count(), 0)

    def test_with_force_creates_30_vehicles(self):
        """With --force creates exactly 30 Vehiculo rows with SEED- prefix."""
        call_command('seed_complete_data', '--force')

        self.assertEqual(Vehiculo.objects.count(), 30)
        for v in Vehiculo.objects.all():
            self.assertTrue(
                v.matricula.startswith('SEED-'),
                f'Expected SEED- prefix for {v.matricula}',
            )

    def test_with_force_creates_3_operadores(self):
        """With --force creates 3 operadores if none exist."""
        call_command('seed_complete_data', '--force')

        ops = list(Usuario.objects.filter(rol='operador').order_by('username'))
        self.assertEqual(len(ops), 3)
        for i, op in enumerate(ops, 1):
            self.assertEqual(op.username, f'operador{i}')
            self.assertEqual(op.rol, 'operador')

    def test_existing_operadores_are_reused(self):
        """Existing operadores are reused, no duplicates created."""
        for i in range(1, 4):
            Usuario.objects.create_user(
                username=f'operador{i}',
                email=f'op{i}@test.local',
                password='test123',
                rol='operador',
            )
        first_count = Usuario.objects.filter(rol='operador').count()

        call_command('seed_complete_data', '--force')

        self.assertEqual(
            Usuario.objects.filter(rol='operador').count(),
            first_count,
        )

    def test_with_force_creates_registros_diarios(self):
        """With --force creates ~450 RegistroDiario rows (14-16 per vehicle)."""
        call_command('seed_complete_data', '--force')

        total = RegistroDiario.objects.count()
        self.assertGreaterEqual(total, 30 * 14)
        self.assertLessEqual(total, 30 * 16)

        for v in Vehiculo.objects.all():
            count = v.registros_diarios.count()
            self.assertGreaterEqual(count, 14)
            self.assertLessEqual(count, 16)

    def test_registros_have_ascending_km(self):
        """RegistroDiario has ascending km_lectura per vehicle by fecha."""
        call_command('seed_complete_data', '--force')

        for v in Vehiculo.objects.all():
            entries = list(v.registros_diarios.order_by('fecha'))
            for i in range(1, len(entries)):
                self.assertGreater(
                    entries[i].km_lectura,
                    entries[i - 1].km_lectura,
                    f'{v.matricula}: km not ascending between entries '
                    f'{i - 1} ({entries[i - 1].km_lectura}) and '
                    f'{i} ({entries[i].km_lectura})',
                )

    def test_consecutive_km_diff_between_80_and_200(self):
        """Consecutive RegistroDiario entries differ by 80-200 km."""
        call_command('seed_complete_data', '--force')

        for v in Vehiculo.objects.all():
            entries = list(v.registros_diarios.order_by('fecha'))
            for i in range(1, len(entries)):
                diff = entries[i].km_lectura - entries[i - 1].km_lectura
                self.assertGreaterEqual(diff, 80)
                self.assertLessEqual(diff, 200)

    def test_fuel_liters_between_8_and_18(self):
        """Each RegistroDiario has litros_combustible between 8 and 18."""
        call_command('seed_complete_data', '--force')

        for r in RegistroDiario.objects.all():
            self.assertGreaterEqual(
                r.litros_combustible, 8.0,
                f'{r.vehiculo.matricula} {r.fecha}: '
                f'{r.litros_combustible}L < 8.0',
            )
            self.assertLessEqual(
                r.litros_combustible, 18.0,
                f'{r.vehiculo.matricula} {r.fecha}: '
                f'{r.litros_combustible}L > 18.0',
            )

    def test_creates_limite_vehiculo_per_vehicle(self):
        """Creates one LimiteVehiculo per vehicle with default limits."""
        call_command('seed_complete_data', '--force')

        self.assertEqual(LimiteVehiculo.objects.count(), 30)
        for limite in LimiteVehiculo.objects.all():
            self.assertEqual(limite.max_combustible_mensual, 500.0)
            self.assertEqual(limite.max_kilometraje_mensual, 5000.0)
            self.assertIsNotNone(limite.vehiculo)

    def test_idempotency(self):
        """Re-running with --force produces same row counts."""
        call_command('seed_complete_data', '--force')
        first = {
            'vehiculos': Vehiculo.objects.count(),
            'operadores': Usuario.objects.filter(rol='operador').count(),
            'registros': RegistroDiario.objects.count(),
            'limites': LimiteVehiculo.objects.count(),
        }

        call_command('seed_complete_data', '--force')
        second = {
            'vehiculos': Vehiculo.objects.count(),
            'operadores': Usuario.objects.filter(rol='operador').count(),
            'registros': RegistroDiario.objects.count(),
            'limites': LimiteVehiculo.objects.count(),
        }

        self.assertEqual(first, second)

    def test_last_entry_matches_kilometraje_actual(self):
        """The most recent RegistroDiario km_lectura matches kilometraje_actual."""
        call_command('seed_complete_data', '--force')

        for v in Vehiculo.objects.all():
            latest = v.registros_diarios.order_by('-fecha').first()
            self.assertEqual(
                latest.km_lectura, v.kilometraje_actual,
                f'{v.matricula}: latest km {latest.km_lectura} != '
                f'kilometraje_actual {v.kilometraje_actual}',
            )

    def test_fuel_is_proportional_to_consumption(self):
        """Vehicles with higher fuelConsumption have higher avg fuel per entry."""
        call_command('seed_complete_data', '--force')

        vehicles = list(Vehiculo.objects.order_by('fuelConsumption'))
        low = vehicles[0]
        high = vehicles[-1]

        avg_low = RegistroDiario.objects.filter(vehiculo=low).aggregate(
            avg=Avg('litros_combustible'),
        )['avg']
        avg_high = RegistroDiario.objects.filter(vehiculo=high).aggregate(
            avg=Avg('litros_combustible'),
        )['avg']

        self.assertGreater(
            avg_high, avg_low,
            f'High consumption vehicle ({high.fuelConsumption}) should have '
            f'higher avg fuel ({avg_high}) than low ({low.fuelConsumption}) '
            f'vehicle ({avg_low})',
        )
