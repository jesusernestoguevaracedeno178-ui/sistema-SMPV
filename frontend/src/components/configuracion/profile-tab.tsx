"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { fetchMe, changePassword } from "@/lib/config/api";
import type { UserProfile } from "@/lib/config/types";

export function ProfileTab() {
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;
  const router = useRouter();

  // Profile state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Password form state
  const [showForm, setShowForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadProfile = useCallback(() => {
    if (!token) return;
    setLoading(true);
    setFetchError(null);

    fetchMe(token)
      .then(setUser)
      .catch((err: Error) => {
        setFetchError(err.message || "Error al cargar perfil");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function handleToggleForm() {
    setShowForm((prev) => !prev);
    setPasswordError(null);
    setSuccessMessage(null);
  }

  function handleCancelForm() {
    setShowForm(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setSuccessMessage(null);

    // Client-side match validation
    if (newPassword !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden");
      return;
    }

    if (!token) return;
    setSubmitting(true);

    try {
      await changePassword(token, currentPassword, newPassword);
      setSuccessMessage("Contraseña actualizada exitosamente");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const apiErr = err as { message?: string; status?: number };
      if (apiErr.status === 401 || apiErr.status === 403) {
        router.push("/login");
        return;
      }
      setPasswordError(apiErr.message || "Error al cambiar contraseña");
    } finally {
      setSubmitting(false);
    }
  }

  // ─── Loading state ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-6 w-48 rounded" />
        <div className="skeleton h-4 w-64 rounded" />
        <div className="skeleton h-4 w-40 rounded" />
      </div>
    );
  }

  // ─── Fetch error state ──────────────────────────────────────────

  if (fetchError) {
    return (
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-6">
        <p className="text-sm text-rose-200">{fetchError}</p>
        <button
          onClick={loadProfile}
          className="mt-3 rounded-lg bg-rose-500/15 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/25 transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  // ─── Profile display ────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* User Profile Card */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/50">
          Información de usuario
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Usuario" value={user?.username ?? ""} />
          <Field label="Correo electrónico" value={user?.email ?? ""} />
          <Field label="Rol" value={user?.rol_display ?? "N/A"} />
        </div>
      </div>

      {/* Password Change Section */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white/50">
            Contraseña
          </h3>
          {!showForm && (
            <button
              onClick={handleToggleForm}
              className="rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white/80 hover:bg-white/20 transition-colors"
            >
              Cambiar contraseña
            </button>
          )}
        </div>

        {successMessage && (
          <p className="mt-4 text-sm text-emerald-400" role="status">
            {successMessage}
          </p>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Contraseña actual"
                type="password"
                value={currentPassword}
                onChange={setCurrentPassword}
                required
              />
              <FormField
                label="Nueva contraseña"
                type="password"
                value={newPassword}
                onChange={setNewPassword}
                required
              />
              <FormField
                label="Confirmar contraseña"
                type="password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                required
              />
            </div>

            {passwordError && (
              <p className="text-sm text-rose-400" role="alert">
                {passwordError}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-white hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={handleCancelForm}
                disabled={submitting}
                className="rounded-lg bg-white/10 px-4 py-2 text-xs font-medium text-white/70 hover:bg-white/20 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Helper sub-components ────────────────────────────────────────────

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-0.5 text-xs font-medium text-white/40">{label}</p>
      <p className="text-sm text-white/90">{value}</p>
    </div>
  );
}

function FormField({
  label,
  type,
  value,
  onChange,
  required,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-white/60">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/90 placeholder-white/30 outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
        aria-label={label}
      />
    </div>
  );
}
