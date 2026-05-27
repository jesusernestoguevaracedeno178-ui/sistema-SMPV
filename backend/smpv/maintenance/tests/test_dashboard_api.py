"""Tests for DashboardView — consumo_mensual aggregation + nextMaintenance."""

from datetime import date, timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import AlertaPreventiva, RegistroDiario, Vehiculo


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


class DashboardNextMaintenanceTest(APITestCase):
    """Test nextMaintenance field in dashboard vehicle items via Subquery annotation."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='dash_nm', email='dash_nm@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.today = timezone.now()

        # Vehicle 1: one future maintenance (tomorrow) — expects nextMaintenance = tomorrow
        cls.v_future = Vehiculo.objects.create(
            matricula='NM001', operador=cls.operador,
        )
        AlertaPreventiva.objects.create(
            vehiculo=cls.v_future, tipo_alerta='mantenimiento',
            estado='pendiente',
            fecha_programada=cls.today + timedelta(days=1),
            detalle='Mantenimiento futuro',
        )

        # Vehicle 2: zero maintenance records — expects nextMaintenance = null
        cls.v_no_maint = Vehiculo.objects.create(
            matricula='NM002', operador=cls.operador,
        )

        # Vehicle 3: only past maintenance — expects nextMaintenance = null
        cls.v_past = Vehiculo.objects.create(
            matricula='NM003', operador=cls.operador,
        )
        AlertaPreventiva.objects.create(
            vehiculo=cls.v_past, tipo_alerta='mantenimiento',
            estado='pendiente',
            fecha_programada=cls.today - timedelta(days=5),
            detalle='Mantenimiento pasado',
        )

        # Vehicle 4: two future maintenance (nearer + further) — expects nearest future date
        cls.v_multi = Vehiculo.objects.create(
            matricula='NM004', operador=cls.operador,
        )
        AlertaPreventiva.objects.create(
            vehiculo=cls.v_multi, tipo_alerta='mantenimiento',
            estado='pendiente',
            fecha_programada=cls.today + timedelta(days=60),
            detalle='Más lejano',
        )
        cls.nearest_date = cls.today + timedelta(days=30)
        AlertaPreventiva.objects.create(
            vehiculo=cls.v_multi, tipo_alerta='mantenimiento',
            estado='pendiente',
            fecha_programada=cls.nearest_date,
            detalle='Más cercano',
        )

        # Vehicle 5: non-pendiente alerta (en_curso) — should NOT count as next maintenance
        cls.v_non_pending = Vehiculo.objects.create(
            matricula='NM005', operador=cls.operador,
        )
        AlertaPreventiva.objects.create(
            vehiculo=cls.v_non_pending, tipo_alerta='mantenimiento',
            estado='en_curso',
            fecha_programada=cls.today + timedelta(days=1),
            detalle='En curso, no pendiente',
        )

    def _url(self):
        return '/api/dashboard/'

    def _get_vehicles(self):
        """Helper: auth, get dashboard, return vehicles list."""
        _auth(self.client, self.operador)
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.json()['vehicles']

    def _find_vehicle(self, vehicles, plate):
        """Find a vehicle dict by plate string."""
        matches = [v for v in vehicles if v['plate'] == plate]
        self.assertEqual(len(matches), 1, f'Expected exactly 1 vehicle with plate {plate}')
        return matches[0]

    def test_next_maintenance_present_in_all_vehicles(self):
        """Every vehicle in the response has a nextMaintenance key."""
        vehicles = self._get_vehicles()
        for v in vehicles:
            self.assertIn('nextMaintenance', v,
                          f'Vehicle {v["plate"]} missing nextMaintenance')

    def test_next_maintenance_future_date(self):
        """Vehicle with a future pendiente alerta returns its date as nextMaintenance."""
        vehicles = self._get_vehicles()
        v = self._find_vehicle(vehicles, 'NM001')
        expected = (self.today + timedelta(days=1)).strftime('%Y-%m-%d')
        self.assertEqual(v['nextMaintenance'], expected)

    def test_next_maintenance_null_when_no_records(self):
        """Vehicle with zero maintenance records has nextMaintenance = null."""
        vehicles = self._get_vehicles()
        v = self._find_vehicle(vehicles, 'NM002')
        self.assertIsNone(v['nextMaintenance'])

    def test_next_maintenance_null_when_only_past(self):
        """Vehicle with only past maintenance records has nextMaintenance = null."""
        vehicles = self._get_vehicles()
        v = self._find_vehicle(vehicles, 'NM003')
        self.assertIsNone(v['nextMaintenance'])

    def test_next_maintenance_nearest_future(self):
        """Vehicle with multiple future dates returns the nearest one."""
        vehicles = self._get_vehicles()
        v = self._find_vehicle(vehicles, 'NM004')
        expected = self.nearest_date.strftime('%Y-%m-%d')
        self.assertEqual(v['nextMaintenance'], expected)

    def test_next_maintenance_ignores_non_pendiente(self):
        """Vehicle with only en_curso alerts has nextMaintenance = null."""
        vehicles = self._get_vehicles()
        v = self._find_vehicle(vehicles, 'NM005')
        self.assertIsNone(v['nextMaintenance'])
