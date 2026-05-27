"""Tests for NotificacionSerializer — read-only fields and structure."""

from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import Notificacion
from smpv.maintenance.serializers import NotificacionSerializer


class NotificacionSerializerTest(TestCase):
    """Verify NotificacionSerializer fields and read-only constraints."""

    @classmethod
    def setUpTestData(cls):
        cls.usuario = Usuario.objects.create_user(
            username="ser_user",
            email="ser@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )
        cls.notificacion = Notificacion.objects.create(
            usuario=cls.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="Test serializer notification",
            url="/dashboard/alertas/1",
        )

    def test_serializer_includes_all_expected_fields(self):
        """Serializer output must include id, usuario, tipo, mensaje, url, leida, fecha_creacion."""
        serializer = NotificacionSerializer(instance=self.notificacion)
        data = serializer.data
        expected_fields = {"id", "usuario", "tipo", "mensaje", "url", "leida", "fecha_creacion"}
        self.assertEqual(set(data.keys()), expected_fields)

    def test_fecha_creacion_is_read_only(self):
        """fecha_creacion must be read_only (cannot be set via serializer)."""
        serializer = NotificacionSerializer(instance=self.notificacion, data={"fecha_creacion": "2025-01-01T00:00:00Z"}, partial=True)
        self.assertTrue(serializer.is_valid())
        # fecha_creacion should be ignored from validated_data
        self.assertNotIn("fecha_creacion", serializer.validated_data)

    def test_id_is_read_only(self):
        """id must be read_only."""
        serializer = NotificacionSerializer(instance=self.notificacion, data={"id": 999}, partial=True)
        self.assertTrue(serializer.is_valid())
        self.assertNotIn("id", serializer.validated_data)

    def test_serializer_data_has_correct_values(self):
        """Serialized data matches the model instance values."""
        serializer = NotificacionSerializer(instance=self.notificacion)
        data = serializer.data
        self.assertEqual(data["tipo"], Notificacion.Tipo.ALERTA)
        self.assertEqual(data["mensaje"], "Test serializer notification")
        self.assertEqual(data["url"], "/dashboard/alertas/1")
        self.assertFalse(data["leida"])
        self.assertEqual(data["usuario"], self.usuario.pk)
