"use client";

import { useState } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { AveriaForm } from "./AveriaForm";

export interface AveriaCreateModalProps {
  open: boolean;
  token: string;
  onClose: () => void;
  onSave: () => void;
}

/**
 * AveriaCreateModal
 *
 * Wraps AveriaForm in ModalLayout (M-LAYOUT-15).
 * Loading disables close/ESC/backdrop (M-LAYOUT-18).
 * Server errors display inline inside AveriaForm with data-testid="modal-error" (M-LAYOUT-19).
 * onSave is called only after a successful API response (M-LAYOUT-16).
 */
export function AveriaCreateModal({
  open,
  token,
  onClose,
  onSave,
}: AveriaCreateModalProps) {
  const [saving, setSaving] = useState(false);

  function handleFormSave() {
    onSave();
    onClose();
  }

  return (
    <ModalLayout
      open={open}
      onClose={onClose}
      title="Reportar Avería"
      loading={saving}
    >
      <AveriaForm
        token={token}
        onSave={handleFormSave}
        onSavingChange={setSaving}
      />
    </ModalLayout>
  );
}
