from django.test import TestCase
from smpv.maintenance.models import Vehiculo
from core.models import Usuario


class VehiculoModelTest(TestCase):
    """Test the Vehiculo model fields and behavior."""

    def setUp(self):
        """Create a test vehicle."""
        # Create an operador user first since Vehiculo requires operador foreign key
        self.operador = Usuario.objects.create_user(
            username="test_operador",
            email="test_operador@test.com",
            password="testpass123",
            rol="operador"
        )
        self.vehiculo = Vehiculo.objects.create(
            matricula="ABC123",
            modelo="Modelo Test",
            brand="TestBrand",
            year=2020,
            type="sedan",
            fuelConsumption=15.5,
            estado="activo",
            kilometraje_actual=10000,
            operador=self.operador
        )

    def test_vehiculo_creation(self):
        """Test that a vehiculo can be created with all fields."""
        self.assertEqual(self.vehiculo.matricula, "ABC123")
        self.assertEqual(self.vehiculo.modelo, "Modelo Test")
        self.assertEqual(self.vehiculo.brand, "TestBrand")
        self.assertEqual(self.vehiculo.year, 2020)
        self.assertEqual(self.vehiculo.type, "sedan")
        self.assertEqual(self.vehiculo.fuelConsumption, 15.5)
        self.assertEqual(self.vehiculo.estado, "activo")
        self.assertEqual(self.vehiculo.kilometraje_actual, 10000)

    def test_vehiculo_str_representation(self):
        """Test the string representation of Vehiculo."""
        expected = f"{self.vehiculo.matricula} ({self.vehiculo.get_estado_display()})"
        self.assertEqual(str(self.vehiculo), expected)

    def test_vehiculo_brand_field_max_length(self):
        """Test brand field max length."""
        max_length = self.vehiculo._meta.get_field('brand').max_length
        self.assertEqual(max_length, 50)

    def test_vehiculo_year_field_allow_null_and_blank(self):
        """Test year field allows null and blank."""
        field = self.vehiculo._meta.get_field('year')
        self.assertTrue(field.null)
        self.assertTrue(field.blank)

    def test_vehiculo_type_choices(self):
        """Test that type field has correct choices."""
        field = self.vehiculo._meta.get_field('type')
        choices = dict(field.choices)
        expected = {
            'sedan': 'Sedan',
            'suv': 'SUV',
            'camioneta': 'Camioneta',
            'pickup': 'Pickup',
            'furgoneta': 'Furgoneta'
        }
        self.assertEqual(choices, expected)

    def test_vehiculo_fuelConsumption_default(self):
        """Test fuelConsumption default value."""
        operador = Usuario.objects.create_user(
            username="fuel_test_op",
            email="fuel_test_op@test.com",
            password="testpass123",
            rol="operador"
        )
        vehiculo = Vehiculo.objects.create(
            matricula="XYZ789",
            estado="activo",
            operador=operador,
        )
        self.assertEqual(vehiculo.fuelConsumption, 0.0)

    def test_vehiculo_can_be_created_without_optional_fields(self):
        """Test vehiculo can be created with only required fields."""
        operador = Usuario.objects.create_user(
            username="opt_fields_op",
            email="opt_fields_op@test.com",
            password="testpass123",
            rol="operador"
        )
        vehiculo = Vehiculo.objects.create(
            matricula="DEF456",
            estado="activo",
            operador=operador,
        )
        self.assertEqual(vehiculo.matricula, "DEF456")
        self.assertEqual(vehiculo.brand, '')
        self.assertIsNone(vehiculo.year)
        self.assertEqual(vehiculo.type, '')
        self.assertEqual(vehiculo.fuelConsumption, 0.0)