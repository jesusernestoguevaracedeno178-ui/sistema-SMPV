"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DailyRecordFormData } from "@/lib/vehiculos/types";

export interface RegistroDiarioFormProps {
  onSave: (data: DailyRecordFormData) => Promise<void>;
  vehicleId: number;
}

interface FormErrors {
  fecha?: string;
  km_lectura?: string;
  litros_combustible?: string;
}

function todayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function RegistroDiarioForm({
  onSave,
  vehicleId: _vehicleId,
}: RegistroDiarioFormProps) {
  const [fecha, setFecha] = useState(todayString());
  const [kmLectura, setKmLectura] = useState("");
  const [litros, setLitros] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function validate(): FormErrors {
    const errs: FormErrors = {};

    if (!fecha.trim()) {
      errs.fecha = "La fecha es obligatoria";
    }

    const km = Number(kmLectura);
    if (!kmLectura.trim()) {
      errs.km_lectura = "El kilometraje es obligatorio";
    } else if (!Number.isFinite(km) || km <= 0) {
      errs.km_lectura = "El kilometraje debe ser un número positivo";
    }

    const l = Number(litros);
    if (!litros.trim()) {
      errs.litros_combustible = "Los litros son obligatorios";
    } else if (!Number.isFinite(l) || l <= 0) {
      errs.litros_combustible = "Los litros deben ser un número positivo";
    }

    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setSuccess(false);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      await onSave({
        fecha,
        km_lectura: Number(kmLectura),
        litros_combustible: Number(litros),
      });
      setSuccess(true);
      setKmLectura("");
      setLitros("");
      setFecha(todayString());
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al guardar el registro";
      setServerError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-8" data-testid="registro-diario-form">
      <h2 className="text-lg font-semibold text-text-primary mb-4">
        Registrar Lectura Diaria
      </h2>

      <form
        onSubmit={handleSubmit}
        className="glass-card p-6 space-y-4"
        noValidate
      >
        {success && (
          <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
            <p className="text-sm text-green-200">
              Registro guardado correctamente.
            </p>
          </div>
        )}

        {serverError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <p className="text-sm text-rose-200">{serverError}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Input
              id="daily-record-fecha"
              label="Fecha"
              type="date"
              variant="premium"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              disabled={saving}
              required
            />
            {errors.fecha && (
              <p className="text-xs text-red-400 mt-1" role="alert">
                {errors.fecha}
              </p>
            )}
          </div>

          <div>
            <Input
              id="daily-record-km"
              label="Kilometraje (km)"
              type="number"
              variant="premium"
              min="0"
              step="1"
              placeholder="Ej: 15000"
              value={kmLectura}
              onChange={(e) => setKmLectura(e.target.value)}
              disabled={saving}
              required
            />
            {errors.km_lectura && (
              <p className="text-xs text-red-400 mt-1" role="alert">
                {errors.km_lectura}
              </p>
            )}
          </div>

          <div>
            <Input
              id="daily-record-litros"
              label="Litros de Combustible"
              type="number"
              variant="premium"
              min="0"
              step="0.1"
              placeholder="Ej: 45.5"
              value={litros}
              onChange={(e) => setLitros(e.target.value)}
              disabled={saving}
              required
            />
            {errors.litros_combustible && (
              <p className="text-xs text-red-400 mt-1" role="alert">
                {errors.litros_combustible}
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="gradient"
            loading={saving}
            disabled={saving}
          >
            {saving ? "Guardando..." : "Guardar Registro"}
          </Button>
        </div>
      </form>
    </section>
  );
}
