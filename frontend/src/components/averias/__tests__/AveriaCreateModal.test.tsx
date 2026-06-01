import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { AveriaCreateModal } from "../AveriaCreateModal";

// ── Mock de Framer Motion (M-LAYOUT-20) ─────────────────────────────
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ..._props }: Record<string, unknown>) => {
      const {
        initial: _initial,
        animate: _animate,
        exit: _exit,
        transition: _transition,
        variants: _variants,
        whileHover: _whileHover,
        whileTap: _whileTap,
        ...validProps
      } = _props;
      return <div {...validProps}>{children as React.ReactNode}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

// ── Mock de createAveria ────────────────────────────────────────────
const mockCreateAveria = vi.fn();
vi.mock("@/lib/averias/api", () => ({
  createAveria: (...args: unknown[]) => mockCreateAveria(...args),
}));

const mockOnClose = vi.fn();
const mockOnSave = vi.fn();

const defaultProps = {
  open: true,
  token: "test-token",
  onClose: mockOnClose,
  onSave: mockOnSave,
};

/**
 * Respuesta mock de lista de vehículos para el subcomponente AveriaForm.
 */
const mockVehicleResponse = {
  results: [
    { id: 1, matricula: "ABC123", modelo: "Hilux" },
  ],
};

describe("AveriaCreateModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockVehicleResponse),
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // ── Renderizado abierto/cerrado ───────────────────────────────

  it("does not render when open is false", () => {
    const { container } = render(
      <AveriaCreateModal {...defaultProps} open={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders the modal with title when open", async () => {
    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "aria-label",
        "Reportar Avería",
      );
    });

    // AveriaForm fields should be visible — wait for vehicle dropdown
    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    expect(screen.getByLabelText(/vehículo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nivel de urgencia/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/descripción/i)).toBeInTheDocument();
  });

  // ── Envío se propaga a través del formulario ──────────────────

  it("calls createAveria with form data on submit", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockCreateAveria).toHaveBeenCalledWith(
        {
          vehiculo: 1,
          nivel_urgencia: "alta",
          descripcion: undefined,
        },
        "test-token",
      );
    });
  });

  // ── Callbacks onSave / onClose ────────────────────────────────

  it("calls onSave after successful submit", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledOnce();
    });
  });

  it("calls onClose after successful submit", async () => {
    mockCreateAveria.mockResolvedValueOnce({ id: 1 });

    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalledOnce();
    });
  });

  // ── Visualización de errores del servidor (M-LAYOUT-19) ───────

  it("displays server error with data-testid='modal-error' when API fails", async () => {
    mockCreateAveria.mockRejectedValueOnce(new Error("Error del servidor"));

    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByTestId("modal-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("modal-error")).toHaveTextContent(
      "Error del servidor",
    );
  });

  // ── Carga deshabilita cerrar (M-LAYOUT-18) ────────────────────

  it("disables close button while submitting", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockCreateAveria.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<AveriaCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("ABC123 — Hilux")).toBeInTheDocument();
    });

    const vehiculoSelect = screen.getByLabelText(/vehículo/i);
    fireEvent.change(vehiculoSelect, { target: { value: "1" } });

    const urgenciaSelect = screen.getByLabelText(/nivel de urgencia/i);
    fireEvent.change(urgenciaSelect, { target: { value: "alta" } });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      const closeBtn = screen.getByRole("button", { name: "Cerrar" });
      expect(closeBtn).toBeDisabled();
    });

    resolvePromise({ id: 1 });
  });
});
