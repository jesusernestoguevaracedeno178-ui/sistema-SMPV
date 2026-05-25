import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FleetPieChart } from "../fleet-pie-chart";

describe("FleetPieChart", () => {
  const mockData = [
    { label: "Activo", count: 30 },
    { label: "En taller", count: 8 },
    { label: "Fuera de servicio", count: 4 },
  ];

  it("renders chart title", () => {
    render(<FleetPieChart data={mockData} loading={false} />);

    expect(screen.getByText("Distribución de Flota")).toBeInTheDocument();
  });

  it("renders loading skeleton when loading is true", () => {
    const { container } = render(<FleetPieChart data={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows 'No data' message when data is empty and not loading", () => {
    render(<FleetPieChart data={[]} loading={false} />);

    expect(screen.getByText("Sin datos disponibles")).toBeInTheDocument();
  });

  it("renders legend labels from data", () => {
    render(<FleetPieChart data={mockData} loading={false} />);

    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(screen.getByText("En taller")).toBeInTheDocument();
    expect(screen.getByText("Fuera de servicio")).toBeInTheDocument();
  });

  it("renders SVG chart surface when data is provided", () => {
    const { container } = render(<FleetPieChart data={mockData} loading={false} />);

    // recharts renders SVG with pie chart
    const svg = container.querySelector(".recharts-surface");
    expect(svg).toBeTruthy();
  });
});
