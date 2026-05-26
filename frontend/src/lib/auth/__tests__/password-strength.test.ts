import { describe, it, expect } from "vitest";
import { passwordStrength } from "../password-strength";

describe("passwordStrength", () => {
  it("returns valid=true and empty missing[] when all rules are met", () => {
    const result = passwordStrength("SecureP@ss1");
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual([]);
  });

  it("returns only the length message when password is shorter than 8 characters", () => {
    const result = passwordStrength("Ab1@#");
    expect(result.valid).toBe(false);
    expect(result.missing).toEqual([
      "La contraseña debe tener al menos 8 caracteres",
    ]);
  });

  it("returns missing uppercase and digit for 8+ char password lacking those", () => {
    const result = passwordStrength("abcdef@!#"); // 9 chars, no uppercase, no digit, has special
    expect(result.valid).toBe(false);
    expect(result.missing).toContain("Debe contener al menos una mayúscula (A-Z)");
    expect(result.missing).toContain("Debe contener al menos un número (0-9)");
    expect(result.missing).not.toContain("Debe contener al menos un carácter especial");
  });

  it("returns empty missing[] for empty password (valid=false)", () => {
    const result = passwordStrength("");
    expect(result.valid).toBe(false);
    expect(result.missing).toEqual([]);
  });

  it("returns missing for uppercase, digit, special on 8+ char all-lowercase password", () => {
    const result = passwordStrength("abcdefgh"); // 8 chars, no uppercase, no digit, no special
    expect(result.valid).toBe(false);
    expect(result.missing).toContain("Debe contener al menos una mayúscula (A-Z)");
    expect(result.missing).toContain("Debe contener al menos un número (0-9)");
    expect(result.missing).toContain("Debe contener al menos un carácter especial");
    expect(result.missing).not.toContain("Debe contener al menos una minúscula (a-z)");
  });
});
