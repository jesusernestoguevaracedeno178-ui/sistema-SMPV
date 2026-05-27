"use client";

import { useState } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { PiezaForm } from "./PiezaForm";
import { createPieza, updatePieza } from "@/lib/piezas/api";
import type { PiezaFormData } from "@/lib/piezas/types";

export interface PiezaCreateEditModalProps {
  open: boolean;
  mode: "create" | "edit";
  token: string;
  initialData?: Partial<PiezaFormData>;
  piezaId?: number;
  onClose: () => void;
  onSave: () => void;
}

/**
 * PiezaCreateEditModal
 *
 * Wraps PiezaForm in ModalLayout per M-LAYOUT-13.
 * Handles create/update API calls and passes loading/error state
 * to ModalLayout (disabling close/ESC/backdrop while submitting).
 *
 * Server errors display with data-testid="modal-error" (M-LAYOUT-19).
 * onSave is called only after a successful API response (M-LAYOUT-16).
 * Existing PiezaForm validation is preserved unchanged (M-LAYOUT-17).
 */
export function PiezaCreateEditModal({
  open,
  mode,
  token,
  initialData,
  piezaId,
  onClose,
  onSave,
}: PiezaCreateEditModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: PiezaFormData) => {
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "create") {
        await createPieza(data, token);
      } else {
        if (!piezaId) throw new Error("ID de pieza no especificado");
        await updatePieza(piezaId, data, token);
      }
      onSave();
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al guardar la pieza";
      setError(message);
      // Re-throw so PiezaForm also catches and displays the error
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalLayout
      open={open}
      onClose={onClose}
      title={mode === "create" ? "Registrar Nueva Pieza" : "Editar Pieza"}
      loading={submitting}
    >
      {error && (
        <div
          data-testid="modal-error"
          className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-200"
        >
          {error}
        </div>
      )}
      <PiezaForm
        onSubmit={handleSubmit}
        mode={mode}
        token={token}
        initialData={initialData}
        loading={submitting}
        onCancel={onClose}
      />
    </ModalLayout>
  );
}
