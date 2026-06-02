"""Tests for LimiteVehiculo model and ALERTA_CONSUMO choice."""

from django.db import IntegrityError
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    LimiteVehiculo,
    Vehiculo,
)


class LimiteVehiculoDefaultTest(TestCase):
    """Test LimiteVehiculo default values."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='lim_def_op', email='lim_def@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='LIMDEF',
            operador=cls.operador,
        )

    def test_max_combustible_mensual_default(self):
        """Default max_combustible_mensual is 500.0."""
        limite = LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
        )
        self.assertEqual(limite.max_combustible_mensual, 500.0)

    def test_max_kilometraje_mensual_default(self):
        """Default max_kilometraje_mensual is 5000.0."""
        limite = LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
        )
        self.assertEqual(limite.max_kilometraje_mensual, 5000.0)

    def test_custom_values_accepted(self):
        """Both fields accept custom positive values."""
        limite = LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
            max_combustible_mensual=300.0,
            max_kilometraje_mensual=10000.0,
        )
        self.assertEqual(limite.max_combustible_mensual, 300.0)
        self.assertEqual(limite.max_kilometraje_mensual, 10000.0)

    def test_str_representation(self):
        """String rep includes 'Límites' and vehicle matricula."""
        limite = LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
        )
        self.assertIn('Límites', str(limite))
        self.assertIn(self.vehiculo.matricula, str(limite))


class LimiteVehiculoOneToOneTest(TestCase):
    """Test OneToOne constraint between LimiteVehiculo and Vehiculo."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='lim_o2o_op', email='lim_o2o@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='LIMO2O',
            operador=cls.operador,
        )

    def test_duplicate_limite_same_vehiculo_raises_integrity_error(self):
        """Creating a second LimiteVehiculo for the same Vehiculo fails."""
        LimiteVehiculo.objects.create(vehiculo=self.vehiculo)
        with self.assertRaises(IntegrityError):
            LimiteVehiculo.objects.create(vehiculo=self.vehiculo)

    def test_different_vehicle_allows_separate_limits(self):
        """Different vehicles can each have their own LimiteVehiculo."""
        vehiculo2 = Vehiculo.objects.create(
            matricula='LIMO2OB',
            operador=self.operador,
        )
        limite1 = LimiteVehiculo.objects.create(vehiculo=self.vehiculo)
        limite2 = LimiteVehiculo.objects.create(vehiculo=vehiculo2)
        self.assertIsNotNone(limite1.pk)
        self.assertIsNotNone(limite2.pk)
        self.assertNotEqual(limite1.pk, limite2.pk)

    def test_related_name_limite_accessible(self):
        """Vehiculo can access its limit via the 'limite' related_name."""
        limite = LimiteVehiculo.objects.create(vehiculo=self.vehiculo)
        self.assertEqual(self.vehiculo.limite, limite)


class AlertaConsumoChoiceTest(TestCase):
    """Test that ALERTA_CONSUMO is a valid AlertaPreventiva.TipoAlerta choice."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='alerta_cons_op', email='alerta_cons@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='ALTCON',
            operador=cls.operador,
        )

    def test_alerta_consumo_choice_exists(self):
        """ALERTA_CONSUMO is a member of TipoAlerta."""
        choice = AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO
        self.assertEqual(choice, 'alerta_consumo')

    def test_alerta_consumo_display_value(self):
        """Display value for ALERTA_CONSUMO is 'Alerta de Consumo'."""
        self.assertEqual(
            AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO.label,
            'Alerta de Consumo',
        )

    def test_alerta_consumo_in_choices(self):
        """ALERTA_CONSUMO is included in TipoAlerta.choices."""
        choices = dict(AlertaPreventiva.TipoAlerta.choices)
        self.assertIn('alerta_consumo', choices)
        self.assertEqual(choices['alerta_consumo'], 'Alerta de Consumo')

    def test_create_alerta_with_alerta_consumo(self):
        """An AlertaPreventiva can be created with ALERTA_CONSUMO tipo."""
        from django.utils import timezone
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
            fecha_programada=timezone.now(),
            detalle='Excedido límite mensual de combustible',
        )
        self.assertEqual(alerta.tipo_alerta, 'alerta_consumo')
        self.assertIn('Excedido límite', alerta.detalle)
