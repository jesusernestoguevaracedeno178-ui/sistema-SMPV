"""Tests for RegistroDiario model."""

from django.contrib import admin
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo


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
        """Duplicate (vehiculo, fecha) is allowed (no DB constraint)."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=10000, litros_combustible=30.0,
            created_by=self.operador,
        )
        rd2 = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=11000, litros_combustible=25.0,
            created_by=self.operador,
        )
        self.assertEqual(rd2.km_lectura, 11000)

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
        self.assertIn(self.vehiculo.matricula, str(rd))
        self.assertIn("2026-05-24", str(rd))


class RegistroDiarioAdminTest(TestCase):
    """Test RegistroDiario is registered in the Django admin."""

    def test_registro_diario_registered_in_admin(self):
        """RegistroDiario model is registered via @admin.register."""
        is_registered = admin.site.is_registered(RegistroDiario)
        self.assertTrue(is_registered)
