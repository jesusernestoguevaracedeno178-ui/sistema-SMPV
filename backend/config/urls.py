"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter

from core.views import EconomicoListView
from smpv.maintenance.views import (
    AlertaPreventivaViewSet,
    AveriaViewSet,
    DashboardView,
    InformeViewSet,
    NotificacionViewSet,
    PiezaView,
    ReliabilityView,
    SolicitudExtraccionViewSet,
    VehiculoViewSet,
)

router = DefaultRouter()
router.register(r'vehiculos', VehiculoViewSet, basename='vehiculo')
router.register(r'averias', AveriaViewSet, basename='averia')
router.register(r'alertas', AlertaPreventivaViewSet, basename='alerta')
router.register(r'informes', InformeViewSet, basename='informe')
router.register(r'notificaciones', NotificacionViewSet, basename='notificacion')
router.register(r'solicitudes', SolicitudExtraccionViewSet, basename='solicitud')

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('core.urls')),
    path('api/', include(router.urls)),
    path('api/dashboard/', DashboardView.as_view()),
    path('api/dashboard/reliability/', ReliabilityView.as_view()),
    path('api/economicos/', EconomicoListView.as_view()),
    path('api/piezas/', PiezaView.as_view()),
    path('api/piezas/<int:pk>/', PiezaView.as_view()),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
