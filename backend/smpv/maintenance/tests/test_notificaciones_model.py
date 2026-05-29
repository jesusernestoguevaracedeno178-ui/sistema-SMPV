"""Tests for the Notificacion model — fields, defaults, tipo choices."""

from django.core.exceptions import ValidationError
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import Notificacion


class NotificacionModelTest(TestCase):
    """Spec R1: Notificacion model fields, defaults, and constraints."""

    @classmethod
    def setUpTestData(cls):
        cls.usuario = Usuario.objects.create_user(
            username="notif_user",
            email="notif@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )

    def test_default_leida_is_false(self):
        """A new Notificacion must have leida=False by default."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="Test notification",
        )
        self.assertFalse(n.leida)

    def test_tipo_alerta_is_valid(self):
        """tipo='alerta' is stored and retrievable."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="Alerta notification",
        )
        self.assertEqual(n.tipo, Notificacion.Tipo.ALERTA)

    def test_tipo_averia_is_valid(self):
        """tipo='averia' is stored and retrievable."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.AVERIA,
            mensaje="Averia notification",
        )
        self.assertEqual(n.tipo, Notificacion.Tipo.AVERIA)

    def test_tipo_informe_is_valid(self):
        """tipo='informe' is stored and retrievable."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.INFORME,
            mensaje="Informe notification",
        )
        self.assertEqual(n.tipo, Notificacion.Tipo.INFORME)

    def test_tipo_sistema_is_valid(self):
        """tipo='sistema' is stored and retrievable."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.SISTEMA,
            mensaje="Sistema notification",
        )
        self.assertEqual(n.tipo, Notificacion.Tipo.SISTEMA)

    def test_tipo_solicitud_is_valid(self):
        """tipo='solicitud' is stored and retrievable."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.SOLICITUD,
            mensaje="Solicitud notification",
        )
        self.assertEqual(n.tipo, Notificacion.Tipo.SOLICITUD)

    def test_invalid_tipo_raises_validation_error(self):
        """Setting tipo to an invalid value must raise ValidationError."""
        n = Notificacion(
            usuario=self.usuario,
            tipo="invalid_choice",
            mensaje="Bad tipo",
        )
        with self.assertRaises(ValidationError):
            n.full_clean()

    def test_mensaje_is_required(self):
        """Notificacion requires a non-blank mensaje."""
        n = Notificacion(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="",
        )
        with self.assertRaises(ValidationError):
            n.full_clean()

    def test_usuario_is_required(self):
        """Notificacion requires a usuario."""
        n = Notificacion(
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="No user",
        )
        with self.assertRaises(ValidationError):
            n.full_clean()

    def test_fecha_creacion_auto_set(self):
        """fecha_creacion is auto-set on creation."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="Auto timestamp",
        )
        self.assertIsNotNone(n.fecha_creacion)

    def test_url_can_be_blank(self):
        """url field is optional (blank=True)."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="No url",
        )
        self.assertEqual(n.url, "")

    def test_string_representation(self):
        """__str__ returns the mensaje."""
        n = Notificacion.objects.create(
            usuario=self.usuario,
            tipo=Notificacion.Tipo.ALERTA,
            mensaje="Test message",
        )
        self.assertIn("Test message", str(n))
