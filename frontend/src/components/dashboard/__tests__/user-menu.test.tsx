import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { UserMenu } from "../user-menu";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

const defaultUser = {
  id: 1,
  username: "cmendoza",
  email: "carlos@example.com",
  rol: "admin",
  first_name: "Carlos",
  last_name: "Mendoza",
  full_name: "Carlos Mendoza",
  rol_display: "Administrador de Flota",
};

describe("UserMenu", () => {
  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: defaultUser,
      logout: vi.fn(),
      tokens: { access: "test", refresh: "test" },
      isAuthenticated: true,
      isLoading: false,
      isValidating: false,
      error: null,
      login: vi.fn(),
      clearError: vi.fn(),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Null user state", () => {
    it("returns null when user is null", () => {
      mockUseAuth.mockReturnValue({
        user: null,
        logout: vi.fn(),
        tokens: null,
        isAuthenticated: false,
        isLoading: false,
        isValidating: false,
        error: null,
        login: vi.fn(),
        clearError: vi.fn(),
      });

      const { container } = render(<UserMenu />);
      expect(container.innerHTML).toBe("");
    });
  });

  describe("Avatar rendering", () => {
    it("renders avatar button with initials from full_name", () => {
      render(<UserMenu />);

      const avatar = screen.getByTestId("user-menu-avatar");
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveTextContent("CM");
    });

    it("renders the avatar inside a button element", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      expect(button.tagName).toBe("BUTTON");
    });
  });

  describe("Dropdown toggle", () => {
    it("opens dropdown when avatar button is clicked", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      fireEvent.click(button);

      const panel = screen.getByTestId("user-menu-panel");
      expect(panel).toBeInTheDocument();
    });

    it("closes dropdown when avatar button is clicked again", async () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      fireEvent.click(button);
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();

      fireEvent.click(button);
      await waitFor(() => {
        expect(screen.queryByTestId("user-menu-panel")).not.toBeInTheDocument();
      });
    });

    it("does not render dropdown panel by default", () => {
      render(<UserMenu />);

      expect(screen.queryByTestId("user-menu-panel")).not.toBeInTheDocument();
    });
  });

  describe("User info display", () => {
    it("shows full_name, email, and rol_display when dropdown is open", () => {
      render(<UserMenu />);

      fireEvent.click(screen.getByTestId("user-menu-trigger"));

      expect(screen.getByTestId("user-menu-full-name")).toHaveTextContent(
        "Carlos Mendoza"
      );
      expect(screen.getByTestId("user-menu-email")).toHaveTextContent(
        "carlos@example.com"
      );
      expect(screen.getByTestId("user-menu-role")).toHaveTextContent(
        "Administrador de Flota"
      );
    });
  });

  describe("Logout action", () => {
    it("calls logout() and router.push('/login') when clicking Cerrar sesión", () => {
      const mockLogout = vi.fn();
      mockUseAuth.mockReturnValue({
        user: defaultUser,
        logout: mockLogout,
        tokens: { access: "test", refresh: "test" },
        isAuthenticated: true,
        isLoading: false,
        isValidating: false,
        error: null,
        login: vi.fn(),
        clearError: vi.fn(),
      });

      render(<UserMenu />);
      fireEvent.click(screen.getByTestId("user-menu-trigger"));

      fireEvent.click(screen.getByTestId("user-menu-logout"));

      expect(mockLogout).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  describe("Click-outside dismissal", () => {
    it("closes dropdown on mousedown outside component", async () => {
      render(<UserMenu />);

      fireEvent.click(screen.getByTestId("user-menu-trigger"));
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();

      fireEvent.mouseDown(document.body);
      await waitFor(() => {
        expect(screen.queryByTestId("user-menu-panel")).not.toBeInTheDocument();
      });
    });

    it("does not close dropdown on mousedown inside component", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      fireEvent.click(button);
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();

      // Click inside the panel should not close it
      const panel = screen.getByTestId("user-menu-panel");
      fireEvent.mouseDown(panel);
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();
    });

    it("closes dropdown on touchstart outside component", async () => {
      render(<UserMenu />);

      fireEvent.click(screen.getByTestId("user-menu-trigger"));
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();

      fireEvent.touchStart(document.body);
      await waitFor(() => {
        expect(screen.queryByTestId("user-menu-panel")).not.toBeInTheDocument();
      });
    });
  });

  describe("Keyboard accessibility", () => {
    it("opens dropdown on Enter key when button is focused", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      button.focus();
      fireEvent.keyDown(button, { key: "Enter" });

      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();
    });

    it("opens dropdown on Space key when button is focused", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      button.focus();
      fireEvent.keyDown(button, { key: " " });

      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();
    });

    it("closes dropdown on Escape key", async () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      fireEvent.click(button);
      expect(screen.getByTestId("user-menu-panel")).toBeInTheDocument();

      fireEvent.keyDown(button, { key: "Escape" });
      await waitFor(() => {
        expect(screen.queryByTestId("user-menu-panel")).not.toBeInTheDocument();
      });
    });
  });

  describe("ARIA attributes", () => {
    it("sets aria-haspopup on trigger button", () => {
      render(<UserMenu />);

      expect(screen.getByTestId("user-menu-trigger")).toHaveAttribute(
        "aria-haspopup",
        "menu"
      );
    });

    it("sets aria-expanded on trigger button when dropdown is open", () => {
      render(<UserMenu />);

      const button = screen.getByTestId("user-menu-trigger");
      expect(button).toHaveAttribute("aria-expanded", "false");

      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
    });

    it("sets role='menu' on dropdown panel", () => {
      render(<UserMenu />);

      fireEvent.click(screen.getByTestId("user-menu-trigger"));

      const panel = screen.getByTestId("user-menu-panel");
      expect(panel).toHaveAttribute("role", "menu");
    });

    it("sets role='menuitem' on Cerrar sesión button", () => {
      render(<UserMenu />);

      fireEvent.click(screen.getByTestId("user-menu-trigger"));

      expect(screen.getByTestId("user-menu-logout")).toHaveAttribute(
        "role",
        "menuitem"
      );
    });
  });
});
