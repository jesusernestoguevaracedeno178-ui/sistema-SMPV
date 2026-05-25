"""Tests for RegistroDiario serializers."""

from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo
from smpv.maintenance.serializers import (
    RegistroDiarioCreateSerializer,
    RegistroDiarioReadSerializer,
)


class RegistroDiarioReadSerializerTest(TestCase):
    """Test RegistroDiarioReadSerializer field shape."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='rd_read_op', email='rd_read_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='RDSER01', operador=cls.operador,
        )
        cls.registro = RegistroDiario.objects.create(
            vehiculo=cls.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=45.5,
            created_by=cls.operador,
        )

    def test_read_serializer_includes_expected_fields(self):
        """Read serializer returns all expected fields."""
        serializer = RegistroDiarioReadSerializer(instance=self.registro)
        expected = {
            'id', 'vehiculo', 'fecha', 'km_lectura',
            'litros_combustible', 'created_by', 'created_by_name',
            'created_at',
        }
        self.assertEqual(set(serializer.data.keys()), expected)

    def test_read_serializer_created_by_name(self):
        """created_by_name shows the username."""
        serializer = RegistroDiarioReadSerializer(instance=self.registro)
        self.assertEqual(serializer.data['created_by_name'], self.operador.username)

    def test_read_serializer_created_by_null(self):
        """created_by can be null and created_by_name is None."""
        rd = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-23',
            km_lectura=14000, litros_combustible=30.0,
        )
        serializer = RegistroDiarioReadSerializer(instance=rd)
        self.assertIsNone(serializer.data['created_by'])
        self.assertIsNone(serializer.data['created_by_name'])


class RegistroDiarioCreateSerializerValidationTest(TestCase):
    """Test Create serializer validation rules."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='rd_create_op', email='rd_create_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='RDCR01', operador=cls.operador,
        )

    def test_valid_data_passes_validation(self):
        """Serializer with valid data passes is_valid()."""
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-25',
            'km_lectura': 15000,
            'litros_combustible': 45.5,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertTrue(serializer.is_valid())

    def test_zero_litros_rejected(self):
        """litros_combustible=0 is rejected with validation error."""
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-25',
            'km_lectura': 15000,
            'litros_combustible': 0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('litros_combustible', serializer.errors)

    def test_negative_litros_rejected(self):
        """Negative litros_combustible is rejected."""
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-25',
            'km_lectura': 15000,
            'litros_combustible': -10.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('litros_combustible', serializer.errors)

    def test_decreasing_km_rejected(self):
        """km_lectura lower than last record for same vehicle is rejected."""
        # Create a prior record
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.operador,
        )
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-25',
            'km_lectura': 14000,  # Less than 15000
            'litros_combustible': 30.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        self.assertIn('km_lectura', serializer.errors)

    def test_same_km_as_last_record_allowed(self):
        """km_lectura equal to last record is allowed (same reading)."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.operador,
        )
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-25',
            'km_lectura': 15000,  # Same as last
            'litros_combustible': 30.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertTrue(serializer.is_valid())

    def test_duplicate_date_rejected(self):
        """Duplicate (vehiculo, fecha) is rejected."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.operador,
        )
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-24',  # Same date as existing
            'km_lectura': 16000,
            'litros_combustible': 30.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertFalse(serializer.is_valid())
        # Error can be in 'fecha' (custom validate) or 'non_field_errors'
        # (DRF auto-generated UniqueTogetherValidator)
        has_error = 'fecha' in serializer.errors or 'non_field_errors' in serializer.errors
        self.assertTrue(has_error)

    def test_first_record_no_validation_issue(self):
        """First record for a vehicle does not check km_lectura against prior."""
        data = {
            'vehiculo': self.vehiculo.id,
            'fecha': '2026-05-24',
            'km_lectura': 10000,
            'litros_combustible': 50.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertTrue(serializer.is_valid())

    def test_different_vehicle_same_date_allowed(self):
        """Same date for different vehicle is allowed."""
        otro_vehiculo = Vehiculo.objects.create(
            matricula='RDCR02', operador=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.operador,
        )
        data = {
            'vehiculo': otro_vehiculo.id,
            'fecha': '2026-05-24',
            'km_lectura': 8000,
            'litros_combustible': 25.0,
        }
        serializer = RegistroDiarioCreateSerializer(data=data)
        self.assertTrue(serializer.is_valid())
