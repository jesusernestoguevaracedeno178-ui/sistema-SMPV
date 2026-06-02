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
        self.client.force_authenticate(user=self.user)

    def test_no_records_returns_empty_stretch(self):
        """No records => current_stretch_liters=0, accumulated_total=0."""
        vehiculo = Vehiculo.objects.create(
            matricula='CONS06', operador=self.user,
        )
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{vehiculo.id}/consumo/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['current_stretch_liters'], 0)
        self.assertEqual(response.data['accumulated_total'], 0)
        self.assertEqual(response.data['km_difference'], 0)
