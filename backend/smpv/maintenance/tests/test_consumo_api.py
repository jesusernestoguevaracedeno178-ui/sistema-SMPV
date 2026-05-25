"""API tests for GET /api/vehiculos/{id}/consumo/."""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo


class ConsumoAPITest(APITestCase):
    """Test GET /api/vehiculos/{id}/consumo/."""

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username='consumo_user', email='consumo@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )

    def _auth(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    def _create_vehicle(self, matricula, umbral_consumo=None):
        return Vehiculo.objects.create(
            matricula=matricula, operador=self.user,
            umbral_consumo=umbral_consumo,
        )

    def test_within_threshold(self):
        """accumulated_total < umbral_consumo, threshold_exceeded=false."""
        vehiculo = self._create_vehicle('CONS01', umbral_consumo=100.0)
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 22),
            km_lectura=1000, litros_combustible=40.0,
            created_by=self.user,
        )
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 23),
            km_lectura=1100, litros_combustible=35.0,
            created_by=self.user,
        )
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 24),
            km_lectura=1200, litros_combustible=20.0,
            created_by=self.user,
        )
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['accumulated_total'], 95.0)
        self.assertFalse(response.data['threshold_exceeded'])

    def test_threshold_exceeded(self):
        """accumulated_total > umbral_consumo, threshold_exceeded=true."""
        vehiculo = self._create_vehicle('CONS02', umbral_consumo=80.0)
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 22),
            km_lectura=1000, litros_combustible=50.0,
            created_by=self.user,
        )
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 23),
            km_lectura=1050, litros_combustible=45.0,
            created_by=self.user,
        )
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['accumulated_total'], 95.0)
        self.assertTrue(response.data['threshold_exceeded'])

    def test_null_threshold_never_exceeded(self):
        """umbral_consumo=null => threshold_exceeded=false always."""
        vehiculo = self._create_vehicle('CONS03')
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 22),
            km_lectura=1000, litros_combustible=100.0,
            created_by=self.user,
        )
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 23),
            km_lectura=1100, litros_combustible=100.0,
            created_by=self.user,
        )
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['accumulated_total'], 200.0)
        self.assertFalse(response.data['threshold_exceeded'])

    def test_stretch_reset_on_km_drop(self):
        """km drop resets current_stretch, accumulated_total is all-time."""
        vehiculo = self._create_vehicle('CONS04', umbral_consumo=200.0)
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 22),
            km_lectura=1000, litros_combustible=40.0,
            created_by=self.user,
        )
        RegistroDiario.objects.create(
            vehiculo=vehiculo, fecha=date(2026, 5, 23),
            km_lectura=800, litros_combustible=35.0,
            created_by=self.user,
        )
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # current_stretch resets after km drop
        self.assertEqual(response.data['current_stretch_liters'], 35.0)
        # accumulated_total includes both records
        self.assertEqual(response.data['accumulated_total'], 75.0)

    def test_consumo_response_shape(self):
        """Response has the expected fields."""
        vehiculo = self._create_vehicle('CONS05', umbral_consumo=100.0)
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        expected = {
            'current_stretch_liters', 'km_difference',
            'liters_per_km', 'accumulated_total', 'threshold_exceeded',
        }
        self.assertEqual(set(response.data.keys()), expected)

    def test_no_records_returns_empty_stretch(self):
        """No records => current_stretch_liters=0, accumulated_total=0."""
        vehiculo = self._create_vehicle('CONS06', umbral_consumo=100.0)
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['current_stretch_liters'], 0)
        self.assertEqual(response.data['accumulated_total'], 0)
        self.assertEqual(response.data['km_difference'], 0)
        self.assertFalse(response.data['threshold_exceeded'])
