import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ActivityTable } from "../activity-table";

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

describe("ActivityTable", () => {
  const mockActivity = [
    { id: 1, type: "averia" as const, description: "Fallo en motor", vehicleId: 10, timestamp: "2026-05-23T10:00:00Z" },
    { id: 2, type: "alerta" as const, description: "Cambio de aceite", vehicleId: 11, timestamp: "2026-05-22T14:30:00Z" },
    { id: 3, type: "informe" as const, description: "Mantenimiento preventivo", vehicleId: 12, timestamp: "2026-05-21T09:00:00Z" },
  ];

  it("renders section title", () => {
    render(<ActivityTable activities={mockActivity} loading={false} />);

    expect(screen.getByText("Actividad Reciente")).toBeInTheDocument();
  });

  it("renders activity descriptions", () => {
    render(<ActivityTable activities={mockActivity} loading={false} />);

    expect(screen.getByText("Fallo en motor")).toBeInTheDocument();
    expect(screen.getByText("Cambio de aceite")).toBeInTheDocument();
    expect(screen.getByText("Mantenimiento preventivo")).toBeInTheDocument();
  });

  it("renders column headers", () => {
    render(<ActivityTable activities={mockActivity} loading={false} />);

    expect(screen.getByText("Actividad")).toBeInTheDocument();
    expect(screen.getByText("Vehículo")).toBeInTheDocument();
    expect(screen.getByText("Fecha")).toBeInTheDocument();
    expect(screen.getByText("Estado")).toBeInTheDocument();
  });

  it("shows loading skeleton when loading is true", () => {
    const { container } = render(<ActivityTable activities={[]} loading={true} />);

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("shows empty state when no activities and not loading", () => {
    render(<ActivityTable activities={[]} loading={false} />);

    expect(screen.getByText("Sin actividad reciente")).toBeInTheDocument();
  });

  it("limits to 10 activities", () => {
    const manyActivities = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      type: "averia" as const,
      description: `Actividad ${i + 1}`,
      vehicleId: 100 + i,
      timestamp: "2026-05-23T10:00:00Z",
    }));

    render(<ActivityTable activities={manyActivities} loading={false} />);

    // Should only show 10 items + 1 header row
    const rows = screen.getAllByRole("row");
    // 1 header + 10 data = 11 rows
    expect(rows.length).toBe(11);
  });

  it("renders dynamic badge per activity type", () => {
    render(<ActivityTable activities={mockActivity} loading={false} />);

    // Each type label appears 2×: once as sub-label in first column, once in badge column
    expect(screen.getAllByText("Avería")).toHaveLength(2);
    expect(screen.getAllByText("Alerta")).toHaveLength(2);
    expect(screen.getAllByText("Informe")).toHaveLength(2);
  });

  it("uses fallback label for unknown activity type", () => {
    const unknownActivity = [
      { id: 99, type: "desconocido" as "averia" | "alerta" | "informe", description: "Test", vehicleId: 1, timestamp: "2026-05-23T10:00:00Z" },
    ];

    render(<ActivityTable activities={unknownActivity} loading={false} />);

    // Both sub-label and badge should render "desconocido" as fallback
    expect(screen.getAllByText("desconocido")).toHaveLength(2);
  });

  describe("ActivityTable — mobile cards", () => {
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

      render(<ActivityTable activities={mockActivity} loading={false} />);

      expect(screen.getByTestId("activity-table-mobile")).toBeInTheDocument();
      expect(screen.getByText("Fallo en motor")).toBeInTheDocument();
      expect(screen.getByText("Cambio de aceite")).toBeInTheDocument();
      expect(screen.getByText("Mantenimiento preventivo")).toBeInTheDocument();
    });

    it("shows skeleton cards when loading on mobile", () => {
      setMobileViewport();

      const { container } = render(<ActivityTable activities={[]} loading={true} />);

      const mobileContainer = screen.getByTestId("activity-table-mobile");
      expect(mobileContainer).toBeInTheDocument();

      const skeletons = mobileContainer.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(1);
    });

    it("shows empty state on mobile when no activities", () => {
      setMobileViewport();

      render(<ActivityTable activities={[]} loading={false} />);

      expect(
        screen.getByText("Sin actividad reciente"),
      ).toBeInTheDocument();
    });
  });
});
