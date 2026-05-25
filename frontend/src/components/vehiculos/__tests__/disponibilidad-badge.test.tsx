import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DisponibilidadBadge } from "../disponibilidad-badge";

describe("DisponibilidadBadge", () => {
  it('renders "Disponible" when disponible is true', () => {
    render(<DisponibilidadBadge disponible={true} />);
    expect(screen.getByText("Disponible")).toBeInTheDocument();
  });

  it('renders "No Disponible" when disponible is false', () => {
    render(<DisponibilidadBadge disponible={false} />);
    expect(screen.getByText("No Disponible")).toBeInTheDocument();
  });

  it("renders with data-disponible attribute set to true", () => {
    render(<DisponibilidadBadge disponible={true} />);
    const badge = screen.getByTestId("disponibilidad-badge");
    expect(badge).toHaveAttribute("data-disponible", "true");
  });

  it("renders with data-disponible attribute set to false", () => {
    render(<DisponibilidadBadge disponible={false} />);
    const badge = screen.getByTestId("disponibilidad-badge");
    expect(badge).toHaveAttribute("data-disponible", "false");
  });
});
