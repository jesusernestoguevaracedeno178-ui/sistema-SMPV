import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConsumoAlerta } from "../consumo-alert-banner";
import type { ConsumoSummary } from "@/lib/vehiculos/types";

const withinThreshold: ConsumoSummary = {
  current_stretch_liters: 95.0,
  km_difference: 200,
  liters_per_km: 0.475,
  accumulated_total: 95.0,
  threshold_exceeded: false,
};

const exceededThreshold: ConsumoSummary = {
  current_stretch_liters: 120.5,
  km_difference: 250,
  liters_per_km: 0.482,
  accumulated_total: 200.0,
  threshold_exceeded: true,
};

describe("ConsumoAlerta", () => {
  it("renders nothing when consumo is null", () => {
    const { container } = render(<ConsumoAlerta consumo={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders green alert when threshold is within limit", () => {
    render(<ConsumoAlerta consumo={withinThreshold} />);

    expect(
      screen.getByText("Consumo dentro del límite"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/95\.0 L acumulados/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/0\.475 L\/km/),
    ).toBeInTheDocument();
  });

  it("renders red alert when threshold is exceeded", () => {
    render(<ConsumoAlerta consumo={exceededThreshold} />);

    expect(
      screen.getByText("Consumo excedido"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/200\.0 L totales/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/0\.482 L\/km/),
    ).toBeInTheDocument();
  });

  it("shows km_difference in the alert", () => {
    render(<ConsumoAlerta consumo={withinThreshold} />);

    expect(
      screen.getByText(/200 km recorridos/),
    ).toBeInTheDocument();
  });

  it("renders with data-testid and correct data-exceeded attribute", () => {
    const { rerender } = render(<ConsumoAlerta consumo={withinThreshold} />);

    let alert = screen.getByTestId("consumo-alerta");
    expect(alert).toHaveAttribute("data-exceeded", "false");

    rerender(<ConsumoAlerta consumo={exceededThreshold} />);
    alert = screen.getByTestId("consumo-alerta");
    expect(alert).toHaveAttribute("data-exceeded", "true");
  });

  it("displays current_stretch_liters in description when within limit", () => {
    render(<ConsumoAlerta consumo={withinThreshold} />);

    expect(
      screen.getByText(/95\.0 L en el tramo actual/),
    ).toBeInTheDocument();
  });

  it("renders without crashing when threshold_exceeded is false with zero values", () => {
    const zeroConsumo: ConsumoSummary = {
      current_stretch_liters: 0,
      km_difference: 0,
      liters_per_km: 0,
      accumulated_total: 0,
      threshold_exceeded: false,
    };

    render(<ConsumoAlerta consumo={zeroConsumo} />);

    expect(
      screen.getByText("Consumo dentro del límite"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("0.000 L/km"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/0 km recorridos/),
    ).toBeInTheDocument();
  });

  it("renders without crashing when threshold_exceeded is true with zero values", () => {
    const zeroExceeded: ConsumoSummary = {
      current_stretch_liters: 0,
      km_difference: 0,
      liters_per_km: 0,
      accumulated_total: 0,
      threshold_exceeded: true,
    };

    render(<ConsumoAlerta consumo={zeroExceeded} />);

    expect(
      screen.getByText("Consumo excedido"),
    ).toBeInTheDocument();
  });
});
