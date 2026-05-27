# Fixed: no-op migration — the fields were already created by 0002.
# The abstract TimeStampedModel parent already adds these fields.

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0002_userpreference"),
    ]

    operations = [
    ]
