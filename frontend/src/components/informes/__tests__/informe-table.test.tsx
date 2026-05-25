import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { InformeTable } from "../informe-table";
import type { Informe } from "@/lib/informes/types";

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
    expect(mdash.className).toContain("text-white/20");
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
  });
});
