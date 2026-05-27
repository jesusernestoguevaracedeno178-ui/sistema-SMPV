"""Tests for the /api/piezas/ endpoint — permissions, CRUD, filters, pagination, 409 delete."""

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Pieza


class EconomicoListTest(APITestCase):
    """Integration tests for GET /api/economicos/ — REQ-ECO-01."""

    ECONOMICOS_URL = "/api/economicos/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="eco_dir", email="eco_dir@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.economico1 = Usuario.objects.create_user(
            username="eco1", email="eco1@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
            first_name="Juan", last_name="Pérez",
        )
        cls.economico2 = Usuario.objects.create_user(
            username="eco2", email="eco2@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
            first_name="Ana", last_name="García",
        )
        cls.economico3 = Usuario.objects.create_user(
            username="eco3", email="eco3@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
            first_name="Luis", last_name="Martínez",
        )
        cls.other_tec = Usuario.objects.create_user(
            username="otro_tec", email="otro_tec@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    def test_economicos_list_with_data_returns_200(self):
        """GET /api/economicos/ with data returns 200 and all económicos."""
        self._auth(self.economico1)
        response = self.client.get(self.ECONOMICOS_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data), 3)
        # Verify each item has only the expected fields
        for item in data:
            self.assertEqual(
                set(item.keys()), {"id", "username", "first_name", "last_name"},
                f"Item {item} has unexpected fields",
            )
        # Verify all three are present by username
        usernames = {item["username"] for item in data}
        self.assertEqual(usernames, {"eco1", "eco2", "eco3"})

    def test_economicos_list_empty_returns_200(self):
        """GET /api/economicos/ with no económicos returns 200 and empty array."""
        # Temporarily delete the económicos
        Usuario.objects.filter(rol=Usuario.Rol.ECONOMICO).delete()
        self._auth(self.director)
        response = self.client.get(self.ECONOMICOS_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), [])

    def test_economicos_list_unauthenticated_returns_401(self):
        """GET /api/economicos/ without auth returns 401."""
        response = self.client.get(self.ECONOMICOS_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_economicos_list_excludes_other_roles(self):
        """GET /api/economicos/ excludes non-economico users."""
        self._auth(self.economico1)
        response = self.client.get(self.ECONOMICOS_URL)
        data = response.json()
        for item in data:
            # Verify the username is not the non-economico user
            self.assertNotEqual(item["username"], "otro_tec")

    def test_economicos_list_sensitive_fields_excluded(self):
        """Response items do not contain sensitive fields."""
        self._auth(self.economico1)
        response = self.client.get(self.ECONOMICOS_URL)
        data = response.json()
        sensitive = {"password", "email", "is_staff", "is_superuser",
                      "last_login", "date_joined", "user_permissions", "groups"}
        for item in data:
            for field in sensitive:
                self.assertNotIn(field, item,
                                 f"Sensitive field '{field}' exposed in response")


class PiezaAPITest(APITestCase):
    """Integration tests for PiezaView — tests 4 roles × 4 methods, CRUD, filters, pagination."""

    LIST_URL = "/api/piezas/"
    DETAIL_URL = "/api/piezas/{pk}/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_api", email="dir_api@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.economico = Usuario.objects.create_user(
            username="eco_api", email="eco_api@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_api", email="tec_api@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_api", email="op_api@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )

        # Create 25 piezas for pagination tests
        cls.piezas = []
        for i in range(25):
            p = Pieza.objects.create(
                codigo=f"API-PZ-{i:04d}",
                descripcion=f"Pieza de prueba {i}",
                cantidad_disponible=i * 2,
                economico=cls.economico,
            )
            cls.piezas.append(p)

    def _auth(self, user):
        """Force authenticate as the given user."""
        self.client.force_authenticate(user=user)

    # ── Auth: unauthenticated ────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/piezas/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── GET: all roles allowed ──────────────────────────────────────

    def test_get_director_returns_200(self):
        """DIRECTOR can list piezas."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_economico_returns_200(self):
        """ECONOMICO can list piezas."""
        self._auth(self.economico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_tecnico_returns_200(self):
        """TECNICO can list piezas."""
        self._auth(self.tecnico)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_operador_returns_200(self):
        """OPERADOR can list piezas."""
        self._auth(self.operador)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── POST: only ECONOMICO and DIRECTOR ───────────────────────────

    def test_post_director_returns_201(self):
        """DIRECTOR can create a pieza."""
        self._auth(self.director)
        payload = {
            "codigo": "POST-DIR",
            "descripcion": "Creada por director",
            "cantidad_disponible": 10,
            "economico": self.economico.id,
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.json()["codigo"], "POST-DIR")

    def test_post_economico_returns_201(self):
        """ECONOMICO can create a pieza."""
        self._auth(self.economico)
        payload = {
            "codigo": "POST-ECO",
            "descripcion": "Creada por economico",
            "cantidad_disponible": 5,
            "economico": self.economico.id,
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_post_tecnico_returns_403(self):
        """TECNICO receives 403 on POST."""
        self._auth(self.tecnico)
        payload = {
            "codigo": "POST-TEC",
            "cantidad_disponible": 3,
            "economico": self.economico.id,
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_post_operador_returns_403(self):
        """OPERADOR receives 403 on POST."""
        self._auth(self.operador)
        payload = {
            "codigo": "POST-OP",
            "cantidad_disponible": 3,
            "economico": self.economico.id,
        }
        response = self.client.post(self.LIST_URL, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── PUT: only ECONOMICO and DIRECTOR ────────────────────────────

    def test_put_director_returns_200(self):
        """DIRECTOR can update a pieza."""
        self._auth(self.director)
        url = self.DETAIL_URL.format(pk=self.piezas[0].pk)
        response = self.client.put(
            url, {"codigo": "UPD-DIR", "cantidad_disponible": 99, "economico": self.economico.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()["codigo"], "UPD-DIR")

    def test_put_tecnico_returns_403(self):
        """TECNICO receives 403 on PUT."""
        self._auth(self.tecnico)
        url = self.DETAIL_URL.format(pk=self.piezas[1].pk)
        response = self.client.put(
            url, {"codigo": "UPD-TEC", "cantidad_disponible": 1, "economico": self.economico.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_put_operador_returns_403(self):
        """OPERADOR receives 403 on PUT."""
        self._auth(self.operador)
        url = self.DETAIL_URL.format(pk=self.piezas[2].pk)
        response = self.client.put(
            url, {"codigo": "UPD-OP", "cantidad_disponible": 1, "economico": self.economico.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── PATCH: only ECONOMICO and DIRECTOR ──────────────────────────

    def test_patch_director_returns_200(self):
        """DIRECTOR can partially update a pieza."""
        self._auth(self.director)
        url = self.DETAIL_URL.format(pk=self.piezas[3].pk)
        response = self.client.patch(
            url, {"descripcion": "Patched by director"}, format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()["descripcion"], "Patched by director")

    def test_patch_tecnico_returns_403(self):
        """TECNICO receives 403 on PATCH."""
        self._auth(self.tecnico)
        url = self.DETAIL_URL.format(pk=self.piezas[4].pk)
        response = self.client.patch(
            url, {"descripcion": "tec attempt"}, format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── DELETE: only ECONOMICO and DIRECTOR ─────────────────────────

    def test_delete_director_zero_stock_returns_204(self):
        """DIRECTOR can delete pieza with 0 stock."""
        self._auth(self.director)
        pieza = Pieza.objects.create(
            codigo="DEL-DIR-0",
            economico=self.economico,
            cantidad_disponible=0,
        )
        url = self.DETAIL_URL.format(pk=pieza.pk)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_delete_economico_zero_stock_returns_204(self):
        """ECONOMICO can delete pieza with 0 stock."""
        self._auth(self.economico)
        pieza = Pieza.objects.create(
            codigo="DEL-ECO-0",
            economico=self.economico,
            cantidad_disponible=0,
        )
        url = self.DETAIL_URL.format(pk=pieza.pk)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_delete_tecnico_returns_403(self):
        """TECNICO receives 403 on DELETE."""
        self._auth(self.tecnico)
        pieza = Pieza.objects.create(
            codigo="DEL-TEC",
            economico=self.economico,
            cantidad_disponible=0,
        )
        url = self.DETAIL_URL.format(pk=pieza.pk)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── DELETE 409: stock > 0 ───────────────────────────────────────

    def test_delete_stock_positive_returns_409(self):
        """DELETE pieza with cantidad_disponible > 0 returns 409."""
        self._auth(self.director)
        pieza = self.piezas[5]  # has stock >= 10
        url = self.DETAIL_URL.format(pk=pieza.pk)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)
        self.assertIn("stock", str(response.data).lower())

    # ── Pagination ──────────────────────────────────────────────────

    def test_pagination_default_page_size(self):
        """Default response contains paginated results with count and results."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("count", data)
        self.assertIn("results", data)
        self.assertEqual(data["count"], 25)
        self.assertEqual(len(data["results"]), 20)

    def test_pagination_page_2(self):
        """Page 2 returns remaining piezas."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL + "?page=2")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data["results"]), 5)

    # ── Filter by codigo ────────────────────────────────────────────

    def test_filter_codigo_matches(self):
        """?codigo=API-PZ-0000 filters to single unique match."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL + "?codigo=API-PZ-0000")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data["results"]), 1)
        for p in data["results"]:
            self.assertIn("API-PZ-0000", p["codigo"])

    def test_filter_codigo_partial(self):
        """?codigo=API-PZ-000 returns first 10 piezas (API-PZ-0000 to API-PZ-0009)."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL + "?codigo=API-PZ-000")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # API-PZ-000 + one more digit matches API-PZ-0000 through API-PZ-0009
        self.assertEqual(len(data["results"]), 10)
        for p in data["results"]:
            self.assertIn("API-PZ-000", p["codigo"])

    def test_filter_codigo_no_matches(self):
        """?codigo=XXXXX returns empty results."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL + "?codigo=XXXXX")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data["results"]), 0)

    # ── Filter by cantidad_disponible__gte ──────────────────────────

    def test_filter_cantidad_gte(self):
        """?cantidad_disponible__gte=30 returns piezas with stock >= 30."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL + "?cantidad_disponible__gte=30")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for p in data["results"]:
            self.assertGreaterEqual(p["cantidad_disponible"], 30)

    # ── GET by pk ────────────────────────────────────────────────────

    def test_get_by_pk_returns_pieza(self):
        """GET /api/piezas/{pk}/ returns a single pieza."""
        self._auth(self.director)
        pieza = self.piezas[0]
        url = self.DETAIL_URL.format(pk=pieza.pk)
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["id"], pieza.id)
        self.assertEqual(data["codigo"], pieza.codigo)

    def test_get_by_pk_not_found_returns_404(self):
        """GET /api/piezas/{pk}/ with nonexistent pk returns 404."""
        self._auth(self.director)
        url = self.DETAIL_URL.format(pk=99999)
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_get_by_pk_unauthenticated_returns_401(self):
        """GET /api/piezas/{pk}/ without auth returns 401."""
        url = self.DETAIL_URL.format(pk=1)
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Response shape ──────────────────────────────────────────────

    def test_response_contains_expected_fields(self):
        """Each pieza in results has the expected fields."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        expected = {
            "id", "codigo", "descripcion", "cantidad_disponible",
            "economico_id", "economico_nombre", "created_at",
        }
        for p in data["results"]:
            self.assertEqual(set(p.keys()), expected)

    def test_response_keys_are_snake_case(self):
        """All response keys follow snake_case convention."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        for p in data["results"]:
            for key in p:
                self.assertNotIn("-", key, f"Key '{key}' contains a hyphen")
                self.assertEqual(key, key.lower(), f"Key '{key}' is not lowercase")
