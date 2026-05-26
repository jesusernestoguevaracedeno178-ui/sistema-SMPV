import { passwordStrength } from "@/lib/auth/password-strength";

export interface PasswordStrengthIndicatorProps {
  password: string;
}

export function PasswordStrengthIndicator({
  password,
}: PasswordStrengthIndicatorProps) {
  const { valid, missing } = passwordStrength(password);

  if (password.length === 0) return null;

  if (password.length < 8) {
    return (
      <p className="mt-1 text-xs text-yellow-400">
        Debe tener al menos 8 caracteres
      </p>
    );
  }

  if (!valid) {
    return (
      <ul className="mt-1 list-inside list-disc space-y-0.5 text-xs text-red-300">
        {missing.map((msg, i) => (
          <li key={i}>{msg}</li>
        ))}
      </ul>
    );
  }

  return (
    <p className="mt-1 text-xs text-green-400">✓ Contraseña segura</p>
  );
}
