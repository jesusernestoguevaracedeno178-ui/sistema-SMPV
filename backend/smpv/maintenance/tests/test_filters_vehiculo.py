"""Unit tests for VehiculoFilter (django-filter FilterSet).

These are pure FilterSet-level tests — no API calls, no auth.
They exercise filter logic directly against the Vehiculo model.
"""

from datetime import date

from django.test import TestCase

from smpv.maintenance.filters import VehiculoFilter
from smpv.maintenance.models import Vehiculo
from core.models import Usuario


class VehiculoFilterUnitTest(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.operador = Usuario.objects.create_user(
            username="op_filter",
            email="op_filter@test.com",
            password="pass123",
            rol="operador",
        )

        # Create 6 vehicles with varied types and years
        cls.vehicles_data = [
            {"matricula": "SED001", "type": "sedan", "year": 2019},
            {"matricula": "SUV001", "type": "suv", "year": 2020},
            {"matricula": "SUV002", "type": "suv", "year": 2021},
            {"matricula": "CMT001", "type": "camioneta", "year": 2022},
            {"matricula": "PCK001", "type": "pickup", "year": 2023},
            {"matricula": "FRG001", "type": "furgoneta", "year": 2024},
        ]
        for item in cls.vehicles_data:
            Vehiculo.objects.create(
                matricula=item["matricula"],
                modelo="FilterTest",
                brand="TestBrand",
                year=item["year"],
                type=item["type"],
                estado="activo",
                kilometraje_actual=10000,
                operador=cls.operador,
            )

    # ── tipo exact match ─────────────────────────────────────────

    def test_filter_tipo_suv_returns_only_suvs(self):
        """?tipo=suv returns only vehicles where type='suv'."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"tipo": "suv"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 2)
        for v in result:
            self.assertEqual(v.type, "suv")

    def test_filter_tipo_sedan_returns_one(self):
        """?tipo=sedan returns only the sedan."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"tipo": "sedan"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].type, "sedan")

    def test_filter_tipo_invalid_returns_400(self):
        """?tipo=invalid_type produces a validation error."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"tipo": "invalid_type"}, queryset=qs)
        self.assertFalse(f.is_valid())

    # ── year_min gte ─────────────────────────────────────────────

    def test_filter_year_min_2020_returns_year_gte_2020(self):
        """?year_min=2020 returns vehicles with year >= 2020."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"year_min": "2020"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 5)  # all except 2019 sedan
        for v in result:
            self.assertGreaterEqual(v.year, 2020)

    def test_filter_year_min_high_value(self):
        """?year_min=2024 returns only the 2024 vehicle."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"year_min": "2024"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].year, 2024)

    # ── year_max lte ─────────────────────────────────────────────

    def test_filter_year_max_2021_returns_year_lte_2021(self):
        """?year_max=2021 returns vehicles with year <= 2021."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"year_max": "2021"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 3)  # 2019, 2020, 2021
        for v in result:
            self.assertLessEqual(v.year, 2021)

    def test_filter_year_max_low_value(self):
        """?year_max=2019 returns only the 2019 vehicle."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"year_max": "2019"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].year, 2019)

    # ── combined filters ─────────────────────────────────────────

    def test_filter_combined_tipo_and_year_range(self):
        """?tipo=suv&year_min=2020&year_max=2023 returns 2 SUVs (years 2020, 2021)."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({
            "tipo": "suv",
            "year_min": "2020",
            "year_max": "2023",
        }, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 2)
        for v in result:
            self.assertEqual(v.type, "suv")
            self.assertGreaterEqual(v.year, 2020)
            self.assertLessEqual(v.year, 2023)

    def test_filter_combined_tipo_and_year_excludes_all(self):
        """?tipo=sedan&year_min=2021 returns none (sedan is 2019)."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({
            "tipo": "sedan",
            "year_min": "2021",
        }, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 0)

    # ── empty params → no filter applied ─────────────────────────

    def test_filter_empty_params_returns_all(self):
        """No filter params returns all 6 vehicles."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 6)

    # ── estado backward compat ───────────────────────────────────

    def test_filter_estado_matches(self):
        """?estado=activo returns only active vehicles."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"estado": "activo"}, queryset=qs)
        self.assertTrue(f.is_valid(), msg=f.errors)
        result = list(f.qs)
        self.assertEqual(len(result), 6)

    def test_filter_estado_invalid_value(self):
        """?estado=invalido produces a validation error (ChoiceFilter)."""
        qs = Vehiculo.objects.all()
        f = VehiculoFilter({"estado": "invalido"}, queryset=qs)
        self.assertFalse(f.is_valid())
