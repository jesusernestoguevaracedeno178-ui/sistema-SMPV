import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VehiculoCreateModal } from "../VehiculoCreateModal";

// ── Framer Motion Mock (M-LAYOUT-20) ─────────────────────────────────
// Follows existing project pattern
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
      return <div {...validProps}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

// ── Mock API ────────────────────────────────────────────────────────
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
    // Mock fetch for operadores list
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

  // ── Open / Closed renders ─────────────────────────────────────

  it("does not render when open is false", () => {
    const { container } = render(
      <VehiculoCreateModal {...defaultProps} open={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders the modal with title and form fields when open", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    // ModalLayout renders accessible title via aria-label on dialog
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toHaveAttribute(
        "aria-label",
        "Registrar Nuevo Vehículo",
      );
    });

    // Form fields should be visible (labels from Input component)
    expect(screen.getByLabelText("Matrícula")).toBeInTheDocument();
    expect(screen.getByLabelText("Marca")).toBeInTheDocument();
    expect(screen.getByLabelText("Modelo")).toBeInTheDocument();
    expect(screen.getByLabelText("Año")).toBeInTheDocument();
    expect(screen.getByLabelText("Tipo")).toBeInTheDocument();
    expect(screen.getByLabelText("Número de Motor")).toBeInTheDocument();
    expect(screen.getByLabelText("Número de Chasis")).toBeInTheDocument();
    expect(screen.getByLabelText("Operador Asignado")).toBeInTheDocument();
  });

  // ── Operadores fetch ──────────────────────────────────────────

  it("fetches operadores list on mount", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
      expect(screen.getByText("mgomez (María Gómez)")).toBeInTheDocument();
    });
  });

  // ── Submit calls API ──────────────────────────────────────────

  it("calls createVehiculo with form data on submit", async () => {
    mockCreateVehiculo.mockResolvedValueOnce({ id: 1 });

    render(<VehiculoCreateModal {...defaultProps} />);

    // Wait for operadores to load
    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    // Fill in form fields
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

    // Submit the form directly (using getByRole might not find form role)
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

  // ── onSave / onClose callbacks ─────────────────────────────────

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

  // ── Error display (M-LAYOUT-19) ───────────────────────────────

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

  // ── Loading / submit guard (M-LAYOUT-18) ──────────────────────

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

    // Close button should be disabled while submitting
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

  // ── Validation ───────────────────────────────────────────────

  it("requires matricula field (form has required attribute)", async () => {
    render(<VehiculoCreateModal {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText("jperez (Juan Pérez)")).toBeInTheDocument();
    });

    const matriculaInput = screen.getByLabelText("Matrícula");
    expect(matriculaInput).toBeRequired();
  });
});
