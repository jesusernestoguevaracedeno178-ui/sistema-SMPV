"""Tests for /api/notificaciones/ — list unread, unread_count, PATCH dismiss, 404/409/401."""

from datetime import datetime, timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Notificacion, Vehiculo


class NotificacionAPITest(APITestCase):
    """Integration tests for NotificacionViewSet — list, dismiss, auth, errors."""

    LIST_URL = "/api/notificaciones/"
    DETAIL_URL = "/api/notificaciones/{pk}/"

    @classmethod
    def setUpTestData(cls):
        cls.user_a = Usuario.objects.create_user(
            username="user_a_notif",
            email="usera@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )
        cls.user_b = Usuario.objects.create_user(
            username="user_b_notif",
            email="userb@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )

        # Create 3 unread for user_a, 2 unread for user_b
        for i in range(3):
            Notificacion.objects.create(
                usuario=cls.user_a,
                tipo=Notificacion.Tipo.ALERTA,
                mensaje=f"UserA notification {i}",
                url=f"/dashboard/alertas/{i}",
            )
        for i in range(2):
            Notificacion.objects.create(
                usuario=cls.user_b,
                tipo=Notificacion.Tipo.AVERIA,
                mensaje=f"UserB notification {i}",
                url=f"/dashboard/averias/{i}",
            )

        # Create one read notification for user_a
        Notificacion.objects.create(
            usuario=cls.user_a,
            tipo=Notificacion.Tipo.SISTEMA,
            mensaje="Already read",
            leida=True,
        )

    def _auth(self, user):
        """Force authenticate as the given user."""
        self.client.force_authenticate(user=user)

    # ── R2: List unread ──────────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/notificaciones/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_returns_only_user_unread(self):
        """User A sees only their 3 unread notifications."""
        self._auth(self.user_a)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("results", data)
        self.assertEqual(len(data["results"]), 3)
        for item in data["results"]:
            self.assertFalse(item["leida"])

    def test_list_user_b_returns_2_unread(self):
        """User B sees their 2 unread notifications."""
        self._auth(self.user_b)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        self.assertEqual(len(data["results"]), 2)

    def test_list_empty_when_no_unread(self):
        """User with 0 unread gets empty results."""
        user_c = Usuario.objects.create_user(
            username="user_c_notif",
            email="userc@test.com",
            password="test123",
            rol=Usuario.Rol.OPERADOR,
        )
        self._auth(user_c)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        self.assertEqual(len(data["results"]), 0)
        self.assertEqual(data["unread_count"], 0)

    def test_list_sorted_by_fecha_creacion_desc(self):
        """Results are sorted newest first."""
        self._auth(self.user_a)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        results = data["results"]
        for i in range(len(results) - 1):
            self.assertGreaterEqual(
                results[i]["fecha_creacion"],
                results[i + 1]["fecha_creacion"],
            )

    def test_list_includes_unread_count(self):
        """Response includes unread_count field with correct count."""
        self._auth(self.user_a)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        self.assertIn("unread_count", data)
        self.assertEqual(data["unread_count"], 3)

    # ── R3: Dismiss (PATCH) ──────────────────────────────────────────

    def test_dismiss_own_notification_returns_200(self):
        """PATCH own unread notification sets leida=true."""
        self._auth(self.user_a)
        n = Notificacion.objects.filter(usuario=self.user_a, leida=False).first()
        response = self.client.patch(
            self.DETAIL_URL.format(pk=n.id),
            {"leida": True},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        n.refresh_from_db()
        self.assertTrue(n.leida)

    def test_dismiss_already_read_returns_409(self):
        """PATCH on already-dismissed notification returns 409 Conflict."""
        self._auth(self.user_a)
        n = Notificacion.objects.create(
            usuario=self.user_a,
            tipo=Notificacion.Tipo.SISTEMA,
            mensaje="Already dismissed",
            leida=True,
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=n.id),
            {"leida": True},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_dismiss_other_user_notification_returns_404(self):
        """PATCH on notification owned by different user returns 404."""
        self._auth(self.user_a)
        n = Notificacion.objects.filter(usuario=self.user_b).first()
        response = self.client.patch(
            self.DETAIL_URL.format(pk=n.id),
            {"leida": True},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_dismiss_nonexistent_returns_404(self):
        """PATCH on non-existent notification ID returns 404."""
        self._auth(self.user_a)
        response = self.client.patch(
            self.DETAIL_URL.format(pk=99999),
            {"leida": True},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_dismiss_unauthenticated_returns_401(self):
        """PATCH without auth returns 401."""
        n = Notificacion.objects.filter(usuario=self.user_a, leida=False).first()
        response = self.client.patch(
            self.DETAIL_URL.format(pk=n.id),
            {"leida": True},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
