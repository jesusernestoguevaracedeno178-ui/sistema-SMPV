"""Add CANCELADA state to SolicitudExtraccion."""
from django.db import migrations, models


class Migration(migrations.Migration):
    """Add 'cancelada' choice to SolicitudExtraccion.estado."""

    dependencies = [
        ('maintenance', '0019_solicitud_notificacion_tipo'),
    ]

    operations = [
        migrations.AlterField(
            model_name='solicitudextraccion',
            name='estado',
            field=models.CharField(
                choices=[
                    ('pendiente', 'Pendiente'),
                    ('aprobada', 'Aprobada'),
                    ('rechazada', 'Rechazada'),
                    ('cancelada', 'Cancelada'),
                    ('completada', 'Completada'),
                ],
                default='pendiente',
                max_length=20,
            ),
        ),
    ]
