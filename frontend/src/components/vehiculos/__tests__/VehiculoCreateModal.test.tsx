import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehiculoCreateModal } from "../VehiculoCreateModal";

// ── Mock de Framer Motion (M-LAYOUT-20) ─────────────────────────────
// Sigue el patrón existente del proyecto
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

// ── Mock de API ─────────────────────────────────────────────────────
const mockCreateVehiculo = vi.fn();
vi.mock("@/lib/vehiculos/api", () => ({
  createVehiculo: (...args: unknown[]) => mockCreateVehiculo(...args),
}));

const mockOnClose = vi.fn();
const mockOnSave = vi.fn();

const defaultProps = {
  open: true,
  token: "test-token",
  onClose: mockOnClose,
  onSave: mockOnSave,
};

describe("VehiculoCreateModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock de fetch para la lista de operadores
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve([
            { id: 1, username: "jperez", first_name: "Juan", last_name: "Pérez", rol: "operador" },
            { id: 2, username: "mgomez", first_name: "María", last_name: "Gómez", rol: "operador" },
          ]),
      }),
    );
  });

  // ── Renderizado abierto/cerrado ───────────────────────────────

  it("does not render when open is false", () => {
    const { container } = render(
      <VehiculoCreateModal {...defaultProps} open={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders the modal with title and form fields when open", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    // ModalLayout renderiza el título accesible vía aria-label en el diálogo
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "aria-label",
        "Registrar Nuevo Vehículo",
      );
    });

    // Los campos del formulario deben ser visibles (labels del componente Input)
    expect(screen.getByLabelText("Matrícula")).toBeInTheDocument();
    expect(screen.getByLabelText("Marca")).toBeInTheDocument();
    expect(screen.getByLabelText("Modelo")).toBeInTheDocument();
    expect(screen.getByLabelText("Año")).toBeInTheDocument();
    expect(screen.getByLabelText("Tipo")).toBeInTheDocument();
    expect(screen.getByLabelText("Número de Motor")).toBeInTheDocument();
    expect(screen.getByLabelText("Número de Chasis")).toBeInTheDocument();
    expect(screen.getByLabelText("Operador Asignado")).toBeInTheDocument();
  });

  // ── Fetch de operadores ───────────────────────────────────────

  it("fetches operadores list on mount", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
      expect(screen.getByText("mgomez (María Gómez)")).toBeInTheDocument();
    });
  });

  // ── Enviar llama a API ───────────────────────────────────────

  it("calls createVehiculo with form data on submit", async () => {
    mockCreateVehiculo.mockResolvedValueOnce({ id: 1 });

    render(<VehiculoCreateModal {...defaultProps} />);

    // Esperar a que carguen los operadores
    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    // Completar campos del formulario
    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });
    fireEvent.change(screen.getByLabelText(/Modelo/i), {
      target: { value: "Hilux" },
    });
    fireEvent.change(screen.getByLabelText(/Número de Motor/i), {
      target: { value: "MOTOR-001" },
    });
    fireEvent.change(screen.getByLabelText(/Número de Chasis/i), {
      target: { value: "CHASIS-001" },
    });

    // Enviar el formulario directamente (getByRole podría no encontrar el form)
    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockCreateVehiculo).toHaveBeenCalledWith(
        expect.objectContaining({
          matricula: "ABC123",
          brand: "Toyota",
          modelo: "Hilux",
          numero_motor: "MOTOR-001",
          numero_chasis: "CHASIS-001",
        }),
        "test-token",
      );
    });
  });

  // ── Callbacks onSave / onClose ────────────────────────────────

  it("calls onSave and onClose after successful submit", async () => {
    mockCreateVehiculo.mockResolvedValueOnce({ id: 1 });

    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });
    fireEvent.change(screen.getByLabelText(/Modelo/i), {
      target: { value: "Hilux" },
    });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledOnce();
    });
    expect(mockOnClose).toHaveBeenCalledOnce();
  });

  // ── Visualización de errores (M-LAYOUT-19) ────────────────────

  it("displays server error with data-testid='modal-error' when API fails", async () => {
    mockCreateVehiculo.mockRejectedValueOnce(new Error("Error del servidor"));

    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });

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

  it("displays generic error on non-Error rejection", async () => {
    mockCreateVehiculo.mockRejectedValueOnce("string error");

    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByTestId("modal-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("modal-error")).toHaveTextContent(
      "Error al crear vehículo",
    );
  });

  // ── Carga / guardia de envío (M-LAYOUT-18) ────────────────────

  it("disables close button while submitting", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockCreateVehiculo.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    // Botón de cerrar debe estar deshabilitado mientras se envía
    await waitFor(() => {
      const closeBtn = screen.getByRole("button", { name: "Cerrar" });
      expect(closeBtn).toBeDisabled();
    });

    resolvePromise({ id: 1 });
  });

  it("shows loading state on submit button during submission", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockCreateVehiculo.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Matrícula/i), {
      target: { value: "ABC123" },
    });
    fireEvent.change(screen.getByLabelText(/Marca/i), {
      target: { value: "Toyota" },
    });

    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Registrando/i }),
      ).toBeInTheDocument();
    });

    resolvePromise({ id: 1 });
  });

  // ── Validación ────────────────────────────────────────────────

  it("requires matricula field (form has required attribute)", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    const matriculaInput = screen.getByLabelText("Matrícula");
    expect(matriculaInput).toBeRequired();
  });
});
