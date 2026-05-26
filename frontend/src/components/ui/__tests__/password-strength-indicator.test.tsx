import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PasswordStrengthIndicator } from "../password-strength-indicator";

describe("PasswordStrengthIndicator", () => {
  it("renders nothing when password is empty", () => {
    const { container } = render(<PasswordStrengthIndicator password="" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows amber length message when password is shorter than 8 characters", () => {
    render(<PasswordStrengthIndicator password="Ab1@" />);
    const el = screen.getByText("Debe tener al menos 8 caracteres");
    expect(el).toBeInTheDocument();
    expect(el.tagName).toBe("P");
  });

  it("shows red list of missing rules when password is 8+ but lacks requirements", () => {
    render(<PasswordStrengthIndicator password="abcdefgh" />);
    const list = screen.getByRole("list");
    expect(list).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(items[0]).toHaveTextContent(/mayúscula|número|carácter especial/i);
  });

  it("shows green success message when all rules are met", () => {
    render(<PasswordStrengthIndicator password="MyP@ssw0rd" />);
    const el = screen.getByText("✓ Contraseña segura");
    expect(el).toBeInTheDocument();
    expect(el.tagName).toBe("P");
  });
});
