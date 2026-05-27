"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EconomicoSelect } from "./EconomicoSelect";
import type { PiezaFormData } from "@/lib/piezas/types";

export interface PiezaFormProps {
  onSubmit: (data: PiezaFormData) => Promise<void>;
  initialData?: Partial<PiezaFormData>;
  mode: "create" | "edit";
  token: string;
  loading?: boolean;
  onCancel?: () => void;
}

export function PiezaForm({
  onSubmit,
  initialData,
  mode,
  token,
  loading: externalLoading = false,
  onCancel,
}: PiezaFormProps) {
  const [codigo, setCodigo] = useState(initialData?.codigo ?? "");
  const [descripcion, setDescripcion] = useState(
    initialData?.descripcion ?? "",
  );
  const [cantidad, setCantidad] = useState(
    initialData?.cantidad_disponible !== undefined
      ? String(initialData.cantidad_disponible)
      : "",
  );
  const [economico, setEconomico] = useState(
    initialData?.economico !== undefined ? String(initialData.economico) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isCreate = mode === "create";
  const loading = submitting || externalLoading;

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSuccess(false);

      const cantValue = parseInt(cantidad, 10);
      if (isNaN(cantValue) || cantValue < 0) {
        setError(
          "La cantidad disponible debe ser un número válido mayor o igual a 0",
        );
        return;
      }

      if (!economico) {
        setError("Debe seleccionar un económico");
        return;
      }

      setSubmitting(true);
      try {
        await onSubmit({
          codigo: codigo.trim(),
          descripcion: descripcion.trim() || undefined,
          cantidad_disponible: cantValue,
          economico: parseInt(economico, 10),
        });
        setSuccess(true);
        if (isCreate) {
          setCodigo("");
          setDescripcion("");
          setCantidad("");
          setEconomico("");
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Error al guardar la pieza";
        setError(message);
      } finally {
        setSubmitting(false);
      }
    },
    [codigo, descripcion, cantidad, economico, onSubmit, isCreate],
  );

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">
          {isCreate ? "Registrar Nueva Pieza" : "Editar Pieza"}
        </h1>
        <p className="text-sm text-text-muted mt-1">
          {isCreate
            ? "Complete el formulario para registrar una nueva pieza o repuesto en el inventario del taller"
            : "Modifique los datos de la pieza o repuesto"}
        </p>
      </div>

      {success && (
        <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
          <div className="flex items-center gap-3">
            <span className="w-5 h-5 text-green-400 flex-shrink-0">✓</span>
            <p className="text-sm text-green-200">
              Pieza guardada correctamente.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
          <div className="flex items-center gap-3">
            <span className="w-5 h-5 text-rose-400 flex-shrink-0">⚠</span>
            <p className="text-sm text-rose-200">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Input
              id="codigo"
              label="Código *"
              placeholder="Ej: PZ-001"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div>
            <Input
              id="cantidad_disponible"
              label="Cantidad Disponible *"
              type="number"
              min="0"
              placeholder="Ej: 15"
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Económico Asignado *
            </label>
            <EconomicoSelect
              token={token}
              value={economico}
              onChange={setEconomico}
              disabled={loading}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Descripción
            </label>
            <textarea
              id="descripcion"
              placeholder="Descripción de la pieza (opcional)"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              disabled={loading}
              rows={3}
              className="w-full rounded-xl bg-bg-elevated backdrop-blur-xl border border-border text-text-primary px-4 py-4 text-sm
                focus:ring-2 focus:ring-blue-400/60 focus:border-blue-500/30 focus:outline-none
                hover:border-border transition-all duration-300 placeholder:text-text-dim
                disabled:opacity-50 disabled:cursor-not-allowed resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4">
          <Button
            type="submit"
            variant="gradient"
            disabled={loading}
            className="w-full lg:w-auto"
          >
            {loading
              ? isCreate
                ? "Registrando..."
                : "Guardando..."
              : isCreate
                ? "Registrar Pieza"
                : "Guardar Cambios"}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              className="w-full lg:w-auto"
            >
              Cancelar
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
