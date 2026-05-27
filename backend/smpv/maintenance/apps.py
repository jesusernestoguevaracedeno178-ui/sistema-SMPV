from django.apps import AppConfig


class MaintenanceConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'smpv.maintenance'

    def ready(self):
        """Register signal handlers for the maintenance app."""
        from smpv.maintenance import signals  # noqa: F401 — activates all @receiver decorators
