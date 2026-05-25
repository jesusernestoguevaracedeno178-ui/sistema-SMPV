"""Tests for RegistroDiario model and umbral_consumo on Vehiculo."""

from django.contrib import admin
from django.db import IntegrityError
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo


class VehiculoUmbralConsumoTest(TestCase):
    """Test umbral_consumo field added to Vehiculo."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='umbral_op', email='umbral_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )

    def test_umbral_consumo_default_null(self):
        """New vehicle has umbral_consumo=None by default."""
        v = Vehiculo.objects.create(
            matricula='UMBRAL01', operador=self.operador,
        )
        self.assertIsNone(v.umbral_consumo)

    def test_umbral_consumo_set_to_float(self):
        """umbral_consumo accepts a float value."""
        v = Vehiculo.objects.create(
            matricula='UMBRAL02', operador=self.operador,
            umbral_consumo=100.0,
        )
        self.assertEqual(v.umbral_consumo, 100.0)

    def test_umbral_consumo_can_be_zero(self):
        """umbral_consumo=0 is valid and stored."""
        v = Vehiculo.objects.create(
            matricula='UMBRAL03', operador=self.operador,
            umbral_consumo=0.0,
        )
        self.assertEqual(v.umbral_consumo, 0.0)

    def test_umbral_consumo_field_nullable(self):
        """Field definition has null=True."""
        field = Vehiculo._meta.get_field('umbral_consumo')
        self.assertTrue(field.null)


class RegistroDiarioModelTest(TestCase):
    """Test RegistroDiario model fields, constraints, and behavior."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='rd_op', email='rd_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='RD001', operador=cls.operador,
        )

    def test_create_registro_diario_minimal(self):
        """Create a RegistroDiario with required fields."""
        rd = RegistroDiario.objects.create(
            vehiculo=self.vehiculo,
            fecha='2026-05-24',
            km_lectura=15000,
            litros_combustible=45.5,
            created_by=self.operador,
        )
        self.assertEqual(rd.vehiculo, self.vehiculo)
        self.assertEqual(rd.km_lectura, 15000)
        self.assertEqual(rd.litros_combustible, 45.5)
        self.assertEqual(rd.created_by, self.operador)

    def test_unique_constraint_vehiculo_fecha(self):
        """Duplicate (vehiculo, fecha) raises IntegrityError."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=10000, litros_combustible=30.0,
            created_by=self.operador,
        )
        with self.assertRaises(IntegrityError):
            RegistroDiario.objects.create(
                vehiculo=self.vehiculo, fecha='2026-05-24',
                km_lectura=11000, litros_combustible=25.0,
                created_by=self.operador,
            )

    def test_unique_constraint_different_vehicle_same_date(self):
        """Different vehicle, same date is allowed."""
        otro_vehiculo = Vehiculo.objects.create(
            matricula='RD002', operador=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=10000, litros_combustible=30.0,
            created_by=self.operador,
        )
        # This should NOT raise — different vehicle
        rd = RegistroDiario.objects.create(
            vehiculo=otro_vehiculo, fecha='2026-05-24',
            km_lectura=5000, litros_combustible=20.0,
            created_by=self.operador,
        )
        self.assertEqual(rd.vehiculo, otro_vehiculo)

    def test_fk_cascade_on_vehiculo_delete(self):
        """Deleting a Vehiculo cascades to its RegistroDiario records."""
        rd = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-23',
            km_lectura=14000, litros_combustible=50.0,
            created_by=self.operador,
        )
        rd_id = rd.pk
        self.vehiculo.delete()
        self.assertFalse(
            RegistroDiario.objects.filter(pk=rd_id).exists()
        )

    def test_ordering_fecha_desc(self):
        """Default ordering is by fecha descending."""
        from datetime import date
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date(2026, 5, 22),
            km_lectura=10000, litros_combustible=30.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date(2026, 5, 24),
            km_lectura=12000, litros_combustible=35.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date(2026, 5, 23),
            km_lectura=11000, litros_combustible=40.0,
            created_by=self.operador,
        )
        records = list(RegistroDiario.objects.all())
        self.assertEqual(records[0].fecha.isoformat(), '2026-05-24')
        self.assertEqual(records[1].fecha.isoformat(), '2026-05-23')
        self.assertEqual(records[2].fecha.isoformat(), '2026-05-22')

    def test_str_representation(self):
        """String representation includes vehicle matricula and fecha."""
        rd = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=45.5,
            created_by=self.operador,
        )
        self.assertIn(f"RD {self.vehiculo.matricula}", str(rd))
        self.assertIn("2026-05-24", str(rd))


class RegistroDiarioAdminTest(TestCase):
    """Test RegistroDiario is registered in the Django admin."""

    def test_registro_diario_registered_in_admin(self):
        """RegistroDiario model is registered via @admin.register."""
        is_registered = admin.site.is_registered(RegistroDiario)
        self.assertTrue(is_registered)
