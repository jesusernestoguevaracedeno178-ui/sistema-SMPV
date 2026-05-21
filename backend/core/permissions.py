from rest_framework.permissions import BasePermission
from core.models import Usuario


class IsDirector(BasePermission):
    """Grants access only to users with rol=director."""

    def has_permission(self, request, view):
        return (
            request.user is not None
            and request.user.is_authenticated
            and request.user.rol == Usuario.Rol.DIRECTOR
        )


class IsDirectorOrSelf(BasePermission):
    """Grants access to directors or the resource owner."""

    def has_permission(self, request, view):
        return request.user is not None and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        return (
            request.user.rol == Usuario.Rol.DIRECTOR
            or obj.id == request.user.id
        )
