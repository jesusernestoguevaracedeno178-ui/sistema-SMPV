import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "../page";

// Mock next/navigation
const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

function renderHome() {
  return render(<Home />);
}

describe("HomeRedirect — non-authenticated scenarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows spinner during validation, does not redirect", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isValidating: true,
      user: null,
    });

    renderHome();
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("redirects to /login when not authenticated and done validating", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isValidating: false,
      user: null,
    });

    renderHome();
    expect(mockReplace).toHaveBeenCalledWith("/login");
  });
});
