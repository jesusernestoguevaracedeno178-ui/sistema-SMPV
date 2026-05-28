import { describe, it, expect, vi, beforeEach } from "vitest";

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
import { render, screen, fireEvent } from "@testing-library/react";
import { AlertaTable } from "../alerta-table";
import type { Alerta } from "@/lib/alertas/types";

function buildAlerta(overrides: Partial<Alerta> = {}): Alerta {
  return {
    id: 1,
    vehiculo: 5,
    vehiculo_matricula: "AA001AA",
    vehiculo_modelo: "Hilux",
    tipo_alerta: "mantenimiento",
    tipo_alerta_display: "Mantenimiento",
    estado: "pendiente",
    estado_display: "Pendiente",
    fecha_programada: "2026-06-01T00:00:00Z",
    detalle: "Cambio de aceite programado",
    fecha_creacion: "2026-05-24T10:00:00Z",
    ...overrides,
  };
}

function buildAlertas(count: number): Alerta[] {
  return Array.from({ length: count }, (_, i) =>
    buildAlerta({
      id: i + 1,
      vehiculo_matricula: `VEH${String(i + 1).padStart(3, "0")}`,
      detalle: `Detalle ${i + 1}`,
    }),
  );
}

describe("AlertaTable", () => {
  it("renders skeleton rows when loading", () => {
    render(
      <AlertaTable
        alertas={[]}
        loading={true}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    // Table header should still render
    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("Vehículo")).toBeInTheDocument();
    expect(screen.getByText("Tipo")).toBeInTheDocument();
    expect(screen.getByText("Estado")).toBeInTheDocument();
    expect(screen.getByText("Detalle")).toBeInTheDocument();
  });

  it("renders empty state when no alertas and not loading", () => {
    render(
      <AlertaTable
        alertas={[]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText("No hay alertas preventivas"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Las alertas preventivas aparecerán aquí una vez que sean generadas.",
      ),
    ).toBeInTheDocument();
  });

  it("renders alerta data rows", () => {
    const alertas = [
      buildAlerta({
        id: 1,
        vehiculo_matricula: "AA001AA",
        tipo_alerta_display: "Mantenimiento",
        estado_display: "Pendiente",
        detalle: "Cambio de aceite",
      }),
      buildAlerta({
        id: 2,
        vehiculo_matricula: "BB222BB",
        tipo_alerta: "revision",
        tipo_alerta_display: "Revisión",
        estado: "en_curso",
        estado_display: "En Curso",
        detalle: "Revisión de frenos",
      }),
    ];

    render(
      <AlertaTable
        alertas={alertas}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("BB222BB")).toBeInTheDocument();
    expect(screen.getByText("Cambio de aceite")).toBeInTheDocument();
    expect(screen.getByText("Revisión de frenos")).toBeInTheDocument();
    // Badges
    expect(screen.getByText("Mantenimiento")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Revisión")).toBeInTheDocument();
    expect(screen.getByText("En Curso")).toBeInTheDocument();
  });

  it("shows pagination info and buttons", () => {
    render(
      <AlertaTable
        alertas={buildAlertas(5)}
        loading={false}
        page={2}
        totalPages={5}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Página 2 de 5")).toBeInTheDocument();
    expect(screen.getByLabelText("Anterior")).toBeInTheDocument();
    expect(screen.getByLabelText("Siguiente")).toBeInTheDocument();
  });

  it("disables Previous button on first page", () => {
    render(
      <AlertaTable
        alertas={buildAlertas(5)}
        loading={false}
        page={1}
        totalPages={3}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Anterior")).toBeDisabled();
    expect(screen.getByLabelText("Siguiente")).not.toBeDisabled();
  });

  it("disables Next button on last page", () => {
    render(
      <AlertaTable
        alertas={buildAlertas(5)}
        loading={false}
        page={3}
        totalPages={3}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Siguiente")).toBeDisabled();
    expect(screen.getByLabelText("Anterior")).not.toBeDisabled();
  });

  it("calls onPageChange when clicking pagination buttons", () => {
    const onPageChange = vi.fn();

    render(
      <AlertaTable
        alertas={buildAlertas(5)}
        loading={false}
        page={2}
        totalPages={5}
        onPageChange={onPageChange}
      />,
    );

    fireEvent.click(screen.getByLabelText("Anterior"));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByLabelText("Siguiente"));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  describe("AlertaTable — mobile cards", () => {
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

      const alertas = [buildAlerta({ id: 5, vehiculo_matricula: "CC333CC", vehiculo_modelo: "Ranger" })];

      render(
        <AlertaTable
          alertas={alertas}
          loading={false}
          page={1}
          totalPages={1}
          onPageChange={vi.fn()}
        />,
      );

      expect(screen.getByTestId("alerta-table-mobile")).toBeInTheDocument();
      expect(
        screen.getByText((content) => content.includes("CC333CC")),
      ).toBeInTheDocument();
      expect(
        screen.getByText((content) => content.includes("Ranger")),
      ).toBeInTheDocument();
    });

    it("shows skeleton cards when loading on mobile", () => {
      setMobileViewport();

      const { container } = render(
        <AlertaTable
          alertas={[]}
          loading={true}
          page={1}
          totalPages={1}
          onPageChange={vi.fn()}
        />,
      );

      const mobileContainer = screen.getByTestId("alerta-table-mobile");
      expect(mobileContainer).toBeInTheDocument();

      const skeletons = mobileContainer.querySelectorAll(".skeleton");
      expect(skeletons.length).toBeGreaterThanOrEqual(1);
    });

    it("shows empty state on mobile when no alertas", () => {
      setMobileViewport();

      render(
        <AlertaTable
          alertas={[]}
          loading={false}
          page={1}
          totalPages={1}
          onPageChange={vi.fn()}
        />,
      );

      expect(
        screen.getByText("No hay alertas preventivas"),
      ).toBeInTheDocument();
    });
  });

  it("renders modelo in subtitle under matricula", () => {
    const alertas = [
      buildAlerta({
        vehiculo_matricula: "CC333CC",
        vehiculo_modelo: "Ranger",
      }),
    ];

    render(
      <AlertaTable
        alertas={alertas}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={vi.fn()}
      />,
    );

    expect(screen.getByText("CC333CC")).toBeInTheDocument();
    expect(screen.getByText("Ranger")).toBeInTheDocument();
  });
});
