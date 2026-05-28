import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Header } from "../header";
import type { NotificationItem } from "@/lib/dashboard/types";
import { useSidebarStore } from "@/stores/sidebar";

// Mock useAuth for UserMenu
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: "cmendoza",
      email: "carlos@example.com",
      rol: "admin",
      first_name: "Carlos",
      last_name: "Mendoza",
      full_name: "Carlos Mendoza",
      rol_display: "Administrador de Flota",
    },
    logout: vi.fn(),
    tokens: { access: "test", refresh: "test" },
    isAuthenticated: true,
    isLoading: false,
    isValidating: false,
    error: null,
    login: vi.fn(),
    clearError: vi.fn(),
  }),
}));

// Mock useRouter for UserMenu and navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

const mockNotifications: NotificationItem[] = [
  {
    id: 1,
    tipo: "alerta",
    mensaje: "Alerta preventiva para vehículo ABC-123",
    url: "/flota/alertas/1",
    leida: false,
    fecha_creacion: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: 2,
    tipo: "averia",
    mensaje: "Avería reportada en vehículo XYZ-789",
    url: "/flota/reportes-averias/2",
    leida: false,
    fecha_creacion: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
];

describe("Header", () => {
  beforeEach(() => {
    mockPush.mockClear();
    useSidebarStore.setState({ isOpen: false });
  });

  describe("Existing behavior", () => {
    it("renders search bar with placeholder", () => {
      render(<Header />);

      const searchInput = screen.getByPlaceholderText(
        "Buscar vehículos, mantenimientos..."
      );
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute("type", "text");
    });

    it("renders current date in Spanish format", () => {
      render(<Header />);

      const dateElement = screen.getByTestId("current-date");
      expect(dateElement).toBeInTheDocument();
      expect(dateElement.textContent).toMatch(/mayo|2026/i);
    });

    it("renders system status indicator as green", () => {
      render(<Header />);

      const statusIndicator = screen.getByTestId("system-status");
      expect(statusIndicator).toBeInTheDocument();
      expect(statusIndicator).toHaveTextContent(/sistema|operativo|online/i);
    });

    it("renders notification bell with badge", () => {
      render(<Header />);

      const bell = screen.getByTestId("notification-bell");
      expect(bell).toBeInTheDocument();
      const badge = screen.getByTestId("notification-badge");
      expect(badge).toBeInTheDocument();
    });

    it("renders search icon inside search bar", () => {
      render(<Header />);

      const searchContainer = screen.getByTestId("search-container");
      expect(searchContainer).toBeInTheDocument();
      const searchIcon = searchContainer.querySelector("svg");
      expect(searchIcon).toBeTruthy();
    });

    it("shows no badge when notificationCount is 0", () => {
      render(<Header notificationCount={0} />);

      const badge = screen.queryByTestId("notification-badge");
      expect(badge).not.toBeInTheDocument();
    });

    it("shows 99+ when notificationCount exceeds 99", () => {
      render(<Header notificationCount={150} />);

      const badge = screen.getByTestId("notification-badge");
      expect(badge).toHaveTextContent("99+");
    });

    describe("Notification dropdown toggle", () => {
      it("does not render dropdown panel by default", () => {
        render(<Header />);

        expect(screen.queryByTestId("notifications-panel")).not.toBeInTheDocument();
      });

      it("opens dropdown when bell is clicked", async () => {
        const user = userEvent.setup();
        render(
          <Header
            notifications={mockNotifications}
            onDismiss={vi.fn()}
            onNavigate={vi.fn()}
          />,
        );

        await user.click(screen.getByTestId("notification-bell"));

        expect(screen.getByTestId("notifications-panel")).toBeInTheDocument();
      });

      it("shows notification items in the dropdown", async () => {
        const user = userEvent.setup();
        render(
          <Header
            notifications={mockNotifications}
            onDismiss={vi.fn()}
            onNavigate={vi.fn()}
          />,
        );

        await user.click(screen.getByTestId("notification-bell"));

        expect(
          screen.getByText("Alerta preventiva para vehículo ABC-123"),
        ).toBeInTheDocument();
        expect(
          screen.getByText("Avería reportada en vehículo XYZ-789"),
        ).toBeInTheDocument();
      });

      it("closes dropdown when bell is clicked again", async () => {
        const user = userEvent.setup();
        render(
          <Header
            notifications={mockNotifications}
            onDismiss={vi.fn()}
            onNavigate={vi.fn()}
          />,
        );

        await user.click(screen.getByTestId("notification-bell"));
        expect(screen.getByTestId("notifications-panel")).toBeInTheDocument();

        await user.click(screen.getByTestId("notification-bell"));
        await waitFor(() => {
          expect(screen.queryByTestId("notifications-panel")).not.toBeInTheDocument();
        });
      });

      it("closes dropdown when close button in panel is clicked", async () => {
        const user = userEvent.setup();
        render(
          <Header
            notifications={mockNotifications}
            onDismiss={vi.fn()}
            onNavigate={vi.fn()}
          />,
        );

        await user.click(screen.getByTestId("notification-bell"));
        expect(screen.getByTestId("notifications-panel")).toBeInTheDocument();

        await user.click(screen.getByTestId("notifications-close"));
        await waitFor(() => {
          expect(screen.queryByTestId("notifications-panel")).not.toBeInTheDocument();
        });
      });
    });
  });

  /* ── Hamburger button (mobile) ── */

  describe("Hamburger button", () => {
    it("renders a hamburger button with md:hidden class", () => {
      render(<Header />);

      const hamburger = screen.getByTestId("hamburger-button");
      expect(hamburger).toBeInTheDocument();
      expect(hamburger.className).toContain("md:hidden");
    });

    it("sets aria-expanded to false when sidebar is closed", () => {
      render(<Header />);

      const hamburger = screen.getByTestId("hamburger-button");
      expect(hamburger).toHaveAttribute("aria-expanded", "false");
    });

    it("sets aria-expanded to true when sidebar is open", () => {
      useSidebarStore.setState({ isOpen: true });
      render(<Header />);

      const hamburger = screen.getByTestId("hamburger-button");
      expect(hamburger).toHaveAttribute("aria-expanded", "true");
    });

    it("has aria-label 'Abrir menú' when sidebar is closed", () => {
      render(<Header />);

      const hamburger = screen.getByTestId("hamburger-button");
      expect(hamburger).toHaveAttribute("aria-label", "Abrir menú");
    });

    it("has aria-label 'Cerrar menú' when sidebar is open", () => {
      useSidebarStore.setState({ isOpen: true });
      render(<Header />);

      const hamburger = screen.getByTestId("hamburger-button");
      expect(hamburger).toHaveAttribute("aria-label", "Cerrar menú");
    });

    it("opens sidebar when clicked", async () => {
      const user = userEvent.setup();
      render(<Header />);

      expect(useSidebarStore.getState().isOpen).toBe(false);

      await user.click(screen.getByTestId("hamburger-button"));

      expect(useSidebarStore.getState().isOpen).toBe(true);
    });

    it("closes sidebar when clicked again", async () => {
      const user = userEvent.setup();
      useSidebarStore.setState({ isOpen: true });
      render(<Header />);

      expect(useSidebarStore.getState().isOpen).toBe(true);

      await user.click(screen.getByTestId("hamburger-button"));

      expect(useSidebarStore.getState().isOpen).toBe(false);
    });
  });
});
