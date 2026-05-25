"""API tests for DELETE on registros, consumo-mensual, and limites CRUD."""

from datetime import date, timedelta

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    LimiteVehiculo,
    RegistroDiario,
    Vehiculo,
)


# ─── DELETE helpers ──────────────────────────────────────────────────

def _auth(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    refresh = RefreshToken.for_user(user)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")


# ─── DELETE: own same-day → 204; older/other → 403 ──────────────────

class RegistroDiarioDeleteTest(APITestCase):
    """Test DELETE /api/vehiculos/{id}/registros/{registro_id}/ (spec R4)."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='del_op', email='del_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.operador2 = Usuario.objects.create_user(
            username='del_op2', email='del_op2@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.director = Usuario.objects.create_user(
            username='del_dir', email='del_dir@test.com',
            password='test123', rol=Usuario.Rol.DIRECTOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='DEL001', operador=cls.operador,
        )

    def setUp(self):
        """Clean slate per test — create a fresh today entry."""
        RegistroDiario.objects.all().delete()
        self.today_entry = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today(),
            km_lectura=15000, litros_combustible=45.5,
            created_by=self.operador,
        )

    def _delete_url(self, registro_id=None):
        rid = registro_id or self.today_entry.id
        return f'/api/vehiculos/{self.vehiculo.id}/registros/{rid}/'

    def test_delete_own_today_entry_returns_204(self):
        """Own entry with fecha=today → 204 No Content."""
        _auth(self.client, self.operador)
        response = self.client.delete(self._delete_url())
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            RegistroDiario.objects.filter(pk=self.today_entry.pk).exists(),
        )

    def test_delete_older_entry_as_owner_returns_403(self):
        """Own entry with older fecha → 403 Forbidden (non-DIRECTOR)."""
        _auth(self.client, self.operador)
        old_entry = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() - timedelta(days=10),
            km_lectura=14000, litros_combustible=30.0,
            created_by=self.operador,
        )
        response = self.client.delete(self._delete_url(old_entry.id))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(
            RegistroDiario.objects.filter(pk=old_entry.pk).exists(),
        )

    def test_delete_other_user_today_entry_returns_403(self):
        """Other user's entry (even today) → 403 Forbidden (non-DIRECTOR)."""
        _auth(self.client, self.operador2)
        response = self.client.delete(self._delete_url())
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(
            RegistroDiario.objects.filter(pk=self.today_entry.pk).exists(),
        )

    def test_delete_any_entry_as_director_returns_204(self):
        """DIRECTOR can delete any entry regardless of owner or date."""
        _auth(self.client, self.director)
        old_entry = RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date.today() - timedelta(days=30),
            km_lectura=10000, litros_combustible=50.0,
            created_by=self.operador,
        )
        response = self.client.delete(self._delete_url(old_entry.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            RegistroDiario.objects.filter(pk=old_entry.pk).exists(),
        )

    def test_delete_unauthenticated_returns_401(self):
        """DELETE without auth → 401."""
        response = self.client.delete(self._delete_url())
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_delete_nonexistent_entry_returns_404(self):
        """DELETE on non-existent registro → 404."""
        _auth(self.client, self.director)
        response = self.client.delete(
            f'/api/vehiculos/{self.vehiculo.id}/registros/99999/',
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


# ─── Consumo Mensual ────────────────────────────────────────────────

class ConsumoMensualAPITest(APITestCase):
    """Test GET /api/vehiculos/{id}/consumo-mensual/ (spec R3)."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='cm_op', email='cm_op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='CM001', operador=cls.operador,
        )
        cls.limite = LimiteVehiculo.objects.create(
            vehiculo=cls.vehiculo,
            max_combustible_mensual=500.0,
            max_kilometraje_mensual=5000.0,
        )

    def _auth(self):
        _auth(self.client, self.operador)

    def _url(self):
        return f'/api/vehiculos/{self.vehiculo.id}/consumo-mensual/'

    def test_consumo_mensual_shape_no_data(self):
        """Empty month returns zeroes with limit values."""
        self._auth()
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        expected_keys = {
            'year_month', 'combustible_total', 'km_total',
            'limite_combustible', 'limite_km',
            'excede_limite', 'alertas',
        }
        self.assertEqual(set(data.keys()), expected_keys)
        self.assertEqual(data['combustible_total'], 0.0)
        self.assertEqual(data['km_total'], 0)
        self.assertEqual(data['excede_limite'], False)
        self.assertEqual(data['alertas'], [])

    def test_consumo_mensual_aggregation(self):
        """Aggregation sums fuel and computes km delta for current month."""
        self._auth()
        today = date.today()
        # Create 3 entries in current month
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today.replace(day=1),
            km_lectura=1000, litros_combustible=100.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today.replace(day=15),
            km_lectura=3000, litros_combustible=150.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today.replace(day=28),
            km_lectura=4500, litros_combustible=200.0,
            created_by=self.operador,
        )
        response = self.client.get(self._url())
        data = response.json()
        self.assertEqual(data['combustible_total'], 450.0)  # 100+150+200
        self.assertEqual(data['km_total'], 3500)  # 4500-1000
        self.assertEqual(data['limite_combustible'], 500.0)
        self.assertEqual(data['limite_km'], 5000.0)
        self.assertEqual(data['excede_limite'], False)

    def test_consumo_mensual_excede_combustible(self):
        """excede_limite=True when fuel exceeds limit."""
        self._auth()
        today = date.today()
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today.replace(day=1),
            km_lectura=1000, litros_combustible=400.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today.replace(day=15),
            km_lectura=3000, litros_combustible=200.0,  # total 600 > 500
            created_by=self.operador,
        )
        response = self.client.get(self._url())
        data = response.json()
        self.assertEqual(data['combustible_total'], 600.0)
        self.assertTrue(data['excede_limite'])

    def test_consumo_mensual_includes_alertas(self):
        """If AlertaPreventiva exists for this vehicle+month, included."""
        self._auth()
        today = date.today()
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=today,
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
            fecha_programada=today,
        )
        response = self.client.get(self._url())
        data = response.json()
        self.assertEqual(len(data['alertas']), 1)
        self.assertEqual(data['alertas'][0]['id'], alerta.id)
        self.assertEqual(data['alertas'][0]['tipo_alerta'], 'alerta_consumo')

    def test_consumo_mensual_year_month_filter(self):
        """Query params ?year=2026&month=5 filter the aggregation."""
        self._auth()
        # Entries in different months
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date(2026, 1, 15),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.operador,
        )
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha=date(2026, 2, 15),
            km_lectura=2000, litros_combustible=100.0,
            created_by=self.operador,
        )
        response = self.client.get(
            self._url(), {'year': 2026, 'month': 2},
        )
        data = response.json()
        self.assertEqual(data['combustible_total'], 100.0)
        self.assertEqual(data['km_total'], 0)  # only 1 entry in feb
        self.assertEqual(data['year_month'], '2026-02')


# ─── Limites CRUD ───────────────────────────────────────────────────

class LimitesAPITest(APITestCase):
    """Test PUT/PATCH /api/vehiculos/{id}/limites/ (spec limites R1-R4)."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='lim_api_op', email='lim_api@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.director = Usuario.objects.create_user(
            username='lim_api_dir', email='lim_api_dir@test.com',
            password='test123', rol=Usuario.Rol.DIRECTOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='LIMAPI', operador=cls.operador,
        )

    def _auth(self, user=None):
        _auth(self.client, user or self.director)

    def _url(self):
        return f'/api/vehiculos/{self.vehiculo.id}/limites/'

    def test_get_limites_returns_404_if_not_exists(self):
        """GET limites without existing LimiteVehiculo → 404."""
        self._auth()
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_put_creates_limites(self):
        """PUT creates LimiteVehiculo when none exists (R1)."""
        self._auth()
        data = {
            'max_combustible_mensual': 300.0,
            'max_kilometraje_mensual': 4000.0,
        }
        response = self.client.put(self._url(), data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['max_combustible_mensual'], 300.0)
        self.assertEqual(response.data['max_kilometraje_mensual'], 4000.0)

    def test_put_updates_existing_limites(self):
        """PUT updates existing LimiteVehiculo (R3)."""
        self._auth()
        LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
            max_combustible_mensual=500.0,
            max_kilometraje_mensual=5000.0,
        )
        data = {
            'max_combustible_mensual': 250.0,
            'max_kilometraje_mensual': 3000.0,
        }
        response = self.client.put(self._url(), data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['max_combustible_mensual'], 250.0)
        self.assertEqual(response.data['max_kilometraje_mensual'], 3000.0)

    def test_patch_partial_update(self):
        """PATCH updates only provided fields (R3)."""
        self._auth()
        limite = LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
            max_combustible_mensual=500.0,
            max_kilometraje_mensual=5000.0,
        )
        response = self.client.patch(
            self._url(), {'max_combustible_mensual': 100.0}, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['max_combustible_mensual'], 100.0)
        self.assertEqual(response.data['max_kilometraje_mensual'], 5000.0)

    def test_put_negative_value_returns_400(self):
        """Negative limit values → 400 Bad Request (R4)."""
        self._auth()
        data = {
            'max_combustible_mensual': -100.0,
            'max_kilometraje_mensual': 5000.0,
        }
        response = self.client.put(self._url(), data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_put_zero_value_returns_400(self):
        """Zero limit values → 400 Bad Request (R4)."""
        self._auth()
        data = {
            'max_combustible_mensual': 0,
            'max_kilometraje_mensual': 5000.0,
        }
        response = self.client.put(self._url(), data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_limites_requires_edit_permission(self):
        """Non-DIRECTOR non-EDITAR_VEHICULO cannot create/update limites."""
        _auth(self.client, self.operador)
        data = {
            'max_combustible_mensual': 300.0,
            'max_kilometraje_mensual': 4000.0,
        }
        response = self.client.put(self._url(), data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_get_limites_returns_existing(self):
        """GET returns existing LimiteVehiculo data."""
        self._auth()
        LimiteVehiculo.objects.create(
            vehiculo=self.vehiculo,
            max_combustible_mensual=200.0,
            max_kilometraje_mensual=6000.0,
        )
        response = self.client.get(self._url())
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['max_combustible_mensual'], 200.0)
        self.assertEqual(response.data['max_kilometraje_mensual'], 6000.0)
