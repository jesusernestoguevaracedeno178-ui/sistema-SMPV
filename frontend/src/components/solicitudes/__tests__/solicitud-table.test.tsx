import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SolicitudTable } from "../solicitud-table";
import type { SolicitudExtraccion } from "@/lib/solicitudes/types";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockImplementation(() => ({
      matches: false,
      media: "",
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

const mockSolicitud = (overrides: Partial<SolicitudExtraccion> = {}): SolicitudExtraccion => ({
  id: 1,
  estado: "pendiente",
  fecha_solicitud: "2026-05-24T10:00:00Z",
  piezas_count: 3,
  tecnico_nombre: "Carlos López",
  vehiculo_dominio: "AA001AA",
  informe_id: 10,
  aprobacion: null,
  ...overrides,
});

describe("SolicitudTable", () => {
  it("shows skeleton rows when loading", () => {
    render(
      <SolicitudTable
        solicitudes={[]}
        loading={true}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    const skeleton = document.querySelector(".skeleton");
    expect(skeleton).toBeInTheDocument();
  });

  it("shows empty state when no solicitudes", () => {
    render(
      <SolicitudTable
        solicitudes={[]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(
      screen.getByText("No hay solicitudes pendientes"),
    ).toBeInTheDocument();
  });

  it("renders solicitud rows with data", () => {
    const solicitudes = [
      mockSolicitud({ id: 1, vehiculo_dominio: "AA001AA", tecnico_nombre: "Carlos López", piezas_count: 3 }),
      mockSolicitud({ id: 2, vehiculo_dominio: "BB222BB", tecnico_nombre: "Ana Martínez", piezas_count: 5 }),
    ];

    render(
      <SolicitudTable
        solicitudes={solicitudes}
        loading={false}
        page={1}
        totalPages={2}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("BB222BB")).toBeInTheDocument();
    expect(screen.getByText("Carlos López")).toBeInTheDocument();
    expect(screen.getByText("Ana Martínez")).toBeInTheDocument();
    expect(screen.getByText("3 piezas")).toBeInTheDocument();
    expect(screen.getByText("5 piezas")).toBeInTheDocument();
  });

  it("calls onSelectSolicitud when a row is clicked", () => {
    const onSelect = vi.fn();
    const solicitudes = [mockSolicitud({ id: 42 })];

    render(
      <SolicitudTable
        solicitudes={solicitudes}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={onSelect}
      />,
    );

    fireEvent.click(screen.getByText("AA001AA"));
    expect(onSelect).toHaveBeenCalledWith(solicitudes[0]);
  });

  it("shows pagination info with page and totalPages", () => {
    render(
      <SolicitudTable
        solicitudes={[mockSolicitud()]}
        loading={false}
        page={3}
        totalPages={5}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(screen.getByText("Página 3 de 5")).toBeInTheDocument();
  });

  it("disables previous button on first page", () => {
    render(
      <SolicitudTable
        solicitudes={[mockSolicitud()]}
        loading={false}
        page={1}
        totalPages={3}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    const prevBtn = screen.getByLabelText("Anterior");
    expect(prevBtn).toBeDisabled();
  });

  it("disables next button on last page", () => {
    render(
      <SolicitudTable
        solicitudes={[mockSolicitud()]}
        loading={false}
        page={3}
        totalPages={3}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    const nextBtn = screen.getByLabelText("Siguiente");
    expect(nextBtn).toBeDisabled();
  });

  it("calls onPageChange with next/prev page", () => {
    const onPageChange = vi.fn();

    render(
      <SolicitudTable
        solicitudes={[mockSolicitud()]}
        loading={false}
        page={2}
        totalPages={3}
        onPageChange={onPageChange}
        onSelectSolicitud={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByLabelText("Anterior"));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByLabelText("Siguiente"));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("renders EstadoBadge for each solicitud", () => {
    const solicitudes = [
      mockSolicitud({ estado: "pendiente" }),
      mockSolicitud({ id: 2, estado: "aprobada" }),
    ];

    render(
      <SolicitudTable
        solicitudes={solicitudes}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Aprobada")).toBeInTheDocument();
  });
});

describe("SolicitudTable — mobile cards", () => {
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
      <SolicitudTable
        solicitudes={[mockSolicitud()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(screen.getByTestId("solicitud-table-mobile")).toBeInTheDocument();
    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("Carlos López")).toBeInTheDocument();
    expect(screen.getByText("3 piezas")).toBeInTheDocument();
  });

  it("shows skeleton cards when loading on mobile", () => {
    setMobileViewport();

    const { container } = render(
      <SolicitudTable
        solicitudes={[]}
        loading={true}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    const mobileContainer = screen.getByTestId("solicitud-table-mobile");
    expect(mobileContainer).toBeInTheDocument();

    const skeletons = mobileContainer.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(1);
  });

  it("shows empty state on mobile when no solicitudes", () => {
    setMobileViewport();

    render(
      <SolicitudTable
        solicitudes={[]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
        onSelectSolicitud={vi.fn()}
      />,
    );

    expect(
      screen.getByText("No hay solicitudes pendientes"),
    ).toBeInTheDocument();
  });
});
