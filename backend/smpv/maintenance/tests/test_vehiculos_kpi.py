"""Tests for the /api/vehiculos/kpi/ endpoint (kpi @action)."""

from datetime import timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Vehiculo, AlertaPreventiva


class VehiculosKPITest(APITestCase):
    """Tests for the KPI aggregate endpoint."""

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username="testuser",
            email="test@test.com",
            password="testpass123",
            rol="director",
        )
        cls.operador = Usuario.objects.create_user(
            username="operador_test",
            email="op@test.com",
            password="pass123",
            rol="operador",
        )

    def _auth(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    # ── test_kpi_shape ───────────────────────────────────────────────

    def test_kpi_shape(self):
        """Returns 6 KPI fields with correct values for mixed fleet."""
        Vehiculo.objects.create(
            matricula="ACT001",
            estado="activo",
            fuelConsumption=10.0,
            operador=self.operador,
        )
        Vehiculo.objects.create(
            matricula="TLL001",
            estado="en_taller",
            fuelConsumption=8.0,
            operador=self.operador,
        )
        Vehiculo.objects.create(
            matricula="FDS001",
            estado="fuera_de_servicio",
            fuelConsumption=6.0,
            operador=self.operador,
        )

        now = timezone.now()
        v = Vehiculo.objects.get(matricula="ACT001")
        # Alerta within 30-day window
        AlertaPreventiva.objects.create(
            vehiculo=v,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            estado="pendiente",
            fecha_programada=now + timedelta(days=7),
        )
        # Alerta outside window (past)
        AlertaPreventiva.objects.create(
            vehiculo=v,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            estado="pendiente",
            fecha_programada=now - timedelta(days=7),
        )

        self._auth()
        response = self.client.get("/api/vehiculos/kpi/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.json()
        self.assertEqual(data["vehiculosActivos"], 1)
        self.assertEqual(data["enMantenimiento"], 1)
        self.assertEqual(data["fueraDeServicio"], 1)
        self.assertEqual(data["disponibilidadOperativa"], 33.3)
        self.assertEqual(data["consumoPromedio"], 8.0)
        self.assertEqual(data["proximosMantenimientos"], 1)

    # ── test_kpi_empty_fleet ─────────────────────────────────────────

    def test_kpi_empty_fleet(self):
        """Empty fleet returns all zeros and disponibilidad=100."""
        self._auth()
        response = self.client.get("/api/vehiculos/kpi/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.json()
        self.assertEqual(data["vehiculosActivos"], 0)
        self.assertEqual(data["enMantenimiento"], 0)
        self.assertEqual(data["fueraDeServicio"], 0)
        self.assertEqual(data["disponibilidadOperativa"], 100)
        self.assertEqual(data["consumoPromedio"], 0)
        self.assertEqual(data["proximosMantenimientos"], 0)

    # ── test_kpi_null_fuel_consumption ──────────────────────────────

    def test_kpi_null_fuel_consumption(self):
        """Vehicle with fuelConsumption=0 returns consumoPromedio=0."""
        Vehiculo.objects.create(
            matricula="FUEL001",
            estado="activo",
            fuelConsumption=0.0,
            operador=self.operador,
        )
        self._auth()
        response = self.client.get("/api/vehiculos/kpi/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.json()
        self.assertEqual(data["consumoPromedio"], 0)

    # ── test_kpi_proximos_mantenimientos ─────────────────────────────

    def test_kpi_proximos_mantenimientos(self):
        """Only pending alertas within future 30-day window are counted."""
        v = Vehiculo.objects.create(
            matricula="MNT001",
            estado="activo",
            operador=self.operador,
        )

        now = timezone.now()
        # Within window (future, <= 30 days)
        AlertaPreventiva.objects.create(
            vehiculo=v,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            estado="pendiente",
            fecha_programada=now + timedelta(days=15),
        )
        # Past — still pendiente but fecha_programada is before now
        AlertaPreventiva.objects.create(
            vehiculo=v,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            estado="pendiente",
            fecha_programada=now - timedelta(days=5),
        )

        self._auth()
        response = self.client.get("/api/vehiculos/kpi/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        data = response.json()
        self.assertEqual(data["proximosMantenimientos"], 1)
