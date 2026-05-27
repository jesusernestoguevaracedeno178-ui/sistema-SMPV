from django.urls import path
from core.views import (
    LoginView,
    UserListView,
    UserDeleteView,
    UserMeView,
    UserPreferenceView,
    ChangePasswordView,
    DirectorResetPasswordView,
    TokenRefreshView,
    UsersByRoleView,
    UserAssignedCountsView,
)

app_name = 'auth'

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('users/', UserListView.as_view(), name='user-list'),
    path('users/<int:id>/', UserDeleteView.as_view(), name='user-delete'),
    path('users/<int:id>/reset-password/', DirectorResetPasswordView.as_view(), name='user-reset-password'),
    path('users/<int:id>/assigned-counts/', UserAssignedCountsView.as_view(), name='user-assigned-counts'),
    path('users-by-role/<str:rol>/', UsersByRoleView.as_view(), name='users-by-role'),
    path('me/', UserMeView.as_view(), name='me'),
    path('me/preferences/', UserPreferenceView.as_view(), name='me-preferences'),
    path('me/change-password/', ChangePasswordView.as_view(), name='change-password'),
]
