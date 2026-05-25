"""Tests for role-based permissions — Vehiculo edit and Informe CRUD.

Covers spec domains: vehiculos-edit (R1-R2) and informes-mantenimiento-full-crud (R4-R6).
"""

from datetime import date

from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import (
    AlertaPreventiva, InformeMantenimiento, Vehiculo,
)


class VehiculoEditPermisosTest(APITestCase):
    """Vehiculo PUT/PATCH permission tests per role."""

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="ve_dir", email="ve_dir@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.operador = Usuario.objects.create_user(
            username="ve_op", email="ve_op@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="ve_tec", email="ve_tec@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.economico = Usuario.objects.create_user(
            username="ve_eco", email="ve_eco@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="EDIT-TEST",
            modelo="EditTest",
            brand="Test",
            estado="activo",
            operador=cls.operador,
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    @property
    def update_url(self):
        return f"/api/vehiculos/{self.vehiculo.id}/"

    # ── R2a: OPERADOR can edit ────────────────────────────────────────

    def test_operador_put_returns_200(self):
        """OPERADOR can PUT /api/vehiculos/{id}/ — 200."""
        self._auth(self.operador)
        response = self.client.put(self.update_url, {
            "matricula": "EDIT-TEST",
            "modelo": "Updated",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.vehiculo.refresh_from_db()
        self.assertEqual(self.vehiculo.modelo, "Updated")

    def test_operador_patch_returns_200(self):
        """OPERADOR can PATCH /api/vehiculos/{id}/ — 200."""
        self._auth(self.operador)
        response = self.client.patch(self.update_url, {
            "modelo": "Patched",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.vehiculo.refresh_from_db()
        self.assertEqual(self.vehiculo.modelo, "Patched")

    # ── R2b: DIRECTOR can edit ────────────────────────────────────────

    def test_director_put_returns_200(self):
        """DIRECTOR can PUT /api/vehiculos/{id}/ — 200."""
        self._auth(self.director)
        response = self.client.put(self.update_url, {
            "matricula": "EDIT-TEST",
            "modelo": "DirUpdated",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.vehiculo.refresh_from_db()
        self.assertEqual(self.vehiculo.modelo, "DirUpdated")

    def test_director_patch_estado_returns_200(self):
        """DIRECTOR can PATCH estado → en_taller — 200 (R2b spec)."""
        self._auth(self.director)
        response = self.client.patch(self.update_url, {
            "estado": "en_taller",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.vehiculo.refresh_from_db()
        self.assertEqual(self.vehiculo.estado, "en_taller")

    # ── R2c: ECONOMICO denied ─────────────────────────────────────────

    def test_economico_put_returns_403(self):
        """ECONOMICO PUT /api/vehiculos/{id}/ — 403."""
        self._auth(self.economico)
        response = self.client.put(self.update_url, {
            "matricula": "EDIT-TEST",
            "modelo": "ShouldNotWork",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_tecnico_put_returns_403(self):
        """TECNICO PUT /api/vehiculos/{id}/ — 403."""
        self._auth(self.tecnico)
        response = self.client.put(self.update_url, {
            "matricula": "EDIT-TEST",
            "modelo": "ShouldNotWork",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── R2d: Unauthenticated denied ───────────────────────────────────

    def test_unauthorized_put_returns_401(self):
        """Unauthenticated PUT /api/vehiculos/{id}/ — 401."""
        response = self.client.put(self.update_url, {
            "matricula": "EDIT-TEST",
            "modelo": "ShouldNotWork",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── R2e: Invalid data ─────────────────────────────────────────────

    def test_operador_put_empty_matricula_returns_400(self):
        """OPERADOR PUT with empty matrícula — 400."""
        self._auth(self.operador)
        response = self.client.put(self.update_url, {
            "matricula": "",
            "modelo": "Test",
            "estado": "activo",
            "operador": self.operador.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ── GET still works for all roles ─────────────────────────────────

    def test_tecnico_get_returns_200(self):
        """TECNICO can still GET vehicle detail — 200."""
        self._auth(self.tecnico)
        response = self.client.get(self.update_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)


class InformeCRUDPermisosTest(APITestCase):
    """Informe CRUD permission tests per role."""

    LIST_URL = "/api/informes/"

    @classmethod
    def setUpTestData(cls):
        cls.director = Usuario.objects.create_user(
            username="inf_dir", email="inf_dir@test.com",
            password="test123", rol=Usuario.Rol.DIRECTOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username="inf_tec", email="inf_tec@test.com",
            password="test123", rol=Usuario.Rol.TECNICO,
        )
        cls.operador = Usuario.objects.create_user(
            username="inf_op", email="inf_op@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )
        cls.economico = Usuario.objects.create_user(
            username="inf_eco", email="inf_eco@test.com",
            password="test123", rol=Usuario.Rol.ECONOMICO,
        )

        cls.operador_veh = Usuario.objects.create_user(
            username="inf_opv", email="inf_opv@test.com",
            password="test123", rol=Usuario.Rol.OPERADOR,
        )

        cls.vehiculo = Vehiculo.objects.create(
            matricula="INF-CRUD", modelo="CrudTest",
            brand="Test", estado="activo",
            operador=cls.operador_veh,
        )

        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-06-01T00:00:00Z",
            detalle="Alerta para test CRUD",
        )

        cls.informe = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            observaciones="Informe preexistente",
            fecha_mantenimiento=date(2026, 6, 15),
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    @property
    def detail_url(self):
        return f"/api/informes/{self.informe.id}/"

    # ── R6a: TECNICO can create ───────────────────────────────────────

    def test_tecnico_create_returns_201(self):
        """TECNICO can POST /api/informes/ — 201."""
        self._auth(self.tecnico)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": self.alerta.id,
            "observaciones": "Nuevo informe desde test",
            "fecha_mantenimiento": "2026-07-01",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertEqual(data["observaciones"], "Nuevo informe desde test")

    # ── R6a: DIRECTOR can create ──────────────────────────────────────

    def test_director_create_returns_201(self):
        """DIRECTOR can POST /api/informes/ — 201."""
        self._auth(self.director)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": self.alerta.id,
            "observaciones": "Informe del director",
            "fecha_mantenimiento": "2026-07-05",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    # ── R6d: OPERADOR denied ──────────────────────────────────────────

    def test_operador_create_returns_403(self):
        """OPERADOR POST /api/informes/ — 403."""
        self._auth(self.operador)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": self.alerta.id,
            "observaciones": "No debería crear",
            "fecha_mantenimiento": "2026-07-01",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_economico_create_returns_403(self):
        """ECONOMICO POST /api/informes/ — 403."""
        self._auth(self.economico)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": self.alerta.id,
            "observaciones": "No debería crear",
            "fecha_mantenimiento": "2026-07-01",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── R6f: Unauthenticated denied ───────────────────────────────────

    def test_unauthorized_create_returns_401(self):
        """Unauthenticated POST /api/informes/ — 401."""
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": self.alerta.id,
            "observaciones": "No auth",
            "fecha_mantenimiento": "2026-07-01",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── R6b: TECNICO/DIRECTOR can update ──────────────────────────────

    def test_tecnico_put_returns_200(self):
        """TECNICO PUT /api/informes/{id}/ — 200."""
        self._auth(self.tecnico)
        response = self.client.put(self.detail_url, {
            "observaciones": "Actualizado por técnico",
            "fecha_mantenimiento": "2026-06-20",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.informe.refresh_from_db()
        self.assertEqual(self.informe.observaciones, "Actualizado por técnico")

    def test_director_patch_returns_200(self):
        """DIRECTOR PATCH /api/informes/{id}/ — 200."""
        self._auth(self.director)
        response = self.client.patch(self.detail_url, {
            "observaciones": "Actualizado por director",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.informe.refresh_from_db()
        self.assertEqual(self.informe.observaciones, "Actualizado por director")

    def test_operador_put_returns_403(self):
        """OPERADOR PUT /api/informes/{id}/ — 403."""
        self._auth(self.operador)
        response = self.client.put(self.detail_url, {
            "observaciones": "No debería",
            "fecha_mantenimiento": "2026-06-20",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_economico_patch_returns_403(self):
        """ECONOMICO PATCH /api/informes/{id}/ — 403."""
        self._auth(self.economico)
        response = self.client.patch(self.detail_url, {
            "observaciones": "No debería",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── R6c: DIRECTOR can delete ──────────────────────────────────────

    def test_director_delete_returns_204(self):
        """DIRECTOR DELETE /api/informes/{id}/ — 204 (no solicitudes)."""
        self._auth(self.director)
        response = self.client.delete(self.detail_url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_tecnico_delete_returns_204(self):
        """TECNICO DELETE /api/informes/{id}/ — 204 (no solicitudes)."""
        # Create a fresh informe for this test
        alerta2 = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada="2026-07-01T00:00:00Z",
        )
        informe2 = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta2,
            tecnico=self.tecnico,
            observaciones="Para eliminar",
            fecha_mantenimiento=date(2026, 7, 10),
        )
        self._auth(self.tecnico)
        response = self.client.delete(f"/api/informes/{informe2.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_operador_delete_returns_403(self):
        """OPERADOR DELETE /api/informes/{id}/ — 403."""
        # Refresh the object if it was deleted in a previous test
        informe = self._get_fresh_informe()
        self._auth(self.operador)
        response = self.client.delete(f"/api/informes/{informe.id}/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_economico_delete_returns_403(self):
        """ECONOMICO DELETE /api/informes/{id}/ — 403."""
        informe = self._get_fresh_informe()
        self._auth(self.economico)
        response = self.client.delete(f"/api/informes/{informe.id}/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    # ── R6e: Delete with solicitudes = 409 ────────────────────────────

    def test_director_delete_with_solicitudes_returns_409(self):
        """DIRECTOR DELETE informe with SolicitudExtraccion — 409 Conflict."""
        from smpv.maintenance.models import SolicitudExtraccion
        informe = self._get_fresh_informe()
        SolicitudExtraccion.objects.create(
            informe_mantenimiento=informe,
        )
        self._auth(self.director)
        response = self.client.delete(f"/api/informes/{informe.id}/")
        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    # ── created_by auto-assignment ────────────────────────────────────

    def test_tecnico_create_sets_created_by(self):
        """POST /api/informes/ sets created_by to current user."""
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.CAMBIO_PIEZA,
            fecha_programada="2026-08-01T00:00:00Z",
        )
        self._auth(self.tecnico)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": alerta.id,
            "observaciones": "Verificar created_by",
            "fecha_mantenimiento": "2026-08-15",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertIsNotNone(data.get("created_by"))
        self.assertEqual(data["created_by"]["id"], self.tecnico.id)
        self.assertEqual(data["created_by"]["username"], self.tecnico.username)

    def test_director_create_sets_created_by(self):
        """Creating informe as DIRECTOR sets created_by = director."""
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.ALERTA_CONSUMO,
            fecha_programada="2026-09-01T00:00:00Z",
        )
        self._auth(self.director)
        response = self.client.post(self.LIST_URL, {
            "alerta_preventiva": alerta.id,
            "observaciones": "Director created",
            "fecha_mantenimiento": "2026-09-10",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        data = response.json()
        self.assertIsNotNone(data.get("created_by"))
        self.assertEqual(data["created_by"]["id"], self.director.id)

    # ── Helpers ───────────────────────────────────────────────────────

    def _get_fresh_informe(self):
        """Return a fresh informe for tests that may have deleted setUp."""
        try:
            InformeMantenimiento.objects.get(pk=self.informe.pk)
            return self.informe
        except InformeMantenimiento.DoesNotExist:
            pass
        # Recreate if deleted
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada="2026-10-01T00:00:00Z",
        )
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=self.tecnico,
            observaciones="Recreated informe",
            fecha_mantenimiento=date(2026, 10, 15),
        )
        return informe
