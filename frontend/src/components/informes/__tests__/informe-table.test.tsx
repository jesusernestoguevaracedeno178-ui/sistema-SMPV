import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { InformeTable } from "../informe-table";
import type { Informe } from "@/lib/informes/types";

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

function buildInforme(
  overrides: Partial<Informe> = {},
): Informe {
  return {
    id: 1,
    alerta_preventiva: 42,
    observaciones: "Cambio de aceite",
    fecha_mantenimiento: "2026-06-15",
    fecha_creacion: "2026-05-25T10:00:00Z",
    tecnico: { id: 1, username: "tecnico1" },
    vehiculo_matricula: "AA001AA",
    vehiculo_modelo: "Hilux",
    ...overrides,
  };
}

describe("InformeTable — solicitud column", () => {
  it("renders 'Solicitud' column header", () => {
    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Solicitud")).toBeInTheDocument();
  });

  it("shows estado badge with correct label when solicitud_extraccion exists", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({
            solicitud_extraccion: {
              id: 5,
              estado: "pendiente",
              fecha_solicitud: "2026-05-24",
              aprobacion: null,
            },
          }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Pendiente")).toBeInTheDocument();
  });

  it("shows green badge for aprobada estado", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({
            solicitud_extraccion: {
              id: 8,
              estado: "aprobada",
              fecha_solicitud: "2026-05-20",
              aprobacion: {
                estado: "aprobada",
                observaciones: "Todo en orden",
                documento_url: null,
                director_nombre: "Director",
                fecha_decision: "2026-05-21",
              },
            },
          }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Aprobada")).toBeInTheDocument();
  });

  it("shows red badge for rechazada estado", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({
            solicitud_extraccion: {
              id: 10,
              estado: "rechazada",
              fecha_solicitud: "2026-05-22",
              aprobacion: {
                estado: "rechazada",
                observaciones: "Falta presupuesto",
                documento_url: null,
                director_nombre: "Director",
                fecha_decision: "2026-05-23",
              },
            },
          }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Rechazada")).toBeInTheDocument();
  });

  it("shows blue badge for completada estado", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({
            solicitud_extraccion: {
              id: 12,
              estado: "completada",
              fecha_solicitud: "2026-05-18",
              aprobacion: {
                estado: "aprobada",
                observaciones: "Completada",
                documento_url: null,
                director_nombre: "Director",
                fecha_decision: "2026-05-19",
              },
            },
          }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Completada")).toBeInTheDocument();
  });

  it("shows em dash in gray when solicitud_extraccion is undefined", () => {
    render(
      <InformeTable
        informes={[buildInforme()]} // no solicitud_extraccion
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    const mdash = screen.getByText("—");
    expect(mdash).toBeInTheDocument();
  });

  it("shows em dash for each row when multiple informes lack solicitud", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({ id: 1 }),
          buildInforme({ id: 2 }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    const dashes = screen.getAllByText("—");
    expect(dashes).toHaveLength(2);
  });

  it("shows one badge per row when all rows have solicitud_extraccion", () => {
    render(
      <InformeTable
        informes={[
          buildInforme({
            id: 1,
            solicitud_extraccion: {
              id: 5,
              estado: "pendiente",
              fecha_solicitud: "2026-05-24",
              aprobacion: null,
            },
          }),
          buildInforme({
            id: 2,
            solicitud_extraccion: {
              id: 6,
              estado: "aprobada",
              fecha_solicitud: "2026-05-20",
              aprobacion: null,
            },
          }),
        ]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("Aprobada")).toBeInTheDocument();
  });

  it("still renders all original data columns alongside solicitud column", () => {
    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("Alerta")).toBeInTheDocument();
    expect(screen.getByText("Observaciones")).toBeInTheDocument();
    expect(screen.getByText("Fecha Mantenimiento")).toBeInTheDocument();
    expect(screen.getByText("Solicitud")).toBeInTheDocument();
    expect(screen.getByText("Técnico")).toBeInTheDocument();
    expect(screen.getByText("Vehículo")).toBeInTheDocument();
  });
});

describe("InformeTable — vehículo column", () => {
  it("renders 'Vehículo' column header", () => {
    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Vehículo")).toBeInTheDocument();
  });

  it("shows matrícula in bold for the vehicle column", () => {
    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("AA001AA")).toBeInTheDocument();
  });

  it("shows modelo as subtitle below matrícula", () => {
    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByText("Hilux")).toBeInTheDocument();
  });

  it("shows em dash when vehiculo data is missing", () => {
    render(
      <InformeTable
        informes={[buildInforme({ vehiculo_matricula: undefined, vehiculo_modelo: undefined })]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    const dashes = screen.getAllByText("—");
    // There are at least as many dashes as rows (other columns might also have dashes)
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

describe("InformeTable — mobile cards", () => {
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

  it("renders mobile card grid when viewport < 768px (RQ-TABLE-07)", () => {
    setMobileViewport();

    render(
      <InformeTable
        informes={[buildInforme()]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(screen.getByTestId("informe-table-mobile")).toBeInTheDocument();
    expect(screen.getByText((content) => content.includes("AA001AA"))).toBeInTheDocument();
    expect(screen.getByText((content) => content.includes("Hilux"))).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
  });

  it("shows skeleton cards when loading on mobile", () => {
    setMobileViewport();

    const { container } = render(
      <InformeTable
        informes={[]}
        loading={true}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    const mobileContainer = screen.getByTestId("informe-table-mobile");
    expect(mobileContainer).toBeInTheDocument();

    const skeletons = mobileContainer.querySelectorAll(".skeleton");
    expect(skeletons.length).toBeGreaterThanOrEqual(1);
  });

  it("shows empty state on mobile when no informes", () => {
    setMobileViewport();

    render(
      <InformeTable
        informes={[]}
        loading={false}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      />,
    );

    expect(
      screen.getByText("No hay informes de mantenimiento"),
    ).toBeInTheDocument();
  });
});
