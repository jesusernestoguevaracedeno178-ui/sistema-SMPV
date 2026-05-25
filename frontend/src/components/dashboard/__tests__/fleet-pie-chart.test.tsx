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

  it("renders chart container when data is provided", () => {
    const { container } = render(<FleetPieChart data={mockData} loading={false} />);

    // recharts renders a chart wrapper when data is provided
    const wrapper = container.querySelector(".recharts-wrapper");
    expect(wrapper).toBeTruthy();
  });
});
