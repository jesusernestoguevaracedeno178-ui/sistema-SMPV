import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TipoAlertaBadge } from "../tipo-alerta-badge";

describe("TipoAlertaBadge", () => {
  it('renders "Mantenimiento" for mantenimiento type', () => {
    render(<TipoAlertaBadge tipo="mantenimiento" />);
    expect(screen.getByText("Mantenimiento")).toBeInTheDocument();
  });

  it('renders "Revisión" for revision type', () => {
    render(<TipoAlertaBadge tipo="revision" />);
    expect(screen.getByText("Revisión")).toBeInTheDocument();
  });

  it('renders "Cambio de Pieza" for cambio_pieza type', () => {
    render(<TipoAlertaBadge tipo="cambio_pieza" />);
    expect(screen.getByText("Cambio de Pieza")).toBeInTheDocument();
  });

  it('renders "Alerta de Consumo" for alerta_consumo type', () => {
    render(<TipoAlertaBadge tipo="alerta_consumo" />);
    expect(screen.getByText("Alerta de Consumo")).toBeInTheDocument();
  });
});
