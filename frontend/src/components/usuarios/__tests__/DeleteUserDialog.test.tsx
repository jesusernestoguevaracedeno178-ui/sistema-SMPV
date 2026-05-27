import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DeleteUserDialog } from "../DeleteUserDialog";

vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({ tokens: { access: "test-token" } }),
}));

const mockUsers = [
  { id: 2, username: "tec2", display_name: "Técnico Dos" },
  { id: 3, username: "tec3", display_name: "Técnico Tres" },
];

const mockCounts = { vehiculos: 2, informes: 1, piezas: 0, aprobaciones: 1 };

const mockTargetUser = {
  id: 1,
  username: "tec1",
  email: "tec1@test.com",
  rol: "tecnico" as const,
  first_name: "Técnico",
  last_name: "Uno",
  full_name: "Técnico Uno",
  display_name: "Técnico Uno",
  rol_display: "Técnico",
};

const mockOnConfirm = vi.fn();
const mockOnCancel = vi.fn();

const defaultProps = {
  open: true,
  user: mockTargetUser,
  onConfirm: mockOnConfirm,
  onCancel: mockOnCancel,
};

describe("DeleteUserDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn();
  });

  it("does not render when open is false", () => {
    const { container } = render(
      <DeleteUserDialog {...defaultProps} open={false} />
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders dialog title and user name", () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });
    render(<DeleteUserDialog {...defaultProps} />);
    expect(screen.getByText(/eliminar usuario/i)).toBeInTheDocument();
    expect(screen.getByText(/técnico uno/i)).toBeInTheDocument();
  });

  it("fetches same-role users on open", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsers),
    });

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining("users-by-role/tecnico"),
        expect.any(Object),
      );
    });
  });

  it("fetches assigned counts on open", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockCounts),
    });

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining("assigned-counts"),
        expect.any(Object),
      );
    });
  });

  it("renders replacement user dropdown", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsers),
    });

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole("combobox")).toBeInTheDocument();
    });
  });

  it("renders action buttons", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /transferir/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /cancelar/i })).toBeInTheDocument();
    });
  });

  it("calls onConfirm with selected replacement id", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockUsers) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockCounts) });
    globalThis.fetch = fetchMock;

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByRole("combobox")).toBeInTheDocument();
    });

    // Select first replacement user
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /transferir/i }));

    await waitFor(() => {
      expect(mockOnConfirm).toHaveBeenCalledWith(2);
    });
  });

  it("calls onCancel when cancel is clicked", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });

    render(<DeleteUserDialog {...defaultProps} />);

    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
      expect(mockOnCancel).toHaveBeenCalledOnce();
    });
  });
});
