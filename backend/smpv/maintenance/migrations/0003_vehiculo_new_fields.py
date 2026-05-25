# Generated manually for SDD: conexion-backend-frontend-vehiculos
# Add brand, year, type, fuelConsumption fields to Vehiculo model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('maintenance', '0002_vehiculo_modelo'),
    ]

    operations = [
        migrations.AddField(
            model_name='vehiculo',
            name='brand',
            field=models.CharField(blank=True, default='', max_length=50),
        ),
        migrations.AddField(
            model_name='vehiculo',
            name='year',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='vehiculo',
            name='type',
            field=models.CharField(blank=True, default='', max_length=20),
        ),
        migrations.AddField(
            model_name='vehiculo',
            name='fuelConsumption',
            field=models.FloatField(default=0.0),
        ),
    ]