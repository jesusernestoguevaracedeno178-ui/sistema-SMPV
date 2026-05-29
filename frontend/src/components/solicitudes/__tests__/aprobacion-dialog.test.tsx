import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AprobacionDialog } from "../aprobacion-dialog";
import type { SolicitudExtraccion } from "@/lib/solicitudes/types";

const mockSolicitud = (
  overrides: Partial<SolicitudExtraccion> = {},
): SolicitudExtraccion => ({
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

describe("AprobacionDialog", () => {
  const defaultProps = {
    solicitud: mockSolicitud(),
    loading: false,
    onApprove: vi.fn(),
    onReject: vi.fn(),
    onClose: vi.fn(),
  };

  it("renders nothing when solicitud is null", () => {
    const { container } = render(
      <AprobacionDialog
        solicitud={null}
        loading={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders dialog with solicitud details", () => {
    render(<AprobacionDialog {...defaultProps} />);

    expect(screen.getByText("Solicitud #1")).toBeInTheDocument();
    expect(screen.getByText("AA001AA")).toBeInTheDocument();
    expect(screen.getByText("Carlos López")).toBeInTheDocument();
    expect(screen.getByText("3 piezas")).toBeInTheDocument();
  });

  it("shows both Aprobar and Rechazar buttons", () => {
    render(<AprobacionDialog {...defaultProps} />);

    expect(
      screen.getByRole("button", { name: /aprobar/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /rechazar/i }),
    ).toBeInTheDocument();
  });

  it("enables Aprobar button when loading is false", () => {
    render(<AprobacionDialog {...defaultProps} loading={false} />);

    expect(
      screen.getByRole("button", { name: /aprobar/i }),
    ).not.toBeDisabled();
  });

  it("disables buttons when loading is true", () => {
    render(<AprobacionDialog {...defaultProps} loading={true} />);

    expect(
      screen.getByRole("button", { name: /aprobar/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /rechazar/i }),
    ).toBeDisabled();
  });

  it("calls onApprove with observaciones when Aprobar is clicked", () => {
    const onApprove = vi.fn();
    render(
      <AprobacionDialog {...defaultProps} onApprove={onApprove} />,
    );

    const textarea = screen.getByPlaceholderText(
      /observaciones.*opcional/i,
    );
    fireEvent.change(textarea, { target: { value: "Proceda con la extracción" } });

    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));
    expect(onApprove).toHaveBeenCalledWith("Proceda con la extracción", undefined);
  });

  it("calls onApprove without observaciones when textarea is empty", () => {
    const onApprove = vi.fn();
    render(
      <AprobacionDialog {...defaultProps} onApprove={onApprove} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));
    expect(onApprove).toHaveBeenCalledWith("", undefined);
  });

  it("calls onReject with observaciones when Rechazar is clicked", () => {
    const onReject = vi.fn();
    render(
      <AprobacionDialog {...defaultProps} onReject={onReject} />,
    );

    const textarea = screen.getByPlaceholderText(
      /observaciones.*requeridas/i,
    );
    fireEvent.change(textarea, { target: { value: "Falta presupuesto" } });

    fireEvent.click(screen.getByRole("button", { name: /rechazar/i }));
    expect(onReject).toHaveBeenCalledWith("Falta presupuesto");
  });

  it("shows validation error on Rechazar when observaciones is empty", () => {
    render(<AprobacionDialog {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /rechazar/i }));

    expect(
      screen.getByText("Las observaciones son requeridas"),
    ).toBeInTheDocument();
  });

  it("calls onClose when close button is clicked", () => {
    const onClose = vi.fn();
    render(
      <AprobacionDialog {...defaultProps} onClose={onClose} />,
    );

    const closeBtn = screen.getByLabelText("Cerrar");
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("calls onClose when backdrop is clicked", () => {
    const onClose = vi.fn();
    const { container } = render(
      <AprobacionDialog {...defaultProps} onClose={onClose} />,
    );

    const backdrop = container.querySelector('[class*="fixed inset-0"]');
    if (backdrop) {
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalledOnce();
    }
  });

  it("does not show validation error for Rechazar after observaciones are provided", () => {
    render(<AprobacionDialog {...defaultProps} />);

    // Click rechazar without observaciones — should show error
    fireEvent.click(screen.getByRole("button", { name: /rechazar/i }));
    expect(
      screen.getByText("Las observaciones son requeridas"),
    ).toBeInTheDocument();

    // Now write observaciones
    const textarea = screen.getByPlaceholderText(
      /observaciones.*requeridas/i,
    );
    fireEvent.change(textarea, { target: { value: "Falta documentación" } });

    // Error should be gone
    expect(
      screen.queryByText("Las observaciones son requeridas"),
    ).not.toBeInTheDocument();
  });

  it("renders solicitación info details correctly", () => {
    const solicitud = mockSolicitud({
      id: 42,
      vehiculo_dominio: "ZZ999ZZ",
      tecnico_nombre: "Pedro Gómez",
      piezas_count: 7,
    });

    render(
      <AprobacionDialog
        {...defaultProps}
        solicitud={solicitud}
      />,
    );

    expect(screen.getByText("Solicitud #42")).toBeInTheDocument();
    expect(screen.getByText("ZZ999ZZ")).toBeInTheDocument();
    expect(screen.getByText("Pedro Gómez")).toBeInTheDocument();
    expect(screen.getByText("7 piezas")).toBeInTheDocument();
  });

  describe("Piezas table", () => {
    it("renders table with piezas when solicitud has piezas", () => {
      const solicitudConPiezas = mockSolicitud({
        piezas: [
          { codigo: "PZ-001", descripcion: "Filtro de aceite", cantidad_solicitada: 3 },
          { codigo: "PZ-002", descripcion: "Pastillas de freno", cantidad_solicitada: 1 },
        ],
      });

      render(
        <AprobacionDialog
          {...defaultProps}
          solicitud={solicitudConPiezas}
        />,
      );

      // Column headers
      expect(screen.getByText("Código")).toBeInTheDocument();
      expect(screen.getByText("Descripción")).toBeInTheDocument();
      expect(screen.getByText("Cantidad")).toBeInTheDocument();

      // Data rows
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
      expect(screen.getByText("Filtro de aceite")).toBeInTheDocument();
      expect(screen.getByText("3")).toBeInTheDocument();
      expect(screen.getByText("PZ-002")).toBeInTheDocument();
      expect(screen.getByText("Pastillas de freno")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
    });

    it("does not render piezas table when solicitud has no piezas", () => {
      const solicitudSinPiezas = mockSolicitud({ piezas: undefined });

      render(
        <AprobacionDialog
          {...defaultProps}
          solicitud={solicitudSinPiezas}
        />,
      );

      expect(screen.queryByText("Código")).not.toBeInTheDocument();
      expect(screen.queryByText("Cantidad")).not.toBeInTheDocument();
    });
  });
});
