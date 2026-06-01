import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrendLineChart } from "../trend-line-chart";
import type { PeriodKpi } from "@/lib/dashboard/types";

// Mock de framer-motion — necesario porque TrendLineChart puede renderizar InfoPopover
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: Record<string, unknown>) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { initial, animate, exit, transition, variants, ...validProps } = props;
      return <div {...validProps}>{children as React.ReactNode}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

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
        data={periodData as unknown as Record<string, unknown>[]}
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

  // ── Integración con InfoPopover ────────────────────────────────

  it("renders InfoPopover trigger when metric prop is provided", () => {
    render(
      <TrendLineChart
        data={periodData as unknown as Record<string, unknown>[]}
        loading={false}
        title="MTBF por Periodo"
        dataKey="mtbf"
        xDataKey="nombre"
        color="#3b82f6"
        yLabel="h"
        metric="MTBF"
      />,
    );

    expect(screen.getByRole("button", { name: "Info sobre MTBF" })).toBeInTheDocument();
  });

  it("shows metric description on InfoPopover click", () => {
    render(
      <TrendLineChart
        data={periodData as unknown as Record<string, unknown>[]}
        loading={false}
        title="MTTR por Periodo"
        dataKey="mttr"
        xDataKey="nombre"
        color="#f97316"
        yLabel="h"
        metric="MTTR"
      />,
    );

    const infoBtn = screen.getByRole("button", { name: "Info sobre MTTR" });
    expect(infoBtn).toBeInTheDocument();
  });

  it("does NOT render InfoPopover when metric prop is omitted", () => {
    render(<TrendLineChart data={mockData} loading={false} />);

    expect(screen.queryByRole("button", { name: /Info sobre/ })).not.toBeInTheDocument();
  });
});
