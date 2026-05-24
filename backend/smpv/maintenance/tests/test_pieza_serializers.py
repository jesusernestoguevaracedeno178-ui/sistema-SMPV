"""Tests for Pieza serializers — stock validation, required fields, permission matrix."""

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Pieza


class PiezaCreateSerializerTest(APITestCase):
    """RED: Spec requires serializer to reject negative stock and enforce required fields."""

    @classmethod
    def setUpTestData(cls):
        cls.economico = Usuario.objects.create_user(
            username="eco_ser",
            email="eco_ser@test.com",
            password="test123",
            rol=Usuario.Rol.ECONOMICO,
        )

    def test_negative_stock_rejected(self):
        """POST with cantidad_disponible=-5 returns 400."""
        self.client.force_authenticate(user=self.economico)
        payload = {
            "codigo": "NEG-001",
            "descripcion": "Stock negativo",
            "cantidad_disponible": -5,
            "economico": self.economico.id,
        }
        response = self.client.post("/api/piezas/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("cantidad_disponible", str(response.data))

    def test_zero_stock_accepted(self):
        """POST with cantidad_disponible=0 is valid."""
        self.client.force_authenticate(user=self.economico)
        payload = {
            "codigo": "ZERO-001",
            "descripcion": "Stock cero",
            "cantidad_disponible": 0,
            "economico": self.economico.id,
        }
        response = self.client.post("/api/piezas/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_missing_codigo_rejected(self):
        """POST without codigo returns 400."""
        self.client.force_authenticate(user=self.economico)
        payload = {
            "descripcion": "Sin codigo",
            "cantidad_disponible": 10,
            "economico": self.economico.id,
        }
        response = self.client.post("/api/piezas/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_missing_economico_rejected(self):
        """POST without economico returns 400."""
        self.client.force_authenticate(user=self.economico)
        payload = {
            "codigo": "NOECO-001",
            "descripcion": "Sin economico",
            "cantidad_disponible": 5,
        }
        response = self.client.post("/api/piezas/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_valid_pieza_created(self):
        """POST with valid data returns 201 with pieza data."""
        self.client.force_authenticate(user=self.economico)
        payload = {
            "codigo": "VALID-001",
            "descripcion": "Pieza valida",
            "cantidad_disponible": 15,
            "economico": self.economico.id,
        }
        response = self.client.post("/api/piezas/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data["codigo"], "VALID-001")
        self.assertEqual(data["cantidad_disponible"], 15)
        self.assertIn("id", data)

    def test_update_negative_stock_rejected(self):
        """PATCH with cantidad_disponible=-1 returns 400."""
        self.client.force_authenticate(user=self.economico)
        pieza = Pieza.objects.create(
            codigo="UP-NEG",
            economico=self.economico,
            cantidad_disponible=5,
        )
        response = self.client.patch(
            f"/api/piezas/{pieza.id}/",
            {"cantidad_disponible": -1},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_partial_fields(self):
        """PATCH with partial data only updates given fields."""
        self.client.force_authenticate(user=self.economico)
        pieza = Pieza.objects.create(
            codigo="UP-PART",
            descripcion="Original desc",
            economico=self.economico,
            cantidad_disponible=3,
        )
        response = self.client.patch(
            f"/api/piezas/{pieza.id}/",
            {"descripcion": "Updated desc"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["descripcion"], "Updated desc")
        self.assertEqual(data["codigo"], "UP-PART")
        self.assertEqual(data["cantidad_disponible"], 3)
