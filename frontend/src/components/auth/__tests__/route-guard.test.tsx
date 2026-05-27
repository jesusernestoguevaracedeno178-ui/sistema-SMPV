import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import RouteGuard, { NAV_ACCESS_CONFIG, ROLE_RESTRICTED_ROUTES } from "../route-guard";

// Mock next/navigation
const mockReplace = vi.fn();
const mockPathname = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => mockPathname(),
}));

// Mock useAuth context
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

function renderRouteGuard() {
  return render(
    <RouteGuard>
      <p>Protected Content</p>
    </RouteGuard>
  );
}

describe("RouteGuard", () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockReplace.mockReset();
    mockPathname.mockReset();
    mockPathname.mockReturnValue("/dashboard");
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Loading state (isValidating=true)", () => {
    it("hides children and does NOT redirect when validation is in progress", () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isValidating: true,
        user: null,
      });

      renderRouteGuard();

      expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });

  describe("Unauthenticated state (isValidating=false)", () => {
    it("returns null and redirects to /login with from param", () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isValidating: false,
        user: null,
      });

      const { container } = renderRouteGuard();

      expect(container.innerHTML).toBe("");
      expect(mockReplace).toHaveBeenCalledWith(
        "/login?from=%2Fdashboard"
      );
    });
  });

  describe("Role-based access control", () => {
    it("renders children for director on /usuarios route", () => {
      mockPathname.mockReturnValue("/usuarios");
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
        user: { id: 1, rol: "director", full_name: "Carlos", username: "carlos", email: "c@test.com", first_name: "", last_name: "", rol_display: "Director" },
      });

      renderRouteGuard();

      expect(screen.getByText("Protected Content")).toBeInTheDocument();
    });

    it("shows 403 page for non-director on /usuarios route with dynamic role name", () => {
      mockPathname.mockReturnValue("/usuarios");
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
        user: { id: 2, rol: "operador", full_name: "Ana", username: "ana", email: "a@test.com", first_name: "", last_name: "", rol_display: "Operador" },
      });

      renderRouteGuard();

      expect(screen.getByText("Acceso Denegado")).toBeInTheDocument();
      expect(screen.getByText(/Director/)).toBeInTheDocument();
      expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
    });

    it("does not restrict non-/usuarios routes for non-director", () => {
      mockPathname.mockReturnValue("/vehiculos");
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
        user: { id: 2, rol: "operador", full_name: "Ana", username: "ana", email: "a@test.com", first_name: "", last_name: "", rol_display: "Operador" },
      });

      renderRouteGuard();

      expect(screen.getByText("Protected Content")).toBeInTheDocument();
    });

    describe("/reportes-averias/nuevo route", () => {
      it("shows 403 for economico on /reportes-averias/nuevo with dynamic role names", () => {
        mockPathname.mockReturnValue("/reportes-averias/nuevo");
        mockUseAuth.mockReturnValue({
          isAuthenticated: true,
          isValidating: false,
          user: { id: 3, rol: "economico", full_name: "Eco", username: "eco", email: "e@test.com", first_name: "", last_name: "", rol_display: "Económico" },
        });

        renderRouteGuard();

        expect(screen.getByText("Acceso Denegado")).toBeInTheDocument();
        expect(screen.getByText(/Operador/)).toBeInTheDocument();
        expect(screen.getByText(/Técnico/)).toBeInTheDocument();
        expect(screen.getByText(/Director/)).toBeInTheDocument();
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
      });

      it("renders children for operador on /reportes-averias/nuevo", () => {
        mockPathname.mockReturnValue("/reportes-averias/nuevo");
        mockUseAuth.mockReturnValue({
          isAuthenticated: true,
          isValidating: false,
          user: { id: 4, rol: "operador", full_name: "Ope", username: "ope", email: "o@test.com", first_name: "", last_name: "", rol_display: "Operador" },
        });

        renderRouteGuard();

        expect(screen.getByText("Protected Content")).toBeInTheDocument();
      });

      it("renders children for tecnico on /reportes-averias/nuevo", () => {
        mockPathname.mockReturnValue("/reportes-averias/nuevo");
        mockUseAuth.mockReturnValue({
          isAuthenticated: true,
          isValidating: false,
          user: { id: 5, rol: "tecnico", full_name: "Tec", username: "tec", email: "t@test.com", first_name: "", last_name: "", rol_display: "Técnico" },
        });

        renderRouteGuard();

        expect(screen.getByText("Protected Content")).toBeInTheDocument();
      });

      it("shows 403 for tecnico on /vehiculos/nuevo with 2-role message", () => {
        mockPathname.mockReturnValue("/vehiculos/nuevo");
        mockUseAuth.mockReturnValue({
          isAuthenticated: true,
          isValidating: false,
          user: { id: 5, rol: "tecnico", full_name: "Tec", username: "tec", email: "t@test.com", first_name: "", last_name: "", rol_display: "Técnico" },
        });

        renderRouteGuard();

        expect(screen.getByText("Acceso Denegado")).toBeInTheDocument();
        expect(screen.getByText(/Operador/)).toBeInTheDocument();
        expect(screen.getByText(/Director/)).toBeInTheDocument();
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
      });

      it("renders children for director on /reportes-averias/nuevo", () => {
        mockPathname.mockReturnValue("/reportes-averias/nuevo");
        mockUseAuth.mockReturnValue({
          isAuthenticated: true,
          isValidating: false,
          user: { id: 1, rol: "director", full_name: "Carlos", username: "carlos", email: "c@test.com", first_name: "", last_name: "", rol_display: "Director" },
        });

        renderRouteGuard();

        expect(screen.getByText("Protected Content")).toBeInTheDocument();
      });
    });
  });

  describe("Exported configs (NAV_ACCESS_CONFIG, ROLE_RESTRICTED_ROUTES)", () => {
    it("exports NAV_ACCESS_CONFIG with /usuarios restricted to director", () => {
      expect(NAV_ACCESS_CONFIG).toBeDefined();
      expect(NAV_ACCESS_CONFIG["/usuarios"]).toEqual(["director"]);
    });

    it("exports ROLE_RESTRICTED_ROUTES with all restricted routes", () => {
      expect(ROLE_RESTRICTED_ROUTES).toBeDefined();
      expect(ROLE_RESTRICTED_ROUTES["/usuarios"]).toEqual(["director"]);
      expect(ROLE_RESTRICTED_ROUTES["/mantenimientos/nuevo"]).toEqual(["tecnico", "director"]);
      expect(ROLE_RESTRICTED_ROUTES["/vehiculos/nuevo"]).toEqual(["operador", "director"]);
      expect(ROLE_RESTRICTED_ROUTES["/reportes-averias/nuevo"]).toEqual(["operador", "tecnico", "director"]);
    });
  });

  describe("Authenticated state (isAuthenticated=true)", () => {
    it("renders children and does NOT redirect", () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
        user: { id: 1, rol: "operador", full_name: "User", username: "user", email: "u@test.com", first_name: "", last_name: "", rol_display: "Operador" },
      });

      renderRouteGuard();

      expect(screen.getByText("Protected Content")).toBeInTheDocument();
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });
});
