import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { PiezaCreateEditModal } from "../PiezaCreateEditModal";

// ── Mock de Framer Motion ──────────────────────────────────────────
// Sigue el patrón existente del proyecto (tests de vehiculo-edit-modal / modal-layout)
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
const mockCreatePieza = vi.fn();
const mockUpdatePieza = vi.fn();
vi.mock("@/lib/piezas/api", () => ({
  createPieza: (...args: unknown[]) => mockCreatePieza(...args),
  updatePieza: (...args: unknown[]) => mockUpdatePieza(...args),
}));

const mockOnClose = vi.fn();
const mockOnSave = vi.fn();

const createProps = {
  open: true,
  mode: "create" as const,
  token: "test-token",
  onClose: mockOnClose,
  onSave: mockOnSave,
};

const editProps = {
  open: true,
  mode: "edit" as const,
  token: "test-token",
  piezaId: 1,
  initialData: {
    codigo: "PZ-001",
    descripcion: "Filtro de aceite",
    cantidad_disponible: 15,
    economico: 1,
  },
  onClose: mockOnClose,
  onSave: mockOnSave,
};

describe("PiezaCreateEditModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // EconomicoSelect fetches operadores on mount
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve([
            { id: 1, username: "eco1", first_name: "Juan", last_name: "Pérez" },
          ]),
      }),
    );
  });

  // ── Renderizado abierto/cerrado ───────────────────────────────

  it("does not render when open is false", () => {
    const { container } = render(
      <PiezaCreateEditModal {...createProps} open={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders PiezaForm inside ModalLayout when open in create mode", async () => {
    render(<PiezaCreateEditModal {...createProps} />);

    // ModalLayout renders accessible title via aria-label on dialog
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-label",
      "Registrar Nueva Pieza",
    );
    // PiezaForm fields render (depends on EconomicoSelect fetch)
    await waitFor(() => {
      expect(screen.getByText("Código *")).toBeInTheDocument();
    });
  });

  it("renders PiezaForm with pre-filled data in edit mode", async () => {
    render(<PiezaCreateEditModal {...editProps} />);

    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-label",
      "Editar Pieza",
    );
    await waitFor(() => {
      const codigoInput = screen.getByLabelText(/Código/i) as HTMLInputElement;
      expect(codigoInput.value).toBe("PZ-001");
    });
  });

  // ── Enviar llama a API ───────────────────────────────────────

  it("calls createPieza and onSave on successful create submit", async () => {
    mockCreatePieza.mockResolvedValueOnce({ id: 1 });

    render(<PiezaCreateEditModal {...createProps} />);

    // Wait for EconomicoSelect to load
    await waitFor(() => {
      expect(
        screen.getByText("Seleccione un económico"),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Código/i), {
      target: { value: "PZ-001" },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad/i), {
      target: { value: "15" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "1" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    );

    await waitFor(() => {
      expect(mockCreatePieza).toHaveBeenCalledWith(
        {
          codigo: "PZ-001",
          descripcion: undefined,
          cantidad_disponible: 15,
          economico: 1,
        },
        "test-token",
      );
    });
    expect(mockOnSave).toHaveBeenCalledOnce();
  });

  it("calls updatePieza and onSave on successful edit submit", async () => {
    mockUpdatePieza.mockResolvedValueOnce({ id: 1 });

    render(<PiezaCreateEditModal {...editProps} />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Guardar Cambios/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Guardar Cambios/i }),
    );

    await waitFor(() => {
      expect(mockUpdatePieza).toHaveBeenCalledOnce();
    });
    expect(mockOnSave).toHaveBeenCalledOnce();
  });

  // ── Visualización de errores ─────────────────────────────────

  it("shows server error with data-testid='modal-error' when API fails", async () => {
    mockCreatePieza.mockRejectedValueOnce(new Error("Error del servidor"));

    render(<PiezaCreateEditModal {...createProps} />);

    await waitFor(() => {
      expect(
        screen.getByText("Seleccione un económico"),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Código/i), {
      target: { value: "PZ-001" },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad/i), {
      target: { value: "15" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "1" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("modal-error")).toBeInTheDocument();
    });
    expect(screen.getByTestId("modal-error")).toHaveTextContent(
      "Error del servidor",
    );
  });

  // ── Carga / guardia de envío ─────────────────────────────────

  it("disables close button while submitting", async () => {
    let resolvePromise!: (v: unknown) => void;
    mockCreatePieza.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    render(<PiezaCreateEditModal {...createProps} />);

    await waitFor(() => {
      expect(
        screen.getByText("Seleccione un económico"),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Código/i), {
      target: { value: "PZ-001" },
    });
    fireEvent.change(screen.getByLabelText(/Cantidad/i), {
      target: { value: "15" },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "1" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar Pieza/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Registrando/i }),
      ).toBeInTheDocument();
    });

    // Close button should be disabled while submitting
    const closeBtn = screen.getByRole("button", { name: "Cerrar" });
    expect(closeBtn).toBeDisabled();

    resolvePromise({ id: 1 });
  });

  // ── Modo crear vs editar ─────────────────────────────────────

  it("shows create title for create mode", () => {
    render(<PiezaCreateEditModal {...createProps} />);
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-label",
      "Registrar Nueva Pieza",
    );
  });

  it("shows edit title for edit mode", () => {
    render(<PiezaCreateEditModal {...editProps} />);
    expect(screen.getByRole("dialog")).toHaveAttribute(
      "aria-label",
      "Editar Pieza",
    );
  });
});
