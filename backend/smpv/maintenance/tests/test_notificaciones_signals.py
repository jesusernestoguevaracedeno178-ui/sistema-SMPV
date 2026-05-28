"""Tests for post-save signal handlers that auto-generate Notificacion."""

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    Averia,
    Notificacion,
    Vehiculo,
)


class NotificacionSignalAlertaTest(TestCase):
    """R4: AlertaPreventiva post-save creates Notificacion for vehiculo.operador."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username="sig_alerta_op",
            email="sig_alerta@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula="SIG-ALT",
            operador=cls.operador,
        )

    def test_alerta_creates_notificacion(self):
        """Creating an AlertaPreventiva generates a Notificacion for the operador."""
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=7),
            detalle="Cambio de aceite programado",
        )
        notifs = Notificacion.objects.filter(usuario=self.operador)
        self.assertEqual(notifs.count(), 1)
        notif = notifs.first()
        self.assertEqual(notif.tipo, Notificacion.Tipo.ALERTA)
        self.assertIn("Cambio de aceite", notif.mensaje)
        self.assertEqual(notif.url, '/flota/alertas')

    def test_alerta_notificacion_tipo_mensaje(self):
        """Notification has correct tipo-alerta and descriptive mensaje."""
        AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada=timezone.now() + timedelta(days=3),
            detalle="Revisión de frenos",
        )
        notif = Notificacion.objects.filter(usuario=self.operador).first()
        self.assertIsNotNone(notif)
        self.assertEqual(notif.tipo, 'alerta')
        self.assertIn("Revisión de frenos", notif.mensaje)
        self.assertEqual(notif.usuario, self.operador)


class NotificacionSignalAveriaTest(TestCase):
    """R4: Averia post-save creates Notificacion for vehiculo.operador."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username="sig_averia_op",
            email="sig_averia@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula="SIG-AVE",
            operador=cls.operador,
        )

    def test_averia_creates_notificacion(self):
        """Creating an Averia generates a Notificacion for the operador."""
        averia = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.ALTA,
            descripcion="Motor sobrecalentado",
        )
        notifs = Notificacion.objects.filter(usuario=self.operador)
        self.assertEqual(notifs.count(), 1)
        notif = notifs.first()
        self.assertEqual(notif.tipo, Notificacion.Tipo.AVERIA)
        self.assertIn("Motor sobrecalentado", notif.mensaje)
        self.assertEqual(notif.url, '/flota/reportes-averias')

    def test_averia_notificacion_tipo(self):
        """Notification tipo is 'averia' with correct usuario."""
        Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.CRITICA,
            descripcion="Fallo de transmisión",
        )
        notif = Notificacion.objects.filter(usuario=self.operador).first()
        self.assertIsNotNone(notif)
        self.assertEqual(notif.tipo, 'averia')
        self.assertEqual(notif.usuario, self.operador)
