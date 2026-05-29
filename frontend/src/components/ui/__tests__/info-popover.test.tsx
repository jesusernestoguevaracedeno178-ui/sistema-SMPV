import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InfoPopover, METRIC_DESCRIPTIONS, type MetricKey } from "../info-popover";

// ── Framer Motion Mock ──────────────────────────────────────────────
// Same pattern as modal-layout.test.tsx
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: Record<string, unknown>) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { initial, animate, exit, transition, variants, ...validProps } = props;
      return <div {...validProps}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("InfoPopover", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ── Render trigger icon ──────────────────────────────────────────

  it("renders an Info icon trigger button for each metric", () => {
    const metrics: MetricKey[] = ["MTBF", "MTTR", "Disponibilidad"];
    for (const metric of metrics) {
      const { unmount } = render(<InfoPopover metric={metric} />);
      const button = screen.getByRole("button", { name: `Info sobre ${metric}` });
      expect(button).toBeInTheDocument();
      unmount();
    }
  });

  // ── Toggle on click ──────────────────────────────────────────────

  it("shows popover description when trigger is clicked", () => {
    render(<InfoPopover metric="MTBF" />);
    const button = screen.getByRole("button", { name: "Info sobre MTBF" });

    // Initially closed — description not visible
    expect(screen.queryByText(METRIC_DESCRIPTIONS.MTBF)).not.toBeInTheDocument();

    // Click to open
    fireEvent.click(button);
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTBF)).toBeInTheDocument();

    // Click again to close
    fireEvent.click(button);
    expect(screen.queryByText(METRIC_DESCRIPTIONS.MTBF)).not.toBeInTheDocument();
  });

  // ── Correct descriptions per metric ──────────────────────────────

  it("displays MTBF description when trigger is clicked", () => {
    render(<InfoPopover metric="MTBF" />);
    fireEvent.click(screen.getByRole("button", { name: "Info sobre MTBF" }));
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTBF)).toBeInTheDocument();
  });

  it("displays MTTR description when trigger is clicked", () => {
    render(<InfoPopover metric="MTTR" />);
    fireEvent.click(screen.getByRole("button", { name: "Info sobre MTTR" }));
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTTR)).toBeInTheDocument();
  });

  it("displays Disponibilidad description when trigger is clicked", () => {
    render(<InfoPopover metric="Disponibilidad" />);
    fireEvent.click(screen.getByRole("button", { name: "Info sobre Disponibilidad" }));
    expect(screen.getByText(METRIC_DESCRIPTIONS.Disponibilidad)).toBeInTheDocument();
  });

  // ── Close on outside click ───────────────────────────────────────

  it("closes popover when clicking outside", () => {
    render(
      <div>
        <span data-testid="outside">Outside</span>
        <InfoPopover metric="MTBF" />
      </div>,
    );
    const button = screen.getByRole("button", { name: "Info sobre MTBF" });

    // Open popover
    fireEvent.click(button);
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTBF)).toBeInTheDocument();

    // Click outside the popover
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.queryByText(METRIC_DESCRIPTIONS.MTBF)).not.toBeInTheDocument();
  });

  it("does NOT close popover when clicking inside the popover content", () => {
    render(<InfoPopover metric="MTTR" />);
    const button = screen.getByRole("button", { name: "Info sobre MTTR" });

    // Open popover
    fireEvent.click(button);
    const description = screen.getByText(METRIC_DESCRIPTIONS.MTTR);
    expect(description).toBeInTheDocument();

    // Click inside the popover content
    fireEvent.mouseDown(description);
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTTR)).toBeInTheDocument();
  });

  // ── Keyboard toggle (Enter / Space) ──────────────────────────────

  it("opens popover when Enter key is pressed on trigger", () => {
    render(<InfoPopover metric="MTBF" />);
    const button = screen.getByRole("button", { name: "Info sobre MTBF" });

    fireEvent.keyDown(button, { key: "Enter" });
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTBF)).toBeInTheDocument();
  });

  it("opens popover when Space key is pressed on trigger", () => {
    render(<InfoPopover metric="MTTR" />);
    const button = screen.getByRole("button", { name: "Info sobre MTTR" });

    fireEvent.keyDown(button, { key: " " });
    expect(screen.getByText(METRIC_DESCRIPTIONS.MTTR)).toBeInTheDocument();
  });

  it("closes popover with Enter key when already open", () => {
    render(<InfoPopover metric="Disponibilidad" />);
    const button = screen.getByRole("button", { name: "Info sobre Disponibilidad" });

    fireEvent.click(button);
    expect(screen.getByText(METRIC_DESCRIPTIONS.Disponibilidad)).toBeInTheDocument();

    fireEvent.keyDown(button, { key: "Enter" });
    expect(screen.queryByText(METRIC_DESCRIPTIONS.Disponibilidad)).not.toBeInTheDocument();
  });

  // ── METRIC_DESCRIPTIONS constant ─────────────────────────────────

  it("has exact descriptions matching spec for all three metrics", () => {
    expect(METRIC_DESCRIPTIONS).toEqual({
      MTBF:
        "Tiempo promedio entre fallas — indica cuántas horas transcurren, en promedio, entre una falla y la siguiente. A mayor valor, mayor confiabilidad.",
      MTTR:
        "Tiempo promedio de reparación — indica cuántas horas toma, en promedio, reparar una falla. A menor valor, mayor eficiencia en mantenimiento.",
      Disponibilidad:
        "Porcentaje del tiempo total en que el equipo está operativo. Se calcula como MTBF / (MTBF + MTTR).",
    });
  });
});
