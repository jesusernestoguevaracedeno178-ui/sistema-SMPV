"""Tests for /api/alertas/ and /api/alertas/{id}/informe/ endpoints.

R1: List alertas (GET /api/alertas/) — paginated, filterable by estado and vehiculo
R2: Detail alerta (GET /api/alertas/{id}/)
R3: Create informe (POST /api/alertas/{id}/informe/) — state transition, role check
"""

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import AlertaPreventiva, Vehiculo


class AlertaAPITest(APITestCase):
    """Integration tests for AlertaViewSet — list, filter, detail, action."""

    LIST_URL = "/api/alertas/"
    DETAIL_URL = "/api/alertas/{pk}/"
    INFORME_URL = "/api/alertas/{pk}/informe/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_alt", email="dir_alt@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_alt", email="tec_alt@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_alt", email="op_alt@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.mecanico = Usuario.objects.create_user(
            username="mec_alt", email="mec_alt@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="ALT-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )
        cls.vehiculo2 = Vehiculo.objects.create(
            matricula="ALT-TEST2", modelo="Test2",
            brand="Test", estado="activo",
            operador=cls.operador,
        )

        # Create 25 alertas for pagination tests
        cls.alertas = []
        for i in range(25):
            a = AlertaPreventiva.objects.create(
                vehiculo=cls.vehiculo if i < 20 else cls.vehiculo2,
                tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
                fecha_programada="2026-06-01T00:00:00Z",
                estado=(
                    AlertaPreventiva.Estado.PENDIENTE if i < 15
                    else AlertaPreventiva.Estado.COMPLETADA
                ),
                detalle=f"Alerta de prueba {i}",
            )
            cls.alertas.append(a)

    def _auth(self, user):
        """Force authenticate as the given user."""
        self.client.force_authenticate(user=user)

    # ── Auth: unauthenticated ─────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/alertas/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── R1: List alertas — all roles allowed ─────────────────────────

    def test_list_director_returns_200(self):
        """DIRECTOR can list alertas."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_list_tecnico_returns_200(self):
        """TECNICO can list alertas."""
        self._auth(self.tecnico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_list_operador_returns_200(self):
        """OPERADOR can list alertas."""
        self._auth(self.operador)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── R1: Pagination ───────────────────────────────────────────────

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

    def test_list_ordered_by_created_desc(self):
        """Results are ordered by created_at descending."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        results = data["results"]
        for i in range(len(results) - 1):
            self.assertGreaterEqual(
                results[i]["fecha_creacion"],
                results[i + 1]["fecha_creacion"],
            )

    # ── R1: Filter by estado ─────────────────────────────────────────

    def test_filter_by_estado_pendiente(self):
        """GET /api/alertas/?estado=pendiente returns only pendiente alerts."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "pendiente"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            self.assertEqual(item["estado"], "pendiente")

    def test_filter_by_estado_completada(self):
        """GET /api/alertas/?estado=completada returns only completada alerts."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "completada"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            self.assertEqual(item["estado"], "completada")

    # ── R1: Filter by vehicle ────────────────────────────────────────

    def test_filter_by_vehiculo(self):
        """GET /api/alertas/?vehiculo__id={id} returns alerts for that vehicle."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"vehiculo__id": self.vehiculo2.id})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            self.assertEqual(item["vehiculo"]["id"], self.vehiculo2.id)

    # ── R1: Empty list ───────────────────────────────────────────────

    def test_empty_list_returns_200(self):
        """No alertas → 200 + empty results (when all are filtered out)."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "cancelada"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    # ── R1: Response shape ───────────────────────────────────────────

    def test_list_response_shape(self):
        """Response items contain expected fields."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        item = response.json()["results"][0]
        self.assertIn("id", item)
        self.assertIn("vehiculo", item)
        self.assertIn("tipo_alerta", item)
        self.assertIn("estado", item)
        self.assertIn("detalle", item)
        self.assertIn("fecha_programada", item)
        self.assertIn("fecha_creacion", item)
        # vehiculo should have id and matricula
        self.assertIn("id", item["vehiculo"])
        self.assertIn("matricula", item["vehiculo"])

    # ── R2: Detail ───────────────────────────────────────────────────

    def test_retrieve_returns_200(self):
        """GET /api/alertas/{id}/ returns alerta detail."""
        self._auth(self.director)
        alerta = self.alertas[0]
        response = self.client.get(self.DETAIL_URL.format(pk=alerta.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["id"], alerta.id)

    def test_retrieve_not_found_returns_404(self):
        """GET /api/alertas/999/ returns 404."""
        self._auth(self.director)
        response = self.client.get(self.DETAIL_URL.format(pk=999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── R3: Create informe — happy path ──────────────────────────────

    def test_crear_informe_tecnico_returns_201(self):
        """TECNICO can create informe for a pendiente alerta → 201 + estado→en_curso."""
        self._auth(self.tecnico)
        # Pick a pendiente alerta
        pendiente = AlertaPreventiva.objects.filter(estado="pendiente").first()
        payload = {
            "observaciones": "Cambio de aceite y filtros",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=pendiente.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data["observaciones"], "Cambio de aceite y filtros")
        self.assertEqual(data["fecha_mantenimiento"], "2026-06-15")
        self.assertIn("alerta_preventiva", data)
        self.assertIn("tecnico", data)
        # Verify the alerta transitioned to en_curso
        pendiente.refresh_from_db()
        self.assertEqual(pendiente.estado, "en_curso")

    def test_crear_informe_director_returns_201(self):
        """DIRECTOR can also create informe for a pendiente alerta."""
        self._auth(self.director)
        pendiente = AlertaPreventiva.objects.filter(estado="pendiente").first()
        payload = {
            "observaciones": "Mantenimiento preventivo",
            "fecha_mantenimiento": "2026-06-20",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=pendiente.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    # ── R3: Create informe — error states ────────────────────────────

    def test_crear_informe_alerta_no_pendiente_returns_400(self):
        """Alerta completada → 400 with error message."""
        self._auth(self.tecnico)
        completada = AlertaPreventiva.objects.filter(estado="completada").first()
        payload = {
            "observaciones": "Intento tardío",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=completada.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("pendiente", response.json().get("detail", "").lower())

    def test_crear_informe_wrong_role_returns_403(self):
        """ECONOMICO (mecanico) cannot create informe → 403."""
        self._auth(self.mecanico)
        pendiente = AlertaPreventiva.objects.filter(estado="pendiente").first()
        payload = {
            "observaciones": "Intento no autorizado",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=pendiente.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_crear_informe_not_found_returns_404(self):
        """Alerta id=999 → 404."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "No debería existir",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=999),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_crear_informe_missing_fecha_returns_400(self):
        """Missing fecha_mantenimiento → 400."""
        self._auth(self.tecnico)
        pendiente = AlertaPreventiva.objects.filter(estado="pendiente").first()
        payload = {"observaciones": "Sin fecha"}
        response = self.client.post(
            self.INFORME_URL.format(pk=pendiente.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_crear_informe_operador_returns_403(self):
        """OPERADOR cannot create informe → 403."""
        self._auth(self.operador)
        pendiente = AlertaPreventiva.objects.filter(estado="pendiente").first()
        payload = {
            "observaciones": "Intento de operador",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=pendiente.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── Search: ?search= ────────────────────────────────────────────

    def test_search_by_matricula(self):
        """GET /api/alertas/?search=ALT-TEST2 returns 5 alertas for vehicle2."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "ALT-TEST2"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 5)
        for item in data["results"]:
            self.assertEqual(item["vehiculo"]["matricula"], "ALT-TEST2")

    def test_search_by_detalle(self):
        """GET /api/alertas/?search=2 returns alertas where detalle contains '2'."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "2"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # "2" matches alertas 2, 12 via detalle; 20-24 via matricula+detalle = 7 out of 25
        self.assertEqual(data["count"], 7)

    def test_search_no_results_returns_empty(self):
        """GET /api/alertas/?search=ZZZZZ returns count=0."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "ZZZZZZNOSUCH"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    def test_search_empty_returns_all(self):
        """GET /api/alertas/?search= (empty) returns all alertas."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": ""})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 25)


class AlertaEnCursoCreateInformeTest(APITestCase):
    """Test: creating informe on an existing en_curso alerta should fail."""

    @classmethod
    def setUpTestData(cls):
        cls.tecnico = Usuario.objects.create_user(
            username="tec_ec", email="tec_ec@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        operador = Usuario.objects.create_user(
            username="op_ec", email="op_ec@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        vehiculo = Vehiculo.objects.create(
            matricula="EC-TEST", modelo="Test",
            estado="activo", operador=operador,
        )
        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada="2026-06-01T00:00:00Z",
            estado=AlertaPreventiva.Estado.EN_CURSO,
        )

    def test_crear_informe_en_curso_returns_400(self):
        """Alerta en_curso → 400 (only pendiente allowed)."""
        self.client.force_authenticate(user=self.tecnico)
        payload = {
            "observaciones": "Intento en alerta en curso",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            f"/api/alertas/{self.alerta.id}/informe/",
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
