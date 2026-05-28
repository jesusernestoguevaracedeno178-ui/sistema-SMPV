"use client";

import { useState, useEffect, type FormEvent } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { createVehiculo } from "@/lib/vehiculos/api";
import type { VehicleType, VehicleStatus } from "@/lib/vehiculos/types";

export interface VehiculoCreateModalProps {
  open: boolean;
  token: string;
  onClose: () => void;
  onSave: () => void;
}

interface UserItem {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  rol: string;
}

const VEHICLE_TYPES: { value: VehicleType | ""; label: string }[] = [
  { value: "", label: "Seleccione un tipo" },
  { value: "sedan", label: "Sedán" },
  { value: "suv", label: "SUV" },
  { value: "camioneta", label: "Camioneta" },
  { value: "pickup", label: "Pickup" },
  { value: "furgoneta", label: "Furgoneta" },
];

const VEHICLE_STATUSES: { value: VehicleStatus; label: string }[] = [
  { value: "activo", label: "Activo" },
  { value: "en_taller", label: "En Taller" },
  { value: "fuera_de_servicio", label: "Fuera de Servicio" },
];

/**
 * VehiculoCreateModal
 *
 * Mirrors VehiculoEditModal pattern (M-LAYOUT-14).
 * Wraps inline form in ModalLayout with operadores fetch.
 * Server errors display with data-testid="modal-error" (M-LAYOUT-19).
 * onSave is called only after a successful API response (M-LAYOUT-16).
 * Close button, ESC, and backdrop are disabled while submitting (M-LAYOUT-18).
 */
export function VehiculoCreateModal({
  open,
  token,
  onClose,
  onSave,
}: VehiculoCreateModalProps) {
  const [matricula, setMatricula] = useState("");
  const [brand, setBrand] = useState("");
  const [modelo, setModelo] = useState("");
  const [year, setYear] = useState("");
  const [type, setType] = useState<VehicleType | "">("");
  const [numeroMotor, setNumeroMotor] = useState("");
  const [numeroChasis, setNumeroChasis] = useState("");
  const [estado, setEstado] = useState<VehicleStatus>("activo");
  const [operador, setOperador] = useState("");

  const [operadores, setOperadores] = useState<UserItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch operadores on mount ─────────────────────────────────

  useEffect(() => {
    if (!open || !token) return;

    async function fetchOperadores() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/users/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error("Error al cargar operadores");
        }

        const data = await response.json();
        const results = data.results ?? data ?? [];
        const operadoresData = (Array.isArray(results) ? results : []).filter(
          (u: UserItem) => u.rol === "operador",
        );
        setOperadores(operadoresData);
      } catch (err) {
        console.error("Error fetching operadores:", err);
        setError("Error al cargar la lista de operadores");
      }
    }

    fetchOperadores();
  }, [open, token]);

  // ── Submit ──────────────────────────────────────────────────────

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const payload: Record<string, unknown> = {
      matricula: matricula.trim(),
      brand: brand.trim() || undefined,
      modelo: modelo.trim(),
      year: year ? Number(year) : null,
      type: type || undefined,
      numero_motor: numeroMotor.trim() || undefined,
      numero_chasis: numeroChasis.trim() || undefined,
      estado,
      operador: operador ? Number(operador) : undefined,
    };

    setSaving(true);
    try {
      await createVehiculo(payload, token);
      onSave();
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al crear vehículo";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    if (!saving) {
      onClose();
    }
  }

  return (
    <ModalLayout
      open={open}
      onClose={onClose}
      title="Registrar Nuevo Vehículo"
      loading={saving}
    >
      {error && (
        <div
          data-testid="modal-error"
          className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Matrícula"
            value={matricula}
            onChange={(e) => setMatricula(e.target.value)}
            disabled={saving}
            required
            variant="premium"
            placeholder="Ej: ABC123"
          />
          <Input
            label="Marca"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            disabled={saving}
            variant="premium"
            placeholder="Ej: Toyota"
          />
          <Input
            label="Modelo"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
            disabled={saving}
            variant="premium"
            placeholder="Ej: Hilux"
          />
          <Input
            label="Año"
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            disabled={saving}
            min={1900}
            max={2099}
            variant="premium"
            placeholder="Ej: 2024"
          />
          <Select
            label="Tipo"
            value={type}
            onChange={(e) => setType(e.target.value as VehicleType | "")}
            disabled={saving}
          >
            {VEHICLE_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Select
            label="Estado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as VehicleStatus)}
            disabled={saving}
          >
            {VEHICLE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <Input
            label="Número de Motor"
            value={numeroMotor}
            onChange={(e) => setNumeroMotor(e.target.value)}
            disabled={saving}
            variant="premium"
            placeholder="Ej: MOTOR-001"
          />
          <Input
            label="Número de Chasis"
            value={numeroChasis}
            onChange={(e) => setNumeroChasis(e.target.value)}
            disabled={saving}
            variant="premium"
            placeholder="Ej: CHASIS-001"
          />
          <Select
            label="Operador Asignado"
            value={operador}
            onChange={(e) => setOperador(e.target.value)}
            disabled={saving || operadores.length === 0}
            required
          >
            <option value="">Seleccione un operador</option>
            {operadores.map((op) => (
              <option key={op.id} value={op.id}>
                {op.username} ({op.first_name} {op.last_name})
              </option>
            ))}
          </Select>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancel}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="gradient"
            loading={saving}
            disabled={saving}
          >
            {saving ? "Registrando..." : "Registrar Vehículo"}
          </Button>
        </div>
      </form>
    </ModalLayout>
  );
}
