"""Tests for the /api/averias/ endpoint — permissions, CRUD, filters, pagination."""

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Averia, Vehiculo


class AveriaAPITest(APITestCase):
    """Integration tests for AveriaViewSet — tests 4 roles × 4 methods, CRUD, pagination."""

    LIST_URL = "/api/averias/"
    DETAIL_URL = "/api/averias/{pk}/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_ave", email="dir_ave@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_ave", email="tec_ave@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_ave", email="op_ave@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.economico = Usuario.objects.create_user(
            username="eco_ave", email="eco_ave@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        # Create a vehicle for FK references
        cls.vehiculo = Vehiculo.objects.create(
            matricula="AVE-TEST",
            modelo="Test",
            brand="Test",
            estado="activo",
            operador=cls.operador,
        )

        # Create 25 averias for pagination tests
        cls.averias = []
        for i in range(25):
            a = Averia.objects.create(
                vehiculo=cls.vehiculo,
                nivel_urgencia="baja",
                descripcion=f"Avería de prueba {i}",
            )
            cls.averias.append(a)

    def _auth(self, user):
        """Force authenticate as the given user."""
        self.client.force_authenticate(user=user)

    # ── Auth: unauthenticated ────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/averias/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_put_returns_401(self):
        """PUT /api/averias/:id/ without auth returns 401."""
        averia = self.averias[0]
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "baja",
            "descripcion": "Sin auth",
            "estado": "reportada",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_delete_returns_401(self):
        """DELETE /api/averias/:id/ without auth returns 401."""
        averia = self.averias[0]
        response = self.client.delete(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── GET: all roles allowed ──────────────────────────────────────

    def test_get_director_returns_200(self):
        """DIRECTOR can list averias."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_tecnico_returns_200(self):
        """TECNICO can list averias."""
        self._auth(self.tecnico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_operador_returns_200(self):
        """OPERADOR can list averias."""
        self._auth(self.operador)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_economico_returns_200(self):
        """ECONOMICO can list averias."""
        self._auth(self.economico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── GET pagination ──────────────────────────────────────────────

    def test_pagination_default_page_size(self):
        """GET returns 20 items per page by default."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("count", data)
        self.assertIn("results", data)
        self.assertEqual(data["count"], 25)
        self.assertEqual(len(data["results"]), 20)

    # ── GET retrieve ────────────────────────────────────────────────

    def test_retrieve_returns_detail(self):
        """GET /api/averias/:id/ returns averia detail."""
        self._auth(self.director)
        averia = self.averias[0]
        response = self.client.get(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["id"], averia.id)
        self.assertIn("vehiculo_matricula", data)
        self.assertIn("nivel_urgencia_display", data)
        self.assertIn("estado_display", data)

    # ── POST: OPERADOR, TECNICO, DIRECTOR allowed ───────────────────

    def test_post_director_returns_201(self):
        """DIRECTOR can create an averia."""
        self._auth(self.director)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "alta",
            "descripcion": "Avería creada por director",
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.json()["descripcion"], "Avería creada por director")

    def test_post_tecnico_returns_201(self):
        """TECNICO can create an averia."""
        self._auth(self.tecnico)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "media",
            "descripcion": "Avería creada por técnico",
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_post_operador_returns_201(self):
        """OPERADOR can create an averia."""
        self._auth(self.operador)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "baja",
            "descripcion": "Avería creada por operador",
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_post_economico_returns_403(self):
        """ECONOMICO cannot create an averia."""
        self._auth(self.economico)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "baja",
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── PATCH: only TECNICO and DIRECTOR ────────────────────────────

    def test_patch_director_cambia_estado(self):
        """DIRECTOR can change estado of an averia."""
        self._auth(self.director)
        averia = self.averias[0]
        response = self.client.patch(
            self.DETAIL_URL.format(pk=averia.id),
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["estado"], "en_proceso")

    def test_patch_tecnico_cambia_estado(self):
        """TECNICO can change estado of an averia."""
        self._auth(self.tecnico)
        averia = self.averias[1]
        response = self.client.patch(
            self.DETAIL_URL.format(pk=averia.id),
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_patch_operador_returns_403(self):
        """OPERADOR cannot change estado of an averia."""
        self._auth(self.operador)
        averia = self.averias[2]
        response = self.client.patch(
            self.DETAIL_URL.format(pk=averia.id),
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_patch_economico_returns_403(self):
        """ECONOMICO cannot change estado of an averia."""
        self._auth(self.economico)
        averia = self.averias[3]
        response = self.client.patch(
            self.DETAIL_URL.format(pk=averia.id),
            {"estado": "en_proceso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_patch_only_estado_allowed(self):
        """PATCH only allows changing 'estado', not other fields."""
        self._auth(self.director)
        averia = self.averias[4]
        response = self.client.patch(
            self.DETAIL_URL.format(pk=averia.id),
            {"descripcion": "intento de cambio"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── POST validation ─────────────────────────────────────────────

    def test_post_sin_vehiculo_returns_400(self):
        """POST without vehiculo returns 400."""
        self._auth(self.director)
        payload = {"nivel_urgencia": "alta"}
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_post_sin_nivel_urgencia_returns_400(self):
        """POST without nivel_urgencia returns 400."""
        self._auth(self.director)
        payload = {"vehiculo": self.vehiculo.id}
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── PUT full-edit: DIRECTOR, OPERADOR allowed ────────────────

    def test_put_director_full_edit_success(self):
        """DIRECTOR can full-edit all fields of an averia."""
        self._auth(self.director)
        averia = self.averias[0]
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "critica",
            "descripcion": "Editado por director",
            "estado": "en_proceso",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["nivel_urgencia"], "critica")
        self.assertEqual(data["descripcion"], "Editado por director")
        self.assertEqual(data["estado"], "en_proceso")
        self.assertEqual(data["vehiculo"], self.vehiculo.id)

    def test_put_operador_full_edit_success(self):
        """OPERADOR can full-edit all fields of an averia."""
        self._auth(self.operador)
        averia = self.averias[1]
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "alta",
            "descripcion": "Editado por operador",
            "estado": "reportada",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["nivel_urgencia"], "alta")
        self.assertEqual(data["descripcion"], "Editado por operador")

    def test_put_tecnico_returns_403(self):
        """TECNICO cannot full-edit an averia."""
        self._auth(self.tecnico)
        averia = self.averias[2]
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "alta",
            "descripcion": "Intento de técnico",
            "estado": "en_proceso",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_put_economico_returns_403(self):
        """ECONOMICO cannot full-edit an averia."""
        self._auth(self.economico)
        averia = self.averias[3]
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "alta",
            "descripcion": "Intento de económico",
            "estado": "en_proceso",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_put_non_existent_returns_404(self):
        """PUT on non-existent averia returns 404."""
        self._auth(self.director)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "baja",
            "descripcion": "No existe",
            "estado": "reportada",
        }
        response = self.client.put(
            self.DETAIL_URL.format(pk=9999),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_put_invalid_payload_returns_400(self):
        """PUT with invalid data returns 400."""
        self._auth(self.director)
        averia = self.averias[4]
        payload = {"nivel_urgencia": "invalido"}
        response = self.client.put(
            self.DETAIL_URL.format(pk=averia.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── DELETE: DIRECTOR, OPERADOR allowed ───────────────────────

    def test_delete_director_returns_204(self):
        """DIRECTOR can delete an averia."""
        self._auth(self.director)
        averia = self.averias[5]
        response = self.client.delete(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_delete_operador_returns_204(self):
        """OPERADOR can delete an averia."""
        self._auth(self.operador)
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia="baja",
            descripcion="Para borrar por operador",
        )
        response = self.client.delete(self.DETAIL_URL.format(pk=a.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_delete_tecnico_returns_403(self):
        """TECNICO cannot delete an averia."""
        self._auth(self.tecnico)
        averia = self.averias[6]
        response = self.client.delete(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_economico_returns_403(self):
        """ECONOMICO cannot delete an averia."""
        self._auth(self.economico)
        averia = self.averias[7]
        response = self.client.delete(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_non_existent_returns_404(self):
        """DELETE on non-existent averia returns 404."""
        self._auth(self.director)
        response = self.client.delete(self.DETAIL_URL.format(pk=9999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── creado_por and vehiculo_modelo in responses ─────────────

    def test_retrieve_includes_creado_por_and_vehiculo_modelo(self):
        """GET /api/averias/:id/ includes creado_por and vehiculo_modelo."""
        self._auth(self.director)
        averia = self.averias[0]
        response = self.client.get(self.DETAIL_URL.format(pk=averia.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("creado_por", data)
        self.assertIn("vehiculo_modelo", data)
        self.assertIn("creado_por_nombre", data)

    def test_list_includes_creado_por_and_vehiculo_modelo(self):
        """GET /api/averias/ includes creado_por and vehiculo_modelo in results."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            with self.subTest(item=item["id"]):
                self.assertIn("creado_por", item)
                self.assertIn("vehiculo_modelo", item)

    def test_creado_por_auto_set_on_create(self):
        """POST sets creado_por to the authenticated user."""
        self._auth(self.operador)
        payload = {
            "vehiculo": self.vehiculo.id,
            "nivel_urgencia": "media",
            "descripcion": "Probar creado_por",
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data["creado_por"], self.operador.id)
        self.assertEqual(data["creado_por_nombre"], self.operador.username)

    # ── SearchFilter ─────────────────────────────────────────────────

    def test_search_por_descripcion_filtra_resultados(self):
        """GET /api/averias/?search=<term> filters by descripcion."""
        self._auth(self.director)
        # Create averias with distinct descripciones beyond the 25 fixtures
        Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia="baja",
            descripcion="Fallo en el motor principal",
        )
        Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia="baja",
            descripcion="Freno delantero desgastado",
        )
        response = self.client.get(self.LIST_URL, {"search": "motor"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        results = data["results"]
        # Only one averia has "motor" in its descripcion
        self.assertEqual(len(results), 1)
        self.assertIn("motor", results[0]["descripcion"].lower())

    def test_search_por_matricula_filtra_resultados(self):
        """GET /api/averias/?search=<matricula> filters by vehiculo__matricula."""
        self._auth(self.director)
        otra_vehiculo = Vehiculo.objects.create(
            matricula="XYZ-9876",
            modelo="Otro",
            brand="Test",
            estado="activo",
            operador=self.operador,
        )
        # Create an averia tied to the other vehicle
        Averia.objects.create(
            vehiculo=otra_vehiculo,
            nivel_urgencia="alta",
            descripcion="Avería en vehículo distinto",
        )
        response = self.client.get(self.LIST_URL, {"search": "XYZ-9876"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        results = data["results"]
        # Only one averia belongs to that vehicle
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["vehiculo"], otra_vehiculo.id)
