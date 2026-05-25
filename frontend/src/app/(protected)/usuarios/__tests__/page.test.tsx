import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import UsuariosPage from "../page";

function renderPage() {
  return render(
    <FleetStatusProvider>
      <UsuariosPage />
    </FleetStatusProvider>,
  );
}

// Mock next/navigation
vi.mock("next/navigation", () => ({
  usePathname: () => "/usuarios",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockUsers = [
  {
    id: 1,
    username: "director1",
    email: "director@test.com",
    rol: "director",
    first_name: "Carlos",
    last_name: "García",
    full_name: "Carlos García",
    rol_display: "Director",
  },
  {
    id: 2,
    username: "operador1",
    email: "operador@test.com",
    rol: "operador",
    first_name: "Ana",
    last_name: "López",
    full_name: "Ana López",
    rol_display: "Operador",
  },
];

describe("UsuariosPage", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      tokens: { access: "test-token", refresh: "refresh-token" },
      user: { id: 1, rol: "director", full_name: "Carlos García", username: "director1", email: "director@test.com", first_name: "Carlos", last_name: "García", rol_display: "Director" },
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
      json: () => Promise.resolve(mockUsers),
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Usuarios y Roles")).toBeInTheDocument();
    });
  });

  it("renders the Nuevo Usuario button", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsers),
    });

    renderPage();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /nuevo usuario/i })
      ).toBeInTheDocument();
    });
  });

  it("displays users after successful fetch", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsers),
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Carlos García")).toBeInTheDocument();
      expect(screen.getByText("Ana López")).toBeInTheDocument();
    });
  });

  it("shows loading skeleton during fetch via data-testid", () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockReturnValue(
      new Promise(() => {})
    );

    renderPage();

    expect(screen.getByTestId("loading-skeleton")).toBeInTheDocument();
  });

  it("shows error banner on fetch failure", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Network error")
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("opens modal when clicking Nuevo Usuario button", async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockUsers),
    });

    renderPage();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /nuevo usuario/i })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /nuevo usuario/i }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  it("retries fetch when retry button is clicked after error", async () => {
    (global.fetch as ReturnType<typeof vi.fn>)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockUsers),
      });

    renderPage();

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Reintentar"));

    await waitFor(() => {
      expect(screen.getByText("Carlos García")).toBeInTheDocument();
    });
  });
});
