import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { UserCreateModal } from "../UserCreateModal";

vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({ tokens: { access: "test-token" } }),
}));

const mockOnClose = vi.fn();
const mockOnSuccess = vi.fn();

const defaultProps = {
  open: true,
  onClose: mockOnClose,
  onSuccess: mockOnSuccess,
};

describe("UserCreateModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when open is false", () => {
    const { container } = render(
      <UserCreateModal {...defaultProps} open={false} />
    );

    expect(container.innerHTML).toBe("");
  });

  it("renders the modal with form fields when open", () => {
    render(<UserCreateModal {...defaultProps} />);

    expect(screen.getByText("Nuevo Usuario")).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre de usuario/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/rol/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
  });

  it("renders all role options in the selector", () => {
    render(<UserCreateModal {...defaultProps} />);

    expect(screen.getByText("Operador")).toBeInTheDocument();
    expect(screen.getByText("Técnico")).toBeInTheDocument();
    expect(screen.getByText("Director")).toBeInTheDocument();
    expect(screen.getByText("Económico")).toBeInTheDocument();
  });

  it("renders Crear and Cancelar buttons", () => {
    render(<UserCreateModal {...defaultProps} />);

    expect(screen.getByRole("button", { name: /crear/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancelar/i })).toBeInTheDocument();
  });

  it("calls onClose when Cancelar is clicked", () => {
    render(<UserCreateModal {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
    expect(mockOnClose).toHaveBeenCalledOnce();
  });

  it("shows validation error when submitting with empty username", async () => {
    render(<UserCreateModal {...defaultProps} />);

    // Leave username empty and submit
    const submitButton = screen.getByTestId("submit-create");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByTestId("modal-error")).toBeInTheDocument();
      expect(screen.getByText("El nombre de usuario es requerido")).toBeInTheDocument();
    });
  });

  it("shows validation error when submitting with empty email", async () => {
    render(<UserCreateModal {...defaultProps} />);

    fireEvent.change(screen.getByTestId("input-username"), { target: { value: "testuser" } });

    const submitButton = screen.getByTestId("submit-create");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("El email es requerido")).toBeInTheDocument();
    });
  });

  it("shows validation error when submitting with empty password", async () => {
    render(<UserCreateModal {...defaultProps} />);

    fireEvent.change(screen.getByTestId("input-username"), { target: { value: "testuser" } });
    fireEvent.change(screen.getByTestId("input-email"), { target: { value: "test@test.com" } });

    const submitButton = screen.getByTestId("submit-create");
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText("La contraseña es requerida")).toBeInTheDocument();
    });
  });

  it("has data-testid on form inputs", () => {
    render(<UserCreateModal {...defaultProps} />);

    expect(screen.getByTestId("input-username")).toBeInTheDocument();
    expect(screen.getByTestId("input-email")).toBeInTheDocument();
    expect(screen.getByTestId("select-rol")).toBeInTheDocument();
    expect(screen.getByTestId("input-password")).toBeInTheDocument();
  });
});
