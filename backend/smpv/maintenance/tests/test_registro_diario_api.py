"""API tests for POST/GET /api/vehiculos/{id}/registros/."""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import RegistroDiario, Vehiculo


class RegistrosAPICreateTest(APITestCase):
    """Test POST /api/vehiculos/{id}/registros/."""

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username='reg_create', email='reg_create@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='REGAPI01', operador=cls.user,
        )

    def _auth(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    def test_create_first_record_returns_201(self):
        """Happy path: first record created, returns 201."""
        self._auth()
        data = {
            'fecha': '2026-05-24',
            'km_lectura': 15000,
            'litros_combustible': 45.5,
        }
        response = self.client.post(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
            data, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['km_lectura'], 15000)
        self.assertEqual(response.data['litros_combustible'], 45.5)
        self.assertEqual(response.data['vehiculo'], self.vehiculo.id)
        self.assertIn('created_by', response.data)

    def test_create_duplicate_date_returns_400(self):
        """Duplicate date for same vehicle returns 400."""
        self._auth()
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.user,
        )
        data = {
            'fecha': '2026-05-24',
            'km_lectura': 16000,
            'litros_combustible': 30.0,
        }
        response = self.client.post(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
            data, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_decreasing_km_returns_400(self):
        """km_lectura lower than last record returns 400."""
        self._auth()
        RegistroDiario.objects.create(
            vehiculo=self.vehiculo, fecha='2026-05-24',
            km_lectura=15000, litros_combustible=40.0,
            created_by=self.user,
        )
        data = {
            'fecha': '2026-05-25',
            'km_lectura': 14000,  # Less than 15000
            'litros_combustible': 30.0,
        }
        response = self.client.post(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
            data, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_zero_litros_returns_400(self):
        """litros_combustible=0 returns 400."""
        self._auth()
        data = {
            'fecha': '2026-05-24',
            'km_lectura': 15000,
            'litros_combustible': 0,
        }
        response = self.client.post(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
            data, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_unauthenticated_returns_401(self):
        """POST without auth returns 401."""
        data = {
            'fecha': '2026-05-24',
            'km_lectura': 15000,
            'litros_combustible': 45.5,
        }
        response = self.client.post(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
            data, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class RegistrosAPIListTest(APITestCase):
    """Test GET /api/vehiculos/{id}/registros/."""

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username='reg_list', email='reg_list@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='REGAPI02', operador=cls.user,
        )
        # Create 25 records for pagination test
        for i in range(25):
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo,
                fecha=date(2026, 5, 24) - __import__('datetime').timedelta(days=i),
                km_lectura=10000 + i * 100,
                litros_combustible=30.0 + i * 0.5,
                created_by=cls.user,
            )

    def _auth(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    def test_list_paginated_sorted_desc(self):
        """GET returns paginated records sorted by fecha DESC."""
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('count', data)
        self.assertIn('results', data)
        self.assertIn('next', data)
        self.assertIn('previous', data)
        self.assertEqual(data['count'], 25)
        # Verify sorting
        results = data['results']
        self.assertGreater(len(results), 0)
        dates = [r['fecha'] for r in results]
        self.assertEqual(dates, sorted(dates, reverse=True))

    def test_list_pagination_page_size(self):
        """Default page size is 20."""
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
        )
        data = response.json()
        self.assertEqual(len(data['results']), 20)

    def test_list_returns_expected_fields(self):
        """Each record includes the expected fields."""
        self._auth()
        response = self.client.get(
            f'/api/vehiculos/{self.vehiculo.id}/registros/',
        )
        data = response.json()
        expected = {
            'id', 'vehiculo', 'fecha', 'km_lectura',
            'litros_combustible', 'created_by', 'created_by_name',
            'created_at',
        }
        for r in data['results']:
            self.assertEqual(set(r.keys()), expected)
