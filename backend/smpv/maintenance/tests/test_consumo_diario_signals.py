"""Tests for post_save signal on RegistroDiario → ALERTA_CONSUMO creation."""

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    LimiteVehiculo,
    RegistroDiario,
    Vehiculo,
)


class AlertaConsumoFuelThresholdTest(TestCase):
    """R2: Fuel threshold — entry pushes month total past limit → alert created."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='fuel_thr', email='fuel_thr@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='FUELTHR', operador=cls.operador,
        )
        cls.limite = LimiteVehiculo.objects.create(
            vehiculo=cls.vehiculo,
            max_combustible_mensual=100.0,
            max_kilometraje_mensual=5000.0,
        )

    def test_below_threshold_no_alert(self):
        """Entry below fuel threshold does NOT create an alert."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 0)

    def test_fuel_threshold_exceed_creates_alert(self):
        """Entry pushing month fuel total past limit creates ALERTA_CONSUMO."""
        # 50L — under 100L limit
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        # Second entry pushes to 110L > 100L limit
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() + timedelta(days=1),
            km_lectura=1500, litros_combustible=60.0,
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 1)
        alert = alerts.first()
        self.assertEqual(alert.tipo_alerta, 'alerta_consumo')
        self.assertIn('combustible', alert.detalle.lower())

    def test_third_entry_same_month_no_duplicate_alert(self):
        """Multiple entries exceeding limit same month produce only one alert (R5)."""
        # First entry — just below limit
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=80.0,
            created_by=self.operador,
        )
        # Second entry — pushes past limit → creates alert
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() + timedelta(days=1),
            km_lectura=1500, litros_combustible=30.0,  # total now 110L > 100L
            created_by=self.operador,
        )
        # Third entry — also exceeds limit, but no duplicate (same month)
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() + timedelta(days=2),
            km_lectura=2000, litros_combustible=50.0,  # total now 160L
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 1)


class AlertaConsumoKmThresholdTest(TestCase):
    """R3: Distance threshold — km deltas exceed limit → alert created."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='km_thr', email='km_thr@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='KMTHR', operador=cls.operador,
        )
        cls.limite = LimiteVehiculo.objects.create(
            vehiculo=cls.vehiculo,
            max_combustible_mensual=500.0,
            max_kilometraje_mensual=1000.0,
        )

    def test_km_below_threshold_no_alert(self):
        """Small km delta does NOT create an alert."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 0)

    def test_km_threshold_exceed_creates_alert(self):
        """Km delta exceeding monthly limit creates ALERTA_CONSUMO."""
        # First entry: odometer=100
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=100, litros_combustible=50.0,
            created_by=self.operador,
        )
        # Second entry: odometer=1500 → delta=1400 > 1000km limit
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() + timedelta(days=1),
            km_lectura=1500, litros_combustible=60.0,
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 1)
        alert = alerts.first()
        self.assertIn('kilometraje', alert.detalle.lower())


class AlertaConsumoNonRetroactiveTest(TestCase):
    """R4: Entry in current month should not retro-alert for past month."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='non_retro', email='non_retro@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='NORETRO', operador=cls.operador,
        )
        cls.limite = LimiteVehiculo.objects.create(
            vehiculo=cls.vehiculo,
            max_combustible_mensual=100.0,
            max_kilometraje_mensual=5000.0,
        )

    def test_past_month_exceed_does_not_alert_on_new_entry(self):
        """Creating entry in current month does not retro-alert past month's exceedance."""
        today = date.today()
        # Past month (2 months ago): entries totaling 150L exceed 100L limit
        past_month = today.replace(day=1) - timedelta(days=60)
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=past_month,
            km_lectura=100, litros_combustible=100.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=past_month + timedelta(days=1),
            km_lectura=200, litros_combustible=50.0,  # total=150L > 100L
            created_by=self.operador,
        )
        # Past month had exceedance, but no alert should exist yet (signal only
        # fires on creation, and the signal was not connected when those were created)
        # Now create entry in current month — no alert should appear
        alerts_before = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        ).count()

        # Current month entry (small, under limit)
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today,
            km_lectura=300, litros_combustible=10.0,
            created_by=self.operador,
        )

        alerts_after = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        ).count()
        # No new alert — current month total (10L) is under 100L limit
        self.assertEqual(alerts_after, alerts_before)


class AlertaConsumoNoLimiteTest(TestCase):
    """Vehicle without LimiteVehiculo: signal should auto-create defaults."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='no_lim', email='no_lim@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='NOLIM', operador=cls.operador,
        )
        # No LimiteVehiculo created explicitly

    def test_auto_create_limite_with_defaults(self):
        """First entry auto-creates LimiteVehiculo with default values."""
        self.assertFalse(
            LimiteVehiculo.objects.filter(vehiculo=self.vehiculo).exists(),
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        limite = LimiteVehiculo.objects.filter(vehiculo=self.vehiculo).first()
        self.assertIsNotNone(limite)
        self.assertEqual(limite.max_combustible_mensual, 500.0)
        self.assertEqual(limite.max_kilometraje_mensual, 5000.0)

    def test_no_alert_without_limits_exceeded(self):
        """With default limits, small entry does not create alert."""
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        alerts = AlertaPreventiva.objects.filter(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
        )
        self.assertEqual(alerts.count(), 0)
