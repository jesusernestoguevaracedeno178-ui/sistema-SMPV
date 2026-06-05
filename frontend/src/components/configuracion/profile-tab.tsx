"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { fetchMe, changePassword, updateEmail, updateUsername } from "@/lib/config/api";
import type { UserProfile } from "@/lib/config/types";
import { changePasswordSchema } from "@/lib/auth/schema";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

export function ProfileTab() {
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;
  const router = useRouter();

  // Profile state
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Email edit state
  const [emailEditMode, setEmailEditMode] = useState(false);
  const [emailDraft, setEmailDraft] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [emailSubmitting, setEmailSubmitting] = useState(false);

  // Username edit state
  const [usernameEditMode, setUsernameEditMode] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [usernameSuccess, setUsernameSuccess] = useState<string | null>(null);
  const [usernameSubmitting, setUsernameSubmitting] = useState(false);

  // Password form state
  const [showForm, setShowForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Validate a single field via the schema and update errors
  function validateField(field: string, allValues: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    const result = changePasswordSchema.safeParse(allValues);
    if (result.success) {
      setFieldErrors((prev) => {
        const { [field]: _removed, ...rest } = prev;
        return rest;
      });
    } else {
      const flat = result.error.flatten();
      const fieldErrors = flat.fieldErrors as Record<string, string[] | undefined>;
      const fieldIssue = fieldErrors[field]?.[0];
      setFieldErrors((prev) => {
        if (fieldIssue) return { ...prev, [field]: fieldIssue };
        const { [field]: _removed, ...rest } = prev;
        return rest;
      });
    }
  }

  /** Convert Zod flattened fieldErrors (string[][]) to Record<string, string> (first error per field). */
  function flattenFieldErrors(errors: Record<string, string[] | undefined>): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, messages] of Object.entries(errors)) {
      if (messages && messages.length > 0) {
        result[key] = messages[0];
      }
    }
    return result;
  }

  function handleCurrentPasswordChange(value: string) {
    setCurrentPassword(value);
    validateField("currentPassword", { currentPassword: value, newPassword, confirmPassword });
  }

  function handleNewPasswordChange(value: string) {
    setNewPassword(value);
    validateField("newPassword", { currentPassword, newPassword: value, confirmPassword });
  }

  function handleConfirmPasswordChange(value: string) {
    setConfirmPassword(value);
    validateField("confirmPassword", { currentPassword, newPassword, confirmPassword: value });
  }

  // Match indicator: only shown when confirmPassword is non-empty
  const matchStatus = useMemo<"match" | "mismatch" | null>(() => {
    if (!confirmPassword) return null;
    return confirmPassword === newPassword ? "match" : "mismatch";
  }, [confirmPassword, newPassword]);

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
    setFieldErrors({});
    setSuccessMessage(null);
  }

  function handleCancelForm() {
    setShowForm(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFieldErrors({});
    setSuccessMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setSuccessMessage(null);

    // Client-side validation via schema
    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      setFieldErrors(flattenFieldErrors(flat.fieldErrors as Record<string, string[] | undefined>));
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
      setFieldErrors({});
    } catch (err: unknown) {
      const apiErr = err as { message?: string; status?: number };
      if (apiErr.status === 401 || apiErr.status === 403) {
        router.push("/login");
        return;
      }
      // Show server error as a general error on the form
      setFieldErrors({ form: apiErr.message || "Error al cambiar contraseña" });
    } finally {
      setSubmitting(false);
    }
  }

  // ─── Email Inline Edit ───────────────────────────────────────────

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async function handleEmailSave() {
    setEmailError(null);
    setEmailSuccess(null);

    // Client-side validation
    const trimmed = emailDraft.trim();

    if (!trimmed) {
      setEmailError("El correo no puede estar vacío");
      return;
    }

    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError("Correo electrónico inválido");
      return;
    }

    if (!token) return;
    setEmailSubmitting(true);

    try {
      const updatedUser = await updateEmail(token, trimmed);
      setUser(updatedUser);
      setEmailSuccess("Correo actualizado exitosamente");
      setEmailEditMode(false);
      setEmailDraft("");
    } catch (err: unknown) {
      const apiErr = err as { message?: string; status?: number };
      if (apiErr.status === 401 || apiErr.status === 403) {
        router.push("/login");
        return;
      }
      setEmailError(apiErr.message || "Error al actualizar correo");
    } finally {
      setEmailSubmitting(false);
    }
  }

  // ─── Username Inline Edit ──────────────────────────────────────────

  const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;

  async function handleUsernameSave() {
    setUsernameError(null);
    setUsernameSuccess(null);

    // Client-side validation
    const trimmed = usernameDraft.trim();

    if (!trimmed) {
      setUsernameError("El nombre de usuario no puede estar vacío");
      return;
    }

    if (!USERNAME_REGEX.test(trimmed)) {
      setUsernameError("Debe tener 3-30 caracteres (letras, números, puntos, guiones o guiones bajos)");
      return;
    }

    if (!token) return;
    setUsernameSubmitting(true);

    try {
      const updatedUser = await updateUsername(token, trimmed);
      setUser(updatedUser);
      setUsernameSuccess("Usuario actualizado exitosamente");
      setUsernameEditMode(false);
      setUsernameDraft("");
    } catch (err: unknown) {
      const apiErr = err as { message?: string; status?: number };
      if (apiErr.status === 401 || apiErr.status === 403) {
        router.push("/login");
        return;
      }
      setUsernameError(apiErr.message || "Error al actualizar usuario");
    } finally {
      setUsernameSubmitting(false);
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
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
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
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-text-muted">
          Información de usuario
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UsernameField
            username={user?.username ?? ""}
            isEditing={usernameEditMode}
            draft={usernameDraft}
            error={usernameError}
            success={usernameSuccess}
            submitting={usernameSubmitting}
            onEdit={() => {
              setUsernameDraft(user?.username ?? "");
              setUsernameEditMode(true);
              setUsernameError(null);
              setUsernameSuccess(null);
            }}
            onDraftChange={setUsernameDraft}
            onSave={handleUsernameSave}
            onCancel={() => {
              setUsernameEditMode(false);
              setUsernameDraft("");
              setUsernameError(null);
              setUsernameSuccess(null);
            }}
          />
          <EmailField
            email={user?.email ?? ""}
            isEditing={emailEditMode}
            draft={emailDraft}
            error={emailError}
            success={emailSuccess}
            submitting={emailSubmitting}
            onEdit={() => {
              setEmailDraft(user?.email ?? "");
              setEmailEditMode(true);
              setEmailError(null);
              setEmailSuccess(null);
            }}
            onDraftChange={setEmailDraft}
            onSave={handleEmailSave}
            onCancel={() => {
              setEmailEditMode(false);
              setEmailDraft("");
              setEmailError(null);
              setEmailSuccess(null);
            }}
          />
          <Field label="Rol" value={user?.rol_display ?? "N/A"} />
        </div>
      </div>

      {/* Password Change Section */}
      <div className="rounded-xl border border-border bg-bg-elevated p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-text-muted">
            Contraseña
          </h3>
          {!showForm && (
            <button
              onClick={handleToggleForm}
              className="rounded-lg bg-bg-hover px-4 py-2 text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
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
                onChange={handleCurrentPasswordChange}
                error={fieldErrors.currentPassword}
                required
              />
              <div>
                <FormField
                  label="Nueva contraseña"
                  type="password"
                  value={newPassword}
                  onChange={handleNewPasswordChange}
                  error={fieldErrors.newPassword}
                  required
                />
                <PasswordStrengthIndicator password={newPassword} />
              </div>
              <div>
                <FormField
                  label="Confirmar contraseña"
                  type="password"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  error={fieldErrors.confirmPassword}
                  required
                />
                {matchStatus && (
                  <p
                    className={`mt-1 flex items-center gap-1 text-xs ${
                      matchStatus === "match" ? "text-emerald-400" : "text-rose-400"
                    }`}
                    role="status"
                  >
                    {matchStatus === "match" ? (
                      <>
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                        </svg>
                        Coinciden
                      </>
                    ) : (
                      <>
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                        No coinciden
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {fieldErrors.form && (
              <p className="text-sm text-rose-400" role="alert">
                {fieldErrors.form}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-medium text-text-primary hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Guardando..." : "Guardar"}
              </button>
              <button
                type="button"
                onClick={handleCancelForm}
                disabled={submitting}
                className="rounded-lg bg-bg-hover px-4 py-2 text-xs font-medium text-text-muted hover:bg-bg-hover transition-colors disabled:opacity-50"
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
      <p className="mb-0.5 text-xs font-medium text-text-dim">{label}</p>
      <p className="text-sm text-text-primary">{value}</p>
    </div>
  );
}

function EmailField({
  email,
  isEditing,
  draft,
  error,
  success,
  submitting,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
}: {
  email: string;
  isEditing: boolean;
  draft: string;
  error: string | null;
  success: string | null;
  submitting: boolean;
  onEdit: () => void;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div>
      <p className="mb-0.5 text-xs font-medium text-text-dim">Correo electrónico</p>

      {isEditing ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
              aria-label="Nuevo correo electrónico"
            />
            <button
              type="button"
              onClick={onSave}
              disabled={submitting}
              className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-medium text-text-primary hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              aria-label="Guardar correo"
            >
              {submitting ? "Guardando..." : "Guardar"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="rounded-lg bg-bg-hover px-3 py-2 text-xs font-medium text-text-muted hover:bg-bg-hover transition-colors disabled:opacity-50 whitespace-nowrap"
              aria-label="Cancelar edición"
            >
              Cancelar
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <p className="text-sm text-text-primary">{email}</p>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg bg-bg-hover px-2.5 py-1 text-xs font-medium text-text-muted hover:bg-bg-hover hover:text-text-primary transition-colors"
            aria-label="Editar correo"
          >
            Editar
          </button>
          {success && (
            <p className="text-xs text-emerald-400" role="status">
              {success}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function UsernameField({
  username,
  isEditing,
  draft,
  error,
  success,
  submitting,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
}: {
  username: string;
  isEditing: boolean;
  draft: string;
  error: string | null;
  success: string | null;
  submitting: boolean;
  onEdit: () => void;
  onDraftChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div>
      <p className="mb-0.5 text-xs font-medium text-text-dim">Nombre de usuario</p>

      {isEditing ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
              aria-label="Nuevo nombre de usuario"
            />
            <button
              type="button"
              onClick={onSave}
              disabled={submitting}
              className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-medium text-text-primary hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              aria-label="Guardar usuario"
            >
              {submitting ? "Guardando..." : "Guardar"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="rounded-lg bg-bg-hover px-3 py-2 text-xs font-medium text-text-muted hover:bg-bg-hover transition-colors disabled:opacity-50 whitespace-nowrap"
              aria-label="Cancelar edición de usuario"
            >
              Cancelar
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <p className="text-sm text-text-primary">{username}</p>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg bg-bg-hover px-2.5 py-1 text-xs font-medium text-text-muted hover:bg-bg-hover hover:text-text-primary transition-colors"
            aria-label="Editar usuario"
          >
            Editar
          </button>
          {success && (
            <p className="text-xs text-emerald-400" role="status">
              {success}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FormField({
  label,
  type,
  value,
  onChange,
  required,
  error,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  error?: string | null;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-text-dim">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-text-primary placeholder-text-dim outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 transition-colors"
        aria-label={label}
        aria-invalid={!!error}
        aria-describedby={error ? `${label}-error` : undefined}
      />
      {error && (
        <p id={`${label}-error`} className="mt-1 text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
