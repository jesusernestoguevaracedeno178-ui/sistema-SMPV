import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EstadoBadge } from "../estado-badge";

describe("EstadoBadge", () => {
  it('renders "Activo" for activo status', () => {
    render(<EstadoBadge status="activo" />);
    expect(screen.getByText("Activo")).toBeInTheDocument();
  });

  it('renders "En taller" for en_taller status', () => {
    render(<EstadoBadge status="en_taller" />);
    expect(screen.getByText("En taller")).toBeInTheDocument();
  });

  it('renders "Fuera de servicio" for fuera_de_servicio status', () => {
    render(<EstadoBadge status="fuera_de_servicio" />);
    expect(screen.getByText("Fuera de servicio")).toBeInTheDocument();
  });

  it("sets data-status attribute matching the input", () => {
    render(<EstadoBadge status="en_taller" />);
    const badge = screen.getByTestId("estado-badge");
    expect(badge).toHaveAttribute("data-status", "en_taller");
  });
});
