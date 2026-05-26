export interface PasswordStrengthResult {
  valid: boolean;
  missing: string[];
}

export function passwordStrength(password: string): PasswordStrengthResult {
  if (password.length === 0) {
    return { valid: false, missing: [] };
  }

  if (password.length < 8) {
    return {
      valid: false,
      missing: ["La contraseña debe tener al menos 8 caracteres"],
    };
  }

  const missing: string[] = [];

  if (!/[A-Z]/.test(password)) {
    missing.push("Debe contener al menos una mayúscula (A-Z)");
  }
  if (!/[a-z]/.test(password)) {
    missing.push("Debe contener al menos una minúscula (a-z)");
  }
  if (!/\d/.test(password)) {
    missing.push("Debe contener al menos un número (0-9)");
  }
  if (!/[^a-zA-Z0-9]/.test(password)) {
    missing.push("Debe contener al menos un carácter especial");
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
