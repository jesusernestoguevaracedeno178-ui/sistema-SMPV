import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EstadoBadge } from "../estado-badge";

describe("EstadoBadge", () => {
  it('renders "Pendiente" for pendiente estado', () => {
    render(<EstadoBadge estado="pendiente" />);
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
  });

  it('renders "Aprobada" for aprobada estado', () => {
    render(<EstadoBadge estado="aprobada" />);
    expect(screen.getByText("Aprobada")).toBeInTheDocument();
  });

  it('renders "Rechazada" for rechazada estado', () => {
    render(<EstadoBadge estado="rechazada" />);
    expect(screen.getByText("Rechazada")).toBeInTheDocument();
  });

  it('renders "Completada" for completada estado', () => {
    render(<EstadoBadge estado="completada" />);
    expect(screen.getByText("Completada")).toBeInTheDocument();
  });

  it('renders "Cancelada" for cancelada estado', () => {
    render(<EstadoBadge estado="cancelada" />);
    expect(screen.getByText("Cancelada")).toBeInTheDocument();
  });

  it("renders a span element with rounded-full classes", () => {
    render(<EstadoBadge estado="pendiente" />);
    const badge = screen.getByText("Pendiente");
    expect(badge.className).toContain("rounded-full");
    expect(badge.className).toContain("inline-flex");
    expect(badge.className).toContain("items-center");
  });
});
