"""Tests for InformeMantenimiento estado field, transitions, PATCH, and @actions.

Covers all spec scenarios from progreso-mantenimiento-solicitudes:
- Estado field default, choices, str display
- Estado transitions (en_curso -> completado, en_curso -> cancelado, invalid)
- PATCH endpoint (restricted fields, estado + observaciones)
- completar action (success, already completed, not found)
- solicitudes action (POST create, GET list, reject on completed)
- Backward compat with existing create flow
"""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva,
    InformeMantenimiento,
    Pieza,
    SolicitudExtraccion,
    SolicitudExtraccionPieza,
    Vehiculo,
)


# =============================================================================
# Model Tests (Task 1.1)
# =============================================================================


class InformeEstadoModelTest(APITestCase):
    """Tests for the estado field on InformeMantenimiento model."""

    @classmethod
    def setUpTestData(cls):
        cls.tecnico = Usuario.objects.create_user(
            username="tec_est", email="tec_est@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_est", email="op_est@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula="EST-TEST", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )
        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para test estado",
        )

    # ── RED: These tests reference InformeMantenimiento.estado which does NOT exist yet ──

    def test_default_estado_is_en_curso(self):
        """New InformeMantenimiento defaults to estado='en_curso'."""
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Test default estado",
            fecha_mantenimiento=date(2026, 6, 15),
        )
        # This assertion will FAIL until estado field is added to the model
        self.assertEqual(informe.estado, "en_curso")

    def test_estado_display_values(self):
        """estado field has correct display values for each choice."""
        for estado_value, estado_label in [
            ("en_curso", "En Curso"),
            ("completado", "Completado"),
            ("cancelado", "Cancelado"),
        ]:
            informe = InformeMantenimiento.objects.create(
                alerta_preventiva=self.alerta,
                tecnico=self.tecnico,
                estado=estado_value,
                observaciones=f"Test {estado_value}",
                fecha_mantenimiento=date(2026, 6, 15),
            )
            self.assertEqual(informe.estado, estado_value)
            self.assertEqual(informe.get_estado_display(), estado_label)


# =============================================================================
# API Tests (Task 2.1 & 2.2)
# =============================================================================


class InformeEstadoAPITest(APITestCase):
    """Integration tests for InformeViewSet PATCH, completar, solicitudes."""

    LIST_URL = "/api/informes/"
    DETAIL_URL = "/api/informes/{pk}/"
    COMPLETAR_URL = "/api/informes/{pk}/completar/"
    SOLICITUDES_URL = "/api/informes/{pk}/solicitudes/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="dir_est", email="dir_est@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="tec_est2", email="tec_est2@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="op_est2", email="op_est2@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.economico = Usuario.objects.create_user(
            username="eco_est", email="eco_est@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="EST-API", modelo="Test",
            brand="Test", estado="activo",
            operador=cls.operador,
        )

        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para test API estado",
        )

        cls.pieza1 = Pieza.objects.create(
            codigo="PZ-EST-001",
            descripcion="Filtro de aceite",
            cantidad_disponible=10,
            economico=cls.economico,
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    # ── PATCH tests ─────────────────────────────────────────────────

    def test_patch_estado_completado(self):
        """PATCH estado=completado on en_curso informe → 200."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "completado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        informe.refresh_from_db()
        self.assertEqual(informe.estado, "completado")

    def test_patch_estado_cancelado(self):
        """PATCH estado=cancelado on en_curso informe → 200."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "cancelado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        informe.refresh_from_db()
        self.assertEqual(informe.estado, "cancelado")

    def test_patch_reverse_transition_rejected(self):
        """PATCH from completado back to en_curso → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Completado",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="completado",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "en_curso"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_patch_same_estado_idempotent(self):
        """PATCH same estado again → 200 (idempotent)."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Completado",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="completado",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "completado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_patch_atomic_update_estado_and_observaciones(self):
        """PATCH with both estado and observaciones → both update."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Antes",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "completado", "observaciones": "Despues"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        informe.refresh_from_db()
        self.assertEqual(informe.estado, "completado")
        self.assertEqual(informe.observaciones, "Despues")

    def test_patch_reject_read_only_field(self):
        """PATCH trying to change read-only field → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Test",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"fecha_mantenimiento": "2026-07-01", "estado": "completado"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_patch_invalid_estado_value(self):
        """PATCH with invalid estado value → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Test",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.patch(
            self.DETAIL_URL.format(pk=informe.id),
            {"estado": "invalido"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_patch_estado_in_response(self):
        """GET /api/informes/{id}/ includes estado in response."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Test",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.get(self.DETAIL_URL.format(pk=informe.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("estado", response.json())
        self.assertEqual(response.json()["estado"], "en_curso")

    # ── completar action tests ───────────────────────────────────────

    def test_completar_success(self):
        """POST /completar/ marks informe as completado and alerta as completada."""
        self._auth(self.tecnico)
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            estado=AlertaPreventiva.Estado.EN_CURSO,
        )
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=self.tecnico,
            observaciones="Para completar",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.post(
            self.COMPLETAR_URL.format(pk=informe.id),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        informe.refresh_from_db()
        self.assertEqual(informe.estado, "completado")
        alerta.refresh_from_db()
        self.assertEqual(alerta.estado, AlertaPreventiva.Estado.COMPLETADA)

    def test_completar_already_completed(self):
        """POST /completar/ on already completed informe → 200 (idempotent)."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Ya completado",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="completado",
        )
        response = self.client.post(
            self.COMPLETAR_URL.format(pk=informe.id),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_completar_not_found(self):
        """POST /completar/ on non-existent informe → 404."""
        self._auth(self.tecnico)
        response = self.client.post(
            self.COMPLETAR_URL.format(pk=99999),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_completar_en_curso_to_completado(self):
        """POST /completar/ marks informe as completado from en_curso."""
        self._auth(self.tecnico)
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            estado=AlertaPreventiva.Estado.EN_CURSO,
        )
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=self.tecnico,
            observaciones="En curso now",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.post(
            self.COMPLETAR_URL.format(pk=informe.id),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # ── solicitudes action (POST) tests ──────────────────────────────

    def test_solicitudes_create_on_en_curso(self):
        """POST solicitudes on en_curso informe → 201 with created solicitud."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        payload = {
            "piezas": [
                {"pieza_id": self.pieza1.id, "cantidad_solicitada": 3},
            ],
        }
        response = self.client.post(
            self.SOLICITUDES_URL.format(pk=informe.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertIn("id", data)
        self.assertEqual(data["estado"], "pendiente")

        # Verify DB
        solicitud = SolicitudExtraccion.objects.get(pk=data["id"])
        self.assertEqual(solicitud.informe_mantenimiento, informe)
        self.assertEqual(solicitud.piezas_solicitadas.count(), 1)
        sep = solicitud.piezas_solicitadas.first()
        self.assertEqual(sep.pieza, self.pieza1)
        self.assertEqual(sep.cantidad_solicitada, 3)

    def test_solicitudes_create_on_completado_rejected(self):
        """POST solicitudes on completado informe → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Ya terminado",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="completado",
        )
        payload = {
            "piezas": [
                {"pieza_id": self.pieza1.id, "cantidad_solicitada": 2},
            ],
        }
        response = self.client.post(
            self.SOLICITUDES_URL.format(pk=informe.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_solicitudes_create_on_cancelado_rejected(self):
        """POST solicitudes on cancelado informe → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="Cancelado",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="cancelado",
        )
        payload = {
            "piezas": [
                {"pieza_id": self.pieza1.id, "cantidad_solicitada": 2},
            ],
        }
        response = self.client.post(
            self.SOLICITUDES_URL.format(pk=informe.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_solicitudes_invalid_data_rejected(self):
        """POST solicitudes with cantidad=0 → 400."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        payload = {
            "piezas": [
                {"pieza_id": self.pieza1.id, "cantidad_solicitada": 0},
            ],
        }
        response = self.client.post(
            self.SOLICITUDES_URL.format(pk=informe.id),
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_solicitudes_list(self):
        """GET solicitudes returns list of solicitudes for informe."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        # Create 2 solicitudes
        solicitud1 = SolicitudExtraccion.objects.create(
            informe_mantenimiento=informe,
        )
        SolicitudExtraccionPieza.objects.create(
            solicitud_extraccion=solicitud1,
            pieza=self.pieza1,
            cantidad_solicitada=2,
        )
        solicitud2 = SolicitudExtraccion.objects.create(
            informe_mantenimiento=informe,
        )
        SolicitudExtraccionPieza.objects.create(
            solicitud_extraccion=solicitud2,
            pieza=self.pieza1,
            cantidad_solicitada=1,
        )

        response = self.client.get(
            self.SOLICITUDES_URL.format(pk=informe.id),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(len(data), 2)

    def test_solicitudes_empty_list(self):
        """GET solicitudes on informe with none → []."""
        self._auth(self.tecnico)
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones="En curso",
            fecha_mantenimiento=date(2026, 6, 15),
            estado="en_curso",
        )
        response = self.client.get(
            self.SOLICITUDES_URL.format(pk=informe.id),
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertEqual(data, [])

    # ── Backward compat: existing create flow ────────────────────────

    def test_create_informe_backward_compat(self):
        """POST /api/alertas/{id}/informe/ still works (backward compat)."""
        self._auth(self.tecnico)
        pendiente_alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Backward compat test",
        )
        payload = {
            "observaciones": "Backward compat",
            "fecha_mantenimiento": "2026-06-15",
        }
        response = self.client.post(
            f"/api/alertas/{pendiente_alerta.id}/informe/",
            payload,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data["observaciones"], "Backward compat")
        # Should include estado default
        self.assertIn("estado", data)
        self.assertEqual(data["estado"], "en_curso")
