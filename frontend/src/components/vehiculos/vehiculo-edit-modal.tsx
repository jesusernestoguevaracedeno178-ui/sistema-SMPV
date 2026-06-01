"use client";

import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { updateVehiculo } from "@/lib/vehiculos/api";
import type { Vehicle, VehicleType, VehicleStatus } from "@/lib/vehiculos/types";

export interface VehiculoEditModalProps {
  vehicle: Vehicle;
  token: string;
  open: boolean;
  onClose: () => void;
  onSave: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  sedan: "Sedán",
  suv: "SUV",
  camioneta: "Camioneta",
  pickup: "Pickup",
  furgoneta: "Furgoneta",
};

const STATUS_LABELS: Record<string, string> = {
  activo: "Activo",
  en_taller: "En Taller",
  fuera_de_servicio: "Fuera de Servicio",
};

const VEHICLE_TYPES = ["sedan", "suv", "camioneta", "pickup", "furgoneta"] as const;
const VEHICLE_STATUSES = ["activo", "en_taller", "fuera_de_servicio"] as const;

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const modalVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: 10 },
};

export function VehiculoEditModal({
  vehicle,
  token,
  open,
  onClose,
  onSave,
}: VehiculoEditModalProps) {
  const [matricula, setMatricula] = useState(vehicle.plate);
  const [brand, setBrand] = useState(vehicle.brand);
  const [modelo, setModelo] = useState(vehicle.model);
  const [year, setYear] = useState(String(vehicle.year));
  const [type, setType] = useState<VehicleType>(vehicle.type);
  const [estado, setEstado] = useState<VehicleStatus>(vehicle.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const payload: Record<string, unknown> = {
      matricula,
      brand,
      modelo,
      year: Number(year),
      type,
      estado,
    };

    setSaving(true);
    try {
      await updateVehiculo(vehicle.id, payload, token);
      onSave();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al actualizar vehículo");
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
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Editar Vehículo"
        >
          {/* Overlay */}
          <motion.div
            key="edit-modal-overlay"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            onClick={handleCancel}
          />

          {/* Modal */}
          <motion.div
            key="edit-modal-card"
            className="relative w-full max-w-lg mx-4 rounded-xl border border-border bg-[#0a0f1e] shadow-2xl overflow-hidden"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ type: "spring", duration: 0.3 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-bg-elevated">
                  <Truck className="w-5 h-5 text-text-primary/60" />
                </div>
                <h2 className="text-lg font-semibold text-text-primary">
                  Editar Vehículo
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-all"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              {error && (
                <div
                  className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30"
                  role="alert"
                  data-testid="modal-error"
                >
                  <p className="text-sm text-rose-200">{error}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Matrícula"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  disabled={saving}
                  required
                  variant="premium"
                />
                <Input
                  label="Marca"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  disabled={saving}
                  variant="premium"
                />
                <Input
                  label="Modelo"
                  value={modelo}
                  onChange={(e) => setModelo(e.target.value)}
                  disabled={saving}
                  variant="premium"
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
                />
                <Select
                  label="Tipo"
                  value={type}
                  onChange={(e) => setType(e.target.value as VehicleType)}
                  disabled={saving}
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABELS[t] || t}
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
                    <option key={s} value={s}>
                      {STATUS_LABELS[s] || s}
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
                  {saving ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
