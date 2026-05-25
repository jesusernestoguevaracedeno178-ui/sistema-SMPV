import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { KpiCard } from "../kpi-card";
import { KpiCardsGrid } from "../kpi-cards-grid";

describe("KpiCard", () => {
  const mockKpi = {
    totalVehicles: 42,
    activeAlerts: 3,
    pendingMaintenance: 7,
    completedMaintenance: 15,
  };

  it("renders label and value", () => {
    render(
      <KpiCard
        label="Vehículos Activos"
        value={mockKpi.totalVehicles}
        icon="Truck"
        color="cyan"
      />
    );

    expect(screen.getByText("Vehículos Activos")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("renders the icon as an SVG", () => {
    const { container } = render(
      <KpiCard
        label="Alertas"
        value={5}
        icon="Bell"
        color="rose"
      />
    );

    const svg = container.querySelector("svg");
    expect(svg).toBeTruthy();
  });

  it("renders trend indicator when provided", () => {
    render(
      <KpiCard
        label="Vehículos"
        value={42}
        icon="Truck"
        color="cyan"
        trend={{ direction: "up", value: "12%" }}
      />
    );

    expect(screen.getByText(/12%/)).toBeInTheDocument();
    expect(screen.getByText(/↑/)).toBeInTheDocument();
  });

  it("renders down trend indicator", () => {
    render(
      <KpiCard
        label="Alertas"
        value={3}
        icon="Bell"
        color="rose"
        trend={{ direction: "down", value: "5%" }}
      />
    );

    expect(screen.getByText(/↓/)).toBeInTheDocument();
    expect(screen.getByText(/5%/)).toBeInTheDocument();
  });

  it("renders without trend when not provided", () => {
    render(
      <KpiCard
        label="Vehículos"
        value={42}
        icon="Truck"
        color="cyan"
      />
    );

    expect(screen.queryByText("↑")).not.toBeInTheDocument();
    expect(screen.queryByText("↓")).not.toBeInTheDocument();
  });

  it("renders zero value without breaking", () => {
    render(
      <KpiCard
        label="Alertas"
        value={0}
        icon="Bell"
        color="rose"
      />
    );

    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("KpiCardsGrid", () => {
  const allKpis = {
    totalVehicles: 42,
    activeAlerts: 3,
    pendingMaintenance: 7,
    completedMaintenance: 15,
  };

  it("renders all 4 KPI cards with correct values", () => {
    render(<KpiCardsGrid kpi={allKpis} />);

    expect(screen.getByText("Vehículos Activos")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Alertas Activas")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Mantenimientos Pendientes")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Finalizados Este Mes")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
  });

  it("renders loading skeleton state", () => {
    const { container } = render(<KpiCardsGrid loading />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(4);
  });

  it("renders zero KPI values without breaking", () => {
    const zeroKpis = {
      totalVehicles: 0,
      activeAlerts: 0,
      pendingMaintenance: 0,
      completedMaintenance: 0,
    };

    render(<KpiCardsGrid kpi={zeroKpis} />);

    const zeros = screen.getAllByText("0");
    expect(zeros.length).toBe(4);
  });

  it("does not render data when loading", () => {
    render(<KpiCardsGrid loading kpi={allKpis} />);

    expect(screen.queryByText("42")).not.toBeInTheDocument();
  });
});
