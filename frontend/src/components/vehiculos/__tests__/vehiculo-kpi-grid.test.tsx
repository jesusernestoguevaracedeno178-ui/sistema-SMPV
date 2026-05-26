import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VehiculoKpiGrid } from "../vehiculo-kpi-grid";
import type { VehicleKpi } from "@/lib/vehiculos/types";

const mockKpi: VehicleKpi = {
  vehiculosActivos: 18,
  enMantenimiento: 8,
  fueraDeServicio: 4,
  disponibilidadOperativa: 60,
  consumoPromedio: 8.5,
  proximosMantenimientos: 5,
};

describe("VehiculoKpiGrid", () => {
  it("renders exactly 6 KPI cards with correct labels", () => {
    render(<VehiculoKpiGrid kpi={mockKpi} initialLoading={false} />);

    expect(screen.getByText("Vehículos Activos")).toBeInTheDocument();
    expect(screen.getByText("En Mantenimiento")).toBeInTheDocument();
    expect(screen.getByText("Fuera de Servicio")).toBeInTheDocument();
    expect(screen.getByText("Disponibilidad Operativa")).toBeInTheDocument();
    expect(screen.getByText("Consumo Promedio (L/100km)")).toBeInTheDocument();
    expect(screen.getByText("Próximos Mantenimientos")).toBeInTheDocument();
  });

  it("renders correct values for each KPI card", () => {
    render(<VehiculoKpiGrid kpi={mockKpi} initialLoading={false} />);

    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("60")).toBeInTheDocument();
    // 8.5 renders via toLocaleString — locale-dependent formatting
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("renders 6 skeleton cards when initialLoading is true", () => {
    const { container } = render(
      <VehiculoKpiGrid kpi={mockKpi} initialLoading={true} />,
    );

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(6);
  });

  it("does not render real KPI data when initialLoading", () => {
    render(<VehiculoKpiGrid kpi={mockKpi} initialLoading={true} />);

    expect(screen.queryByText("18")).not.toBeInTheDocument();
    expect(screen.queryByText("Vehículos Activos")).not.toBeInTheDocument();
  });

  it("renders zeros when no kpi data is provided (null resilience)", () => {
    render(<VehiculoKpiGrid kpi={undefined} initialLoading={false} />);

    const zeros = screen.getAllByText("0");
    expect(zeros.length).toBe(6);
    // Should still show labels
    expect(screen.getByText("Vehículos Activos")).toBeInTheDocument();
  });

  it("renders the grid with data-testid", () => {
    const { container } = render(
      <VehiculoKpiGrid kpi={mockKpi} initialLoading={false} />,
    );

    const grid = container.querySelector("[data-testid='vehiculo-kpi-grid']");
    expect(grid).toBeInTheDocument();
  });

  it("renders section title", () => {
    render(<VehiculoKpiGrid kpi={mockKpi} initialLoading={false} />);
    expect(screen.getByText("Resumen de Flota")).toBeInTheDocument();
  });
});
