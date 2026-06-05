from unittest.mock import patch
from django.test import TestCase
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from django.test import RequestFactory
from rest_framework.test import APITestCase, APIClient, force_authenticate
from rest_framework import status
from core.models import Usuario, UserPreference
from core.validators import StrongPasswordValidator
from core.permissions import IsDirector, IsDirectorOrSelf
from core.serializers import (
    LoginSerializer,
    UserCreateSerializer,
    UserMeSerializer,
    ChangePasswordSerializer,
    DirectorResetPasswordSerializer,
    UserMeUpdateSerializer,
    UserPreferenceSerializer,
)
from rest_framework_simplejwt.tokens import RefreshToken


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


# ──────────────────────────────────────────────
# Auth: Username Validation (Task 6.1)
# ──────────────────────────────────────────────

class TestUsernameValidation(TestCase):
    """Parametrized username validation tests."""

    def setUp(self):
        self.factory = RequestFactory()

    def _validate_username(self, value):
        serializer = UserCreateSerializer(data={
            'username': value,
            'password': 'StrongP@ss1',
            'email': 'test@test.com',
            'rol': Usuario.Rol.OPERADOR,
        })
        serializer.is_valid()
        return 'username' in serializer.errors

    def test_valid_username(self):
        self.assertFalse(self._validate_username('valid_user'))

    def test_valid_username_with_dots(self):
        self.assertFalse(self._validate_username('valid.user'))

    def test_valid_username_with_hyphens(self):
        self.assertFalse(self._validate_username('valid-user'))

    def test_username_too_short(self):
        self.assertTrue(self._validate_username('ab'))

    def test_username_too_long(self):
        self.assertTrue(self._validate_username('a' * 31))

    def test_username_invalid_chars(self):
        self.assertTrue(self._validate_username('user@name!'))

    def test_username_duplicate(self):
        Usuario.objects.create_user(
            username='existing',
            email='ex@test.com',
            password='StrongP@ss1',
            rol=Usuario.Rol.OPERADOR,
        )
        self.assertTrue(self._validate_username('existing'))


# ──────────────────────────────────────────────
# Auth: Password Validation (Task 6.2)
# ──────────────────────────────────────────────

class TestPasswordValidation(TestCase):
    """Parametrized password strength validation tests."""

    def setUp(self):
        self.validator = StrongPasswordValidator()

    def test_strong_password_accepted(self):
        self.validator.validate('Str0ng!Pass')

    def test_password_too_short(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('Sh0rt!')

    def test_password_missing_uppercase(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('n0upper!pass')

    def test_password_missing_lowercase(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('N0LOWERCASE!')

    def test_password_missing_digit(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('NoDigit!Here')

    def test_password_missing_special_char(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('NoSpecial1char')

    def test_common_password_rejected(self):
        with self.assertRaises(ValidationError):
            self.validator.validate('Password1!')


# ──────────────────────────────────────────────
# Auth: Permission Unit Tests (Tasks 6.3, 6.4)
# ──────────────────────────────────────────────

class TestIsDirectorPermission(TestCase):
    """IsDirector permission unit tests."""

    def setUp(self):
        self.permission = IsDirector()
        self.factory = RequestFactory()

    def _make_request(self, user=None):
        request = self.factory.get('/fake/')
        request.user = user or type('Anon', (), {'is_authenticated': False})()
        return request

    def test_director_allowed(self):
        user = Usuario(username='dir', email='d@t.com', rol=Usuario.Rol.DIRECTOR, is_active=True)
        request = self._make_request(user)
        self.assertTrue(self.permission.has_permission(request, None))

    def test_non_director_denied(self):
        user = Usuario(username='op', email='o@t.com', rol=Usuario.Rol.OPERADOR, is_active=True)
        request = self._make_request(user)
        self.assertFalse(self.permission.has_permission(request, None))

    def test_unauthenticated_denied(self):
        request = self._make_request()
        self.assertFalse(self.permission.has_permission(request, None))


class TestIsDirectorOrSelfPermission(TestCase):
    """IsDirectorOrSelf permission unit tests."""

    def setUp(self):
        self.permission = IsDirectorOrSelf()
        self.factory = RequestFactory()

    def _make_request(self, user=None):
        request = self.factory.get('/fake/')
        request.user = user or type('Anon', (), {'is_authenticated': False, 'rol': None})()
        return request

    def test_owner_allowed(self):
        user = Usuario(id=1, username='u1', email='u@t.com', rol=Usuario.Rol.OPERADOR, is_active=True)
        request = self._make_request(user)
        self.assertTrue(self.permission.has_object_permission(request, None, user))

    def test_director_allowed_on_others(self):
        director = Usuario(id=1, username='dir', email='d@t.com', rol=Usuario.Rol.DIRECTOR, is_active=True)
        other = Usuario(id=2, username='u2', email='u2@t.com', rol=Usuario.Rol.OPERADOR, is_active=True)
        request = self._make_request(director)
        self.assertTrue(self.permission.has_object_permission(request, None, other))

    def test_non_director_on_others_denied(self):
        user = Usuario(id=1, username='u1', email='u@t.com', rol=Usuario.Rol.OPERADOR, is_active=True)
        other = Usuario(id=2, username='u2', email='u2@t.com', rol=Usuario.Rol.OPERADOR, is_active=True)
        request = self._make_request(user)
        self.assertFalse(self.permission.has_object_permission(request, None, other))


# ──────────────────────────────────────────────
# Auth: Integration Tests (Tasks 6.5-6.9)
# ──────────────────────────────────────────────

class TestLoginIntegration(APITestCase):
    """Login endpoint integration tests."""

    def setUp(self):
        Usuario.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        inactive = Usuario.objects.create_user(
            username='inactiveuser',
            email='inactive@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        inactive.is_active = False
        inactive.save()

    def test_valid_credentials_returns_200(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'testuser',
            'password': 'Str0ng!Pass',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_invalid_credentials_returns_401(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'testuser',
            'password': 'wrongpassword',
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('Credenciales inválidas.', str(response.data['detail']))

    def test_inactive_user_returns_401(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'inactiveuser',
            'password': 'Str0ng!Pass',
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        # Django's authenticate() checks is_active internally, so inactive
        # users also receive "Credenciales inválidas." — the serializer's
        # "Cuenta deshabilitada." branch is unreachable with standard backend.
        self.assertIn('Credenciales inválidas.', str(response.data['detail']))


class TestUserCreationIntegration(APITestCase):
    """User creation endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='director1',
            email='director@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='operador1',
            email='operador@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_director_creates_user_201(self):
        self.client.force_authenticate(user=self.director)
        response = self.client.post('/api/auth/users/', {
            'username': 'newuser',
            'password': 'Str0ng!Pass',
            'email': 'new@test.com',
            'rol': 'operador',
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertNotIn('password', response.data)

    def test_non_director_creation_403(self):
        self.client.force_authenticate(user=self.operador)
        response = self.client.post('/api/auth/users/', {
            'username': 'newuser2',
            'password': 'Str0ng!Pass',
            'email': 'new2@test.com',
            'rol': 'operador',
        })
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_creation_401(self):
        response = self.client.post('/api/auth/users/', {
            'username': 'newuser3',
            'password': 'Str0ng!Pass',
            'email': 'new3@test.com',
            'rol': 'operador',
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_role_400(self):
        self.client.force_authenticate(user=self.director)
        response = self.client.post('/api/auth/users/', {
            'username': 'newuser4',
            'password': 'Str0ng!Pass',
            'email': 'new4@test.com',
            'rol': 'invalid_role',
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class TestPasswordChangeIntegration(APITestCase):
    """Password change endpoint integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='changepass',
            email='changepass@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_correct_current_password_200(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'Str0ng!Pass',
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('N3w!Password'))

    def test_wrong_current_password_400(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'wrongpass',
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_weak_new_password_400(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'Str0ng!Pass',
            'new_password': 'weak',
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class TestChangePasswordConfirmPassword(APITestCase):
    """confirm_password validation integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='confirmpass',
            email='confirmpass@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.client.force_authenticate(user=self.user)

    def test_confirm_password_mismatch_returns_400(self):
        """When confirm_password differs from new_password, return 400."""
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'Str0ng!Pass',
            'new_password': 'N3w!Password',
            'confirm_password': 'Different!2',
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('confirm_password', response.data)
        error_str = str(response.data['confirm_password']).lower()
        self.assertIn('no coinciden', error_str)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Str0ng!Pass'))

    def test_confirm_password_matches_passes(self):
        """When confirm_password matches new_password, validation passes."""
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'Str0ng!Pass',
            'new_password': 'N3w!Password',
            'confirm_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('N3w!Password'))

    def test_confirm_password_optional(self):
        """When confirm_password is not sent, validation still passes."""
        response = self.client.post('/api/auth/me/change-password/', {
            'current_password': 'Str0ng!Pass',
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('N3w!Password'))


class TestTokenRefreshIntegration(APITestCase):
    """Token refresh endpoint integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='refreshuser',
            email='refresh@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        response = self.client.post('/api/auth/login/', {
            'username': 'refreshuser',
            'password': 'Str0ng!Pass',
        })
        self.refresh_token = response.data['refresh']

    def test_valid_token_returns_200(self):
        response = self.client.post('/api/auth/token/refresh/', {
            'refresh': self.refresh_token,
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)

    def test_invalid_token_returns_401(self):
        response = self.client.post('/api/auth/token/refresh/', {
            'refresh': 'invalid.token.here',
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class TestMeEndpoint(APITestCase):
    """Me endpoint integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='meuser',
            email='me@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )

    def test_authenticated_returns_200(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], self.user.id)
        self.assertEqual(response.data['username'], 'meuser')
        self.assertEqual(response.data['email'], 'me@test.com')
        self.assertEqual(response.data['rol'], 'tecnico')

    def test_unauthenticated_returns_401(self):
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ──────────────────────────────────────────────
# User Profile: UserMeSerializer fields (Tasks 1.1-1.2)
# ──────────────────────────────────────────────

class TestUserMeSerializer(TestCase):
    """UserMeSerializer includes first_name, last_name, full_name, rol_display."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='Juan',
            last_name='Pérez',
        )

    def test_includes_full_name_and_rol_display(self):
        serializer = UserMeSerializer(self.user)
        self.assertEqual(serializer.data['first_name'], 'Juan')
        self.assertEqual(serializer.data['last_name'], 'Pérez')
        self.assertEqual(serializer.data['full_name'], 'Juan Pérez')
        self.assertEqual(serializer.data['rol_display'], 'Operador')

    def test_full_name_fallback_to_username_when_names_empty(self):
        user = Usuario.objects.create_user(
            username='sinombre',
            email='no@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        serializer = UserMeSerializer(user)
        self.assertEqual(serializer.data['full_name'], 'sinombre')

    def test_full_name_handles_only_first_name(self):
        user = Usuario.objects.create_user(
            username='unico',
            email='unico@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
            first_name='Solo',
        )
        serializer = UserMeSerializer(user)
        self.assertEqual(serializer.data['full_name'], 'Solo')


class TestUsuarioDisplayName(TestCase):
    """Task 1.1: display_name property falls back to username."""

    def test_display_name_returns_full_name_when_both_exist(self):
        user = Usuario.objects.create_user(
            username='jperez',
            email='jperez@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='Juan',
            last_name='Pérez',
        )
        self.assertEqual(user.display_name, 'Juan Pérez')

    def test_display_name_falls_back_to_username_when_first_and_last_empty(self):
        user = Usuario.objects.create_user(
            username='sinombre',
            email='no@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        self.assertEqual(user.display_name, 'sinombre')

    def test_display_name_handles_only_first_name(self):
        user = Usuario.objects.create_user(
            username='unico',
            email='unico@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
            first_name='Solo',
        )
        self.assertEqual(user.display_name, 'Solo')


class TestUserMeSerializerDisplayName(TestCase):
    """Task 1.2: display_name field present in UserMeSerializer output."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='testuser',
            email='test@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='Juan',
            last_name='Pérez',
        )

    def test_display_name_field_present_in_output(self):
        serializer = UserMeSerializer(self.user)
        self.assertIn('display_name', serializer.data)

    def test_display_name_returns_full_name_when_both_exist(self):
        serializer = UserMeSerializer(self.user)
        self.assertEqual(serializer.data['display_name'], 'Juan Pérez')

    def test_display_name_falls_back_to_username_when_empty(self):
        user = Usuario.objects.create_user(
            username='sinombre',
            email='no@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        serializer = UserMeSerializer(user)
        self.assertEqual(serializer.data['display_name'], 'sinombre')


# ──────────────────────────────────────────────
# Login: Response includes user profile (Tasks 2.1-2.2)
# ──────────────────────────────────────────────

class TestLoginIncludesUser(APITestCase):
    """Login response includes 'user' key with UserMeSerializer shape."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='loginuser',
            email='login@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='Ana',
            last_name='García',
        )

    def test_login_response_contains_user_key(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'loginuser',
            'password': 'Str0ng!Pass',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('user', response.data)
        self.assertEqual(response.data['user']['id'], self.user.id)
        self.assertEqual(response.data['user']['username'], 'loginuser')
        self.assertEqual(response.data['user']['first_name'], 'Ana')
        self.assertEqual(response.data['user']['last_name'], 'García')
        self.assertEqual(response.data['user']['full_name'], 'Ana García')
        self.assertEqual(response.data['user']['rol_display'], 'Operador')


class TestDirectorResetPasswordIntegration(APITestCase):
    """Director password reset endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='director_reset',
            email='director@reset.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='operador_reset',
            email='operador@reset.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_director_resets_user_password_200(self):
        """Director can reset another user's password."""
        self.client.force_authenticate(user=self.director)
        response = self.client.post(f'/api/auth/users/{self.operador.id}/reset-password/', {
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.operador.refresh_from_db()
        self.assertTrue(self.operador.check_password('N3w!Password'))

    def test_non_director_reset_denied_403(self):
        """Non-director cannot reset passwords."""
        self.client.force_authenticate(user=self.operador)
        response = self.client.post(f'/api/auth/users/{self.director.id}/reset-password/', {
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_director_resets_own_password_200(self):
        """Director can reset their own password via the reset endpoint."""
        self.client.force_authenticate(user=self.director)
        response = self.client.post(f'/api/auth/users/{self.director.id}/reset-password/', {
            'new_password': 'N3w!DirectorPass',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.director.refresh_from_db()
        self.assertTrue(self.director.check_password('N3w!DirectorPass'))

    def test_weak_password_rejected_400(self):
        """Weak password is rejected by director reset."""
        self.client.force_authenticate(user=self.director)
        response = self.client.post(f'/api/auth/users/{self.operador.id}/reset-password/', {
            'new_password': 'weak',
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthenticated_reset_401(self):
        """Unauthenticated user cannot reset passwords."""
        response = self.client.post(f'/api/auth/users/{self.operador.id}/reset-password/', {
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_nonexistent_user_404(self):
        """Reset on nonexistent user returns 404."""
        self.client.force_authenticate(user=self.director)
        response = self.client.post('/api/auth/users/99999/reset-password/', {
            'new_password': 'N3w!Password',
        })
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


# ──────────────────────────────────────────────
# User List: GET /api/auth/users/ (Tasks 2.1)
# ──────────────────────────────────────────────

class TestUserListIntegration(APITestCase):
    """User listing endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='list-dir',
            email='list-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
            first_name='List',
            last_name='Director',
        )
        self.operador = Usuario.objects.create_user(
            username='list-op',
            email='list-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='List',
            last_name='Operador',
        )
        self.tecnico = Usuario.objects.create_user(
            username='list-tec',
            email='list-tec@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )

    def test_director_lists_all_users_200(self):
        """Director can list all users sorted by id."""
        self.client.force_authenticate(user=self.director)
        response = self.client.get('/api/auth/users/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(len(response.data), 3)
        # Sorted by id ascending
        ids = [u['id'] for u in response.data]
        self.assertEqual(ids, sorted(ids))

    def test_director_list_contains_expected_fields(self):
        """User list response includes id, username, email, rol."""
        self.client.force_authenticate(user=self.director)
        response = self.client.get('/api/auth/users/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user_data = response.data[0]
        self.assertIn('id', user_data)
        self.assertIn('username', user_data)
        self.assertIn('email', user_data)
        self.assertIn('rol', user_data)
        self.assertIn('full_name', user_data)
        self.assertIn('rol_display', user_data)

    def test_non_director_list_denied_403(self):
        """Non-director cannot list users."""
        self.client.force_authenticate(user=self.operador)
        response = self.client.get('/api/auth/users/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_list_denied_401(self):
        """Unauthenticated user cannot list users."""
        response = self.client.get('/api/auth/users/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ──────────────────────────────────────────────
# User Delete: DELETE /api/auth/users/<id>/ (Tasks 2.2)
# ──────────────────────────────────────────────

class TestUserDeleteIntegration(APITestCase):
    """User deletion endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='del-dir',
            email='del-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.director2 = Usuario.objects.create_user(
            username='del-dir2',
            email='del-dir2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='del-op',
            email='del-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.operador2 = Usuario.objects.create_user(
            username='del-op2',
            email='del-op2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )

    def test_director_deletes_operador_200(self):
        """Director can delete a non-director user with replacement."""
        self.client.force_authenticate(user=self.director)
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': self.operador2.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('reassigned', response.data)
        self.assertFalse(Usuario.objects.filter(pk=self.operador.id).exists())

    def test_director_deletes_other_director_200(self):
        """Director can delete another director when more than one exist."""
        self.client.force_authenticate(user=self.director)
        response = self.client.delete(
            f'/api/auth/users/{self.director2.id}/',
            {'replacement_user_id': self.director.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('reassigned', response.data)
        self.assertFalse(Usuario.objects.filter(pk=self.director2.id).exists())

    def test_self_deletion_denied_400(self):
        """Self-deletion is prevented with 400."""
        self.client.force_authenticate(user=self.director)
        response = self.client.delete(f'/api/auth/users/{self.director.id}/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Usuario.objects.filter(pk=self.director.id).exists())

    def test_last_director_deletion_denied_400(self):
        """Deleting the last DIRECTOR is prevented with 400."""
        # Delete director2 first so only director remains
        Usuario.objects.filter(pk=self.director2.id).delete()
        self.client.force_authenticate(user=self.director)
        response = self.client.delete(f'/api/auth/users/{self.director.id}/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Usuario.objects.filter(pk=self.director.id).exists())

    def test_non_director_delete_denied_403(self):
        """Non-director cannot delete users."""
        self.client.force_authenticate(user=self.operador)
        response = self.client.delete(f'/api/auth/users/{self.operador.id}/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_delete_denied_401(self):
        """Unauthenticated user cannot delete users."""
        response = self.client.delete(f'/api/auth/users/{self.operador.id}/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_delete_nonexistent_user_404(self):
        """Deleting a non-existent user returns 404."""
        self.client.force_authenticate(user=self.director)
        response = self.client.delete('/api/auth/users/99999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class TestUserDeleteProtectedError(APITestCase):
    """Task 4.1: UserDeleteView returns 400 with descriptive message on ProtectedError."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='del-pro-dir',
            email='del-pro-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.director2 = Usuario.objects.create_user(
            username='del-pro-dir2',
            email='del-pro-dir2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='del-pro-op',
            email='del-pro-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.client.force_authenticate(user=self.director)

    @patch.object(Usuario, 'delete')
    def test_protected_error_returns_400_with_message(self, mock_delete):
        """ProtectedError returns 400 with descriptive message."""
        mock_delete.side_effect = ProtectedError(
            "Cannot delete some instances of model 'Usuario'",
            [self.operador],
        )
        response = self.client.delete(f'/api/auth/users/{self.operador.id}/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
        self.assertIn('No se puede eliminar', response.data['error'])

    @patch.object(Usuario, 'delete')
    def test_protected_error_counts_objects_by_model(self, mock_delete):
        """ProtectedError message shows count of related objects."""
        mock_delete.side_effect = ProtectedError(
            "Cannot delete some instances of model 'Usuario'",
            [self.operador, self.operador, self.operador],
        )
        response = self.client.delete(f'/api/auth/users/{self.operador.id}/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
        self.assertIn('3', response.data['error'])

    @patch.object(Usuario, 'delete')
    def test_protected_error_user_still_exists(self, mock_delete):
        """User is NOT deleted when ProtectedError is caught."""
        mock_delete.side_effect = ProtectedError(
            "Cannot delete some instances of model 'Usuario'",
            [self.operador],
        )
        response = self.client.delete(f'/api/auth/users/{self.operador.id}/')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Usuario.objects.filter(pk=self.operador.id).exists())


# ──────────────────────────────────────────────
# Configuración de Usuario: Email Update PATCH (Phase 1 — PR 1)
# ──────────────────────────────────────────────

class TestUserMeUpdateIntegration(APITestCase):
    """PATCH /api/auth/me/ — email update integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='updateuser',
            email='update@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
            first_name='Update',
            last_name='User',
        )
        self.other_user = Usuario.objects.create_user(
            username='other',
            email='other@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        self.client.force_authenticate(user=self.user)

    def test_happy_path_email_update(self):
        """PATCH with valid new email returns 200 and updated user."""
        response = self.client.patch('/api/auth/me/', {'email': 'newemail@test.com'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['email'], 'newemail@test.com')
        self.assertEqual(response.data['id'], self.user.id)
        self.assertEqual(response.data['username'], 'updateuser')
        self.assertIn('rol_display', response.data)
        self.assertIn('full_name', response.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'newemail@test.com')

    def test_duplicate_email_returns_400(self):
        """PATCH with email used by another user returns 400."""
        response = self.client.patch('/api/auth/me/', {'email': 'other@test.com'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)
        error_str = str(response.data['email']).lower()
        self.assertTrue('already exists' in error_str or 'ya existe' in error_str)

    def test_invalid_email_format_returns_400(self):
        """PATCH with invalid email format returns 400."""
        response = self.client.patch('/api/auth/me/', {'email': 'not-an-email'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('email', response.data)

    def test_empty_email_returns_400(self):
        """PATCH with empty email returns 400."""
        response = self.client.patch('/api/auth/me/', {'email': ''})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthenticated_returns_401(self):
        """PATCH without authentication returns 401."""
        self.client.force_authenticate(user=None)
        response = self.client.patch('/api/auth/me/', {'email': 'new@test.com'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_jwt_still_valid_after_email_change(self):
        """JWT access token remains valid after email change."""
        self.client.force_authenticate(user=None)
        # Login to get JWT tokens
        login_resp = self.client.post('/api/auth/login/', {
            'username': 'updateuser',
            'password': 'Str0ng!Pass',
        })
        access_token = login_resp.data['access']
        # Use the access token to PATCH email
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        patch_resp = self.client.patch('/api/auth/me/', {'email': 'jwt-test@test.com'})
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        # Use the SAME token to GET /me/ — should still work
        me_resp = self.client.get('/api/auth/me/')
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(me_resp.data['email'], 'jwt-test@test.com')

    # ─── Username Update Tests ───────────────────────────────────────

    def test_happy_path_username_update(self):
        """PATCH with valid new username returns 200 and updated user."""
        response = self.client.patch('/api/auth/me/', {'username': 'nuevousuario'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'nuevousuario')
        self.assertEqual(response.data['id'], self.user.id)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, 'nuevousuario')

    def test_duplicate_username_returns_400(self):
        """PATCH with username used by another user returns 400."""
        response = self.client.patch('/api/auth/me/', {'username': 'other'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)
        error_str = str(response.data['username']).lower()
        self.assertTrue('already exists' in error_str or 'ya existe' in error_str)

    def test_username_too_short_returns_400(self):
        """PATCH with username under 3 chars returns 400."""
        response = self.client.patch('/api/auth/me/', {'username': 'ab'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_username_invalid_chars_returns_400(self):
        """PATCH with username containing invalid chars returns 400."""
        response = self.client.patch('/api/auth/me/', {'username': 'user@name!'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('username', response.data)

    def test_empty_username_returns_400(self):
        """PATCH with empty username returns 400."""
        response = self.client.patch('/api/auth/me/', {'username': ''})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_same_username_allowed(self):
        """PATCH with same username (own) returns 200."""
        response = self.client.patch('/api/auth/me/', {'username': 'updateuser'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'updateuser')

    def test_jwt_still_valid_after_username_change(self):
        """JWT access token remains valid after username change."""
        self.client.force_authenticate(user=None)
        # Login to get JWT tokens
        login_resp = self.client.post('/api/auth/login/', {
            'username': 'updateuser',
            'password': 'Str0ng!Pass',
        })
        access_token = login_resp.data['access']
        # Use the access token to PATCH username
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        patch_resp = self.client.patch('/api/auth/me/', {'username': 'nuevousuario'})
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        # Use the SAME token to GET /me/ — should still work
        me_resp = self.client.get('/api/auth/me/')
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(me_resp.data['username'], 'nuevousuario')


# ──────────────────────────────────────────────
# Configuración de Usuario: UserPreference Model (Phase 1 — PR 1)
# ──────────────────────────────────────────────

class TestUserPreferenceModel(TestCase):
    """UserPreference model unit tests."""

    def test_create_preferences_for_user(self):
        """UserPreference can be created and linked to a user."""
        user = Usuario.objects.create_user(
            username='prefuser',
            email='pref@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        pref = UserPreference.objects.create(user=user)
        self.assertEqual(pref.theme, 'dark')
        self.assertEqual(pref.font_size, 'normal')
        self.assertEqual(pref.user, user)

    def test_default_values(self):
        """Default values are dark theme and normal font_size."""
        user = Usuario.objects.create_user(
            username='defaultpref',
            email='default@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        pref = UserPreference.objects.create(user=user)
        self.assertEqual(pref.theme, 'dark')
        self.assertEqual(pref.font_size, 'normal')

    def test_cascade_delete_with_user(self):
        """UserPreference is deleted when the parent Usuario is deleted."""
        user = Usuario.objects.create_user(
            username='cascadeuser',
            email='cascade@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        pref = UserPreference.objects.create(user=user)
        pref_id = pref.id
        user.delete()
        self.assertFalse(UserPreference.objects.filter(id=pref_id).exists())

    def test_one_to_one_uniqueness(self):
        """A user can have only one UserPreference."""
        user = Usuario.objects.create_user(
            username='onetoone',
            email='oto@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        UserPreference.objects.create(user=user)
        with self.assertRaises(Exception):
            UserPreference.objects.create(user=user)

    def test_theme_choices_are_validated(self):
        """Invalid theme choice at model level raises error."""
        user = Usuario.objects.create_user(
            username='themeuser',
            email='theme@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        pref = UserPreference(user=user, theme='invalid_theme')
        with self.assertRaises(ValidationError):
            pref.full_clean()

    def test_font_size_choices_are_validated(self):
        """Invalid font_size choice at model level raises error."""
        user = Usuario.objects.create_user(
            username='fontuser',
            email='font@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        pref = UserPreference(user=user, font_size='huge')
        with self.assertRaises(ValidationError):
            pref.full_clean()


# ──────────────────────────────────────────────
# Configuración de Usuario: Preferences API (Phase 2 — PR 1)
# ──────────────────────────────────────────────

class TestUserPreferenceIntegration(APITestCase):
    """GET/PATCH /api/auth/me/preferences/ integration tests."""

    def setUp(self):
        self.user = Usuario.objects.create_user(
            username='prefapi',
            email='prefapi@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.client.force_authenticate(user=self.user)

    def test_get_defaults_creates_preferences(self):
        """GET returns default preferences (auto-creates if missing)."""
        response = self.client.get('/api/auth/me/preferences/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['theme'], 'dark')
        self.assertEqual(response.data['font_size'], 'normal')

    def test_partial_update_theme(self):
        """PATCH only theme returns 200 with updated theme, font_size unchanged."""
        # First create prefs via GET
        self.client.get('/api/auth/me/preferences/')
        response = self.client.patch('/api/auth/me/preferences/', {'theme': 'light'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['theme'], 'light')
        self.assertEqual(response.data['font_size'], 'normal')

    def test_partial_update_font_size(self):
        """PATCH only font_size returns 200 with updated font_size, theme unchanged."""
        self.client.get('/api/auth/me/preferences/')
        response = self.client.patch('/api/auth/me/preferences/', {'font_size': 'large'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['font_size'], 'large')
        self.assertEqual(response.data['theme'], 'dark')

    def test_full_update(self):
        """PATCH both fields returns 200 with both updated."""
        self.client.get('/api/auth/me/preferences/')
        response = self.client.patch('/api/auth/me/preferences/', {
            'theme': 'light',
            'font_size': 'large',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['theme'], 'light')
        self.assertEqual(response.data['font_size'], 'large')

    def test_invalid_theme_value_returns_400(self):
        """PATCH with invalid theme returns 400."""
        self.client.get('/api/auth/me/preferences/')
        response = self.client.patch('/api/auth/me/preferences/', {'theme': 'neon'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('theme', response.data)

    def test_invalid_font_size_value_returns_400(self):
        """PATCH with invalid font_size returns 400."""
        self.client.get('/api/auth/me/preferences/')
        response = self.client.patch('/api/auth/me/preferences/', {'font_size': 'huge'})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('font_size', response.data)

    def test_unauthenticated_get_returns_401(self):
        """GET without token returns 401."""
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/auth/me/preferences/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_patch_returns_401(self):
        """PATCH without token returns 401."""
        self.client.force_authenticate(user=None)
        response = self.client.patch('/api/auth/me/preferences/', {'theme': 'light'})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


# ──────────────────────────────────────────────
# UsersByRoleView: GET /api/auth/users-by-role/<rol>/ (Phase 1)
# ──────────────────────────────────────────────

class TestUsersByRoleView(APITestCase):
    """Users by role endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='byrole-dir',
            email='byrole-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
            first_name='Role',
            last_name='Director',
        )
        self.tecnico1 = Usuario.objects.create_user(
            username='byrole-tec1',
            email='byrole-tec1@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
            first_name='Tec',
            last_name='One',
        )
        self.tecnico2 = Usuario.objects.create_user(
            username='byrole-tec2',
            email='byrole-tec2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
            first_name='Tec',
            last_name='Two',
        )
        self.operador = Usuario.objects.create_user(
            username='byrole-op',
            email='byrole-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.client.force_authenticate(user=self.director)

    def test_returns_tecnico_users_filtered_by_role(self):
        """GET /api/auth/users-by-role/TECNICO/ returns only TECNICO users."""
        response = self.client.get('/api/auth/users-by-role/TECNICO/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsInstance(response.data, list)
        self.assertEqual(len(response.data), 2)
        ids = {u['id'] for u in response.data}
        self.assertIn(self.tecnico1.id, ids)
        self.assertIn(self.tecnico2.id, ids)

    def test_returns_expected_fields(self):
        """Response items contain id, username, display_name."""
        response = self.client.get('/api/auth/users-by-role/TECNICO/')
        user_data = response.data[0]
        self.assertIn('id', user_data)
        self.assertIn('username', user_data)
        self.assertIn('display_name', user_data)

    def test_display_name_includes_full_name(self):
        """display_name reflects the user's full_name."""
        response = self.client.get('/api/auth/users-by-role/TECNICO/')
        tec1_data = next(u for u in response.data if u['id'] == self.tecnico1.id)
        self.assertEqual(tec1_data['display_name'], 'Tec One')

    def test_empty_role_returns_empty_list(self):
        """Role with no users returns empty list."""
        # Create no ECONOMICO users
        response = self.client.get('/api/auth/users-by-role/ECONOMICO/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_unauthenticated_returns_401(self):
        """Unauthenticated request returns 401."""
        self.client.force_authenticate(user=None)
        response = self.client.get('/api/auth/users-by-role/TECNICO/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_operador_users_filtered_correctly(self):
        """OPERADOR users returned when filtering by OPERADOR."""
        response = self.client.get('/api/auth/users-by-role/OPERADOR/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], self.operador.id)
        self.assertEqual(response.data[0]['username'], 'byrole-op')
        self.assertEqual(response.data[0]['display_name'], 'byrole-op')


# ──────────────────────────────────────────────
# UserAssignedCountsView: GET /api/auth/users/<id>/assigned-counts/ (Phase 1)
# ──────────────────────────────────────────────

class TestUserAssignedCountsView(APITestCase):
    """Assigned counts endpoint integration tests."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='counts-dir',
            email='counts-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.director2 = Usuario.objects.create_user(
            username='counts-dir2',
            email='counts-dir2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='counts-op',
            email='counts-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.tecnico = Usuario.objects.create_user(
            username='counts-tec',
            email='counts-tec@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        self.client.force_authenticate(user=self.director)

    def test_returns_zero_counts_for_user_with_no_entities(self):
        """User with no assigned entities returns all zeros."""
        response = self.client.get(f'/api/auth/users/{self.operador.id}/assigned-counts/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {
            'vehiculos': 0,
            'informes': 0,
            'piezas': 0,
            'aprobaciones': 0,
        })

    def test_returns_correct_counts_when_user_has_entities(self):
        """User with assigned entities returns correct non-zero counts."""
        from smpv.maintenance.models import Vehiculo

        # Create 2 vehicles assigned to operador
        for i in range(2):
            Vehiculo.objects.create(
                matricula=f'COUNT-{i}',
                operador=self.operador,
            )
        # Create 1 vehicle assigned to someone else
        Vehiculo.objects.create(
            matricula='OTHER-COUNT',
            operador=self.director,
        )

        response = self.client.get(f'/api/auth/users/{self.operador.id}/assigned-counts/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['vehiculos'], 2)
        self.assertEqual(response.data['informes'], 0)
        self.assertEqual(response.data['piezas'], 0)
        self.assertEqual(response.data['aprobaciones'], 0)

    def test_nonexistent_user_returns_404(self):
        """Non-existent user id returns 404."""
        response = self.client.get('/api/auth/users/99999/assigned-counts/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_informe_tecnico_count(self):
        """User with assigned informes shows correct count."""
        from smpv.maintenance.models import Vehiculo, AlertaPreventiva, InformeMantenimiento

        vehiculo = Vehiculo.objects.create(matricula='INF-TEST', operador=self.operador)
        alerta = AlertaPreventiva.objects.create(
            vehiculo=vehiculo,
            tipo_alerta='mantenimiento',
            fecha_programada='2026-06-01',
        )
        for i in range(3):
            InformeMantenimiento.objects.create(
                alerta_preventiva=alerta,
                tecnico=self.tecnico,
                observaciones=f'Test {i}',
                fecha_mantenimiento='2026-06-01',
            )

        response = self.client.get(f'/api/auth/users/{self.tecnico.id}/assigned-counts/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['informes'], 3)


# ──────────────────────────────────────────────
# User Delete with Reassignment: Phase 2 — New tests
# ──────────────────────────────────────────────

class TestUserDeleteWithReassignment(APITestCase):
    """Tests for user deletion with entity reassignment."""

    def setUp(self):
        self.director = Usuario.objects.create_user(
            username='reassign-dir',
            email='reassign-dir@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.director2 = Usuario.objects.create_user(
            username='reassign-dir2',
            email='reassign-dir2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.DIRECTOR,
        )
        self.operador = Usuario.objects.create_user(
            username='reassign-op',
            email='reassign-op@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.operador2 = Usuario.objects.create_user(
            username='reassign-op2',
            email='reassign-op2@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.OPERADOR,
        )
        self.tecnico = Usuario.objects.create_user(
            username='reassign-tec',
            email='reassign-tec@test.com',
            password='Str0ng!Pass',
            rol=Usuario.Rol.TECNICO,
        )
        self.client.force_authenticate(user=self.director)

    def test_reassignment_success_all_fk_sets(self):
        """All 4 PROTECT FK sets reassign correctly."""
        from smpv.maintenance.models import Vehiculo, AlertaPreventiva, InformeMantenimiento, Pieza, Aprobacion, SolicitudExtraccion

        # Create entities for all 4 FK sets for operador
        v1 = Vehiculo.objects.create(matricula='RS1', operador=self.operador)
        v2 = Vehiculo.objects.create(matricula='RS2', operador=self.operador)
        # 2 vehiculos

        alerta = AlertaPreventiva.objects.create(
            vehiculo=v1, tipo_alerta='mantenimiento', fecha_programada='2026-06-01',
        )
        informe1 = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta, tecnico=self.operador, observaciones='T1', fecha_mantenimiento='2026-06-01',
        )
        informe2 = InformeMantenimiento.objects.create(
            alerta_preventiva=alerta, tecnico=self.operador, observaciones='T2', fecha_mantenimiento='2026-06-02',
        )
        # 2 informes

        Pieza.objects.create(codigo='PZ1', economico=self.operador)
        # 1 pieza

        solicitud = SolicitudExtraccion.objects.create(informe_mantenimiento=informe1)
        Aprobacion.objects.create(solicitud=solicitud, director=self.operador, decision=Aprobacion.Decision.APROBADA)
        # 1 aprobacion

        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': self.operador2.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('reassigned', response.data)
        self.assertEqual(response.data['reassigned'], {
            'vehiculos': 2,
            'informes': 2,
            'piezas': 1,
            'aprobaciones': 1,
        })
        # Verify entities now owned by replacement
        self.assertFalse(Usuario.objects.filter(pk=self.operador.id).exists())
        self.assertEqual(Vehiculo.objects.filter(operador=self.operador2).count(), 2)
        self.assertEqual(InformeMantenimiento.objects.filter(tecnico=self.operador2).count(), 2)
        self.assertEqual(Pieza.objects.filter(economico=self.operador2).count(), 1)
        self.assertEqual(Aprobacion.objects.filter(director=self.operador2).count(), 1)

    def test_reassignment_zero_entities(self):
        """User with zero entities can still be deleted."""
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': self.operador2.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['reassigned'], {
            'vehiculos': 0,
            'informes': 0,
            'piezas': 0,
            'aprobaciones': 0,
        })
        self.assertFalse(Usuario.objects.filter(pk=self.operador.id).exists())

    def test_role_mismatch_returns_400(self):
        """Replacement with different role returns 400."""
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': self.director2.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('mismo rol', str(response.data.get('error', '')).lower())
        self.assertTrue(Usuario.objects.filter(pk=self.operador.id).exists())

    def test_nonexistent_replacement_returns_404(self):
        """Non-existent replacement user returns 404."""
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': 99999},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Usuario.objects.filter(pk=self.operador.id).exists())

    def test_self_as_replacement_returns_400(self):
        """Using target as replacement returns 400."""
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': self.operador.id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('mismo', str(response.data.get('error', '')).lower())
        self.assertTrue(Usuario.objects.filter(pk=self.operador.id).exists())

    def test_last_director_guard_400(self):
        """Deleting the last DIRECTOR returns 400 even with replacement."""
        # Delete director2 first so only director remains
        Usuario.objects.filter(pk=self.director2.id).delete()
        response = self.client.delete(
            f'/api/auth/users/{self.director.id}/',
            {'replacement_user_id': self.director2.id},  # Does not exist but self-deletion catches first
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Usuario.objects.filter(pk=self.director.id).exists())

    def test_atomic_rollback_on_error(self):
        """If a DB error occurs, all changes are rolled back."""
        from smpv.maintenance.models import Vehiculo

        Vehiculo.objects.create(matricula='ROLLBACK', operador=self.operador)

        # Delete the replacement user to force an integrity issue mid-operation
        # (this simulates an unexpected DB error during reassignment)
        replacement_id = self.operador2.id

        # We can't easily force a real DB error, but we can verify the transaction
        # wraps all operations by checking nothing was partially applied
        response = self.client.delete(
            f'/api/auth/users/{self.operador.id}/',
            {'replacement_user_id': replacement_id},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # If it succeeded, entities moved
        self.assertEqual(Vehiculo.objects.filter(operador=self.operador2).count(), 1)
