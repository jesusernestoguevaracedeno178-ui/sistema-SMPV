from django.test import TestCase
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.utils import timezone
from core.models import Usuario


class TestUsuarioCreacion(TestCase):
    """Spec 1.1: Creation with valid data"""

    def test_crear_usuario_operador(self):
        user = Usuario.objects.create_user(
            username='operador1',
            email='operador@test.com',
            password='testpass123',
            rol=Usuario.Rol.OPERADOR,
        )
        self.assertEqual(user.username, 'operador1')
        self.assertEqual(user.email, 'operador@test.com')
        self.assertEqual(user.rol, Usuario.Rol.OPERADOR)
        self.assertTrue(user.check_password('testpass123'))
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_crear_usuario_tecnico(self):
        user = Usuario.objects.create_user(
            username='tecnico1',
            email='tecnico@test.com',
            password='testpass123',
            rol=Usuario.Rol.TECNICO,
        )
        self.assertEqual(user.rol, Usuario.Rol.TECNICO)

    def test_crear_usuario_director(self):
        user = Usuario.objects.create_user(
            username='director1',
            email='director@test.com',
            password='testpass123',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.assertEqual(user.rol, Usuario.Rol.DIRECTOR)

    def test_crear_usuario_economico(self):
        user = Usuario.objects.create_user(
            username='economico1',
            email='economico@test.com',
            password='testpass123',
            rol=Usuario.Rol.ECONOMICO,
        )
        self.assertEqual(user.rol, Usuario.Rol.ECONOMICO)


class TestUsuarioRolInvalido(TestCase):
    """Spec 1.2: Creation with invalid rol"""

    def test_rol_invalido_en_manager(self):
        with self.assertRaises(ValidationError):
            Usuario.objects.create_user(
                username='baduser',
                email='bad@test.com',
                password='testpass123',
                rol='admin',
            )

    def test_rol_vacio_en_manager(self):
        with self.assertRaises(ValueError):
            Usuario.objects.create_user(
                username='baduser',
                email='bad@test.com',
                password='testpass123',
                rol=None,
            )


class TestUsuarioEmailUnico(TestCase):
    """Spec 1.3: Unique email constraint"""

    def setUp(self):
        Usuario.objects.create_user(
            username='user1',
            email='unico@test.com',
            password='testpass123',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_email_duplicado_lanza_integrity_error(self):
        with self.assertRaises(IntegrityError):
            Usuario.objects.create_user(
                username='user2',
                email='unico@test.com',
                password='testpass123',
                rol=Usuario.Rol.TECNICO,
            )


class TestUsuarioUsernameUnico(TestCase):
    """Username uniqueness (AbstractUser default)"""

    def setUp(self):
        Usuario.objects.create_user(
            username='duplicado',
            email='first@test.com',
            password='testpass123',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_username_duplicado_lanza_integrity_error(self):
        with self.assertRaises(IntegrityError):
            Usuario.objects.create_user(
                username='duplicado',
                email='second@test.com',
                password='testpass123',
                rol=Usuario.Rol.TECNICO,
            )


class TestSuperuser(TestCase):
    """Spec 1.4: Superuser creation"""

    def test_create_superuser_sets_flags(self):
        user = Usuario.objects.create_superuser(
            username='admin',
            email='admin@test.com',
            password='adminpass123',
        )
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.rol, Usuario.Rol.DIRECTOR)

    def test_create_superuser_con_rol_personalizado(self):
        user = Usuario.objects.create_superuser(
            username='admin2',
            email='admin2@test.com',
            password='adminpass123',
            rol=Usuario.Rol.OPERADOR,
        )
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.rol, Usuario.Rol.OPERADOR)

    def test_create_superuser_sin_is_staff_falla(self):
        with self.assertRaises(ValueError):
            Usuario.objects.create_superuser(
                username='admin3',
                email='admin3@test.com',
                password='adminpass123',
                is_staff=False,
            )

    def test_create_superuser_sin_is_superuser_falla(self):
        with self.assertRaises(ValueError):
            Usuario.objects.create_superuser(
                username='admin4',
                email='admin4@test.com',
                password='adminpass123',
                is_superuser=False,
            )


class TestUsuarioTimestamps(TestCase):
    """Spec 1.5 & 1.6: Timestamps auto-populated"""

    def test_created_at_y_updated_at_al_crearse(self):
        user = Usuario.objects.create_user(
            username='timestampuser',
            email='ts@test.com',
            password='testpass123',
            rol=Usuario.Rol.OPERADOR,
        )
        self.assertIsNotNone(user.created_at)
        self.assertIsNotNone(user.updated_at)

    def test_updated_at_cambia_al_modificar(self):
        user = Usuario.objects.create_user(
            username='timestampuser2',
            email='ts2@test.com',
            password='testpass123',
            rol=Usuario.Rol.OPERADOR,
        )
        old_updated = user.updated_at
        import time
        time.sleep(0.05)
        user.first_name = 'Nuevo'
        user.save()
        user.refresh_from_db()
        self.assertGreater(user.updated_at, old_updated)


class TestUsuarioSinUsername(TestCase):
    """Username is required by manager"""

    def test_crear_usuario_sin_username_falla(self):
        with self.assertRaises(ValueError):
            Usuario.objects.create_user(
                username='',
                email='nouser@test.com',
                password='testpass123',
                rol=Usuario.Rol.OPERADOR,
            )
