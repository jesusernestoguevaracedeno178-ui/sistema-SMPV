import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrendLineChart } from "../trend-line-chart";

describe("TrendLineChart", () => {
  const mockData = [
    { month: "Ene", mtbf: 120, mttr: 4.5 },
    { month: "Feb", mtbf: 135, mttr: 4.2 },
    { month: "Mar", mtbf: 110, mttr: 5.1 },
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

  it("renders chart elements (legend + axis labels) when data is provided", () => {
    render(<TrendLineChart data={mockData} loading={false} />);

    // Chart title renders
    expect(screen.getByText("Tendencia MTBF / MTTR")).toBeInTheDocument();
    // Month labels from data
    expect(screen.getByText("Ene")).toBeInTheDocument();
    expect(screen.getByText("Feb")).toBeInTheDocument();
    expect(screen.getByText("Mar")).toBeInTheDocument();
  });

  it("renders legend text for MTBF and MTTR", () => {
    render(<TrendLineChart data={mockData} loading={false} />);

    expect(screen.getByText(/MTBF/)).toBeInTheDocument();
    expect(screen.getByText(/MTTR/)).toBeInTheDocument();
  });
});
