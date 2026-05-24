import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import RouteGuard from "../route-guard";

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

    it("shows 403 page for non-director on /usuarios route", () => {
      mockPathname.mockReturnValue("/usuarios");
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
        user: { id: 2, rol: "operador", full_name: "Ana", username: "ana", email: "a@test.com", first_name: "", last_name: "", rol_display: "Operador" },
      });

      renderRouteGuard();

      expect(screen.getByText("Acceso Denegado")).toBeInTheDocument();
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
