import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EstadoBadge } from "../estado-badge";

describe("EstadoBadge", () => {
  it('renders "Pendiente" for pendiente status', () => {
    render(<EstadoBadge estado="pendiente" />);
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
  });

  it('renders "En Curso" for en_curso status', () => {
    render(<EstadoBadge estado="en_curso" />);
    expect(screen.getByText("En Curso")).toBeInTheDocument();
  });

  it('renders "Completada" for completada status', () => {
    render(<EstadoBadge estado="completada" />);
    expect(screen.getByText("Completada")).toBeInTheDocument();
  });

  it('renders "Cancelada" for cancelada status', () => {
    render(<EstadoBadge estado="cancelada" />);
    expect(screen.getByText("Cancelada")).toBeInTheDocument();
  });
});
