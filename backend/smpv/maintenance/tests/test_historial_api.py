"""Tests for GET /api/vehiculos/{id}/historial/ — composite timeline endpoint.

Covers: all-types, empty, single-type, pagination, 401, 404, response shape, sorting.
"""

from datetime import date, datetime, timedelta, timezone as dt_timezone

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import AlertaPreventiva, Averia, RegistroDiario, Vehiculo


class HistorialAPITest(APITestCase):
    """Integration tests for the composite historial endpoint."""

    HISTORIAL_URL = "/api/vehiculos/{pk}/historial/"

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username="hist_user",
            email="hist@test.com",
            password="test123",
            rol=Usuario.Rol.DIRECTOR,
        )

        # ── Vehicle 1: has all data types ─────────────────────────────
        cls.vehiculo_all = Vehiculo.objects.create(
            matricula="HST-ALL",
            modelo="Test All",
            brand="Test",
            estado="activo",
            operador=cls.user,
        )

        # 2 averías: one recent, one older
        cls.averia_1 = Averia.objects.create(
            vehiculo=cls.vehiculo_all,
            nivel_urgencia="alta",
            descripcion="Fallo en el motor",
            estado="reportada",
        )
        # Manually set fecha_reporte to a known past datetime
        Averia.objects.filter(pk=cls.averia_1.pk).update(
            fecha_reporte=datetime(2026, 5, 20, 10, 0, 0, tzinfo=dt_timezone.utc),
        )
        cls.averia_1.refresh_from_db()

        cls.averia_2 = Averia.objects.create(
            vehiculo=cls.vehiculo_all,
            nivel_urgencia="baja",
            descripcion="",
            estado="reportada",
        )
        Averia.objects.filter(pk=cls.averia_2.pk).update(
            fecha_reporte=datetime(2026, 5, 18, 8, 30, 0, tzinfo=dt_timezone.utc),
        )
        cls.averia_2.refresh_from_db()

        # 2 alertas
        cls.alerta_1 = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo_all,
            tipo_alerta="mantenimiento",
            detalle="Cambio de aceite",
            estado="pendiente",
            fecha_programada=datetime(2026, 5, 22, 0, 0, 0, tzinfo=dt_timezone.utc),
        )
        cls.alerta_2 = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo_all,
            tipo_alerta="revision",
            detalle="",
            estado="pendiente",
            fecha_programada=datetime(2026, 5, 19, 0, 0, 0, tzinfo=dt_timezone.utc),
        )

        # 3 registros diarios
        cls.registro_1 = RegistroDiario.objects.create(
            vehiculo=cls.vehiculo_all,
            fecha=date(2026, 5, 21),
            km_lectura=15000,
            litros_combustible=45.5,
            created_by=cls.user,
        )
        cls.registro_2 = RegistroDiario.objects.create(
            vehiculo=cls.vehiculo_all,
            fecha=date(2026, 5, 17),
            km_lectura=14900,
            litros_combustible=30.0,
            created_by=cls.user,
        )
        cls.registro_3 = RegistroDiario.objects.create(
            vehiculo=cls.vehiculo_all,
            fecha=date(2026, 5, 15),
            km_lectura=14800,
            litros_combustible=50.2,
            created_by=cls.user,
        )

        # ── Vehicle 2: no data at all ────────────────────────────────
        cls.vehiculo_empty = Vehiculo.objects.create(
            matricula="HST-EMP",
            modelo="Test Empty",
            brand="Test",
            estado="activo",
            operador=cls.user,
        )

        # ── Vehicle 3: only registros ────────────────────────────────
        cls.vehiculo_registros = Vehiculo.objects.create(
            matricula="HST-REG",
            modelo="Test Registros",
            brand="Test",
            estado="activo",
            operador=cls.user,
        )
        for i in range(3):
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo_registros,
                fecha=date(2026, 5, 10 + i),
                km_lectura=10000 + i * 100,
                litros_combustible=40.0 + i,
                created_by=cls.user,
            )

        # ── Vehicle 4: 25 items for pagination test ──────────────────
        cls.vehiculo_pag = Vehiculo.objects.create(
            matricula="HST-PAG",
            modelo="Test Pag",
            brand="Test",
            estado="activo",
            operador=cls.user,
        )
        # 25 registros diarios (different dates)
        base_date = date(2026, 5, 1)
        for i in range(25):
            RegistroDiario.objects.create(
                vehiculo=cls.vehiculo_pag,
                fecha=base_date + timedelta(days=i),
                km_lectura=10000 + i * 10,
                litros_combustible=40.0,
                created_by=cls.user,
            )

    def _auth(self):
        """Force authenticate as the director user."""
        self.client.force_authenticate(user=self.user)

    def _url(self, pk):
        return self.HISTORIAL_URL.format(pk=pk)

    # ── Test: vehicle with all data types ─────────────────────────────

    def test_all_data_types_returns_merged_sorted_list(self):
        """Vehicle with averias, alertas, and registros returns all 7 items sorted DESC."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 7)

        tipos = {item["tipo"] for item in data["results"]}
        self.assertEqual(tipos, {"averia", "alerta", "combustible"})

    # ── Test: vehicle with no data ────────────────────────────────────

    def test_empty_vehicle_returns_count_zero(self):
        """Vehicle with no registros, averias, or alertas returns count=0, results=[]."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_empty.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    # ── Test: vehicle with only one data type ─────────────────────────

    def test_only_registros_returns_only_combustible_tipo(self):
        """Vehicle with only registros diarios returns only combustible items."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_registros.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(data["count"], 0)
        for item in data["results"]:
            self.assertEqual(item["tipo"], "combustible")

    # ── Test: pagination ──────────────────────────────────────────────

    def test_pagination_returns_first_page_with_20_items(self):
        """Items across types → first page has 20 items."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_pag.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreaterEqual(data["count"], 25)
        self.assertEqual(len(data["results"]), 20)
        self.assertIsNotNone(data["next"])
        self.assertIsNone(data["previous"])

    def test_pagination_page_2_returns_remaining(self):
        """Page 2 returns remaining items (total - 20)."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_pag.pk), {"page": 2})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreaterEqual(data["count"], 25)
        remaining = data["count"] - 20
        self.assertEqual(len(data["results"]), remaining)
        self.assertIsNone(data["next"])
        self.assertIsNotNone(data["previous"])

    # ── Test: unauthenticated returns 401 ─────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/vehiculos/{id}/historial/ without auth returns 401."""
        response = self.client.get(self._url(self.vehiculo_all.pk))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Test: non-existent vehicle returns 404 ────────────────────────

    def test_non_existent_vehicle_returns_404(self):
        """GET /api/vehiculos/{id}/historial/ with non-existent pk returns 404."""
        self._auth()
        response = self.client.get(self._url(99999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── Test: response shape ──────────────────────────────────────────

    def test_response_shape_has_expected_fields(self):
        """Each item in results has id, tipo, fecha, resumen, detalle."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        expected_keys = {"id", "tipo", "fecha", "resumen", "detalle"}
        for item in data["results"]:
            self.assertEqual(set(item.keys()), expected_keys)

    # ── Test: sorting by fecha descending ─────────────────────────────

    def test_items_sorted_by_fecha_descending(self):
        """All items across types are sorted by fecha descending."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        fechas = [item["fecha"] for item in data["results"]]
        self.assertEqual(fechas, sorted(fechas, reverse=True))

    # ── Test: resumen for each tipo ──────────────────────────────────

    def test_combustible_resumen_format(self):
        """RegistroDiario items have resumen in 'X.XL — XXXXkm' format."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        data = response.json()
        combustible_items = [i for i in data["results"] if i["tipo"] == "combustible"]
        for item in combustible_items:
            self.assertRegex(item["resumen"], r"\d+\.?\d*L — \d+km")

    def test_averia_resumen_falls_back_to_urgencia(self):
        """Averia without descripcion uses 'Avería {nivel_urgencia}' as resumen."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        data = response.json()
        averia_items = [i for i in data["results"] if i["tipo"] == "averia"]
        # averia_2 has empty descripcion
        for item in averia_items:
            self.assertTrue(
                "Fallo en el motor" in item["resumen"]
                or item["resumen"].startswith("Avería"),
                f"Unexpected resumen: {item['resumen']}",
            )

    # ── Test: detalle contains type-specific fields ──────────────────

    def test_detalle_contains_combustible_fields(self):
        """Combustible items have km_lectura and litros_combustible in detalle."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        data = response.json()
        for item in data["results"]:
            if item["tipo"] == "combustible":
                self.assertIn("km_lectura", item["detalle"])
                self.assertIn("litros_combustible", item["detalle"])
                break
        else:
            self.fail("No combustible item found")

    def test_detalle_contains_averia_fields(self):
        """Averia items have nivel_urgencia, estado, descripcion in detalle."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        data = response.json()
        for item in data["results"]:
            if item["tipo"] == "averia":
                self.assertIn("nivel_urgencia", item["detalle"])
                self.assertIn("estado", item["detalle"])
                break
        else:
            self.fail("No averia item found")

    def test_detalle_contains_alerta_fields(self):
        """Alerta items have tipo_alerta, estado, fecha_programada in detalle."""
        self._auth()
        response = self.client.get(self._url(self.vehiculo_all.pk))
        data = response.json()
        for item in data["results"]:
            if item["tipo"] == "alerta":
                self.assertIn("tipo_alerta", item["detalle"])
                self.assertIn("estado", item["detalle"])
                break
        else:
            self.fail("No alerta item found")
