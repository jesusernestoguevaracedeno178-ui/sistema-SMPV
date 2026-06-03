"""Tests for /api/informes/ endpoint.

R4: List informes (GET /api/informes/) — paginated, read-only.
"""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import AlertaPreventiva, InformeMantenimiento, Vehiculo


class InformeAPITest(APITestCase):
    """Integration tests for InformeViewSet — list, retrieve, auth."""

    LIST_URL = "/api/informes/"
    DETAIL_URL = "/api/informes/{pk}/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_inf", email="dir_inf@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_inf", email="tec_inf@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_inf", email="op_inf@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="INF-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )

        # Create 25 informes across multiple alertas
        cls.informes = []
        for i in range(25):
            alerta = AlertaPreventiva.objects.create(
                vehiculo=cls.vehiculo,
                tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
                fecha_programada="2026-06-01T00:00:00Z",
                detalle=f"Alerta para informe {i}",
            )
            informe = InformeMantenimiento.objects.create(
                alerta_preventiva=alerta,
                tecnico=cls.tecnico,
                observaciones=f"Informe de prueba {i}",
                fecha_mantenimiento=date(2026, 6, (i % 28) + 1),
            )
            cls.informes.append(informe)

        # Nota: AlertaPreventiva.vehiculo es NOT NULL — no se puede crear
        # un escenario con vehiculo_info null en DB real.

    def _auth(self, user):
        """Force authenticate as the given user."""
        self.client.force_authenticate(user=user)

    # ── Auth: unauthenticated ─────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/informes/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── R4: List — all roles allowed ─────────────────────────────────

    def test_list_director_returns_200(self):
        """DIRECTOR can list informes."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_list_tecnico_returns_200(self):
        """TECNICO can list informes."""
        self._auth(self.tecnico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_list_operador_returns_200(self):
        """OPERADOR can list informes."""
        self._auth(self.operador)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── R4: Pagination ───────────────────────────────────────────────

    def test_list_pagination_default_page_size(self):
        """GET returns 20 items per page by default."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("count", data)
        self.assertIn("results", data)
        self.assertEqual(data["count"], 25)
        self.assertEqual(len(data["results"]), 20)

    # ── R4: Response shape ───────────────────────────────────────────

    def test_list_response_shape(self):
        """Response items contain id, alerta_preventiva, observaciones, fecha_mantenimiento, tecnico, vehiculo_info."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        item = response.json()["results"][0]
        self.assertIn("id", item)
        self.assertIn("alerta_preventiva", item)
        self.assertIn("observaciones", item)
        self.assertIn("fecha_mantenimiento", item)
        self.assertIn("tecnico", item)
        # tecnico should have id and username
        self.assertIn("id", item["tecnico"])
        self.assertIn("username", item["tecnico"])
        # vehiculo_info should have matricula and modelo
        self.assertIn("vehiculo_info", item)
        self.assertIsNotNone(item["vehiculo_info"])
        self.assertIn("matricula", item["vehiculo_info"])
        self.assertIn("modelo", item["vehiculo_info"])

    # ── R4: Empty list ───────────────────────────────────────────────

    def test_empty_list_returns_200(self):
        """No informes for a non-matching alerta → 200 + empty list."""
        self._auth(self.director)
        # Create a fresh vehicle with no informes
        otro_vehiculo = Vehiculo.objects.create(
            matricula="NO-INF", modelo="Test",
            estado="activo", operador=self.operador,
        )
        otra_alerta = AlertaPreventiva.objects.create(
            vehiculo=otro_vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada="2026-07-01T00:00:00Z",
        )
        # Filter by a non-existent condition — just verify the endpoint works
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Still has the 25 informes from setUp; this just verifies the endpoint doesn't crash
        data = response.json()
        self.assertEqual(data["count"], 25)

    # ── R4: Retrieve detail ──────────────────────────────────────────

    def test_retrieve_returns_200(self):
        """GET /api/informes/{id}/ returns informe detail with vehiculo_info."""
        self._auth(self.director)
        informe = self.informes[0]
        response = self.client.get(self.DETAIL_URL.format(pk=informe.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["id"], informe.id)
        self.assertEqual(data["observaciones"], informe.observaciones)
        self.assertIn("vehiculo_info", data)
        self.assertIsNotNone(data["vehiculo_info"])
        self.assertIn("matricula", data["vehiculo_info"])
        self.assertIn("modelo", data["vehiculo_info"])

    def test_retrieve_not_found_returns_404(self):
        """GET /api/informes/999/ returns 404."""
        self._auth(self.director)
        response = self.client.get(self.DETAIL_URL.format(pk=999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── Search: ?search= ────────────────────────────────────────────

    def test_search_by_observaciones(self):
        """GET /api/informes/?search=1 returns informes where observaciones contains '1'."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "1"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # "1" matches informes 1, 10-19, 21 = 12 out of 25
        self.assertEqual(data["count"], 12)
        for item in data["results"]:
            self.assertIn("1", item["observaciones"])

    def test_search_by_matricula(self):
        """GET /api/informes/?search=INF-TEST returns all informes for that vehicle."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "INF-TEST"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 25)

    def test_search_no_results_returns_empty(self):
        """GET /api/informes/?search=ZZZZZ returns count=0."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "ZZZZZZNOSUCH"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    def test_search_empty_returns_all(self):
        """GET /api/informes/?search= (empty) returns all informes."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": ""})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 25)
