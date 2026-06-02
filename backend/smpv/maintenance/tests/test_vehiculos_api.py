"""Tests for the /api/vehiculos/ endpoint (VehiculoViewSet)."""

from datetime import date, timedelta

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import Vehiculo, AlertaPreventiva, InformeMantenimiento


class VehiculosAPITest(APITestCase):

    @classmethod
    def setUpTestData(cls):
        """Create 25 vehicles: 15 activo, 5 en_taller, 5 fuera_de_servicio."""
        cls.user = Usuario.objects.create_user(
            username="testuser",
            email="test@test.com",
            password="testpass123",
            rol="director",
        )

        cls.operador = Usuario.objects.create_user(
            username="operador_test",
            email="op@test.com",
            password="pass123",
            rol="operador",
        )

        cls.vehicles = []
        for i in range(25):
            v = Vehiculo.objects.create(
                matricula=f"TEST{i + 1:04d}",
                modelo=f"Modelo{i}",
                brand="Toyota" if i % 2 == 0 else "Ford",
                year=2020 + (i % 5),
                type="sedan",
                estado="activo",
                kilometraje_actual=10000 + i * 1000,
                fuelConsumption=7.0 + i * 0.1,
                operador=cls.operador,
            )
            cls.vehicles.append(v)

        # Mark some as en_taller
        cls.vehicles[15].estado = "en_taller"
        cls.vehicles[15].save()
        cls.vehicles[16].estado = "en_taller"
        cls.vehicles[16].save()
        cls.vehicles[17].estado = "en_taller"
        cls.vehicles[17].save()
        cls.vehicles[18].estado = "en_taller"
        cls.vehicles[18].save()
        cls.vehicles[19].estado = "en_taller"
        cls.vehicles[19].save()

        # Mark some as fuera_de_servicio
        cls.vehicles[20].estado = "fuera_de_servicio"
        cls.vehicles[20].save()
        cls.vehicles[21].estado = "fuera_de_servicio"
        cls.vehicles[21].save()
        cls.vehicles[22].estado = "fuera_de_servicio"
        cls.vehicles[22].save()
        cls.vehicles[23].estado = "fuera_de_servicio"
        cls.vehicles[23].save()
        cls.vehicles[24].estado = "fuera_de_servicio"
        cls.vehicles[24].save()

    def _auth(self):
        """Authenticate with JWT token."""
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh.access_token}")

    # ── Auth ────────────────────────────────────────────────────────

    def test_unauthorized_returns_401(self):
        """GET /api/vehiculos/ without auth returns 401."""
        response = self.client.get("/api/vehiculos/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authorized_returns_200(self):
        """GET /api/vehiculos/ with valid auth returns 200."""
        self._auth()
        response = self.client.get("/api/vehiculos/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── Pagination ─────────────────────────────────────────────────

    def test_pagination_default_page_size(self):
        """Default response contains paginated results with count and results."""
        self._auth()
        response = self.client.get("/api/vehiculos/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("count", data)
        self.assertIn("results", data)
        self.assertEqual(data["count"], 25)
        self.assertEqual(len(data["results"]), 20)

    def test_pagination_page_2(self):
        """Page 2 returns the remaining vehicles."""
        self._auth()
        response = self.client.get("/api/vehiculos/?page=2")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data["results"]), 5)

    def test_pagination_out_of_range_returns_404(self):
        """Non-existent page returns 404 (DRF default)."""
        self._auth()
        response = self.client.get("/api/vehiculos/?page=999")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_pagination_negative_page_returns_404(self):
        """Invalid page value (-1) returns 404."""
        self._auth()
        response = self.client.get("/api/vehiculos/?page=-1")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── Filter by estado ───────────────────────────────────────────

    def test_filter_estado_matches(self):
        """?estado=en_taller returns only vehicles with estado='en_taller'."""
        self._auth()
        response = self.client.get("/api/vehiculos/?estado=en_taller")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertEqual(v["estado"], "en_taller")

    def test_filter_estado_invalid_value_returns_400(self):
        """?estado=invalido returns 400 (django-filter validates choices)."""
        self._auth()
        response = self.client.get("/api/vehiculos/?estado=invalido")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Advanced filters (tipo, year_min, year_max) ─────────────

    def test_filter_tipo_via_api(self):
        """?tipo=suv returns only SUVs."""
        # Create an SUV vehicle for this test
        Vehiculo.objects.create(
            matricula="SUVAPI",
            modelo="SUVTest",
            brand="Test",
            year=2022,
            type="suv",
            estado="activo",
            kilometraje_actual=10000,
            operador=self.operador,
        )
        self._auth()
        response = self.client.get("/api/vehiculos/?tipo=suv")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertEqual(v["type"], "suv")

    def test_filter_year_min_via_api(self):
        """?year_min=2023 returns vehicles with year >= 2023."""
        self._auth()
        response = self.client.get("/api/vehiculos/?year_min=2023")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertGreaterEqual(v["year"], 2023)

    def test_filter_year_max_via_api(self):
        """?year_max=2020 returns vehicles with year <= 2020."""
        self._auth()
        response = self.client.get("/api/vehiculos/?year_max=2020")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertLessEqual(v["year"], 2020)

    def test_filter_combined_tipo_year_and_status(self):
        """?estado=activo&tipo=suv&year_min=2020 combines all 3 filters."""
        Vehiculo.objects.create(
            matricula="SUVCMB",
            modelo="Combined",
            brand="Test",
            year=2022,
            type="suv",
            estado="activo",
            kilometraje_actual=10000,
            operador=self.operador,
        )
        self._auth()
        response = self.client.get(
            "/api/vehiculos/?estado=activo&tipo=suv&year_min=2021",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        # The matching vehicle must be activo AND tipo=suv AND year>=2021
        for v in data["results"]:
            self.assertEqual(v["estado"], "activo")
            self.assertEqual(v["type"], "suv")
            self.assertGreaterEqual(v["year"], 2021)

    def test_filter_tipo_invalid_returns_400(self):
        """?tipo=invalido returns 400."""
        self._auth()
        response = self.client.get("/api/vehiculos/?tipo=invalido")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_filter_estado_plus_advanced(self):
        """Status filter + advanced filters combine: ?estado=activo&year_min=2022."""
        self._auth()
        response = self.client.get("/api/vehiculos/?estado=activo&year_min=2022")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertEqual(v["estado"], "activo")
            self.assertGreaterEqual(v["year"], 2022)

    # ── Search ─────────────────────────────────────────────────────

    def test_search_by_matricula(self):
        """?search=TEST finds vehicles with 'TEST' in matricula."""
        self._auth()
        response = self.client.get("/api/vehiculos/?search=TEST")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(len(data["results"]), 0)
        for v in data["results"]:
            self.assertIn("TEST", v["matricula"])

    def test_search_by_modelo(self):
        """?search=Modelo1 finds vehicles with 'Modelo1' in modelo."""
        self._auth()
        response = self.client.get("/api/vehiculos/?search=Modelo1")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for v in data["results"]:
            self.assertIn("Modelo1", v["modelo"])

    def test_search_no_matches(self):
        """?search=ZZZZNOTEXIST returns empty results."""
        self._auth()
        response = self.client.get("/api/vehiculos/?search=ZZZZNOTEXIST")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data["results"]), 0)

    # ── Response shape ─────────────────────────────────────────────

    def test_response_contains_expected_fields(self):
        """Each vehicle in results has the expected fields (snake_case)."""
        self._auth()
        response = self.client.get("/api/vehiculos/")
        data = response.json()
        expected = {
            "id", "matricula", "modelo", "brand", "year", "type",
            "estado", "kilometraje_actual", "fuel_consumption",
            "last_maint_date", "next_maint_date",
            "operador_id", "operador_nombre",
        }
        for v in data["results"]:
            self.assertEqual(set(v.keys()), expected)

    def test_response_keys_are_snake_case(self):
        """All response keys follow snake_case convention."""
        self._auth()
        response = self.client.get("/api/vehiculos/")
        data = response.json()
        for v in data["results"]:
            for key in v:
                self.assertNotIn(
                    "-", key,
                    f"Key '{key}' contains a hyphen",
                )
                self.assertEqual(
                    key, key.lower(),
                    f"Key '{key}' is not lowercase",
                )

    # ── Computed fields ────────────────────────────────────────────

    def test_computed_fields_null_without_relations(self):
        """last_maint_date and next_maint_date are null when no related records exist."""
        self._auth()
        response = self.client.get("/api/vehiculos/")
        data = response.json()
        for v in data["results"]:
            self.assertIsNone(v["last_maint_date"])
            self.assertIsNone(v["next_maint_date"])

    def test_computed_fields_populated_with_relations(self):
        """When maintenance records exist, computed fields have values."""
        # Create alert + informe for vehicle 1
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehicles[0],
            tipo_alerta="mantenimiento",
            detalle="Test maintenance",
            estado="pendiente",
            fecha_programada=timezone.now().date() + timedelta(days=7),
        )
        tecnico = Usuario.objects.create_user(
            username="tecnico_test",
            email="tec@test.com",
            password="pass123",
            rol="tecnico",
        )
        InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            fecha_mantenimiento=date.today() - timedelta(days=30),
            tecnico=tecnico,
        )

        self._auth()
        response = self.client.get("/api/vehiculos/")
        data = response.json()

        # First vehicle (the seeded one on page 1) should have values
        v = data["results"][0]
        self.assertIsNotNone(v["last_maint_date"])
        self.assertIsNotNone(v["next_maint_date"])
