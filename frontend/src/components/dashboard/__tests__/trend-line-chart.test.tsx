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

  it("renders chart container when data is provided", () => {
    const { container } = render(<TrendLineChart data={mockData} loading={false} />);

    // Chart title renders (our component renders this, not recharts)
    expect(screen.getByText("Tendencia MTBF / MTTR")).toBeInTheDocument();
    // recharts renders a chart wrapper
    const wrapper = container.querySelector(".recharts-wrapper");
    expect(wrapper).toBeTruthy();
  });
});
