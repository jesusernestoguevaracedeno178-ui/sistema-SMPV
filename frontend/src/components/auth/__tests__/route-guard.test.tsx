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
      });

      renderRouteGuard();

      // Children should NOT be rendered during loading
      expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();

      // Should NOT redirect while still validating
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });

  describe("Unauthenticated state (isValidating=false)", () => {
    it("returns null (empty container) and redirects to /login with from param", () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        isValidating: false,
      });

      const { container } = renderRouteGuard();

      // Should return null — container must be empty (no spinner, no children)
      expect(container.innerHTML).toBe("");

      // Should redirect to /login with the current path as from param
      expect(mockReplace).toHaveBeenCalledWith(
        "/login?from=%2Fdashboard"
      );
    });
  });

  describe("Authenticated state (isAuthenticated=true)", () => {
    it("renders children and does NOT redirect", () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: true,
        isValidating: false,
      });

      renderRouteGuard();

      // Children should be rendered
      expect(screen.getByText("Protected Content")).toBeInTheDocument();

      // Should NOT redirect when already authenticated
      expect(mockReplace).not.toHaveBeenCalled();
    });
  });
});
