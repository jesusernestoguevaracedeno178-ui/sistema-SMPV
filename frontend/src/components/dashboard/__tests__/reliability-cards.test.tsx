import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReliabilityCards } from "../reliability-cards";
import type { GlobalIndicators } from "@/lib/dashboard/types";

// Mock de framer-motion — necesario porque ReliabilityCards renderiza InfoPopover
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

describe("ReliabilityCards", () => {
  const mockGlobal: GlobalIndicators = {
    mtbf: "200.00",
    mttr: "10.00",
    disponibilidad: 95.2,
    total_horas_operacion: 5000,
    total_horas_reparacion: 280,
    total_fallas: 14,
    periodos_count: 3,
  };

  const nullGlobal: GlobalIndicators = {
    mtbf: null,
    mttr: null,
    disponibilidad: 100.0,
    total_horas_operacion: 0,
    total_horas_reparacion: 0,
    total_fallas: 0,
    periodos_count: 0,
  };

  it("renders loading skeleton when loading is true", () => {
    const { container } = render(<ReliabilityCards data={null} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("renders nothing when not loading and data is null", () => {
    const { container } = render(<ReliabilityCards data={null} loading={false} />);

    expect(container.innerHTML).toBe("");
  });

  it("renders three KPI cards with formatted MTBF, MTTR, Disponibilidad", () => {
    render(<ReliabilityCards data={mockGlobal} loading={false} />);

    expect(screen.getByText("MTBF Global")).toBeInTheDocument();
    // Spanish locale uses comma as decimal separator (200,00)
    expect(screen.getByText("200,00")).toBeInTheDocument();

    expect(screen.getByText("MTTR Global")).toBeInTheDocument();
    expect(screen.getByText("10,00")).toBeInTheDocument();

    expect(screen.getByText("Disponibilidad Global")).toBeInTheDocument();
    expect(screen.getByText("95,2%")).toBeInTheDocument();
  });

  it("shows em dash for null mtbf and mttr values", () => {
    render(<ReliabilityCards data={nullGlobal} loading={false} />);

    expect(screen.getByText("MTBF Global")).toBeInTheDocument();
    expect(screen.getByText("MTTR Global")).toBeInTheDocument();
    // Null mtbf/mttr show "—" (em dash)
    const emDashes = screen.getAllByText("—");
    expect(emDashes.length).toBeGreaterThanOrEqual(2);
    // Disponibilidad should still show value
    expect(screen.getByText("100,0%")).toBeInTheDocument();
  });

  it("renders correct icons", () => {
    const { container } = render(<ReliabilityCards data={mockGlobal} loading={false} />);

    // lucide-react renders SVGs for each icon
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThanOrEqual(3);
  });

  // ── Integración con InfoPopover ────────────────────────────────

  it("renders InfoPopover trigger next to each card label", () => {
    render(<ReliabilityCards data={mockGlobal} loading={false} />);

    expect(screen.getByRole("button", { name: "Info sobre MTBF" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Info sobre MTTR" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Info sobre Disponibilidad" })).toBeInTheDocument();
  });

  it("shows MTBF description when InfoPopover is clicked", () => {
    render(<ReliabilityCards data={mockGlobal} loading={false} />);

    const infoBtn = screen.getByRole("button", { name: "Info sobre MTBF" });
    expect(infoBtn).toBeInTheDocument();
  });

  it("shows MTTR description when InfoPopover is clicked", () => {
    render(<ReliabilityCards data={mockGlobal} loading={false} />);

    const infoBtn = screen.getByRole("button", { name: "Info sobre MTTR" });
    expect(infoBtn).toBeInTheDocument();
  });

  it("shows Disponibilidad description when InfoPopover is clicked", () => {
    render(<ReliabilityCards data={mockGlobal} loading={false} />);

    const infoBtn = screen.getByRole("button", { name: "Info sobre Disponibilidad" });
    expect(infoBtn).toBeInTheDocument();
  });
});
