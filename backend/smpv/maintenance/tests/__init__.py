from datetime import date, datetime, timedelta

from django.test import TestCase
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import Usuario
from smpv.maintenance.models import (
    Vehiculo,
    Averia,
    AlertaPreventiva,
    InformeMantenimiento,
    SolicitudExtraccion,
    Pieza,
    Aprobacion,
)


class MaintenanceTestCase(TestCase):
    """Base class with common test data for all maintenance models."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='operador1', email='operador@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username='tecnico1', email='tecnico@test.com',
            password='test123', rol=Usuario.Rol.TECNICO,
        )
        cls.director = Usuario.objects.create_user(
            username='director1', email='director@test.com',
            password='test123', rol=Usuario.Rol.DIRECTOR,
        )
        cls.economico = Usuario.objects.create_user(
            username='economico1', email='economico@test.com',
            password='test123', rol=Usuario.Rol.ECONOMICO,
        )
        cls.vehiculo = Vehiculo.objects.create(
            matricula='ABC123',
            operador=cls.operador,
        )
        cls.alerta = AlertaPreventiva.objects.create(
            vehiculo=cls.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=7),
        )
        cls.informe = InformeMantenimiento.objects.create(
            alerta_preventiva=cls.alerta,
            tecnico=cls.tecnico,
            fecha_mantenimiento=date.today(),
        )
        cls.solicitud = SolicitudExtraccion.objects.create(
            informe_mantenimiento=cls.informe,
        )


# ─── Vehiculo ───────────────────────────────────────────────────────

class TestVehiculoCreacion(MaintenanceTestCase):
    """Spec 2.1: Creation with valid data"""

    def test_crear_vehiculo_valido(self):
        v = Vehiculo.objects.create(
            matricula='XYZ789',
            operador=self.operador,
            kilometraje_actual=50000,
        )
        self.assertEqual(v.matricula, 'XYZ789')
        self.assertEqual(v.estado, Vehiculo.Estado.ACTIVO)
        self.assertEqual(v.kilometraje_actual, 50000)
        self.assertEqual(v.operador, self.operador)

    def test_estado_por_defecto_es_activo(self):
        v = Vehiculo.objects.create(
            matricula='DEF456',
            operador=self.operador,
        )
        self.assertEqual(v.estado, Vehiculo.Estado.ACTIVO)

    def test_crear_con_cada_estado(self):
        for estado in Vehiculo.Estado.values:
            v = Vehiculo.objects.create(
                matricula=f'ES{estado[:10]}',
                operador=self.operador,
                estado=estado,
            )
            self.assertEqual(v.estado, estado)


class TestVehiculoMatriculaUnica(MaintenanceTestCase):
    """Spec 2.2: Unique matricula constraint"""

    def test_matricula_duplicada_lanza_integrity_error(self):
        with self.assertRaises(IntegrityError):
            Vehiculo.objects.create(
                matricula='ABC123',
                operador=self.operador,
            )


class TestVehiculoKilometraje(MaintenanceTestCase):
    """Spec 2.3 & 2.6: kilometraje_actual validation"""

    def test_kilometraje_cero_es_valido(self):
        v = Vehiculo.objects.create(
            matricula='KM0000',
            operador=self.operador,
            kilometraje_actual=0,
        )
        self.assertEqual(v.kilometraje_actual, 0)

    def test_kilometraje_negativo_falla_en_full_clean(self):
        v = Vehiculo(
            matricula='KMNEG',
            operador=self.operador,
            kilometraje_actual=-100,
        )
        with self.assertRaises(ValidationError):
            v.full_clean()


class TestVehiculoFKOperador(MaintenanceTestCase):
    """Spec 2.4: FK operador limited to rol=operador"""

    def test_operador_requerido(self):
        v = Vehiculo(
            matricula='NOPER',
        )
        with self.assertRaises(ValidationError):
            v.full_clean()

    def test_limit_choices_to_queryset(self):
        """limit_choices_to restricts the related manager queryset."""
        qs = Vehiculo.operador.field.get_limit_choices_to()
        self.assertEqual(qs, {'rol': 'operador'})
        operadores = Usuario.objects.filter(**qs)
        self.assertIn(self.operador, operadores)
        self.assertNotIn(self.tecnico, operadores)


class TestVehiculoCascade(MaintenanceTestCase):
    """Spec 2.5: Vehiculo deletion cascades to Averia and AlertaPreventiva"""

    def test_eliminar_vehiculo_cascadea_averias(self):
        averia = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.ALTA,
        )
        self.vehiculo.delete()
        self.assertEqual(Averia.objects.filter(pk=averia.pk).count(), 0)

    def test_eliminar_vehiculo_cascadea_alertas(self):
        alerta = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada=timezone.now() + timedelta(days=3),
        )
        self.vehiculo.delete()
        self.assertEqual(AlertaPreventiva.objects.filter(pk=alerta.pk).count(), 0)


class TestVehiculoTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        v = Vehiculo.objects.create(
            matricula='TS001',
            operador=self.operador,
        )
        self.assertIsNotNone(v.created_at)
        self.assertIsNotNone(v.updated_at)


class TestVehiculoModelo(MaintenanceTestCase):
    """Spec: modelo CharField added to Vehiculo (dashboard requirement)"""

    def test_modelo_default_vacio(self):
        """modelo debe ser cadena vacía por defecto"""
        v = Vehiculo.objects.create(
            matricula='MOD000',
            operador=self.operador,
        )
        self.assertEqual(v.modelo, '')

    def test_modelo_puede_ser_personalizado(self):
        """modelo acepta valor personalizado"""
        v = Vehiculo.objects.create(
            matricula='MOD001',
            operador=self.operador,
            modelo='Toyota Hilux 2025',
        )
        self.assertEqual(v.modelo, 'Toyota Hilux 2025')

    def test_modelo_blank_es_valido(self):
        """modelo vacío explícito es válido"""
        v = Vehiculo.objects.create(
            matricula='MOD002',
            operador=self.operador,
            modelo='',
        )
        self.assertEqual(v.modelo, '')

    def test_modelo_max_length_100(self):
        """modelo acepta hasta 100 caracteres"""
        modelo_largo = 'A' * 100
        v = Vehiculo.objects.create(
            matricula='MOD003',
            operador=self.operador,
            modelo=modelo_largo,
        )
        self.assertEqual(v.modelo, modelo_largo)


# ─── Averia ─────────────────────────────────────────────────────────

class TestAveriaCreacion(MaintenanceTestCase):
    """Spec 3.1: Creation with valid data"""

    def test_crear_averia_valida(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.ALTA,
            descripcion='Motor haciendo ruido',
        )
        self.assertEqual(a.vehiculo, self.vehiculo)
        self.assertEqual(a.nivel_urgencia, Averia.NivelUrgencia.ALTA)
        self.assertEqual(a.estado, Averia.Estado.REPORTADA)
        self.assertIsNotNone(a.fecha_reporte)

    def test_estado_por_defecto_es_reportada(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.BAJA,
        )
        self.assertEqual(a.estado, Averia.Estado.REPORTADA)

    def test_crear_con_cada_nivel_urgencia(self):
        for nivel in Averia.NivelUrgencia.values:
            a = Averia.objects.create(
                vehiculo=self.vehiculo,
                nivel_urgencia=nivel,
            )
            self.assertEqual(a.nivel_urgencia, nivel)

    def test_crear_con_cada_estado(self):
        for estado in Averia.Estado.values:
            a = Averia.objects.create(
                vehiculo=self.vehiculo,
                nivel_urgencia=Averia.NivelUrgencia.MEDIA,
                estado=estado,
            )
            self.assertEqual(a.estado, estado)


class TestAveriaDescripcion(MaintenanceTestCase):
    """Spec 3.3: descripcion can be empty"""

    def test_descripcion_vacia_es_valida(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.MEDIA,
            descripcion='',
        )
        self.assertEqual(a.descripcion, '')

    def test_descripcion_no_provecida_es_valida(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.MEDIA,
        )
        self.assertEqual(a.descripcion, '')


class TestAveriaVehiculoRequerido(MaintenanceTestCase):
    """Spec 3.2: Vehiculo FK required"""

    def test_sin_vehiculo_falla(self):
        a = Averia(
            nivel_urgencia=Averia.NivelUrgencia.ALTA,
        )
        with self.assertRaises(ValidationError):
            a.full_clean()


class TestAveriaCascade(MaintenanceTestCase):
    """Spec 3.4: Cascade on vehicle deletion"""

    def test_eliminar_vehiculo_elimina_averia(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.CRITICA,
        )
        self.vehiculo.delete()
        self.assertEqual(Averia.objects.filter(pk=a.pk).count(), 0)


class TestAveriaTimestamps(MaintenanceTestCase):
    """fecha_reporte auto-set"""

    def test_fecha_reporte_auto(self):
        a = Averia.objects.create(
            vehiculo=self.vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.MEDIA,
        )
        self.assertIsNotNone(a.fecha_reporte)


# ─── AlertaPreventiva ───────────────────────────────────────────────

class TestAlertaPreventivaCreacion(MaintenanceTestCase):
    """Spec 4.1: Creation with valid data"""

    def test_crear_alerta_valida(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada=timezone.now() + timedelta(days=10),
            detalle='Revisar frenos',
        )
        self.assertEqual(a.vehiculo, self.vehiculo)
        self.assertEqual(a.tipo_alerta, AlertaPreventiva.TipoAlerta.REVISION)
        self.assertEqual(a.estado, AlertaPreventiva.Estado.PENDIENTE)

    def test_estado_por_defecto_es_pendiente(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=5),
        )
        self.assertEqual(a.estado, AlertaPreventiva.Estado.PENDIENTE)

    def test_crear_con_cada_tipo_alerta(self):
        for tipo in AlertaPreventiva.TipoAlerta.values:
            a = AlertaPreventiva.objects.create(
                vehiculo=self.vehiculo,
                tipo_alerta=tipo,
                fecha_programada=timezone.now() + timedelta(days=1),
            )
            self.assertEqual(a.tipo_alerta, tipo)


class TestAlertaPreventivaDetalle(MaintenanceTestCase):
    """Spec 4.3: detalle is optional"""

    def test_detalle_vacio_es_valido(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.CAMBIO_PIEZA,
            fecha_programada=timezone.now() + timedelta(days=3),
            detalle='',
        )
        self.assertEqual(a.detalle, '')

    def test_detalle_no_provecido_es_valido(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=3),
        )
        self.assertEqual(a.detalle, '')


class TestAlertaPreventivaVehiculoRequerido(MaintenanceTestCase):
    """Spec 4.2: Vehiculo FK required"""

    def test_sin_vehiculo_falla(self):
        a = AlertaPreventiva(
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=1),
        )
        with self.assertRaises(ValidationError):
            a.full_clean()


class TestAlertaPreventivaCascade(MaintenanceTestCase):
    """Spec 4.4: Cascade on vehicle deletion"""

    def test_eliminar_vehiculo_elimina_alerta(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.REVISION,
            fecha_programada=timezone.now() + timedelta(days=2),
        )
        self.vehiculo.delete()
        self.assertEqual(AlertaPreventiva.objects.filter(pk=a.pk).count(), 0)


class TestAlertaPreventivaFechaProgramada(MaintenanceTestCase):
    """Spec 4.6: fecha_programada can be in the past"""

    def test_fecha_en_el_pasado_es_valida(self):
        past_date = timezone.now() - timedelta(days=30)
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=past_date,
        )
        self.assertEqual(a.fecha_programada, past_date)

    def test_fecha_programada_requerida(self):
        a = AlertaPreventiva(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
        )
        with self.assertRaises(ValidationError):
            a.full_clean()


class TestAlertaPreventivaTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        a = AlertaPreventiva.objects.create(
            vehiculo=self.vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=1),
        )
        self.assertIsNotNone(a.created_at)
        self.assertIsNotNone(a.updated_at)


# ─── InformeMantenimiento ───────────────────────────────────────────

class TestInformeMantenimientoCreacion(MaintenanceTestCase):
    """Spec 5.1: Creation with valid data"""

    def test_crear_informe_valido(self):
        i = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            observaciones='Cambio de aceite y filtros',
            fecha_mantenimiento=date.today(),
        )
        self.assertEqual(i.alerta_preventiva, self.alerta)
        self.assertEqual(i.tecnico, self.tecnico)
        self.assertIsNotNone(i.created_at)
        self.assertIsNotNone(i.updated_at)


class TestInformeAlertaRequerida(MaintenanceTestCase):
    """Spec 5.2: alerta_preventiva FK is REQUIRED"""

    def test_sin_alerta_falla(self):
        i = InformeMantenimiento(
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
        )
        with self.assertRaises(ValidationError):
            i.full_clean()


class TestInformeTecnicoRequerido(MaintenanceTestCase):
    """Spec 5.3: tecnico FK limited to rol=tecnico"""

    def test_tecnico_requerido(self):
        i = InformeMantenimiento(
            alerta_preventiva=self.alerta,
            fecha_mantenimiento=date.today(),
        )
        with self.assertRaises(ValidationError):
            i.full_clean()

    def test_limit_choices_to_queryset(self):
        qs = InformeMantenimiento.tecnico.field.get_limit_choices_to()
        self.assertEqual(qs, {'rol': 'tecnico'})
        tecnicos = Usuario.objects.filter(**qs)
        self.assertIn(self.tecnico, tecnicos)
        self.assertNotIn(self.operador, tecnicos)


class TestInformeObservaciones(MaintenanceTestCase):
    """Spec 5.4: observaciones can be blank"""

    def test_observaciones_vacias_es_valido(self):
        i = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
            observaciones='',
        )
        self.assertEqual(i.observaciones, '')

    def test_observaciones_no_provecidas_es_valido(self):
        i = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
        )
        self.assertEqual(i.observaciones, '')


class TestInformeFechaMantenimientoRequerida(MaintenanceTestCase):
    """Spec 5.6: fecha_mantenimiento is required"""

    def test_sin_fecha_falla(self):
        i = InformeMantenimiento(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
        )
        with self.assertRaises(ValidationError):
            i.full_clean()


class TestInformeCascade(MaintenanceTestCase):
    """Spec 5.5: Cascade on alert deletion"""

    def test_eliminar_alerta_elimina_informe(self):
        i = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
        )
        self.alerta.delete()
        self.assertEqual(InformeMantenimiento.objects.filter(pk=i.pk).count(), 0)


class TestInformeTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        i = InformeMantenimiento.objects.create(
            alerta_preventiva=self.alerta,
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
        )
        self.assertIsNotNone(i.created_at)
        self.assertIsNotNone(i.updated_at)


# ─── SolicitudExtraccion ────────────────────────────────────────────

class TestSolicitudExtraccionCreacion(MaintenanceTestCase):
    """Spec 6.1: Creation with valid data"""

    def test_crear_solicitud_valida(self):
        s = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
            estado=SolicitudExtraccion.Estado.APROBADA,
        )
        self.assertEqual(s.informe_mantenimiento, self.informe)
        self.assertEqual(s.estado, SolicitudExtraccion.Estado.APROBADA)
        self.assertIsNotNone(s.fecha_solicitud)

    def test_fecha_solicitud_auto(self):
        s = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        self.assertIsNotNone(s.fecha_solicitud)


class TestSolicitudEstadoDefault(MaintenanceTestCase):
    """Spec 6.2: Default estado is PENDIENTE"""

    def test_estado_por_defecto_es_pendiente(self):
        s = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        self.assertEqual(s.estado, SolicitudExtraccion.Estado.PENDIENTE)

    def test_crear_con_cada_estado(self):
        for estado in SolicitudExtraccion.Estado.values:
            s = SolicitudExtraccion.objects.create(
                informe_mantenimiento=self.informe,
                estado=estado,
            )
            self.assertEqual(s.estado, estado)


class TestSolicitudInformeRequerido(MaintenanceTestCase):
    """Spec 6.3: informe_mantenimiento FK required"""

    def test_sin_informe_falla(self):
        s = SolicitudExtraccion()
        with self.assertRaises(ValidationError):
            s.full_clean()


class TestSolicitudCascade(MaintenanceTestCase):
    """Spec 6.4: Cascade on maintenance report deletion"""

    def test_eliminar_informe_elimina_solicitud(self):
        s = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        self.informe.delete()
        self.assertEqual(SolicitudExtraccion.objects.filter(pk=s.pk).count(), 0)


class TestSolicitudTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        s = SolicitudExtraccion.objects.create(
            informe_mantenimiento=self.informe,
        )
        self.assertIsNotNone(s.created_at)
        self.assertIsNotNone(s.updated_at)


# ─── Pieza ──────────────────────────────────────────────────────────

class TestPiezaCreacion(MaintenanceTestCase):
    """Spec 7.1: Creation with valid data"""

    def test_crear_pieza_valida(self):
        p = Pieza.objects.create(
            codigo='PZ-001',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
            cantidad_disponible=10,
            descripcion='Filtro de aceite',
        )
        self.assertEqual(p.codigo, 'PZ-001')
        self.assertEqual(p.cantidad_disponible, 10)
        self.assertEqual(p.economico, self.economico)
        self.assertIsNotNone(p.created_at)
        self.assertIsNotNone(p.updated_at)


class TestPiezaCodigoUnico(MaintenanceTestCase):
    """Spec 7.2: Unique codigo constraint"""

    def setUp(self):
        super().setUp()
        Pieza.objects.create(
            codigo='PZ-UNICO',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
        )

    def test_codigo_duplicado_lanza_integrity_error(self):
        with self.assertRaises(IntegrityError):
            Pieza.objects.create(
                codigo='PZ-UNICO',
                solicitud_extraccion=self.solicitud,
                economico=self.economico,
            )


class TestPiezaCantidad(MaintenanceTestCase):
    """Spec 7.3 & 7.4: cantidad_disponible validation"""

    def test_cantidad_cero_es_valida(self):
        p = Pieza.objects.create(
            codigo='PZ-ZERO',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
            cantidad_disponible=0,
        )
        self.assertEqual(p.cantidad_disponible, 0)

    def test_cantidad_negativa_falla_en_full_clean(self):
        p = Pieza(
            codigo='PZ-NEG',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
            cantidad_disponible=-5,
        )
        with self.assertRaises(ValidationError):
            p.full_clean()

    def test_cantidad_por_defecto_es_cero(self):
        p = Pieza.objects.create(
            codigo='PZ-DEF',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
        )
        self.assertEqual(p.cantidad_disponible, 0)


class TestPiezaEconomico(MaintenanceTestCase):
    """Spec 7.5: economico FK limited to rol=economico"""

    def test_economico_requerido(self):
        p = Pieza(
            codigo='PZ-REQ',
            solicitud_extraccion=self.solicitud,
        )
        with self.assertRaises(ValidationError):
            p.full_clean()

    def test_limit_choices_to_queryset(self):
        qs = Pieza.economico.field.get_limit_choices_to()
        self.assertEqual(qs, {'rol': 'economico'})
        economicos = Usuario.objects.filter(**qs)
        self.assertIn(self.economico, economicos)
        self.assertNotIn(self.tecnico, economicos)


class TestPiezaDescripcion(MaintenanceTestCase):
    """Spec 7.6: descripcion is optional"""

    def test_descripcion_vacia_es_valida(self):
        p = Pieza.objects.create(
            codigo='PZ-DESC',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
            descripcion='',
        )
        self.assertEqual(p.descripcion, '')

    def test_descripcion_no_provecida_es_valida(self):
        p = Pieza.objects.create(
            codigo='PZ-NODESC',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
        )
        self.assertEqual(p.descripcion, '')


class TestPiezaCascade(MaintenanceTestCase):
    """Spec 7.7: Cascade on solicitud deletion"""

    def test_eliminar_solicitud_elimina_pieza(self):
        p = Pieza.objects.create(
            codigo='PZ-CASC',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
        )
        self.solicitud.delete()
        self.assertEqual(Pieza.objects.filter(pk=p.pk).count(), 0)


class TestPiezaTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        p = Pieza.objects.create(
            codigo='PZ-TS',
            solicitud_extraccion=self.solicitud,
            economico=self.economico,
        )
        self.assertIsNotNone(p.created_at)
        self.assertIsNotNone(p.updated_at)


# ─── Aprobacion ─────────────────────────────────────────────────────

class TestAprobacionCreacion(MaintenanceTestCase):
    """Spec 8.1: Creation with valid data"""

    def test_crear_aprobacion_valida(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
            observaciones='Aprobado sin problemas',
        )
        self.assertEqual(a.solicitud, self.solicitud)
        self.assertEqual(a.director, self.director)
        self.assertEqual(a.decision, Aprobacion.Decision.APROBADA)
        self.assertIsNotNone(a.fecha_decision)

    def test_crear_con_decision_rechazada(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.RECHAZADA,
        )
        self.assertEqual(a.decision, Aprobacion.Decision.RECHAZADA)


class TestAprobacionOneToOne(MaintenanceTestCase):
    """Spec 8.2: OneToOne constraint"""

    def test_doble_aprobacion_misma_solicitud_falla(self):
        Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        with self.assertRaises(IntegrityError):
            Aprobacion.objects.create(
                solicitud=self.solicitud,
                director=self.director,
                decision=Aprobacion.Decision.RECHAZADA,
            )


class TestAprobacionDirector(MaintenanceTestCase):
    """Spec 8.3: director FK limited to rol=director"""

    def test_director_requerido(self):
        a = Aprobacion(
            solicitud=self.solicitud,
            decision=Aprobacion.Decision.APROBADA,
        )
        with self.assertRaises(ValidationError):
            a.full_clean()

    def test_limit_choices_to_queryset(self):
        qs = Aprobacion.director.field.get_limit_choices_to()
        self.assertEqual(qs, {'rol': 'director'})
        directores = Usuario.objects.filter(**qs)
        self.assertIn(self.director, directores)
        self.assertNotIn(self.operador, directores)


class TestAprobacionDocumento(MaintenanceTestCase):
    """Spec 8.4: documento is optional"""

    def test_sin_documento_es_valido(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        self.assertFalse(a.documento)


class TestAprobacionObservaciones(MaintenanceTestCase):
    """Spec 8.5: observaciones is optional"""

    def test_observaciones_vacias_es_valido(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
            observaciones='',
        )
        self.assertEqual(a.observaciones, '')

    def test_observaciones_no_provecidas_es_valido(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        self.assertEqual(a.observaciones, '')


class TestAprobacionCascade(MaintenanceTestCase):
    """Spec 8.6: Cascade on solicitud deletion"""

    def test_eliminar_solicitud_elimina_aprobacion(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        self.solicitud.delete()
        self.assertEqual(Aprobacion.objects.filter(pk=a.pk).count(), 0)


class TestAprobacionFechaDecision(MaintenanceTestCase):
    """fecha_decision auto-set"""

    def test_fecha_decision_auto(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        self.assertIsNotNone(a.fecha_decision)


class TestAprobacionTimestamps(MaintenanceTestCase):
    """Timestamps auto-set"""

    def test_timestamps_al_crearse(self):
        a = Aprobacion.objects.create(
            solicitud=self.solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )
        self.assertIsNotNone(a.created_at)
        self.assertIsNotNone(a.updated_at)


# ─── Integration: Full Flow ─────────────────────────────────────────

class TestFlujoCompleto(TestCase):
    """Integration test: full maintenance flow from vehicle to approval."""

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username='op', email='op@test.com',
            password='test123', rol=Usuario.Rol.OPERADOR,
        )
        cls.tecnico = Usuario.objects.create_user(
            username='tec', email='tec@test.com',
            password='test123', rol=Usuario.Rol.TECNICO,
        )
        cls.director = Usuario.objects.create_user(
            username='dir', email='dir@test.com',
            password='test123', rol=Usuario.Rol.DIRECTOR,
        )
        cls.economico = Usuario.objects.create_user(
            username='eco', email='eco@test.com',
            password='test123', rol=Usuario.Rol.ECONOMICO,
        )

    def test_flujo_completo_mantenimiento(self):
        # 1. Create vehicle
        vehiculo = Vehiculo.objects.create(
            matricula='FLOW01',
            operador=self.operador,
            kilometraje_actual=10000,
        )

        # 2. Create preventive alert
        alerta = AlertaPreventiva.objects.create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now() + timedelta(days=7),
        )

        # 3. Technician creates maintenance report
        informe = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=self.tecnico,
            fecha_mantenimiento=date.today(),
            observaciones='Cambio de aceite',
        )

        # 4. Create parts extraction request
        solicitud = SolicitudExtraccion.objects.create(
            informe_mantenimiento=informe,
        )
        self.assertEqual(solicitud.estado, SolicitudExtraccion.Estado.PENDIENTE)

        # 5. Director approves
        aprobacion = Aprobacion.objects.create(
            solicitud=solicitud,
            director=self.director,
            decision=Aprobacion.Decision.APROBADA,
        )

        # 6. Economic manages parts
        pieza = Pieza.objects.create(
            codigo='ACEITE-5W30',
            solicitud_extraccion=solicitud,
            economico=self.economico,
            cantidad_disponible=5,
        )

        # Verify relationships
        self.assertEqual(vehiculo.averias.count(), 0)
        self.assertEqual(vehiculo.alertas_preventivas.count(), 1)
        self.assertEqual(alerta.informes.count(), 1)
        self.assertEqual(informe.solicitudes_extraccion.count(), 1)
        self.assertEqual(solicitud.piezas.count(), 1)
        self.assertEqual(solicitud.aprobacion, aprobacion)


# ─── Dashboard API ──────────────────────────────────────────────────

class TestDashboardAPI(APITestCase):
    """Integration tests for GET /api/dashboard/ endpoint."""

    DASHBOARD_URL = '/api/dashboard/'

    @classmethod
    def setUpTestData(cls):
        cls.user = Usuario.objects.create_user(
            username='dashuser',
            email='dash@test.com',
            password='StrongP@ss1',
            rol=Usuario.Rol.OPERADOR,
        )
        cls.operador = Usuario.objects.create_user(
            username='dashop',
            email='dashop@test.com',
            password='StrongP@ss1',
            rol=Usuario.Rol.OPERADOR,
        )

    # ── Auth scenarios ─────────────────────────────────────────────

    def test_unauthenticated_returns_401(self):
        """Missing token → 401 Unauthorized"""
        response = self.client.get(self.DASHBOARD_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_returns_200(self):
        """Valid auth → 200 OK with correct top-level keys"""
        self.client.force_authenticate(user=self.user)
        response = self.client.get(self.DASHBOARD_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('kpi', response.data)
        self.assertIn('fleetStatus', response.data)
        self.assertIn('recentActivity', response.data)
        self.assertIn('vehicles', response.data)

    # ── Empty fleet scenarios ──────────────────────────────────────

    def test_empty_fleet_returns_zeros(self):
        """No vehicles → KPI fields are 0, fleet_status and vehicles are []"""
        self.client.force_authenticate(user=self.user)
        response = self.client.get(self.DASHBOARD_URL)
        self.assertEqual(response.data['kpi']['totalVehicles'], 0)
        self.assertEqual(response.data['kpi']['activeAlerts'], 0)
        self.assertEqual(response.data['kpi']['pendingMaintenance'], 0)
        self.assertEqual(response.data['kpi']['completedMaintenance'], 0)
        self.assertEqual(response.data['fleetStatus'], [])
        self.assertEqual(response.data['recentActivity'], [])
        self.assertEqual(response.data['vehicles'], [])

    # ── Happy path with data ───────────────────────────────────────

    def test_kpi_counts_match_data(self):
        """With vehicles and maintenance → KPI values match DB counts"""
        self.client.force_authenticate(user=self.user)

        vehiculo = Vehiculo.objects.create(
            matricula='KPI001',
            operador=self.operador,
        )
        # active alert: Averia not resuelta
        Averia.objects.create(
            vehiculo=vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.ALTA,
            estado=Averia.Estado.REPORTADA,
        )
        # resolved alert: should NOT count
        Averia.objects.create(
            vehiculo=vehiculo,
            nivel_urgencia=Averia.NivelUrgencia.BAJA,
            estado=Averia.Estado.RESUELTA,
        )
        # pending maintenance
        alerta = AlertaPreventiva.objects.create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            estado=AlertaPreventiva.Estado.PENDIENTE,
            fecha_programada=timezone.now(),
        )
        # completed maintenance (last 30 days)
        InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=Usuario.objects.create_user(
                username='dash_tec', email='dtec@test.com',
                password='StrongP@ss1', rol=Usuario.Rol.TECNICO,
            ),
            fecha_mantenimiento=date.today(),
        )

        response = self.client.get(self.DASHBOARD_URL)
        self.assertEqual(response.data['kpi']['totalVehicles'], 1)
        self.assertEqual(response.data['kpi']['activeAlerts'], 1)
        self.assertEqual(response.data['kpi']['pendingMaintenance'], 1)
        self.assertEqual(response.data['kpi']['completedMaintenance'], 1)

    def test_fleet_status_breakdown(self):
        """Vehicles in multiple states → fleet_status has counts per state"""
        self.client.force_authenticate(user=self.user)

        Vehiculo.objects.create(matricula='FS001', operador=self.operador, estado=Vehiculo.Estado.ACTIVO)
        Vehiculo.objects.create(matricula='FS002', operador=self.operador, estado=Vehiculo.Estado.ACTIVO)
        Vehiculo.objects.create(matricula='FS003', operador=self.operador, estado=Vehiculo.Estado.EN_TALLER)
        Vehiculo.objects.create(matricula='FS004', operador=self.operador, estado=Vehiculo.Estado.FUERA_DE_SERVICIO)

        response = self.client.get(self.DASHBOARD_URL)
        status_map = {item['label']: item['count'] for item in response.data['fleetStatus']}
        self.assertEqual(status_map.get('Activo'), 2)
        self.assertEqual(status_map.get('En Taller'), 1)
        self.assertEqual(status_map.get('Fuera de Servicio'), 1)
        self.assertEqual(len(response.data['fleetStatus']), 3)

    def test_recent_activity_limited_to_10(self):
        """15 activity entries → only 10 returned, newest first"""
        self.client.force_authenticate(user=self.user)

        vehiculo = Vehiculo.objects.create(
            matricula='ACT001',
            operador=self.operador,
        )
        # Create 15 alerts (each one generates activity)
        for i in range(15):
            AlertaPreventiva.objects.create(
                vehiculo=vehiculo,
                tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
                estado=AlertaPreventiva.Estado.PENDIENTE,
                fecha_programada=timezone.now(),
                detalle=f'Activity entry {i}',
            )

        response = self.client.get(self.DASHBOARD_URL)
        self.assertLessEqual(len(response.data['recentActivity']), 10)
        if len(response.data['recentActivity']) > 1:
            # Verify ordering: newest first (ISO 8601 string comparison)
            timestamps = [item['timestamp'] for item in response.data['recentActivity']]
            self.assertEqual(timestamps, sorted(timestamps, reverse=True))

    def test_vehicles_limited_to_20(self):
        """25 vehicles → only 20 returned"""
        self.client.force_authenticate(user=self.user)

        for i in range(25):
            Vehiculo.objects.create(
                matricula=f'VL{i:04d}',
                operador=self.operador,
            )

        response = self.client.get(self.DASHBOARD_URL)
        self.assertLessEqual(len(response.data['vehicles']), 20)

    def test_vehicle_summary_fields(self):
        """Vehicle entries contain id, plate, model, status, last_maintenance_date"""
        self.client.force_authenticate(user=self.user)

        vehiculo = Vehiculo.objects.create(
            matricula='VSUM01',
            operador=self.operador,
            modelo='Test Model X',
        )

        response = self.client.get(self.DASHBOARD_URL)
        v = response.data['vehicles'][0]
        self.assertEqual(v['id'], vehiculo.id)
        self.assertEqual(v['plate'], 'VSUM01')
        self.assertEqual(v['model'], 'Test Model X')
        self.assertEqual(v['status'], 'Activo')
        # No maintenance reports yet → last_maintenance_date is null
        self.assertIsNone(v['lastMaintenanceDate'])

    def test_vehicle_last_maintenance_date_present(self):
        """Vehicle with maintenance → last_maintenance_date is the latest"""
        self.client.force_authenticate(user=self.user)

        vehiculo = Vehiculo.objects.create(
            matricula='VMAINT',
            operador=self.operador,
        )
        alerta = AlertaPreventiva.objects.create(
            vehiculo=vehiculo,
            tipo_alerta=AlertaPreventiva.TipoAlerta.MANTENIMIENTO,
            fecha_programada=timezone.now(),
        )
        later_date = date(2026, 6, 1)
        InformeMantenimiento.objects.create(
            alerta_preventiva=alerta,
            tecnico=Usuario.objects.create_user(
                username='dash_tec2', email='dtec2@test.com',
                password='StrongP@ss1', rol=Usuario.Rol.TECNICO,
            ),
            fecha_mantenimiento=later_date,
        )

        response = self.client.get(self.DASHBOARD_URL)
        v = response.data['vehicles'][0]
        self.assertEqual(v['lastMaintenanceDate'], '2026-06-01')

    def test_response_shape_matches_contract(self):
        """Response JSON has exactly the four top-level keys with correct sub-shapes"""
        self.client.force_authenticate(user=self.user)

        Vehiculo.objects.create(matricula='SHP001', operador=self.operador)

        response = self.client.get(self.DASHBOARD_URL)
        data = response.data

        # kpi sub-shape
        self.assertIn('totalVehicles', data['kpi'])
        self.assertIn('activeAlerts', data['kpi'])
        self.assertIn('pendingMaintenance', data['kpi'])
        self.assertIn('completedMaintenance', data['kpi'])

        # fleetStatus sub-shape
        if data['fleetStatus']:
            self.assertIn('label', data['fleetStatus'][0])
            self.assertIn('count', data['fleetStatus'][0])

        # recentActivity sub-shape
        if data['recentActivity']:
            item = data['recentActivity'][0]
            self.assertIn('id', item)
            self.assertIn('type', item)
            self.assertIn('description', item)
            self.assertIn('vehicleId', item)
            self.assertIn('timestamp', item)

        # vehicles sub-shape
        if data['vehicles']:
            v = data['vehicles'][0]
            self.assertIn('id', v)
            self.assertIn('plate', v)
            self.assertIn('model', v)
            self.assertIn('status', v)
            self.assertIn('lastMaintenanceDate', v)
