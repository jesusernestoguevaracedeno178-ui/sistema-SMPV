"""Tests for PeriodoMantenimiento model — creation, constraints, __str__."""

from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.test import TestCase

from smpv.maintenance.models import PeriodoMantenimiento


class PeriodoMantenimientoModelTest(TestCase):
    """Test PeriodoMantenimiento model fields and behavior."""

    def test_crear_periodo_valido(self):
        """A PeriodoMantenimiento can be created with valid data."""
        periodo = PeriodoMantenimiento.objects.create(
            nombre='Ene-Mar 2026',
            horas_operacion=Decimal('1000.00'),
            horas_reparacion=Decimal('50.00'),
            numero_fallas=5,
        )
        self.assertEqual(periodo.nombre, 'Ene-Mar 2026')
        self.assertEqual(periodo.horas_operacion, Decimal('1000.00'))
        self.assertEqual(periodo.horas_reparacion, Decimal('50.00'))
        self.assertEqual(periodo.numero_fallas, 5)

    def test_str_representation(self):
        """__str__ returns the nombre field."""
        periodo = PeriodoMantenimiento.objects.create(
            nombre='Abr-Jun 2026',
            horas_operacion=Decimal('800.00'),
            horas_reparacion=Decimal('30.00'),
            numero_fallas=3,
        )
        self.assertEqual(str(periodo), 'Abr-Jun 2026')

    def test_reject_negative_horas_operacion(self):
        """horas_operacion must be >= 0; negative values raise ValidationError."""
        periodo = PeriodoMantenimiento(
            nombre='Test Negativo',
            horas_operacion=Decimal('-100.00'),
            horas_reparacion=Decimal('10.00'),
            numero_fallas=1,
        )
        with self.assertRaises(ValidationError):
            periodo.full_clean()

    def test_reject_negative_horas_reparacion(self):
        """horas_reparacion must be >= 0; negative values raise ValidationError."""
        periodo = PeriodoMantenimiento(
            nombre='Test Negativo Rep',
            horas_operacion=Decimal('500.00'),
            horas_reparacion=Decimal('-20.00'),
            numero_fallas=2,
        )
        with self.assertRaises(ValidationError):
            periodo.full_clean()

    def test_reject_negative_numero_fallas(self):
        """numero_fallas must be >= 0; negative values raise ValidationError."""
        periodo = PeriodoMantenimiento(
            nombre='Test Fallas Neg',
            horas_operacion=Decimal('500.00'),
            horas_reparacion=Decimal('10.00'),
            numero_fallas=-3,
        )
        with self.assertRaises(ValidationError):
            periodo.full_clean()

    def test_acepta_cero_fallas(self):
        """numero_fallas=0 is valid (zero failures scenario)."""
        periodo = PeriodoMantenimiento.objects.create(
            nombre='Sin Fallas',
            horas_operacion=Decimal('500.00'),
            horas_reparacion=Decimal('0.00'),
            numero_fallas=0,
        )
        self.assertEqual(periodo.numero_fallas, 0)
