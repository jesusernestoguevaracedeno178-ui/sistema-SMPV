"""Tests for SolicitudExtraccion post-save signal — notifica a DIRECTORS."""

from datetime import date

from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    InformeMantenimiento,
    Notificacion,
    Pieza,
    SolicitudExtraccion,
    SolicitudExtraccionPieza,
    Vehiculo,
)


class NotificacionSolicitudSignalTest(TestCase):
    """R4: SolicitudExtraccion post-save creates Notificacion for each DIRECTOR."""

    @classmethod
    def setUpTestData(cls):
        cls.director1 = Usuario.objects.create_user(
            username="sig_sol_dir1", email="sig_sol_dir1@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.director2 = Usuario.objects.create_user(
            username="sig_sol_dir2", email="sig_sol_dir2@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="sig_sol_tec", email="sig_sol_tec@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="sig_sol_op", email="sig_sol_op@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="SIG-SOL", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )
        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para signal test",
        )
        cls.informe = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            observaciones="Informe con solicitud",
            fecha_mantenimiento=date(2026, 6, 15),
        )
        cls.pieza = Pieza.objects.create(
            codigo="PZ-SIG-001", descripcion="Filtro de aceite",
            cantidad_disponible=10, economico=cls.tecnico,
        )

    def test_creates_notificacion_for_each_director(self):
        """Creating a SolicitudExtraccion generates Notificacion for each DIRECTOR."""
        solicitud = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        SolicitudExtraccionPieza.objects.create(
            solicitud_extraccion=solicitud,
            pieza=self.pieza, cantidad_solicitada=3,
        )

        notifs = Notificacion.objects.filter(
            tipo=Notificacion.Tipo.SOLICITUD,
        )
        self.assertEqual(notifs.count(), 2)

        director_ids = {self.director1.id, self.director2.id}
        notif_usuario_ids = set(notifs.values_list("usuario_id", flat=True))
        self.assertEqual(notif_usuario_ids, director_ids)

    def test_notificacion_has_correct_tipo_and_url(self):
        """Notification has tipo='solicitud' and url='/solicitudes'."""
        SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        notif = Notificacion.objects.filter(
            tipo=Notificacion.Tipo.SOLICITUD,
        ).first()
        self.assertIsNotNone(notif)
        self.assertEqual(notif.tipo, Notificacion.Tipo.SOLICITUD)
        self.assertEqual(notif.url, "/solicitudes")
        self.assertIn("solicitud de extracción", notif.mensaje.lower())

    def test_no_notificacion_on_update(self):
        """Updating an existing solicitud does NOT create new notifications."""
        solicitud = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        # Clear notifications from creation
        Notificacion.objects.all().delete()

        # Update estado (simulates approval flow)
        solicitud.estado = SolicitudExtraccion.Estado.APROBADA
        solicitud.save(update_fields=["estado"])

        notifs = Notificacion.objects.filter(
            tipo=Notificacion.Tipo.SOLICITUD,
        )
        self.assertEqual(notifs.count(), 0)

    def test_no_notificacion_for_non_directors(self):
        """Non-DIRECTOR users do NOT receive solicitud notifications."""
        SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        non_director_notifs = Notificacion.objects.filter(
            tipo=Notificacion.Tipo.SOLICITUD,
        ).exclude(
            usuario_id__in=[self.director1.id, self.director2.id],
        )
        self.assertEqual(non_director_notifs.count(), 0)
