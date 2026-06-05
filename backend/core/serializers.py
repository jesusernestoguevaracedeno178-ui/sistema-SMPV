import re
from django.contrib.auth import authenticate
from django.utils.translation import gettext as _
from rest_framework import serializers
from core.models import Usuario, UserPreference
from core.validators import StrongPasswordValidator


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(required=True)
    password = serializers.CharField(required=True, write_only=True)

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        if not username or not password:
            raise serializers.ValidationError(_('Debe incluir "usuario" y "contraseña".'))

        user = authenticate(username=username, password=password)
        if user is None:
            raise serializers.ValidationError(_('Credenciales inválidas.'))

        if not user.is_active:
            raise serializers.ValidationError(_('Cuenta deshabilitada.'))

        attrs['user'] = user
        return attrs


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = Usuario
        fields = ('id', 'username', 'password', 'email', 'rol')

    def validate_username(self, value):
        if not re.match(r'^[a-zA-Z0-9._-]{3,30}$', value):
            raise serializers.ValidationError(
                _('El nombre de usuario debe tener entre 3 y 30 caracteres y contener solo letras, números, puntos, guiones o guiones bajos.')
            )
        if Usuario.objects.filter(username=value).exists():
            raise serializers.ValidationError(_('Ya existe un usuario con ese nombre de usuario.'))
        return value

    def validate_password(self, value):
        validator = StrongPasswordValidator()
        validator.validate(value)
        return value

    def validate_rol(self, value):
        valid_roles = {r[0] for r in Usuario.Rol.choices}
        if value not in valid_roles:
            raise serializers.ValidationError(
                _(f'Rol inválido. Debe ser uno de: {", ".join(valid_roles)}.')
            )
        return value

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = Usuario.objects.create_user(password=password, **validated_data)
        return user


class UserMeSerializer(serializers.ModelSerializer):
    rol_display = serializers.SerializerMethodField()
    full_name = serializers.SerializerMethodField()
    display_name = serializers.CharField(read_only=True)

    class Meta:
        model = Usuario
        fields = ('id', 'username', 'email', 'rol', 'rol_display',
                  'first_name', 'last_name', 'full_name', 'display_name')
        read_only_fields = fields

    def get_rol_display(self, obj):
        return obj.get_rol_display()

    def get_full_name(self, obj):
        return obj.get_full_name() or obj.username


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True)
    confirm_password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError(_('La contraseña actual es incorrecta.'))
        return value

    def validate_new_password(self, value):
        validator = StrongPasswordValidator()
        validator.validate(value)
        return value

    def validate(self, attrs):
        confirm = attrs.get('confirm_password')
        if confirm:
            if confirm != attrs.get('new_password'):
                raise serializers.ValidationError({
                    'confirm_password': _('Las contraseñas no coinciden.')
                })
        return attrs


class DirectorResetPasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(required=True, write_only=True)

    def validate_new_password(self, value):
        validator = StrongPasswordValidator()
        validator.validate(value)
        return value

    def save(self, user):
        user.set_password(self.validated_data['new_password'])
        user.save()


class UserMeUpdateSerializer(serializers.ModelSerializer):
    """Serializer for PATCH /api/auth/me/ — email and username writable.

    Allows changing the user's email and username. The view returns the full
    profile via ``UserMeSerializer`` on success.
    """

    class Meta:
        model = Usuario
        fields = ('email', 'username')

    def validate_email(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError(_('El correo electrónico es obligatorio.'))
        # DRF's EmailField already validates format, but we add uniqueness check
        user = self.instance
        if Usuario.objects.filter(email=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError(
                _('Ya existe un usuario con este correo electrónico.')
            )
        return value

    def validate_username(self, value):
        if not re.match(r'^[a-zA-Z0-9._-]{3,30}$', value):
            raise serializers.ValidationError(
                _('El nombre de usuario debe tener entre 3 y 30 caracteres y contener solo letras, números, puntos, guiones o guiones bajos.')
            )
        user = self.instance
        if Usuario.objects.filter(username=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError(
                _('Ya existe un usuario con ese nombre de usuario.')
            )
        return value


class UserPreferenceSerializer(serializers.ModelSerializer):
    """Serializer for GET/PATCH /api/auth/me/preferences/."""

    class Meta:
        model = UserPreference
        fields = ('theme', 'font_size')

    def validate_theme(self, value):
        valid_choices = [c[0] for c in UserPreference.ThemeChoices.choices]
        if value not in valid_choices:
            raise serializers.ValidationError(
                _('Tema inválido. Debe ser uno de: %(valid)s.') %
                {'valid': ', '.join(valid_choices)}
            )
        return value

    def validate_font_size(self, value):
        valid_choices = [c[0] for c in UserPreference.FontSizeChoices.choices]
        if value not in valid_choices:
            raise serializers.ValidationError(
                _('font_size inválido. Debe ser uno de: %(valid)s.') %
                {'valid': ', '.join(valid_choices)}
            )
        return value
