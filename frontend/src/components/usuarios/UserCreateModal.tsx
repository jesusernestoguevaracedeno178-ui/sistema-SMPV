"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { createUser } from "@/lib/usuarios/api";
import { useAuth } from "@/lib/auth/context";
import type { CreateUserPayload } from "@/lib/usuarios/types";
import { userCreateSchema } from "@/lib/auth/schema";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

export interface UserCreateModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ROLES = [
  { value: "operador", label: "Operador" },
  { value: "tecnico", label: "Técnico" },
  { value: "director", label: "Director" },
  { value: "economico", label: "Económico" },
];

export function UserCreateModal({ open, onClose, onSuccess }: UserCreateModalProps) {
  const { tokens } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState("operador");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Client-side validation via schema
    const parsed = userCreateSchema.safeParse({
      username: username.trim(),
      email: email.trim(),
      password,
      rol,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Error de validación");
      return;
    }

    setSubmitting(true);
    try {
      const payload: CreateUserPayload = {
        username: username.trim(),
        email: email.trim(),
        password,
        rol,
      };
      await createUser(payload, tokens?.access ?? "");
      onSuccess();
      // Reset form
      setUsername("");
      setEmail("");
      setRol("operador");
      setPassword("");
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      setError(apiErr.message || "Error al crear usuario");
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Nuevo Usuario"
    >
      <div
        className="w-full max-w-md mx-4 rounded-xl border border-border bg-[#0a0f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
          <h2 className="text-lg font-semibold text-text-primary">Nuevo Usuario</h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="p-1 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-all"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20" data-testid="modal-error">
              <p className="text-sm text-rose-200">{error}</p>
            </div>
          )}

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-text-primary/70 mb-1.5"
            >
              Nombre de usuario
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={submitting}
              data-testid="input-username"
              className="w-full px-3 py-2 text-sm text-text-primary bg-bg-elevated border border-border rounded-lg
                placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-blue-500/50
                disabled:opacity-50 transition-all"
              placeholder="ej: operador1"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-text-primary/70 mb-1.5"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              data-testid="input-email"
              className="w-full px-3 py-2 text-sm text-text-primary bg-bg-elevated border border-border rounded-lg
                placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-blue-500/50
                disabled:opacity-50 transition-all"
              placeholder="ej: operador@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="rol"
              className="block text-sm font-medium text-text-primary/70 mb-1.5"
            >
              Rol
            </label>
            <select
              id="rol"
              value={rol}
              onChange={(e) => setRol(e.target.value)}
              disabled={submitting}
              data-testid="select-rol"
              className="w-full px-3 py-2 text-sm text-text-primary bg-bg-elevated border border-border rounded-lg
                focus:outline-none focus:ring-2 focus:ring-blue-500/50
                disabled:opacity-50 transition-all appearance-none [&>option]:bg-[#0d111f] [&>option]:text-text-primary"
            >
              {ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-text-primary/70 mb-1.5"
            >
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              data-testid="input-password"
              className="w-full px-3 py-2 text-sm text-text-primary bg-bg-elevated border border-border rounded-lg
                placeholder:text-text-dim focus:outline-none focus:ring-2 focus:ring-blue-500/50
                disabled:opacity-50 transition-all"
              placeholder="••••••••"
            />
            <PasswordStrengthIndicator password={password} />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-text-primary/60 bg-bg-elevated rounded-lg
                hover:bg-bg-hover hover:text-text-primary disabled:opacity-50 transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="submit-create"
              className="px-4 py-2 text-sm font-medium text-text-primary bg-blue-600 rounded-lg
                hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? "Creando..." : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
