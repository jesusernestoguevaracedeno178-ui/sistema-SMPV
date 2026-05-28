from rest_framework.permissions import BasePermission
from core.models import Usuario


class CanManageVehiculo(BasePermission):
    """
    Permite gestionar vehículos (crear, actualizar, eliminar) solo a DIRECTOR y OPERADOR.
    GET (listar/detalle) está permitido para cualquier usuario autenticado.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        # GET (listar/detalle) permitido para cualquier usuario autenticado
        if request.method == 'GET':
            return True

        # POST (crear), PUT/PATCH (actualizar), DELETE (eliminar)
        # solo para DIRECTOR y OPERADOR
        if request.method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            return request.user.rol in [
                Usuario.Rol.DIRECTOR,
                Usuario.Rol.OPERADOR,
            ]

        return False


class CanManagePieza(BasePermission):
    """
    Permite GET a cualquier usuario autenticado.
    POST, PUT, PATCH, DELETE solo para ECONOMICO y DIRECTOR.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.method == 'GET':
            return True

        return request.user.rol in [
            Usuario.Rol.DIRECTOR,
            Usuario.Rol.ECONOMICO,
        ]


class CanManageAveria(BasePermission):
    """
    GET: any authenticated user
    POST: OPERADOR, TECNICO, DIRECTOR (NOT ECONOMICO)
    PUT: DIRECTOR, OPERADOR (full-edit)
    PATCH: only TECNICO and DIRECTOR (estado-only)
    DELETE: DIRECTOR, OPERADOR
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.method == 'GET':
            return True

        if request.method == 'POST':
            return request.user.rol in [
                Usuario.Rol.OPERADOR,
                Usuario.Rol.TECNICO,
                Usuario.Rol.DIRECTOR,
            ]

        if request.method in ('PUT', 'DELETE'):
            return request.user.rol in [
                Usuario.Rol.DIRECTOR,
                Usuario.Rol.OPERADOR,
            ]

        if request.method == 'PATCH':
            return request.user.rol in [
                Usuario.Rol.TECNICO,
                Usuario.Rol.DIRECTOR,
            ]

        return False


class CanManageInforme(BasePermission):
    """
    GET: any authenticated user.
    POST, PUT, PATCH, DELETE: only TECNICO and DIRECTOR.
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.method == 'GET':
            return True

        return request.user.rol in [
            Usuario.Rol.TECNICO,
            Usuario.Rol.DIRECTOR,
        ]


class CanManageAlerta(BasePermission):
    """
    GET: any authenticated user
    POST informe action: only TECNICO and DIRECTOR
    """

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        if request.method == 'GET':
            return True

        if request.method == 'POST' and getattr(view, 'action', None) == 'informe':
            return request.user.rol in [
                Usuario.Rol.TECNICO,
                Usuario.Rol.DIRECTOR,
            ]

        return False