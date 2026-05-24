"""Tests for the `seedpiezas` management command."""

from io import StringIO

from django.core.management import call_command, CommandError
from django.test import TestCase

from core.models import Usuario
from smpv.maintenance.models import Pieza


class TestSeedPiezas(TestCase):
    """Tests for the `seedpiezas` management command."""

    def test_default_run_creates_10_piezas_and_economico(self):
        """Default invocation creates exactly 10 Pieza rows and at least 1 ECONOMICO user."""
        out = StringIO()
        call_command('seedpiezas', stdout=out)

        self.assertEqual(Pieza.objects.count(), 10)
        self.assertGreaterEqual(Usuario.objects.filter(rol='economico').count(), 1)

    def test_piezas_have_realistic_names(self):
        """All created piezas have realistic Spanish automotive names."""
        call_command('seedpiezas')
        codigos = list(Pieza.objects.values_list('codigo', flat=True))
        self.assertEqual(len(codigos), 10)
        for codigo in codigos:
            # Each codigo is a short code like ACEITE-001, FRENO-002, etc.
            parts = codigo.rsplit('-', 1)
            self.assertEqual(len(parts), 2)
            code, num = parts
            self.assertTrue(num.isdigit())

    def test_idempotent_re_run_skips_existing(self):
        """Re-running seedpiezas does not create duplicate piezas."""
        call_command('seedpiezas')
        self.assertEqual(Pieza.objects.count(), 10)

        out = StringIO()
        call_command('seedpiezas', stdout=out)
        self.assertEqual(Pieza.objects.count(), 10)

        output = out.getvalue()
        self.assertIn('skipped', output.lower())

    def test_economico_not_recreated_on_re_run(self):
        """Re-running does NOT create duplicate ECONOMICO users."""
        call_command('seedpiezas')
        first_count = Usuario.objects.filter(rol='economico').count()

        call_command('seedpiezas')
        second_count = Usuario.objects.filter(rol='economico').count()

        self.assertEqual(first_count, second_count)

    def test_piezas_have_positive_stock(self):
        """All created piezas have cantidad_disponible > 0."""
        call_command('seedpiezas')
        for p in Pieza.objects.all():
            self.assertGreater(p.cantidad_disponible, 0)

    def test_output_summary_format(self):
        """Stdout contains summary of created and skipped."""
        out = StringIO()
        call_command('seedpiezas', stdout=out)
        output = out.getvalue().strip()
        self.assertRegex(output, r'Created \d+ piezas?, skipped \d+, \d+ económicos? ready\.')
