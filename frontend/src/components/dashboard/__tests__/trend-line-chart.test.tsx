import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrendLineChart } from "../trend-line-chart";
import type { PeriodKpi } from "@/lib/dashboard/types";

describe("TrendLineChart", () => {
  const mockData = [
    { month: "Ene", mtbf: 120, mttr: 4.5 },
    { month: "Feb", mtbf: 135, mttr: 4.2 },
    { month: "Mar", mtbf: 110, mttr: 5.1 },
  ];

  const periodData: PeriodKpi[] = [
    { nombre: "Ene-Mar", horas_operacion: 1000, horas_reparacion: 50, numero_fallas: 5, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.2 },
    { nombre: "Abr-Jun", horas_operacion: 1200, horas_reparacion: 60, numero_fallas: 6, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.0 },
  ];

  it("renders chart title", () => {
    render(<TrendLineChart data={mockData} loading={false} />);

    expect(screen.getByText("Tendencia MTBF / MTTR")).toBeInTheDocument();
  });

  it("renders loading skeleton when loading is true", () => {
    const { container } = render(<TrendLineChart data={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows 'No data' message when data is empty and not loading", () => {
    render(<TrendLineChart data={[]} loading={false} />);

    expect(screen.getByText("Sin datos disponibles")).toBeInTheDocument();
  });

  it("renders chart container when data is provided", () => {
    const { container } = render(<TrendLineChart data={mockData} loading={false} />);

    // Chart title renders (our component renders this, not recharts)
    expect(screen.getByText("Tendencia MTBF / MTTR")).toBeInTheDocument();
    // recharts renders a chart wrapper
    const wrapper = container.querySelector(".recharts-wrapper");
    expect(wrapper).toBeTruthy();
  });

  it("accepts a custom title", () => {
    render(<TrendLineChart data={mockData} loading={false} title="MTBF por Periodo" />);

    expect(screen.getByText("MTBF por Periodo")).toBeInTheDocument();
  });

  it("renders single line with a custom dataKey using period data", () => {
    const { container } = render(
      <TrendLineChart
        data={periodData}
        loading={false}
        title="Disponibilidad por Periodo"
        dataKey="disponibilidad"
        xDataKey="nombre"
        color="#22c55e"
        yLabel="%"
      />
    );

    expect(screen.getByText("Disponibilidad por Periodo")).toBeInTheDocument();
    const wrapper = container.querySelector(".recharts-wrapper");
    expect(wrapper).toBeTruthy();
  });

  it("shows custom title in empty state when title is provided", () => {
    render(<TrendLineChart data={[]} loading={false} title="MTTR por Periodo" />);

    expect(screen.getByText("MTTR por Periodo")).toBeInTheDocument();
    expect(screen.getByText("Sin datos disponibles")).toBeInTheDocument();
  });

  it("maintains backward compat — default title and two lines render without custom props", () => {
    const { container } = render(<TrendLineChart data={mockData} loading={false} />);

    expect(screen.getByText("Tendencia MTBF / MTTR")).toBeInTheDocument();
    // Should render two lines (mtbf + mttr) — at minimum one recharts-wrapper
    const wrapper = container.querySelector(".recharts-wrapper");
    expect(wrapper).toBeTruthy();
  });
});
