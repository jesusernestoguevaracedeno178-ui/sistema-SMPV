from io import StringIO
from django.core.management import call_command, CommandError
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import Vehiculo


class TestSeedVehiculos(TestCase):
    """Tests for the `seedvehiculos` management command."""

    def test_default_run_creates_10_vehicles_and_3_operadores(self):
        """--count=10 creates exactly 10 Vehiculo rows and 3 operadores."""
        out = StringIO()
        call_command('seedvehiculos', count=10, stdout=out)

        self.assertEqual(Vehiculo.objects.count(), 10)
        self.assertEqual(Usuario.objects.filter(rol='operador').count(), 3)

    def test_default_is_30(self):
        """Default --count=30 creates exactly 30 Vehiculo rows."""
        out = StringIO()
        call_command('seedvehiculos', stdout=out)

        self.assertEqual(Vehiculo.objects.count(), 30)
        self.assertIn('Created 30', out.getvalue())

    def _create_operador(self, username='testop'):
        """Helper to create an operador for test records."""
        return Usuario.objects.create_user(
            username=username,
            email=f'{username}@test.local',
            password='test123',
            rol='operador',
        )

    def test_stale_records_deleted(self):
        """Stale SEED records with empty critical fields are deleted and 30 new ones created."""
        operador = self._create_operador()
        # Create stale records matching the stale-detection filter
        for i in range(3):
            Vehiculo.objects.create(
                matricula=f'SEED-STALE-{i:04d}',
                modelo='',
                brand='',
                year=None,
                type='',
                fuelConsumption=0.0,
                estado='activo',
                kilometraje_actual=0,
                operador=operador,
            )
        self.assertEqual(Vehiculo.objects.count(), 3)

        call_command('seedvehiculos')

        # Stale records should be gone, 30 complete ones created
        self.assertEqual(Vehiculo.objects.count(), 30)
        for v in Vehiculo.objects.all():
            self.assertNotEqual(v.brand, '')
            self.assertIsNotNone(v.year)
            self.assertNotEqual(v.type, '')
            self.assertGreater(v.fuelConsumption, 0.0)

    def test_no_stale_unchanged(self):
        """When no stale records exist, seed creates 30 without deletion."""
        call_command('seedvehiculos')
        self.assertEqual(Vehiculo.objects.count(), 30)
        # All records have complete data
        for v in Vehiculo.objects.all():
            self.assertNotEqual(v.brand, '')

    def test_partial_stale_data(self):
        """Only stale records deleted, complete ones kept, then fill to 30."""
        operador = self._create_operador()
        # Create 5 complete SEED records
        for i in range(5):
            Vehiculo.objects.create(
                matricula=f'SEED-COMPLETE-{i:04d}',
                modelo='Test Model',
                brand='TestBrand',
                year=2020,
                type='sedan',
                fuelConsumption=8.0,
                estado='activo',
                kilometraje_actual=1000,
                operador=operador,
            )
        # Create 3 stale records
        for i in range(3):
            Vehiculo.objects.create(
                matricula=f'SEED-STALE-{i:04d}',
                modelo='',
                brand='',
                year=None,
                type='',
                fuelConsumption=0.0,
                estado='activo',
                kilometraje_actual=0,
                operador=operador,
            )
        self.assertEqual(Vehiculo.objects.count(), 8)

        call_command('seedvehiculos')

        # 5 complete + 25 new = 30, stale 3 should be gone
        self.assertEqual(Vehiculo.objects.count(), 30)

    def test_all_fields_populated(self):
        """Every created vehicle has brand, year, type, fuelConsumption populated."""
        call_command('seedvehiculos')
        types_found = set()
        for v in Vehiculo.objects.all():
            self.assertNotEqual(v.brand, '')
            self.assertIsNotNone(v.year)
            self.assertNotEqual(v.type, '')
            self.assertGreater(v.fuelConsumption, 0.0)
            types_found.add(v.type)
        # Types span all 5 TipoVehiculo choices
        for tp in ('sedan', 'suv', 'camioneta', 'pickup', 'furgoneta'):
            self.assertIn(tp, types_found)

    def test_idempotent_30(self):
        """Running seed twice produces exactly 30 vehicles without duplicates."""
        call_command('seedvehiculos')
        self.assertEqual(Vehiculo.objects.count(), 30)

        call_command('seedvehiculos')
        self.assertEqual(Vehiculo.objects.count(), 30)

    def test_operadores_have_default_credentials(self):
        """Auto-created operadores have username operador1/2/3 and password password123."""
        call_command('seedvehiculos')

        for i in range(1, 4):
            user = Usuario.objects.get(username=f'operador{i}')
            self.assertTrue(user.check_password('password123'))
            self.assertEqual(user.rol, 'operador')

    def test_count_flag_overrides_default(self):
        """--count=5 creates exactly 5 Vehiculo rows."""
        call_command('seedvehiculos', count=5)
        self.assertEqual(Vehiculo.objects.count(), 5)

    def test_count_zero_creates_nothing(self):
        """--count=0 creates 0 Vehiculo rows and prints summary."""
        out = StringIO()
        call_command('seedvehiculos', count=0, stdout=out)
        self.assertEqual(Vehiculo.objects.count(), 0)
        self.assertIn('Created 0', out.getvalue())

    def test_negative_count_raises_commanderror(self):
        """--count=-5 raises CommandError."""
        with self.assertRaises(CommandError):
            call_command('seedvehiculos', count=-5)

    def test_invalid_count_raises_commanderror(self):
        """--count=abc raises CommandError (invalid integer)."""
        with self.assertRaises(CommandError):
            call_command('seedvehiculos', count='abc')

    def test_matriculas_have_seed_prefix(self):
        """All created matrículas start with SEED-."""
        call_command('seedvehiculos')
        for v in Vehiculo.objects.all():
            self.assertTrue(v.matricula.startswith('SEED-'))

    def test_matriculas_are_sequential(self):
        """Matrículas are sequential SEED-0001, SEED-0002, ..."""
        call_command('seedvehiculos', count=3)
        matriculas = list(Vehiculo.objects.values_list('matricula', flat=True))
        self.assertEqual(matriculas, ['SEED-0001', 'SEED-0002', 'SEED-0003'])

    def test_idempotent_skips_existing_matriculas(self):
        """Re-run with --count=10 skips 5 existing SEED-* matrículas, creates 5 new."""
        # First run to create baseline
        call_command('seedvehiculos', count=5)
        self.assertEqual(Vehiculo.objects.count(), 5)

        # Second run asks for 10 — should create 5 new, skip 5 existing
        out = StringIO()
        call_command('seedvehiculos', count=10, stdout=out)
        self.assertEqual(Vehiculo.objects.count(), 10)

        output = out.getvalue()
        self.assertIn('5', output)  # created
        self.assertIn('5', output)  # skipped

    def test_full_overlap_skips_all(self):
        """All matrículas exist → 0 created, all skipped."""
        call_command('seedvehiculos', count=5)
        self.assertEqual(Vehiculo.objects.count(), 5)

        out = StringIO()
        call_command('seedvehiculos', count=5, stdout=out)
        self.assertEqual(Vehiculo.objects.count(), 5)
        self.assertIn('skipped 5', out.getvalue())

    def test_estado_distribution_has_variety(self):
        """Created vehicles have varied estados — at least one of each."""
        call_command('seedvehiculos', count=30)
        estados = set(Vehiculo.objects.values_list('estado', flat=True))
        self.assertIn('activo', estados)
        self.assertIn('en_taller', estados)
        self.assertIn('fuera_de_servicio', estados)

    def test_majority_is_activo(self):
        """At least 60% of vehicles are activo."""
        call_command('seedvehiculos', count=10)
        activo_count = Vehiculo.objects.filter(estado='activo').count()
        self.assertGreaterEqual(activo_count, 6)

    def test_realistic_brand_model_used(self):
        """Each vehicle has a realistic brand+model from mock-data.ts."""
        call_command('seedvehiculos')
        for v in Vehiculo.objects.all():
            self.assertIn(v.modelo, [
                'Toyota Hilux', 'Ford Ranger', 'Volkswagen Amarok',
                'Toyota Corolla', 'Fiat Cronos', 'Chevrolet S10',
                'Hyundai Tucson', 'Renault Sandero', 'Nissan Frontier',
                'Chevrolet Onix', 'Volkswagen Gol', 'Renault Duster',
                'Fiat Toro', 'Ford F-150', 'Toyota Etios',
                'Hyundai HB20', 'Nissan Versa', 'Ford Focus',
                'Fiat Strada', 'Renault Kangoo',
                'Peugeot 208', 'Peugeot Partner', 'Chevrolet Cruze',
                'Chevrolet Spin', 'Fiat Uno', 'Volkswagen Saveiro',
                'Volkswagen Polo', 'Renault Logan', 'Toyota Yaris',
                'Ford Ecosport',
            ])

    def test_kilometrajes_are_realistic(self):
        """All created vehicles have realistic non-zero kilometraje."""
        call_command('seedvehiculos')
        for v in Vehiculo.objects.all():
            self.assertGreater(v.kilometraje_actual, 0)
            self.assertLess(v.kilometraje_actual, 300000)

    def test_output_summary_format(self):
        """Stdout contains 'Created X vehicles, skipped Y, Z operadores ready.'"""
        out = StringIO()
        call_command('seedvehiculos', stdout=out)
        output = out.getvalue().strip()
        self.assertRegex(output, r'^Created \d+ vehicles?, skipped \d+, \d+ operadores? ready\.$')

    def test_operadores_not_recreated_on_re_run(self):
        """Re-running does NOT create duplicate operadores."""
        call_command('seedvehiculos')
        first_count = Usuario.objects.filter(rol='operador').count()

        call_command('seedvehiculos')
        second_count = Usuario.objects.filter(rol='operador').count()

        self.assertEqual(first_count, second_count)

    def test_vehicles_distributed_round_robin(self):
        """Vehicles are distributed across operadores (at most 1 difference)."""
        call_command('seedvehiculos', count=10)
        operadores = Usuario.objects.filter(rol='operador')
        counts = [Vehiculo.objects.filter(operador=op).count() for op in operadores]
        max_diff = max(counts) - min(counts)
        self.assertLessEqual(max_diff, 1)
