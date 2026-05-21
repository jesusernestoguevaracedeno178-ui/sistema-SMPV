from django.urls import path
from core.views import (
    LoginView,
    UserCreateView,
    UserMeView,
    ChangePasswordView,
    DirectorResetPasswordView,
    TokenRefreshView,
)

app_name = 'auth'

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('users/', UserCreateView.as_view(), name='user-create'),
    path('users/<int:id>/reset-password/', DirectorResetPasswordView.as_view(), name='user-reset-password'),
    path('me/', UserMeView.as_view(), name='me'),
    path('me/change-password/', ChangePasswordView.as_view(), name='change-password'),
]
