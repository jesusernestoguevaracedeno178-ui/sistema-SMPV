import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FleetStatusProvider } from "@/lib/dashboard/fleet-status-context";
import ConfiguracionPage from "../page";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/flota/configuracion",
  useRouter: () => ({ push: mockPush }),
}));

// Mock useAuth
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    tokens: { access: "test-token", refresh: "test-refresh" },
    user: {
      id: 1,
      username: "jperez",
      email: "jperez@muni.gob.ar",
      rol: "operador",
      first_name: "Juan",
      last_name: "Pérez",
      full_name: "Juan Pérez",
      rol_display: "Operador",
    },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    logout: vi.fn(),
    clearError: vi.fn(),
  }),
}));

// Mock theme context for AppearanceTab
vi.mock("@/lib/config/theme-context", () => ({
  useTheme: () => ({
    theme: "dark",
    fontSize: "normal",
    setTheme: vi.fn(),
    setFontSize: vi.fn(),
  }),
}));

// Mock fetching — never resolve to stay in loading or render profile quickly
vi.mock("@/lib/config/api", () => ({
  fetchMe: () =>
    Promise.resolve({
      id: 1,
      username: "jperez",
      email: "jperez@muni.gob.ar",
      rol: "operador",
      first_name: "Juan",
      last_name: "Pérez",
      full_name: "Juan Pérez",
      rol_display: "Operador",
    }),
  changePassword: vi.fn(),
}));

function renderPage() {
  return render(
    <FleetStatusProvider>
      <ConfiguracionPage />
    </FleetStatusProvider>,
  );
}

describe("ConfiguracionPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the MUNI FLOTA branding via Sidebar", () => {
    renderPage();
    expect(screen.getByText("MUNI FLOTA")).toBeInTheDocument();
  });

  it("renders the page title and description", () => {
    renderPage();
    // Find the h1 specifically (sidebar also has "Configuración" as nav text)
    const h1 = screen.getByRole("heading", { level: 1, name: "Configuración" });
    expect(h1).toBeInTheDocument();
    expect(
      screen.getByText(/Administra tu perfil y preferencias del sistema/i),
    ).toBeInTheDocument();
  });

  it("renders all three tab buttons", () => {
    renderPage();
    expect(screen.getByText("Perfil")).toBeInTheDocument();
    expect(screen.getByText("Apariencia")).toBeInTheDocument();
    expect(screen.getByText("Límites de vehículos")).toBeInTheDocument();
  });

  it("defaults to Profile tab active", () => {
    renderPage();
    const perfilTab = screen.getByText("Perfil");
    expect(perfilTab.className).toContain("text-accent-cyan");
  });

  it("renders profile info in the default Profile tab", async () => {
    renderPage();

    expect(await screen.findByText("jperez")).toBeInTheDocument();
    expect(screen.getByText("jperez@muni.gob.ar")).toBeInTheDocument();
    expect(screen.getByText("Operador")).toBeInTheDocument();
  });

  it("switches to Vehicle Limits tab showing placeholder", async () => {
    renderPage();

    await screen.findByText("jperez");

    await userEvent.click(screen.getByText("Límites de vehículos"));

    expect(
      screen.getByText(
        /Los límites de vehículos estarán disponibles próximamente/i,
      ),
    ).toBeInTheDocument();
  });

  it("switches back to Profile tab from Vehicle Limits", async () => {
    renderPage();

    // Switch to vehicle limits
    await userEvent.click(screen.getByText("Límites de vehículos"));
    expect(
      screen.getByText(
        /Los límites de vehículos estarán disponibles próximamente/i,
      ),
    ).toBeInTheDocument();

    // Switch back to profile
    await userEvent.click(screen.getByText("Perfil"));

    expect(await screen.findByText("jperez")).toBeInTheDocument();
  });

  it("renders sidebar navigation items including current page", () => {
    renderPage();

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    const configuraciónElements = screen.getAllByText("Configuración");
    expect(configuraciónElements.length).toBeGreaterThanOrEqual(1);
  });

  // ─── Apariencia Tab ──────────────────────────────────────────────────

  it("renders Apariencia tab button", () => {
    renderPage();
    expect(screen.getByText("Apariencia")).toBeInTheDocument();
  });

  it("switches to Apariencia tab showing theme and font-size controls", async () => {
    renderPage();

    await screen.findByText("jperez");

    await userEvent.click(screen.getByText("Apariencia"));

    // Theme controls
    expect(
      screen.getByRole("button", { name: /oscuro/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /claro/i }),
    ).toBeInTheDocument();

    // Font-size controls
    expect(screen.getByText("Pequeño")).toBeInTheDocument();
    expect(screen.getByText("Normal")).toBeInTheDocument();
    expect(screen.getByText("Grande")).toBeInTheDocument();

    // Section headings
    expect(screen.getByText("Tema")).toBeInTheDocument();
    expect(screen.getByText("Tamaño de fuente")).toBeInTheDocument();
  });

  it("switches back to Profile tab from Apariencia", async () => {
    renderPage();

    await screen.findByText("jperez");

    // Switch to Apariencia
    await userEvent.click(screen.getByText("Apariencia"));
    expect(
      screen.getByRole("button", { name: /oscuro/i }),
    ).toBeInTheDocument();

    // Switch back to profile
    await userEvent.click(screen.getByText("Perfil"));

    expect(await screen.findByText("jperez")).toBeInTheDocument();
    expect(screen.queryByText("Tema")).not.toBeInTheDocument();
  });
});
