import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { PeriodsTable } from "../periods-table";
import type { PeriodKpi } from "@/lib/dashboard/types";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

describe("PeriodsTable", () => {
  const mockPeriods: PeriodKpi[] = [
    { nombre: "Ene-Mar", horas_operacion: 1000, horas_reparacion: 50, numero_fallas: 5, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.2 },
    { nombre: "Abr-Jun", horas_operacion: 1200, horas_reparacion: 60, numero_fallas: 6, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.0 },
    { nombre: "Jul-Sep", horas_operacion: 800, horas_reparacion: 40, numero_fallas: 4, mtbf: "200.00", mttr: "10.00", disponibilidad: 95.2 },
  ];

  it("renders section title", () => {
    render(<PeriodsTable periods={mockPeriods} loading={false} />);

    expect(screen.getByText("Confiabilidad por Periodo")).toBeInTheDocument();
  });

  it("renders table header columns", () => {
    render(<PeriodsTable periods={mockPeriods} loading={false} />);

    expect(screen.getByText("Periodo")).toBeInTheDocument();
    expect(screen.getByText("MTBF (h)")).toBeInTheDocument();
    expect(screen.getByText("MTTR (h)")).toBeInTheDocument();
    expect(screen.getByText("Disponibilidad (%)")).toBeInTheDocument();
  });

  it("renders data rows with period names and values", () => {
    render(<PeriodsTable periods={mockPeriods} loading={false} />);

    expect(screen.getByText("Ene-Mar")).toBeInTheDocument();
    expect(screen.getByText("Abr-Jun")).toBeInTheDocument();
    expect(screen.getByText("Jul-Sep")).toBeInTheDocument();
  });

  it("shows em dash for null mtbf and mttr values", () => {
    const periodsWithNull: PeriodKpi[] = [
      { nombre: "Periodo sin fallas", horas_operacion: 500, horas_reparacion: 0, numero_fallas: 0, mtbf: null, mttr: null, disponibilidad: 100.0 },
    ];

    render(<PeriodsTable periods={periodsWithNull} loading={false} />);

    const emDashes = screen.getAllByText("—");
    expect(emDashes.length).toBeGreaterThanOrEqual(2);
  });

  it("shows empty state message when no periods and not loading", () => {
    render(<PeriodsTable periods={[]} loading={false} />);

    expect(
      screen.getByText(/No hay registros de mantenimiento/i)
    ).toBeInTheDocument();
  });

  it("renders loading skeleton when loading is true", () => {
    const { container } = render(<PeriodsTable periods={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  describe("PeriodsTable — mobile cards", () => {
    function setMobileViewport() {
      vi.stubGlobal(
        "matchMedia",
        vi.fn().mockImplementation((query: string) => ({
          matches: query === "(max-width: 767px)",
          media: query,
          onchange: null,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      );
    }

    it("renders mobile card grid when viewport < 768px", () => {
      setMobileViewport();

      render(<PeriodsTable periods={mockPeriods} loading={false} />);

      expect(screen.getByTestId("periods-table-mobile")).toBeInTheDocument();
      expect(screen.getByText("Ene-Mar")).toBeInTheDocument();
      expect(screen.getByText("Abr-Jun")).toBeInTheDocument();
      expect(screen.getByText("Jul-Sep")).toBeInTheDocument();
    });

    it("shows skeleton cards when loading on mobile", () => {
      setMobileViewport();

      const { container } = render(<PeriodsTable periods={[]} loading={true} />);

      const mobileContainer = screen.getByTestId("periods-table-mobile");
      expect(mobileContainer).toBeInTheDocument();

      const skeletons = mobileContainer.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(1);
    });

    it("shows empty state on mobile when no periods", () => {
      setMobileViewport();

      render(<PeriodsTable periods={[]} loading={false} />);

      expect(
        screen.getByText(/No hay registros de mantenimiento/i),
      ).toBeInTheDocument();
    });
  });
});
