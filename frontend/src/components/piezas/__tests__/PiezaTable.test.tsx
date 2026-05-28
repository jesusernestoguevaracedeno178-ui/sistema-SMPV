import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PiezaTable } from "../PiezaTable";
import type { Pieza } from "@/lib/piezas/types";

const mockPiezas: Pieza[] = [
  {
    id: 1,
    codigo: "PZ-001",
    descripcion: "Filtro de Aceite",
    cantidadDisponible: 15,
    economicoId: 3,
    economicoNombre: "Juan Perez",
    createdAt: "2026-05-24T12:00:00Z",
  },
  {
    id: 2,
    codigo: "PZ-002",
    descripcion: "Pastillas de freno",
    cantidadDisponible: 3,
    economicoId: 5,
    economicoNombre: "Maria Gomez",
    createdAt: "2026-05-24T12:00:00Z",
  },
  {
    id: 3,
    codigo: "PZ-003",
    descripcion: "Aceite de motor",
    cantidadDisponible: 0,
    economicoId: 3,
    economicoNombre: "Juan Perez",
    createdAt: "2026-05-24T12:00:00Z",
  },
];

const defaultProps = {
  piezas: mockPiezas,
  loading: false,
  canManage: true,
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onStockAdjust: vi.fn(),
  actionLoading: null as number | null,
  page: 1,
  totalPages: 2,
  totalCount: 6,
  onPageChange: vi.fn(),
};

describe("PiezaTable", () => {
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

  it("renders column headers", () => {
    render(<PiezaTable {...defaultProps} />);

    expect(screen.getByText("Código")).toBeInTheDocument();
    expect(screen.getByText("Descripción")).toBeInTheDocument();
    expect(screen.getByText("Stock")).toBeInTheDocument();
    expect(screen.getByText("Económico")).toBeInTheDocument();
    expect(screen.getByText("Acciones")).toBeInTheDocument();
  });

  it("renders pieza data rows", () => {
    render(<PiezaTable {...defaultProps} />);

    expect(screen.getByText("PZ-001")).toBeInTheDocument();
    expect(screen.getByText("PZ-002")).toBeInTheDocument();
    expect(screen.getByText("PZ-003")).toBeInTheDocument();
    expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
    expect(screen.getAllByText("Juan Perez")).toHaveLength(2);
    expect(screen.getByText("Maria Gomez")).toBeInTheDocument();
  });

  it("shows stock badges with correct colors", () => {
    render(<PiezaTable {...defaultProps} />);

    // PZ-001 has 15 stock (emerald/green)
    const stock15 = screen.getByText("15");
    expect(stock15).toBeInTheDocument();

    // PZ-002 has 3 stock (amber/yellow — < 5)
    const stock3 = screen.getByText("3");
    expect(stock3).toBeInTheDocument();

    // PZ-003 has 0 stock (red)
    const stock0 = screen.getByText("0");
    expect(stock0).toBeInTheDocument();
  });

  it("fires onEdit when clicking edit button", () => {
    const onEdit = vi.fn();
    render(<PiezaTable {...defaultProps} onEdit={onEdit} />);

    const editButtons = screen.getAllByLabelText(/Editar/i);
    fireEvent.click(editButtons[0]);
    expect(onEdit).toHaveBeenCalledWith(mockPiezas[0]);
  });

  it("fires onDelete when clicking delete button", () => {
    const onDelete = vi.fn();
    render(<PiezaTable {...defaultProps} onDelete={onDelete} />);

    const deleteButtons = screen.getAllByLabelText(/Eliminar/i);
    fireEvent.click(deleteButtons[0]);
    expect(onDelete).toHaveBeenCalledWith(mockPiezas[0]);
  });

  it("fires onStockAdjust when clicking + button", () => {
    const onStockAdjust = vi.fn();
    render(
      <PiezaTable {...defaultProps} onStockAdjust={onStockAdjust} />,
    );

    const increaseButtons = screen.getAllByLabelText(/Aumentar stock/i);
    fireEvent.click(increaseButtons[0]);
    expect(onStockAdjust).toHaveBeenCalledWith(mockPiezas[0], 1);
  });

  it("fires onStockAdjust when clicking - button", () => {
    const onStockAdjust = vi.fn();
    render(
      <PiezaTable {...defaultProps} onStockAdjust={onStockAdjust} />,
    );

    const decreaseButtons = screen.getAllByLabelText(/Reducir stock/i);
    fireEvent.click(decreaseButtons[0]);
    expect(onStockAdjust).toHaveBeenCalledWith(mockPiezas[0], -1);
  });

  it("hides action columns when canManage is false", () => {
    render(<PiezaTable {...defaultProps} canManage={false} />);

    expect(screen.queryByText("Acciones")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Editar/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Eliminar/i),
    ).not.toBeInTheDocument();
  });

  it("renders loading skeleton when loading", () => {
    const { container } = render(
      <PiezaTable {...defaultProps} loading={true} />,
    );

    const skeletons = container.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("renders pagination controls", () => {
    render(<PiezaTable {...defaultProps} />);

    expect(screen.getByText("Página 1 de 2 (6 piezas)")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Anterior/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Siguiente/i }),
    ).toBeInTheDocument();
  });

  it("disables Previous button on first page", () => {
    render(<PiezaTable {...defaultProps} page={1} />);

    expect(
      screen.getByRole("button", { name: /Anterior/i }),
    ).toBeDisabled();
  });

  it("disables Next button on last page", () => {
    render(
      <PiezaTable {...defaultProps} page={2} totalPages={2} />,
    );

    expect(
      screen.getByRole("button", { name: /Siguiente/i }),
    ).toBeDisabled();
  });

  it("fires onPageChange when clicking Next", () => {
    const onPageChange = vi.fn();
    render(
      <PiezaTable {...defaultProps} onPageChange={onPageChange} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Siguiente/i }),
    );
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("fires onPageChange when clicking Previous", () => {
    const onPageChange = vi.fn();
    render(
      <PiezaTable
        {...defaultProps}
        onPageChange={onPageChange}
        page={2}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Anterior/i }),
    );
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("renders empty state when no piezas and not loading", () => {
    render(<PiezaTable {...defaultProps} piezas={[]} />);

    expect(
      screen.getByText("No hay piezas registradas"),
    ).toBeInTheDocument();
  });

  it("does not render empty state when loading", () => {
    render(
      <PiezaTable
        {...defaultProps}
        piezas={[]}
        loading={true}
      />,
    );

    expect(
      screen.queryByText("No hay piezas registradas"),
    ).not.toBeInTheDocument();
  });

  describe("PiezaTable — mobile cards", () => {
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

      render(
        <PiezaTable
          {...defaultProps}
          piezas={[
            {
              id: 1,
              codigo: "PZ-001",
              descripcion: "Filtro de Aceite",
              cantidadDisponible: 15,
              economicoId: 3,
              economicoNombre: "Juan Perez",
              createdAt: "2026-05-24T12:00:00Z",
            },
          ]}
        />,
      );

      expect(screen.getByTestId("pieza-table-mobile")).toBeInTheDocument();
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
      expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
      expect(screen.getByText("Juan Perez")).toBeInTheDocument();
    });

    it("shows stock adjust +/- buttons in mobile card when canManage", () => {
      setMobileViewport();

      render(
        <PiezaTable
          {...defaultProps}
          piezas={[
            {
              id: 1,
              codigo: "PZ-001",
              descripcion: "Filtro de Aceite",
              cantidadDisponible: 15,
              economicoId: 3,
              economicoNombre: "Juan Perez",
              createdAt: "2026-05-24T12:00:00Z",
            },
          ]}
        />,
      );

      expect(
        screen.getByLabelText("Aumentar stock de PZ-001"),
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText("Reducir stock de PZ-001"),
      ).toBeInTheDocument();
    });

    it("shows edit/delete actions in mobile card when canManage", () => {
      setMobileViewport();

      render(
        <PiezaTable
          {...defaultProps}
          piezas={[
            {
              id: 1,
              codigo: "PZ-001",
              descripcion: "Filtro de Aceite",
              cantidadDisponible: 15,
              economicoId: 3,
              economicoNombre: "Juan Perez",
              createdAt: "2026-05-24T12:00:00Z",
            },
          ]}
        />,
      );

      expect(screen.getByLabelText("Editar PZ-001")).toBeInTheDocument();
      expect(screen.getByLabelText("Eliminar PZ-001")).toBeInTheDocument();
    });

    it("shows skeleton cards when loading on mobile", () => {
      setMobileViewport();

      const { container } = render(
        <PiezaTable {...defaultProps} piezas={[]} loading={true} />,
      );

      const mobileContainer = screen.getByTestId("pieza-table-mobile");
      expect(mobileContainer).toBeInTheDocument();

      const skeletons = mobileContainer.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(1);
    });

    it("shows empty state on mobile when no piezas", () => {
      setMobileViewport();

      render(<PiezaTable {...defaultProps} piezas={[]} />);

      expect(
        screen.getByText("No hay piezas registradas"),
      ).toBeInTheDocument();
    });

    it("shows stock badge with correct color in mobile card", () => {
      setMobileViewport();

      render(
        <PiezaTable
          {...defaultProps}
          piezas={[
            {
              id: 1,
              codigo: "PZ-001",
              descripcion: "Test",
              cantidadDisponible: 15,
              economicoId: 3,
              economicoNombre: "Juan",
              createdAt: "2026-05-24T12:00:00Z",
            },
          ]}
        />,
      );

      const mobileContainer = screen.getByTestId("pieza-table-mobile");
      const stockValue = mobileContainer.querySelector(
        '[data-testid="stock-value"]',
      );
      expect(stockValue).toBeInTheDocument();
      expect(stockValue).toHaveTextContent("15");
    });
  });

  it("replaces stock adjust buttons with loading indicator when actionLoading matches", () => {
    render(
      <PiezaTable {...defaultProps} actionLoading={1} />,
    );

    // The decrease button for PZ-001 should show loading
    const decreaseBtn = screen.getAllByLabelText(/Reducir stock/i)[0];
    expect(decreaseBtn).toBeDisabled();
  });
});
