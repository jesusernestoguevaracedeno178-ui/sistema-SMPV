"""Data migration: migrate Pieza.solicitud_extraccion FK → SolicitudExtraccionPieza rows.

Forward: for each Pieza with non-null solicitud_extraccion, create a
SolicitudExtraccionPieza row with cantidad_solicitada=1.

Reverse: for each SolicitudExtraccionPieza row, restore the FK on the
related Pieza (first SEP row per pieza wins).
"""

from django.db import migrations


def forward(apps, schema_editor):
    Pieza = apps.get_model('maintenance', 'Pieza')
    SolicitudExtraccionPieza = apps.get_model('maintenance', 'SolicitudExtraccionPieza')

    to_create = []
    for pieza in Pieza.objects.exclude(solicitud_extraccion=None).iterator():
        to_create.append(
            SolicitudExtraccionPieza(
                solicitud_extraccion_id=pieza.solicitud_extraccion_id,
                pieza_id=pieza.id,
                cantidad_solicitada=1,
            )
        )
    SolicitudExtraccionPieza.objects.bulk_create(to_create)


def reverse(apps, schema_editor):
    Pieza = apps.get_model('maintenance', 'Pieza')
    SolicitudExtraccionPieza = apps.get_model('maintenance', 'SolicitudExtraccionPieza')

    for sep in SolicitudExtraccionPieza.objects.iterator():
        Pieza.objects.filter(id=sep.pieza_id, solicitud_extraccion__isnull=True).update(
            solicitud_extraccion_id=sep.solicitud_extraccion_id,
        )


class Migration(migrations.Migration):

    dependencies = [
        ('maintenance', '0009_add_solicitud_extraccion_pieza'),
    ]

    operations = [
        migrations.RunPython(forward, reverse),
    ]
