from collections import Counter
from django.contrib.auth import authenticate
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
    """DELETE: Director deletes a user. Prevents self-deletion and last-director removal."""
    permission_classes = [IsAuthenticated, IsDirector]

    def delete(self, request, id):
        try:
            user = Usuario.objects.get(pk=id)
        except Usuario.DoesNotExist:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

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
        return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)


class DirectorResetPasswordView(APIView):
    """POST: Director resets another user's password."""
    permission_classes = [IsAuthenticated, IsDirector]

    def post(self, request, id):
        try:
            user = Usuario.objects.get(pk=id)
        except Usuario.DoesNotExist:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = DirectorResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user)
        return Response({'message': f'Password for user {user.username} updated successfully.'}, status=status.HTTP_200_OK)


class TokenRefreshView(APIView):
    """POST: Refresh an access token using a valid refresh token."""
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            token = RefreshToken(refresh_token)
            return Response({'access': str(token.access_token), 'refresh': str(token)}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Invalid or expired refresh token.'}, status=status.HTTP_401_UNAUTHORIZED)
