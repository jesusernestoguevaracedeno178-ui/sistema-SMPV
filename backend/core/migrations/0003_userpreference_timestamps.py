# Generated manually — adds missing created_at/updated_at columns to UserPreference
# Migration 0002 claimed to create them but the table was created without them.

from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0002_userpreference"),
    ]

    operations = [
        migrations.AddField(
            model_name="userpreference",
            name="created_at",
            field=models.DateTimeField(
                auto_now_add=True,
                default=django.utils.timezone.now,
            ),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="userpreference",
            name="updated_at",
            field=models.DateTimeField(
                auto_now=True,
                default=django.utils.timezone.now,
            ),
            preserve_default=False,
        ),
    ]
