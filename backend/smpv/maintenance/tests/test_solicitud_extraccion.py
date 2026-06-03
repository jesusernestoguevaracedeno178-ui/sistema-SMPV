"""Tests for solicitud_extraccion in informe creation (R1).

6 spec scenarios:
1. Happy path: POST with solicitud → 201 + DB rows + alerta → en_curso
2. Backward compat: POST without solicitud → 201, no SolicitudExtraccion rows
3. Empty piezas list → 400
4. Invalid pieza_id → 400
5. cantidad_solicitada = 0 → 400
6. Duplicate pieza in request → 400

PR 1 (Backend Core) new tests for SolicitudExtraccionViewSet:
- List, filter, detail, approve, reject, permissions, informe serializer update.
"""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva, Aprobacion, InformeMantenimiento, Pieza,
    SolicitudExtraccion, SolicitudExtraccionPieza, Vehiculo,
)


class SolicitudExtraccionInformeTest(APITestCase):
    """Integration tests for creating informe with optional solicitud_extraccion."""

    INFORME_URL = "/api/alertas/{pk}/informe/"

    @classmethod
    def setUpTestData(cls):
        cls.tecnico = Usuario.objects.create_user(
            username="tec_se", email="tec_se@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_se", email="op_se@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.economico = Usuario.objects.create_user(
            username="eco_se", email="eco_se@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="SE-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )

        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para solicitud test",
        )

        cls.pieza1 = Pieza.objects.create(
            codigo="PZ-SE-001",
            descripcion="Filtro de aceite",
            cantidad_disponible=10,
            economico=cls.economico,
        )
        cls.pieza2 = Pieza.objects.create(
            codigo="PZ-SE-002",
            descripcion="Pastillas de freno",
            cantidad_disponible=5,
            economico=cls.economico,
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    # ── Scenario 1: Happy path ──────────────────────────────────────

    def test_happy_path_creates_solicitud_and_sep(self):
        """POST with solicitud_extraccion → 201 + SolicitudExtraccion + SEP rows + alerta→en_curso."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Cambio programado",
            "fecha_mantenimiento": "2026-06-15",
            "solicitud_extraccion": {
                "piezas": [
                    {"pieza_id": self.pieza1.id, "cantidad_solicitada": 3},
                    {"pieza_id": self.pieza2.id, "cantidad_solicitada": 1},
                ],
            },
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertIn("id", data)

        # Verify SolicitudExtraccion was created
        solicitudes = SolicitudExtraccion.objects.filter(
            informe_mantenimiento_id=data["id"],
        )
        self.assertEqual(solicitudes.count(), 1)
        solicitud = solicitudes.first()

        # Verify SEP rows created with correct data
        sep_rows = solicitud.piezas_solicitadas.all()
        self.assertEqual(sep_rows.count(), 2)

        pieza1_sep = sep_rows.get(pieza_id=self.pieza1.id)
        self.assertEqual(pieza1_sep.cantidad_solicitada, 3)

        pieza2_sep = sep_rows.get(pieza_id=self.pieza2.id)
        self.assertEqual(pieza2_sep.cantidad_solicitada, 1)

        # Verify alerta transitioned to en_curso
        self.alerta.refresh_from_db()
        self.assertEqual(self.alerta.estado, AlertaPreventiva.Estado.EN_CURSO)

    # ── Scenario 2: Backward compatible ─────────────────────────────

    def test_without_solicitud_creates_informe_only(self):
        """POST without solicitud_extraccion → 201, no SolicitudExtraccion rows."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Mantenimiento simple",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertIn("id", data)

        # Verify no SolicitudExtraccion was created
        solicitudes = SolicitudExtraccion.objects.filter(
            informe_mantenimiento_id=data["id"],
        )
        self.assertEqual(solicitudes.count(), 0)

        # Verify alerta still transitioned
        self.alerta.refresh_from_db()
        self.assertEqual(self.alerta.estado, AlertaPreventiva.Estado.EN_CURSO)

    # ── Scenario 3: Empty piezas ────────────────────────────────────

    def test_empty_piezas_returns_400(self):
        """POST with empty piezas list → 400."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Intento vacío",
            "fecha_mantenimiento": "2026-06-15",
            "solicitud_extraccion": {"piezas": []},
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Scenario 4: Invalid pieza_id ────────────────────────────────

    def test_invalid_pieza_id_returns_400(self):
        """POST with non-existent pieza_id → 400."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Pieza inválida",
            "fecha_mantenimiento": "2026-06-15",
            "solicitud_extraccion": {
                "piezas": [
                    {"pieza_id": 99999, "cantidad_solicitada": 1},
                ],
            },
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        # Error message should reference the invalid pieza
        error_data = response.json()
        solicitud_errors = error_data.get("solicitud_extraccion", [])
        self.assertTrue(
            any("99999" in str(err) for err in solicitud_errors),
            f"Expected error referencing pieza 99999, got: {error_data}",
        )

    # ── Scenario 5: cantidad_solicitada = 0 ─────────────────────────

    def test_cantidad_cero_returns_400(self):
        """POST with cantidad_solicitada=0 → 400."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Cantidad inválida",
            "fecha_mantenimiento": "2026-06-15",
            "solicitud_extraccion": {
                "piezas": [
                    {"pieza_id": self.pieza1.id, "cantidad_solicitada": 0},
                ],
            },
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Scenario 6: Duplicate pieza ─────────────────────────────────

    def test_duplicate_pieza_returns_400(self):
        """POST with same pieza_id twice → 400."""
        self._auth(self.tecnico)
        payload = {
            "observaciones": "Pieza duplicada",
            "fecha_mantenimiento": "2026-06-15",
            "solicitud_extraccion": {
                "piezas": [
                    {"pieza_id": self.pieza1.id, "cantidad_solicitada": 2},
                    {"pieza_id": self.pieza1.id, "cantidad_solicitada": 3},
                ],
            },
        }
        response = self.client.post(
            self.INFORME_URL.format(pk=self.alerta.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class SolicitudExtraccionAprobacionTest(APITestCase):
    """Integration tests for SolicitudExtraccionViewSet — list, detail, approve, reject, permissions."""

    LIST_URL = "/api/solicitudes/"
    DETAIL_URL = "/api/solicitudes/{pk}/"
    APROBAR_URL = "/api/solicitudes/{pk}/aprobar/"
    RECHAZAR_URL = "/api/solicitudes/{pk}/rechazar/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_apb", email="dir_apb@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_apb", email="tec_apb@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_apb", email="op_apb@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="APB-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )

        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para solicitud aprobacion",
        )

        cls.informe = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            observaciones="Informe con solicitud",
            fecha_mantenimiento=date(2026, 6, 15),
        )

        cls.informe_sin_solicitud = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            observaciones="Informe sin solicitud",
            fecha_mantenimiento=date(2026, 6, 20),
        )

        cls.pieza1 = Pieza.objects.create(
            codigo="PZ-APB-001", descripcion="Filtro de aceite",
            cantidad_disponible=10, economico=cls.operador,
        )
        cls.pieza2 = Pieza.objects.create(
            codigo="PZ-APB-002", descripcion="Pastillas de freno",
            cantidad_disponible=5, economico=cls.operador,
        )

        # 2 pending, 1 approved
        cls.solicitud_pendiente_1 = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
            estado=SolicitudExtraccion.Estado.PENDIENTE,
        )
        SolicitudExtraccionPieza.objects.create(
            solicitud_extraccion=cls.solicitud_pendiente_1,
            pieza=cls.pieza1, cantidad_solicitada=3,
        )
        SolicitudExtraccionPieza.objects.create(
            solicitud_extraccion=cls.solicitud_pendiente_1,
            pieza=cls.pieza2, cantidad_solicitada=1,
        )

        cls.solicitud_pendiente_2 = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
            estado=SolicitudExtraccion.Estado.PENDIENTE,
        )

        cls.solicitud_aprobada = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
            estado=SolicitudExtraccion.Estado.APROBADA,
        )
        Aprobacion.objects.create(
            solicitud=cls.solicitud_aprobada,
            director=cls.director,
            decision=Aprobacion.Decision.APROBADA,
            observaciones="Aprobación previa",
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    # ── Auth: unauthenticated ─────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """GET /api/solicitudes/ without auth returns 401."""
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Spec 1: List (GET /api/solicitudes/) ─────────────────────────

    def test_list_all_roles_return_200(self):
        """DIRECTOR, TECNICO, and OPERADOR can all list solicitudes."""
        for user in (self.director, self.tecnico, self.operador):
            self._auth(user)
            response = self.client.get(self.LIST_URL)
            self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_list_pagination_shape(self):
        """GET returns paginated response with count, next, previous, results."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("count", data)
        self.assertIn("results", data)
        self.assertEqual(data["count"], 3)

    def test_list_returns_all_solicitudes(self):
        """All 3 solicitudes are returned without filter."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        self.assertEqual(len(data["results"]), 3)

    def test_list_response_shape(self):
        """List items contain id, estado, fecha_solicitud, tecnico_nombre, vehiculo_dominio, piezas_count."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        item = response.json()["results"][0]
        self.assertIn("id", item)
        self.assertIn("estado", item)
        self.assertIn("fecha_solicitud", item)
        self.assertIn("tecnico_nombre", item)
        self.assertIn("vehiculo_dominio", item)
        self.assertIn("piezas_count", item)

    def test_list_piezas_count_is_correct(self):
        """Solicitud with 2 piezas shows piezas_count=2."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL)
        data = response.json()
        pendientes = [s for s in data["results"] if s["estado"] == "pendiente"]
        pendiente_con_piezas = [s for s in pendientes if s["piezas_count"] > 0]
        self.assertEqual(len(pendiente_con_piezas), 1)
        self.assertEqual(pendiente_con_piezas[0]["piezas_count"], 2)

    def test_list_empty_no_solicitudes(self):
        """No matching solicitudes → count=0, results=[]."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "rechazada"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    def test_filter_by_estado_pendiente(self):
        """GET ?estado=pendiente returns only pendiente solicitudes."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "pendiente"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            self.assertEqual(item["estado"], "pendiente")

    def test_filter_by_estado_aprobada(self):
        """GET ?estado=aprobada returns only aprobada solicitudes."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"estado": "aprobada"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        for item in data["results"]:
            self.assertEqual(item["estado"], "aprobada")

    # ── Spec 1: Detail (GET /api/solicitudes/{id}/) ───────────────────

    def test_retrieve_returns_200(self):
        """GET /api/solicitudes/{id}/ returns solicitud detail."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_pendiente_1.id),
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["id"], self.solicitud_pendiente_1.id)
        self.assertEqual(data["estado"], "pendiente")

    def test_retrieve_not_found_returns_404(self):
        """GET /api/solicitudes/999/ returns 404."""
        self._auth(self.director)
        response = self.client.get(self.DETAIL_URL.format(pk=999))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_retrieve_includes_piezas(self):
        """Detail response includes piezas array with codigo, descripcion, cantidad_solicitada."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_pendiente_1.id),
        )
        data = response.json()
        self.assertIn("piezas", data)
        self.assertEqual(len(data["piezas"]), 2)
        pieza = data["piezas"][0]
        self.assertIn("codigo", pieza)
        self.assertIn("descripcion", pieza)
        self.assertIn("cantidad_solicitada", pieza)

    def test_retrieve_includes_tecnico(self):
        """Detail response includes tecnico object with id and username."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_pendiente_1.id),
        )
        data = response.json()
        self.assertIn("tecnico", data)
        self.assertIn("id", data["tecnico"])
        self.assertIn("username", data["tecnico"])

    def test_retrieve_includes_vehiculo(self):
        """Detail response includes vehiculo object with id, dominio, modelo."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_pendiente_1.id),
        )
        data = response.json()
        self.assertIn("vehiculo", data)
        self.assertIn("id", data["vehiculo"])
        self.assertIn("dominio", data["vehiculo"])
        self.assertIn("modelo", data["vehiculo"])

    def test_retrieve_approved_includes_aprobacion(self):
        """Detail for approved request includes aprobacion with estado, observaciones, director_nombre."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_aprobada.id),
        )
        data = response.json()
        self.assertIn("aprobacion", data)
        self.assertIsNotNone(data["aprobacion"])
        self.assertIn("estado", data["aprobacion"])
        self.assertIn("observaciones", data["aprobacion"])
        self.assertIn("director_nombre", data["aprobacion"])
        self.assertIn("fecha_decision", data["aprobacion"])

    def test_retrieve_pending_aprobacion_is_null(self):
        """Detail for pending request has aprobacion=null."""
        self._auth(self.director)
        response = self.client.get(
            self.DETAIL_URL.format(pk=self.solicitud_pendiente_1.id),
        )
        data = response.json()
        self.assertIn("aprobacion", data)
        self.assertIsNone(data["aprobacion"])

    # ── Spec 1: Aprobar (POST /api/solicitudes/{id}/aprobar/) ────────

    def test_approve_with_observations(self):
        """Director approves with observaciones → 200 + estado=aprobada + Aprobacion created."""
        self._auth(self.director)
        response = self.client.post(
            self.APROBAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {"observaciones": "Se autoriza la extracción"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["estado"], "aprobada")
        # Verify Aprobacion record in DB
        self.solicitud_pendiente_1.refresh_from_db()
        self.assertEqual(
            self.solicitud_pendiente_1.estado,
            SolicitudExtraccion.Estado.APROBADA,
        )
        self.assertTrue(hasattr(self.solicitud_pendiente_1, "aprobacion"))
        self.assertEqual(
            self.solicitud_pendiente_1.aprobacion.observaciones,
            "Se autoriza la extracción",
        )
        self.assertEqual(
            self.solicitud_pendiente_1.aprobacion.decision,
            Aprobacion.Decision.APROBADA,
        )

    def test_approve_without_observations(self):
        """Director approves with empty body → 200 + estado=aprobada + observaciones=''."""
        self._auth(self.director)
        response = self.client.post(
            self.APROBAR_URL.format(pk=self.solicitud_pendiente_2.id),
            {},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["estado"], "aprobada")
        self.solicitud_pendiente_2.refresh_from_db()
        self.assertEqual(
            self.solicitud_pendiente_2.estado,
            SolicitudExtraccion.Estado.APROBADA,
        )
        self.assertTrue(hasattr(self.solicitud_pendiente_2, "aprobacion"))
        self.assertEqual(
            self.solicitud_pendiente_2.aprobacion.observaciones,
            "",
        )

    # ── Spec 1: Rechazar (POST /api/solicitudes/{id}/rechazar/) ──────

    def test_reject_with_reason(self):
        """Director rejects with observaciones → 200 + estado=rechazada."""
        self._auth(self.director)
        response = self.client.post(
            self.RECHAZAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {"observaciones": "Falta presupuesto"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["estado"], "rechazada")
        self.solicitud_pendiente_1.refresh_from_db()
        self.assertEqual(
            self.solicitud_pendiente_1.estado,
            SolicitudExtraccion.Estado.RECHAZADA,
        )
        self.assertTrue(hasattr(self.solicitud_pendiente_1, "aprobacion"))
        self.assertEqual(
            self.solicitud_pendiente_1.aprobacion.decision,
            Aprobacion.Decision.RECHAZADA,
        )
        self.assertEqual(
            self.solicitud_pendiente_1.aprobacion.observaciones,
            "Falta presupuesto",
        )

    def test_reject_without_reason_returns_400(self):
        """Director rejects with empty observaciones → 400, solicitud remains pendiente."""
        self._auth(self.director)
        response = self.client.post(
            self.RECHAZAR_URL.format(pk=self.solicitud_pendiente_2.id),
            {"observaciones": ""},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.solicitud_pendiente_2.refresh_from_db()
        self.assertEqual(
            self.solicitud_pendiente_2.estado,
            SolicitudExtraccion.Estado.PENDIENTE,
        )

    def test_reject_without_observaciones_key_returns_400(self):
        """Director rejects without observaciones key → 400."""
        self._auth(self.director)
        response = self.client.post(
            self.RECHAZAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Spec 1: Permission — director-only on actions ─────────────────

    def test_technician_cannot_approve_returns_403(self):
        """TECNICO trying to approve → 403."""
        self._auth(self.tecnico)
        response = self.client.post(
            self.APROBAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {"observaciones": "Intento no autorizado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        # Verify estado unchanged
        self.solicitud_pendiente_1.refresh_from_db()
        self.assertEqual(
            self.solicitud_pendiente_1.estado,
            SolicitudExtraccion.Estado.PENDIENTE,
        )

    def test_operador_cannot_approve_returns_403(self):
        """OPERADOR trying to approve → 403."""
        self._auth(self.operador)
        response = self.client.post(
            self.APROBAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {"observaciones": "Intento no autorizado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_technician_cannot_reject_returns_403(self):
        """TECNICO trying to reject → 403."""
        self._auth(self.tecnico)
        response = self.client.post(
            self.RECHAZAR_URL.format(pk=self.solicitud_pendiente_1.id),
            {"observaciones": "Intento no autorizado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_approve_already_approved_returns_400(self):
        """Approving an already approved solicitud → 400."""
        self._auth(self.director)
        response = self.client.post(
            self.APROBAR_URL.format(pk=self.solicitud_aprobada.id),
            {"observaciones": "Segunda aprobación"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_approve_nonexistent_returns_404(self):
        """Approving non-existent solicitud → 404."""
        self._auth(self.director)
        response = self.client.post(
            self.APROBAR_URL.format(pk=999),
            {"observaciones": "No existe"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── Spec 2: InformeSerializer includes solicitud_extraccion ──────

    def test_informe_detail_includes_solicitud_extraccion(self):
        """GET /api/informes/{id}/ with solicitud → solicitud_extraccion present."""
        self._auth(self.director)
        response = self.client.get(f"/api/informes/{self.informe.id}/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("solicitud_extraccion", data)
        self.assertIsNotNone(data["solicitud_extraccion"])
        self.assertEqual(data["solicitud_extraccion"]["estado"], "pendiente")

    def test_informe_detail_no_solicitud_returns_null(self):
        """GET /api/informes/{id}/ without solicitud → solicitud_extraccion=null."""
        self._auth(self.director)
        response = self.client.get(
            f"/api/informes/{self.informe_sin_solicitud.id}/",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("solicitud_extraccion", data)
        self.assertIsNone(data["solicitud_extraccion"])


class SolicitudExtraccionSearchTest(APITestCase):
    """Tests for ?search= on SolicitudExtraccionViewSet."""

    LIST_URL = "/api/solicitudes/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_sch", email="dir_sch@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_sch", email="tec_sch@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        operador = Usuario.objects.create_user(
            username="op_sch", email="op_sch@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula="SCH-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=operador,
        )
        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para search test",
        )
        cls.informe = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            observaciones="Search test informe",
            fecha_mantenimiento=date(2026, 6, 15),
        )
        cls.solicitud = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
            estado=SolicitudExtraccion.Estado.PENDIENTE,
        )
        cls.solicitud2 = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
            estado=SolicitudExtraccion.Estado.APROBADA,
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    def test_search_by_vehiculo_matricula(self):
        """GET /api/solicitudes/?search=SCH-TEST returns solicitudes for that vehicle."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "SCH-TEST"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 2)

    def test_search_by_tecnico_username(self):
        """GET /api/solicitudes/?search=tec_sch returns solicitudes by that tecnico."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "tec_sch"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 2)

    def test_search_no_results_returns_empty(self):
        """GET /api/solicitudes/?search=ZZZZZ returns count=0."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": "ZZZZZZNOSUCH"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data["count"], 0)
        self.assertEqual(data["results"], [])

    def test_search_empty_returns_all(self):
        """GET /api/solicitudes/?search= (empty) returns all solicitudes."""
        self._auth(self.director)
        response = self.client.get(self.LIST_URL, {"search": ""})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertGreater(data["count"], 0)
