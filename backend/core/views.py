from collections import Counter
from django.contrib.auth import authenticate
from django.db import transaction
from django.db.models.deletion import ProtectedError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import Usuario, UserPreference
from core.serializers import (
    LoginSerializer,
    UserCreateSerializer,
    UserMeSerializer,
    UserMeUpdateSerializer,
    UserPreferenceSerializer,
    ChangePasswordSerializer,
    DirectorResetPasswordSerializer,
)
from core.permissions import IsDirector


class EconomicoListView(APIView):
    """GET: List all users with rol=economico for dropdown selectors.

    Any authenticated user can access this endpoint.
    Returns flat JSON array with id, username, first_name, last_name.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        economicos = Usuario.objects.filter(
            rol=Usuario.Rol.ECONOMICO,
        ).order_by('id').values('id', 'username', 'first_name', 'last_name')
        return Response(list(economicos), status=status.HTTP_200_OK)


class UsersByRoleView(APIView):
    """GET: List users by role string (id, username, display_name) for dropdown selectors.

    Any authenticated user can access. Role is case-insensitive and mapped to
    the internal rol value. Returns flat JSON array.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, rol):
        users = Usuario.objects.filter(
            rol=rol.lower(),
        ).order_by('id').only('id', 'username', 'first_name', 'last_name')
        return Response([
            {'id': u.id, 'username': u.username, 'display_name': u.display_name}
            for u in users
        ], status=status.HTTP_200_OK)


class UserAssignedCountsView(APIView):
    """GET: Return count of PROTECT FK entities assigned to a user.

    Returns {vehiculos, informes, piezas, aprobaciones} for the given user.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        try:
            user = Usuario.objects.get(pk=id)
        except Usuario.DoesNotExist:
            return Response({'error': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'vehiculos': user.vehiculos_asignados.count(),
            'informes': user.informes_realizados.count(),
            'piezas': user.piezas_gestionadas.count(),
            'aprobaciones': user.aprobaciones_realizadas.count(),
        }, status=status.HTTP_200_OK)


def _extract_error_message(detail):
    """Extract a readable error string from DRF ValidationError detail.

    DRF serializer errors are nested dicts/lists. This helper extracts the
    first meaningful string for use in API error responses.
    """
    if isinstance(detail, dict):
        # Serializer validate() errors land in non_field_errors
        for field in ('non_field_errors',):
            errors = detail.get(field)
            if errors:
                return str(errors[0]) if isinstance(errors, list) else str(errors)
        # Fall back to first field-level error
        for errors in detail.values():
            if errors:
                return str(errors[0]) if isinstance(errors, list) else str(errors)
    elif isinstance(detail, list) and detail:
        return str(detail[0])
    return str(detail)


class LoginView(APIView):
    """POST: Authenticate user and return JWT tokens."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except ValidationError as e:
            return Response(
                {'detail': _extract_error_message(e.detail)},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserMeSerializer(user).data,
        }, status=status.HTTP_200_OK)


class UserListView(APIView):
    """GET: List all users. POST: Director creates a new user."""
    permission_classes = [IsAuthenticated, IsDirector]

    def get(self, request):
        users = Usuario.objects.all().order_by('id')
        serializer = UserMeSerializer(users, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = UserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        output = UserMeSerializer(user).data
        return Response(output, status=status.HTTP_201_CREATED)


class UserDeleteView(APIView):
    """DELETE: Director deletes a user. Prevents self-deletion and last-director removal.

    Accepts optional `replacement_user_id` in JSON body. When provided, reassigns all
    PROTECT FK entities to the replacement user before deletion. Otherwise falls back
    to direct deletion (which may raise ProtectedError).
    """
    permission_classes = [IsAuthenticated, IsDirector]

    def delete(self, request, id):
        try:
            user = Usuario.objects.get(pk=id)
        except Usuario.DoesNotExist:
            return Response({'error': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        # Prevent self-deletion
        if user.id == request.user.id:
            return Response(
                {'error': 'No puedes eliminar tu propio usuario.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Prevent deleting the last DIRECTOR
        if user.rol == Usuario.Rol.DIRECTOR:
            director_count = Usuario.objects.filter(rol=Usuario.Rol.DIRECTOR).count()
            if director_count <= 1:
                return Response(
                    {'error': 'No puedes eliminar al último usuario DIRECTOR.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        replacement_id = request.data.get('replacement_user_id')
        if replacement_id is not None:
            # Validate replacement
            try:
                replacement = Usuario.objects.get(pk=replacement_id)
            except Usuario.DoesNotExist:
                return Response(
                    {'error': 'Usuario de reemplazo no encontrado.'},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if replacement.rol != user.rol:
                return Response(
                    {'error': 'El usuario de reemplazo debe tener el mismo rol.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if replacement.id == user.id:
                return Response(
                    {'error': 'No puedes usar el mismo usuario como reemplazo.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Reassign and delete within a transaction
            with transaction.atomic():
                vehiculos_count = user.vehiculos_asignados.update(operador=replacement)
                informes_count = user.informes_realizados.update(tecnico=replacement)
                piezas_count = user.piezas_gestionadas.update(economico=replacement)
                aprobaciones_count = user.aprobaciones_realizadas.update(director=replacement)
                user.delete()

            return Response({
                'reassigned': {
                    'vehiculos': vehiculos_count,
                    'informes': informes_count,
                    'piezas': piezas_count,
                    'aprobaciones': aprobaciones_count,
                },
            }, status=status.HTTP_200_OK)

        # Legacy path: no replacement → direct delete (ProtectedError → 400)
        try:
            user.delete()
        except ProtectedError as e:
            counts = Counter(
                obj._meta.verbose_name_plural for obj in e.protected_objects
            )
            parts = [f"{n} {name}" for name, n in counts.most_common()]
            msg = "No se puede eliminar: tiene " + ", ".join(parts) + " asociados"
            return Response({'error': msg}, status=status.HTTP_400_BAD_REQUEST)

        return Response(status=status.HTTP_204_NO_CONTENT)


class UserMeView(APIView):
    """GET/PATCH: Return/update current authenticated user profile."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserMeSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = UserMeUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        output = UserMeSerializer(request.user).data
        return Response(output, status=status.HTTP_200_OK)


class UserPreferenceView(APIView):
    """GET/PATCH: Retrieve or update current user's preferences."""
    permission_classes = [IsAuthenticated]

    def _get_or_create_prefs(self, user):
        prefs, created = UserPreference.objects.get_or_create(user=user)
        return prefs

    def get(self, request):
        prefs = self._get_or_create_prefs(request.user)
        serializer = UserPreferenceSerializer(prefs)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        prefs = self._get_or_create_prefs(request.user)
        serializer = UserPreferenceSerializer(
            prefs, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """POST: Authenticated user changes their own password."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        return Response({'message': 'Contraseña actualizada exitosamente.'}, status=status.HTTP_200_OK)


class DirectorResetPasswordView(APIView):
    """POST: Director resets another user's password."""
    permission_classes = [IsAuthenticated, IsDirector]

    def post(self, request, id):
        try:
            user = Usuario.objects.get(pk=id)
        except Usuario.DoesNotExist:
            return Response({'error': 'Usuario no encontrado.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = DirectorResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user)
        return Response({'message': f'Contraseña del usuario {user.username} actualizada exitosamente.'}, status=status.HTTP_200_OK)


class TokenRefreshView(APIView):
    """POST: Refresh an access token using a valid refresh token."""
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'El token de actualización es obligatorio.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            token = RefreshToken(refresh_token)
            return Response({'access': str(token.access_token), 'refresh': str(token)}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Token de actualización inválido o expirado.'}, status=status.HTTP_401_UNAUTHORIZED)
