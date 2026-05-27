"""Tests for GET /api/dashboard/reliability/ — MTBF, MTTR, Availability per period and globally."""

from decimal import Decimal

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import PeriodoMantenimiento


def _auth(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")


class ReliabilityEndpointTest(APITestCase):
    """Test GET /api/dashboard/reliability/ endpoint."""

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username='reliability_user', email='rel@test.com',
            password='test123', rol='operador',
        )

    def _url(self):
        return '/api/dashboard/reliability/'

    # ── Normal Computation ──────────────────────────────────────────

    def test_normal_kpi_computation(self):
        """Two periods with known KPI values return correct MTBF, MTTR, Availability."""
        PeriodoMantenimiento.objects.create(
            nombre='Ene-Mar 2026',
            horas_operacion=Decimal('1000.00'),
            horas_reparacion=Decimal('50.00'),
            numero_fallas=5,
        )
        PeriodoMantenimiento.objects.create(
            nombre='Abr-Jun 2026',
            horas_operacion=Decimal('2000.00'),
            horas_reparacion=Decimal('80.00'),
            numero_fallas=10,
        )
        _auth(self.client, self.user)
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()

        # Response shape
        self.assertIn('periods', data)
        self.assertIn('global', data)

        # ── Per-period assertions ───────────────────────────────
        # Periods ordered by -id (newest first): Abr-Jun 2026, Ene-Mar 2026
        #
        # Abr-Jun 2026: op=2000, rep=80, fallas=10
        #   MTBF = 2000/10 = 200.00
        #   MTTR = 80/10 = 8.00
        #   Avail = 2000/(2000+80) * 100 = 96.2%
        p1 = data['periods'][0]
        self.assertEqual(p1['nombre'], 'Abr-Jun 2026')
        self.assertEqual(p1['mtbf'], '200.00')
        self.assertEqual(p1['mttr'], '8.00')
        self.assertEqual(p1['disponibilidad'], 96.2)

        # Ene-Mar 2026: op=1000, rep=50, fallas=5
        #   MTBF = 1000/5 = 200.00
        #   MTTR = 50/5 = 10.00
        #   Avail = 1000/(1000+50) * 100 = 95.2%
        p2 = data['periods'][1]
        self.assertEqual(p2['nombre'], 'Ene-Mar 2026')
        self.assertEqual(p2['mtbf'], '200.00')
        self.assertEqual(p2['mttr'], '10.00')
        self.assertEqual(p2['disponibilidad'], 95.2)

    # ── Zero Failures ───────────────────────────────────────────────

    def test_zero_failures_returns_null_mtbf_mttr_and_full_availability(self):
        """When fallas=0, MTBF and MTTR are null, Availability is 100.0%."""
        PeriodoMantenimiento.objects.create(
            nombre='Sin Fallas',
            horas_operacion=Decimal('500.00'),
            horas_reparacion=Decimal('0.00'),
            numero_fallas=0,
        )
        _auth(self.client, self.user)
        response = self.client.get(self._url())
        data = response.json()

        period = data['periods'][0]
        self.assertIsNone(period['mtbf'])
        self.assertIsNone(period['mttr'])
        self.assertEqual(period['disponibilidad'], 100.0)

    # ── Empty Dataset ───────────────────────────────────────────────

    def test_empty_dataset_returns_empty_periods_and_null_globals(self):
        """When no PeriodoMantenimiento records exist, periods=[], global values are null."""
        _auth(self.client, self.user)
        response = self.client.get(self._url())
        data = response.json()

        self.assertEqual(data['periods'], [])
        g = data['global']
        self.assertIsNone(g['mtbf'])
        self.assertIsNone(g['mttr'])
        self.assertEqual(g['disponibilidad'], 100.0)
        self.assertEqual(g['total_horas_operacion'], '0.00')
        self.assertEqual(g['total_horas_reparacion'], '0.00')
        self.assertEqual(g['total_fallas'], 0)
        self.assertEqual(g['periodos_count'], 0)

    # ── Decimal Precision ───────────────────────────────────────────

    def test_decimal_precision_rounding(self):
        """MTBF/MTTR have 2 decimal places, disponibilidad has 1 decimal."""
        PeriodoMantenimiento.objects.create(
            nombre='Precision Test',
            horas_operacion=Decimal('2000.55'),
            horas_reparacion=Decimal('100.00'),
            numero_fallas=10,
        )
        _auth(self.client, self.user)
        response = self.client.get(self._url())
        data = response.json()

        period = data['periods'][0]
        # MTBF = 2000.55 / 10 = 200.055 → rounded to 200.06
        self.assertEqual(period['mtbf'], '200.06')
        # MTTR = 100.00 / 10 = 10.00
        self.assertEqual(period['mttr'], '10.00')
        # Avail = 2000.55 / (2000.55 + 100.00) * 100 = 95.2... → 95.2
        self.assertEqual(period['disponibilidad'], 95.2)

    # ── Response Schema ─────────────────────────────────────────────

    def test_global_aggregates_multiple_periods(self):
        """Global aggregates use sum/sum formula across all periods."""
        PeriodoMantenimiento.objects.create(
            nombre='P1',
            horas_operacion=Decimal('1000.00'),
            horas_reparacion=Decimal('50.00'),
            numero_fallas=5,
        )
        PeriodoMantenimiento.objects.create(
            nombre='P2',
            horas_operacion=Decimal('2000.00'),
            horas_reparacion=Decimal('100.00'),
            numero_fallas=10,
        )
        _auth(self.client, self.user)
        response = self.client.get(self._url())
        data = response.json()

        g = data['global']
        # Global MTBF = (1000+2000) / (5+10) = 3000/15 = 200.00
        self.assertEqual(g['mtbf'], '200.00')
        # Global MTTR = (50+100) / (5+10) = 150/15 = 10.00
        self.assertEqual(g['mttr'], '10.00')
        # Global Avail = (1000+2000) / (1000+2000+50+100) * 100 = 3000/3150 * 100 = 95.2
        self.assertEqual(g['disponibilidad'], 95.2)
        self.assertEqual(g['total_horas_operacion'], '3000.00')
        self.assertEqual(g['total_horas_reparacion'], '150.00')
        self.assertEqual(g['total_fallas'], 15)
        self.assertEqual(g['periodos_count'], 2)

    def test_auth_required(self):
        """Unauthenticated requests receive 401."""
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
