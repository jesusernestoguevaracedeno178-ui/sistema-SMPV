from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.exceptions import ValidationError


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class UsuarioManager(BaseUserManager):
    def create_user(self, username, email, password=None, rol=None, **extra_fields):
        if not username:
            raise ValueError('The username field must be set')
        if not rol:
            raise ValueError('The rol field must be set')
        if rol not in dict(Usuario.Rol.choices):
            raise ValidationError(f'Invalid rol: {rol}')
        email = self.normalize_email(email)
        user = self.model(username=username, email=email, rol=rol, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, rol=None, **extra_fields):
        if rol is None:
            rol = Usuario.Rol.DIRECTOR
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        return self.create_user(username, email, password, rol, **extra_fields)


class Usuario(AbstractUser, TimeStampedModel):
    class Rol(models.TextChoices):
        OPERADOR = 'operador', 'Operador'
        TECNICO = 'tecnico', 'Técnico'
        DIRECTOR = 'director', 'Director'
        ECONOMICO = 'economico', 'Económico'

    email = models.EmailField(unique=True)
    rol = models.CharField(max_length=20, choices=Rol.choices)

    objects = UsuarioManager()

    def __str__(self):
        return f'{self.username} ({self.get_rol_display()})'
