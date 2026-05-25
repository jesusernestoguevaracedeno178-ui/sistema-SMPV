import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MaintenanceBarChart } from "../maintenance-bar-chart";

describe("MaintenanceBarChart", () => {
  const mockData = [
    { month: "Ene", consumo: 1200 },
    { month: "Feb", consumo: 1350 },
    { month: "Mar", consumo: 1100 },
  ];

  it("renders chart title", () => {
    render(<MaintenanceBarChart data={mockData} loading={false} />);

    expect(screen.getByText("Consumo Combustible Mensual")).toBeInTheDocument();
  });

  it("renders loading skeleton when loading is true", () => {
    const { container } = render(<MaintenanceBarChart data={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows 'No data' message when data is empty and not loading", () => {
    render(<MaintenanceBarChart data={[]} loading={false} />);

    expect(screen.getByText("Sin datos disponibles")).toBeInTheDocument();
  });

  it("renders month labels from data", () => {
    render(<MaintenanceBarChart data={mockData} loading={false} />);

    expect(screen.getByText("Ene")).toBeInTheDocument();
    expect(screen.getByText("Feb")).toBeInTheDocument();
    expect(screen.getByText("Mar")).toBeInTheDocument();
  });

  it("renders SVG chart surface when data is provided", () => {
    const { container } = render(<MaintenanceBarChart data={mockData} loading={false} />);

    const svg = container.querySelector(".recharts-surface");
    expect(svg).toBeTruthy();
  });
});
