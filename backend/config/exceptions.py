from rest_framework.views import exception_handler
from rest_framework.exceptions import (
    AuthenticationFailed,
    NotAuthenticated,
    PermissionDenied,
    NotFound,
    MethodNotAllowed,
    ValidationError,
    Throttled,
    ParseError,
)


def custom_exception_handler(exc, context):
    """
    DRF exception handler that translates default error detail messages
    to Spanish for a consistent user-facing experience.
    """
    response = exception_handler(exc, context)

    if response is not None and "detail" in response.data:
        detail = response.data["detail"]

        translations = {
            # Permission & Auth
            "You do not have permission to perform this action.":
                "No tenés permisos para realizar esta acción.",
            "Authentication credentials were not provided.":
                "No se proporcionaron credenciales de autenticación.",
            "Invalid token.":
                "El token no es válido.",
            "Token is invalid or expired":
                "El token no es válido o expiró.",

            # Not Found
            "Not found.":
                "No encontrado.",

            # Method
            "Method \"{method}\" not allowed.":
                "Método \"{method}\" no permitido.",

            # Throttling
            "Request was throttled.":
                "Demasiadas solicitudes. Intentalo de nuevo más tarde.",

            # Parse / Malformed
            "Malformed request.":
                "Solicitud mal formada.",
        }

        translated = translations.get(str(detail))
        if translated:
            response.data["detail"] = translated

    return response
