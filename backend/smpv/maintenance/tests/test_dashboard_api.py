"""Tests for DashboardView — consumo_mensual aggregation."""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo


def _auth(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")


class DashboardConsumoMensualTest(APITestCase):
    """Test that GET /api/dashboard/ includes consumo_mensual with monthly aggregation."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='dash_op', email='dash_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='DASH001', operador=cls.operador,
        )
        cls.vehiculo2 = Vehiculo.objects.create(
            matricula='DASH002', operador=cls.operador,
        )

        # Create entries in 3 different months across vehicles
        cls.entries = [
            # Vehicle 1 — January 2026: 100L
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo, fecha=date(2026, 1, 10),
                km_lectura=1000, litros_combustible=40.0,
                created_by=cls.operador,
            ),
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo, fecha=date(2026, 1, 20),
                km_lectura=2000, litros_combustible=60.0,
                created_by=cls.operador,
            ),
            # Vehicle 1 — February 2026: 75L
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo, fecha=date(2026, 2, 5),
                km_lectura=2500, litros_combustible=75.0,
                created_by=cls.operador,
            ),
            # Vehicle 2 — January 2026: 50L
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo2, fecha=date(2026, 1, 15),
                km_lectura=500, litros_combustible=50.0,
                created_by=cls.operador,
            ),
        ]
        # Totals: 2026-01 = 150L (100+50), 2026-02 = 75L

    def _url(self):
        return '/api/dashboard/'

    def test_consumo_mensual_present_in_response(self):
        """GET /api/dashboard/ includes consumo_mensual key."""
        _auth(self.client, self.operador)
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('consumoMensual', data)

    def test_consumo_mensual_shape(self):
        """Each entry has month (str) and consumo (number)."""
        _auth(self.client, self.operador)
        response = self.client.get(self._url())
        data = response.json()
        items = data['consumoMensual']
        self.assertGreater(len(items), 0)
        for item in items:
            self.assertIn('month', item)
            self.assertIn('consumo', item)
            self.assertIsInstance(item['month'], str)
            self.assertIsInstance(item['consumo'], (int, float))

    def test_consumo_mensual_aggregates_correctly(self):
        """consumo_mensual sums litros_combustible across all vehicles per month."""
        _auth(self.client, self.operador)
        response = self.client.get(self._url())
        data = response.json()
        items = {item['month']: item['consumo'] for item in data['consumoMensual']}
        # Jan 2026: 40+60 (v1) + 50 (v2) = 150
        self.assertIn('2026-01', items)
        self.assertEqual(items['2026-01'], 150.0)
        # Feb 2026: 75 (v1)
        self.assertIn('2026-02', items)
        self.assertEqual(items['2026-02'], 75.0)
