import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import PiezasPage from "../page";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";

function renderPage(ui: React.ReactElement) {
  return render(<FleetStatusProvider>{ui}</FleetStatusProvider>);
}

// Mock PiezaCreateEditModal so we don't need framer-motion + its dependencies
const mockOnClose = vi.fn();
let capturedModalProps: Record<string, unknown> = {};
vi.mock("@/components/piezas/PiezaCreateEditModal", () => ({
  PiezaCreateEditModal: (props: Record<string, unknown>) => {
    capturedModalProps = props;
    if (!props.open) return null;
    return (
      <div data-testid="pieza-modal">
        <span data-testid="modal-mode">{props.mode as string}</span>
        <button
          data-testid="modal-close"
          onClick={() => {
            (props.onClose as () => void)?.();
          }}
        >
          Cerrar modal
        </button>
      </div>
    );
  },
}));

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/flota/piezas",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

function buildApiResponse(
  overrides: Partial<{
    count: number;
    results: Record<string, unknown>[];
  }> = {},
) {
  const results = overrides.results ?? [
    {
      id: 1,
      codigo: "PZ-001",
      descripcion: "Filtro de Aceite",
      cantidad_disponible: 15,
      economico_id: 3,
      economico_nombre: "Juan Perez",
      created_at: "2026-05-24T12:00:00Z",
    },
  ];
  return {
    count: overrides.count ?? results.length,
    next: null,
    previous: null,
    results,
  };
}

describe("PiezasPage", () => {
  beforeEach(() => {
    capturedModalProps = {};
    mockOnClose.mockClear();

    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 1,
        rol: "DIRECTOR",
        full_name: "Carlos García",
        username: "director1",
        email: "director@test.com",
        first_name: "Carlos",
        last_name: "García",
        rol_display: "Director",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the page header", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Piezas y Repuestos"),
      ).toBeInTheDocument();
    });
  });

  it("displays piezas in the table after successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve(
          buildApiResponse({
            results: [
              {
                id: 1,
                codigo: "PZ-001",
                descripcion: "Filtro de Aceite",
                cantidad_disponible: 15,
                economico_id: 3,
                economico_nombre: "Juan Perez",
                created_at: "2026-05-24T12:00:00Z",
              },
              {
                id: 2,
                codigo: "PZ-002",
                descripcion: "Pastillas de freno",
                cantidad_disponible: 8,
                economico_id: 5,
                economico_nombre: "Maria Gomez",
                created_at: "2026-05-24T12:00:00Z",
              },
            ],
          }),
        ),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
      expect(screen.getByText("Filtro de Aceite")).toBeInTheDocument();
      expect(screen.getByText("15")).toBeInTheDocument();
      expect(screen.getByText("Juan Perez")).toBeInTheDocument();
      expect(screen.getByText("PZ-002")).toBeInTheDocument();
      expect(screen.getByText("Pastillas de freno")).toBeInTheDocument();
    });
  });

  it("shows action buttons when user role is DIRECTOR", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      const editButtons = screen.getAllByLabelText(/Editar/i);
      const deleteButtons = screen.getAllByLabelText(/Eliminar/i);
      expect(editButtons.length).toBeGreaterThan(0);
      expect(deleteButtons.length).toBeGreaterThan(0);
    });
  });

  it("hides action buttons when user role is TECNICO", async () => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 2,
        rol: "TECNICO",
        full_name: "Ana López",
        username: "tecnico1",
        email: "tecnico@test.com",
        first_name: "Ana",
        last_name: "López",
        rol_display: "Técnico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.queryByLabelText(/Editar/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Eliminar/i)).not.toBeInTheDocument();
    });
  });

  it("shows action buttons when user role is ECONOMICO", async () => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: {
        id: 3,
        rol: "ECONOMICO",
        full_name: "Economico User",
        username: "economico1",
        email: "eco@test.com",
        first_name: "Eco",
        last_name: "User",
        rol_display: "Económico",
      },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      clearError: vi.fn(),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getAllByLabelText(/Editar/i).length).toBeGreaterThan(0);
      expect(screen.getAllByLabelText(/Eliminar/i).length).toBeGreaterThan(0);
    });
  });

  it("shows loading state during fetch", () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(
      new Promise(() => {}),
    );

    renderPage(<PiezasPage />);

    expect(screen.getByTestId("loading-skeleton")).toBeInTheDocument();
  });

  it("shows error banner on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error"),
    );

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("retries fetch when retry button is clicked after error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>)
      // Shell notification fetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ results: [], unread_count: 0 }),
      })
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(buildApiResponse()),
      });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Reintentar"));

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });
  });

  it("renders codigo filter input", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText("Buscar por código..."),
      ).toBeInTheDocument();
    });
  });

  it("renders stock minimum filter input", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText("Stock mínimo"),
      ).toBeInTheDocument();
    });
  });

  // --- Delete confirmation flow ---

  it("opens ConfirmDialog when delete button is clicked", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/Eliminar PZ-001/i));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  it("shows pieza codigo in ConfirmDialog message", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/Eliminar PZ-001/i));

    await waitFor(() => {
      expect(
        screen.getByText(/eliminar la pieza "PZ-001"/i),
      ).toBeInTheDocument();
    });
  });

  it("calls delete API and shows success feedback when confirming delete", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/Eliminar PZ-001/i));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Eliminar"));

    await waitFor(() => {
      expect(screen.getByText(/eliminada/i)).toBeInTheDocument();
    });
  });

  // --- Modal (create/edit) ---

  it("opens PiezaCreateEditModal in create mode when Registrar Pieza button is clicked", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-registrar-pieza")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("btn-registrar-pieza"));

    await waitFor(() => {
      expect(screen.getByTestId("pieza-modal")).toBeInTheDocument();
    });
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("create");
  });

  it("opens PiezaCreateEditModal in edit mode when edit button is clicked on a row", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/Editar PZ-001/i));

    await waitFor(() => {
      expect(screen.getByTestId("pieza-modal")).toBeInTheDocument();
    });
    expect(screen.getByTestId("modal-mode")).toHaveTextContent("edit");
  });

  it("closes modal when modal's onClose is triggered", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByTestId("btn-registrar-pieza")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("btn-registrar-pieza"));

    await waitFor(() => {
      expect(screen.getByTestId("pieza-modal")).toBeInTheDocument();
    });

    // Click the close button inside the modal
    fireEvent.click(screen.getByTestId("modal-close"));

    await waitFor(() => {
      expect(screen.queryByTestId("pieza-modal")).not.toBeInTheDocument();
    });
  });

  it("closes ConfirmDialog when Cancelar is clicked", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(buildApiResponse()),
    });

    renderPage(<PiezasPage />);

    await waitFor(() => {
      expect(screen.getByText("PZ-001")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/Eliminar PZ-001/i));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Cancelar"));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
