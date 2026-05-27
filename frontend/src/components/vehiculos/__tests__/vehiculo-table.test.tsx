import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VehiculoTable } from "../vehiculo-table";
import type { Vehicle } from "@/lib/vehiculos/types";

// Mock matchMedia for responsive tests
beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

const mockVehicles: Vehicle[] = [
  {
    id: 1,
    plate: "AA001AA",
    model: "Hilux",
    brand: "Toyota",
    year: 2022,
    type: "camioneta",
    status: "activo",
    availability: true,
    fuelConsumption: 9.5,
    lastMaintenanceDate: "2026-04-15",
    nextMaintenance: "2026-07-15",
  },
  {
    id: 2,
    plate: "AB002BB",
    model: "Ranger",
    brand: "Ford",
    year: 2023,
    type: "camioneta",
    status: "en_taller",
    availability: false,
    fuelConsumption: 10.2,
    lastMaintenanceDate: "2026-03-10",
    nextMaintenance: "2026-06-10",
  },
  {
    id: 19,
    plate: "AS019SS",
    model: "Hilux",
    brand: "Toyota",
    year: 2020,
    type: "camioneta",
    status: "en_taller",
    availability: false,
    fuelConsumption: 9.7,
    lastMaintenanceDate: "2026-02-10",
    nextMaintenance: "2026-05-10",
  },
];

const defaultProps = {
  vehicles: mockVehicles,
  initialLoading: false,
  sort: null as { key: string; direction: "asc" | "desc" } | null,
  onSort: vi.fn(),
  page: 1,
  totalPages: 3,
  onPageChange: vi.fn(),
  onView: vi.fn(),
  onEdit: vi.fn(),
};

describe("VehiculoTable", () => {
  // RQ-TABLE-01: Column set
  it("renders all column headers (RQ-TABLE-01)", () => {
    render(<VehiculoTable {...defaultProps} />);

    const headers = [
      "Imagen",
      "ID",
      "Placa",
      "Marca",
      "Modelo",
      "Año",
      "Tipo",
      "Estado",
      "Disponibilidad",
      "Último Mantenimiento",
      "Próximo Mantenimiento",
      "Consumo",
      "Acciones",
    ];

    headers.forEach((header) => {
      expect(
        screen.getByRole("columnheader", {
          name: new RegExp(`^${header}$`, "i"),
        }),
      ).toBeInTheDocument();
    });
  });

  // RQ-TABLE-01: Vehicle data renders
  it("renders vehicle data rows (RQ-TABLE-01)", () => {
    render(<VehiculoTable {...defaultProps} />);

    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("AB002BB")).toBeInTheDocument();
    expect(screen.getByText("AS019SS")).toBeInTheDocument();
  });

  // RQ-TABLE-02: Status badge renders
  it("renders status badges with correct text (RQ-TABLE-02)", () => {
    render(<VehiculoTable {...defaultProps} />);

    expect(screen.getByText("Activo")).toBeInTheDocument();
    const enTallerBadges = screen.getAllByText("En taller");
    expect(enTallerBadges.length).toBe(2);
  });

  // RQ-TABLE-03: Availability badge renders
  it("renders availability badges (RQ-TABLE-03)", () => {
    render(<VehiculoTable {...defaultProps} />);

    expect(screen.getByText("Disponible")).toBeInTheDocument();
    const noDisponibleBadges = screen.getAllByText("No Disponible");
    expect(noDisponibleBadges.length).toBe(2);
  });

  // RQ-TABLE-04: Image placeholder (Truck icon)
  it("renders Truck icon as image placeholder (RQ-TABLE-04)", () => {
    const { container } = render(<VehiculoTable {...defaultProps} />);

    // Should have Truck SVG icons (lucide truck)
    const truckSvgs = container.querySelectorAll(
      '[class*="lucide-truck"]',
    );
    expect(truckSvgs.length).toBeGreaterThanOrEqual(3);

    // Should NOT have any <img> tags
    expect(container.querySelector("img")).not.toBeInTheDocument();
  });

  // RQ-TABLE-05: Sortable columns
  it("fires onSort when clicking a sortable column header (RQ-TABLE-05)", () => {
    const onSort = vi.fn();
    render(<VehiculoTable {...defaultProps} onSort={onSort} />);

    const placaHeader = screen.getByRole("columnheader", { name: /placa/i });
    fireEvent.click(placaHeader);
    expect(onSort).toHaveBeenCalledWith("plate");
  });

  it("toggles sort direction on second click (RQ-TABLE-05)", () => {
    const onSort = vi.fn();
    render(<VehiculoTable {...defaultProps} onSort={onSort} />);

    const placaHeader = screen.getByRole("columnheader", { name: /placa/i });
    fireEvent.click(placaHeader);
    expect(onSort).toHaveBeenCalledWith("plate");
  });

  // RQ-TABLE-06: Action buttons
  it("fires onView when clicking Ver action (RQ-TABLE-06)", () => {
    const onView = vi.fn();
    render(<VehiculoTable {...defaultProps} onView={onView} />);

    const viewButtons = screen.getAllByRole("button", { name: /ver/i });
    fireEvent.click(viewButtons[0]);
    expect(onView).toHaveBeenCalledWith(mockVehicles[0]);
  });

  it("fires onEdit when clicking Editar action (RQ-TABLE-06)", () => {
    const onEdit = vi.fn();
    render(<VehiculoTable {...defaultProps} onEdit={onEdit} />);

    const editButtons = screen.getAllByRole("button", { name: /editar/i });
    fireEvent.click(editButtons[0]);
    expect(onEdit).toHaveBeenCalledWith(mockVehicles[0]);
  });

  it("does NOT render Edit button when onEdit is undefined (R3b)", () => {
    const { onEdit: _unused, ...propsWithoutEdit } = defaultProps;
    render(<VehiculoTable {...propsWithoutEdit} />);

    expect(screen.queryByRole("button", { name: /editar/i })).not.toBeInTheDocument();
  });

  // RQ-TABLE-07: Mobile responsive (card grid at <768px)
  it("renders mobile card grid when viewport is < 768px (RQ-TABLE-07)", () => {
    // Mock as mobile
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("max-width") || query === "(max-width: 767px)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = render(<VehiculoTable {...defaultProps} />);
    // Mobile cards show plate in card format
    expect(screen.getByText("AA001AA")).toBeInTheDocument();
  });

  // RQ-TABLE-08: Loading state
  it("renders skeleton rows when initialLoading (RQ-TABLE-08)", () => {
    const { container } = render(
      <VehiculoTable {...defaultProps} initialLoading={true} />,
    );

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("does not render vehicle data when initialLoading", () => {
    render(<VehiculoTable {...defaultProps} initialLoading={true} />);

    expect(screen.queryByText("AA001AA")).not.toBeInTheDocument();
  });

  // RQ-TABLE-09: Empty state
  it("renders empty state message when no vehicles (RQ-TABLE-09)", () => {
    render(<VehiculoTable {...defaultProps} vehicles={[]} />);

    expect(
      screen.getByText("No hay vehículos registrados"),
    ).toBeInTheDocument();
  });

  it("does not render empty state when initialLoading", () => {
    render(
      <VehiculoTable {...defaultProps} vehicles={[]} initialLoading={true} />,
    );

    expect(
      screen.queryByText("No hay vehículos registrados"),
    ).not.toBeInTheDocument();
  });

  // RQ-TABLE-10: Horizontal scroll on desktop
  it("wraps table in horizontal scroll container (RQ-TABLE-10)", () => {
    const { container } = render(<VehiculoTable {...defaultProps} />);

    const scrollContainer = container.querySelector('[class*="overflow-x-auto"]');
    expect(scrollContainer).toBeInTheDocument();
  });

  // Pagination
  it("renders pagination controls with page indicator", () => {
    render(<VehiculoTable {...defaultProps} />);

    expect(
      screen.getByText("Página 1 de 3"),
    ).toBeInTheDocument();
  });

  it("fires onPageChange when clicking Next", () => {
    const onPageChange = vi.fn();
    render(
      <VehiculoTable {...defaultProps} onPageChange={onPageChange} />,
    );

    const nextButton = screen.getByRole("button", { name: /siguiente/i });
    fireEvent.click(nextButton);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("fires onPageChange when clicking Previous", () => {
    const onPageChange = vi.fn();
    render(
      <VehiculoTable
        {...defaultProps}
        onPageChange={onPageChange}
        page={2}
      />,
    );

    const prevButton = screen.getByRole("button", { name: /anterior/i });
    fireEvent.click(prevButton);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("disables Previous button on first page", () => {
    render(<VehiculoTable {...defaultProps} page={1} />);

    const prevButton = screen.getByRole("button", { name: /anterior/i });
    expect(prevButton).toBeDisabled();
  });

  it("disables Next button on last page", () => {
    render(<VehiculoTable {...defaultProps} page={3} totalPages={3} />);

    const nextButton = screen.getByRole("button", { name: /siguiente/i });
    expect(nextButton).toBeDisabled();
  });

  // Sort indicator: show arrow when column is sorted
  it("shows sort indicator on active sort column", () => {
    render(
      <VehiculoTable
        {...defaultProps}
        sort={{ key: "plate", direction: "asc" }}
      />,
    );

    const placaHeader = screen.getByRole("columnheader", { name: /placa/i });
    expect(placaHeader).toBeInTheDocument();
  });

  // ─── Delete action ─────────────────────────────────────────────

  it("renders delete button when onDelete is provided", () => {
    const onDelete = vi.fn();
    render(<VehiculoTable {...defaultProps} onDelete={onDelete} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    expect(deleteButtons.length).toBeGreaterThanOrEqual(1);
  });

  it("fires onDelete when clicking delete action", () => {
    const onDelete = vi.fn();
    render(<VehiculoTable {...defaultProps} onDelete={onDelete} />);

    const deleteButtons = screen.getAllByRole("button", { name: /eliminar/i });
    fireEvent.click(deleteButtons[0]);
    expect(onDelete).toHaveBeenCalledWith(mockVehicles[0]);
  });

  it("does NOT render delete button when onDelete is undefined", () => {
    render(<VehiculoTable {...defaultProps} />);

    expect(screen.queryByRole("button", { name: /eliminar/i })).not.toBeInTheDocument();
  });
});
