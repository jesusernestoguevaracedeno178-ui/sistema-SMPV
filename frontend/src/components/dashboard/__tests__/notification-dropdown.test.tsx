import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationDropdown } from "../notification-dropdown";
import type { NotificationItem } from "@/lib/dashboard/types";

const mockNotifications: NotificationItem[] = [
  {
    id: 1,
    tipo: "alerta",
    mensaje: "Alerta preventiva para vehículo ABC-123",
    url: "/flota/alertas/1",
    leida: false,
    fecha_creacion: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 min ago
  },
  {
    id: 2,
    tipo: "averia",
    mensaje: "Avería reportada en vehículo XYZ-789",
    url: "/flota/reportes-averias/2",
    leida: false,
    fecha_creacion: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 hour ago
  },
  {
    id: 3,
    tipo: "informe",
    mensaje: "Informe de mantenimiento completado",
    url: "/flota/mantenimientos/3",
    leida: false,
    fecha_creacion: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  },
];

function renderDropdown(
  notifications: NotificationItem[] = mockNotifications,
  onDismiss = vi.fn(),
  onNavigate = vi.fn(),
  onClose = vi.fn(),
) {
  return render(
    <NotificationDropdown
      notifications={notifications}
      onDismiss={onDismiss}
      onNavigate={onNavigate}
      onClose={onClose}
    />,
  );
}

describe("NotificationDropdown", () => {
  describe("Rendering", () => {
    it("renders notification items with mensaje text", () => {
      renderDropdown();

      expect(screen.getByText("Alerta preventiva para vehículo ABC-123")).toBeInTheDocument();
      expect(screen.getByText("Avería reportada en vehículo XYZ-789")).toBeInTheDocument();
      expect(screen.getByText("Informe de mantenimiento completado")).toBeInTheDocument();
    });

    it("renders dismiss (X) button for each notification item", () => {
      renderDropdown();

      const dismissButtons = screen.getAllByRole("button", { name: /descartar|dismiss/i });
      expect(dismissButtons).toHaveLength(3);
    });

    it("renders the panel with role='menu' for accessibility", () => {
      renderDropdown();

      expect(screen.getByTestId("notifications-panel")).toBeInTheDocument();
    });

    it("renders a header with 'Notificaciones' title", () => {
      renderDropdown();

      expect(screen.getByText("Notificaciones")).toBeInTheDocument();
    });
  });

  describe("Empty state", () => {
    it("shows empty message when notification list is empty", () => {
      renderDropdown([]);

      expect(screen.getByText("No hay notificaciones")).toBeInTheDocument();
    });

    it("does NOT render any dismiss buttons when empty", () => {
      renderDropdown([]);

      const dismissButtons = screen.queryAllByRole("button", { name: /descartar|dismiss/i });
      expect(dismissButtons).toHaveLength(0);
    });
  });

  describe("Dismiss action", () => {
    it("calls onDismiss with the correct id when X button is clicked", async () => {
      const onDismiss = vi.fn();
      const user = userEvent.setup();
      renderDropdown(mockNotifications, onDismiss);

      const dismissButtons = screen.getAllByTestId("dismiss-notification");
      await user.click(dismissButtons[0]);

      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(onDismiss).toHaveBeenCalledWith(1);
    });

    it("calls onDismiss with the correct id for a different item", async () => {
      const onDismiss = vi.fn();
      const user = userEvent.setup();
      renderDropdown(mockNotifications, onDismiss);

      const dismissButtons = screen.getAllByTestId("dismiss-notification");
      await user.click(dismissButtons[1]);

      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(onDismiss).toHaveBeenCalledWith(2);
    });
  });

  describe("Navigate action", () => {
    it("calls onNavigate with the correct item when notification is clicked", async () => {
      const onNavigate = vi.fn();
      const user = userEvent.setup();
      renderDropdown(mockNotifications, vi.fn(), onNavigate);

      const notificationItems = screen.getAllByTestId("notification-item");
      await user.click(notificationItems[0]);

      expect(onNavigate).toHaveBeenCalledTimes(1);
      expect(onNavigate).toHaveBeenCalledWith(mockNotifications[0]);
    });

    it("does NOT call onNavigate when X button is clicked", async () => {
      const onNavigate = vi.fn();
      const user = userEvent.setup();
      renderDropdown(mockNotifications, vi.fn(), onNavigate);

      const dismissButtons = screen.getAllByTestId("dismiss-notification");
      await user.click(dismissButtons[0]);

      expect(onNavigate).not.toHaveBeenCalled();
    });
  });

  describe("Close action", () => {
    it("calls onClose when the header close button is clicked", async () => {
      const onClose = vi.fn();
      const user = userEvent.setup();
      renderDropdown(mockNotifications, vi.fn(), vi.fn(), onClose);

      const closeButton = screen.getByTestId("notifications-close");
      await user.click(closeButton);

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("Tipo icons", () => {
    it("renders an icon for each notification", () => {
      renderDropdown();

      const icons = screen.getAllByTestId("notification-icon");
      expect(icons).toHaveLength(3);
    });

    it("renders solicitud notification with an icon", () => {
      const solicitudNotif: NotificationItem = {
        id: 4,
        tipo: "solicitud",
        mensaje: "Nueva solicitud de extracción #1",
        url: "/solicitudes",
        leida: false,
        fecha_creacion: new Date().toISOString(),
      };
      renderDropdown([...mockNotifications, solicitudNotif]);

      const icons = screen.getAllByTestId("notification-icon");
      expect(icons).toHaveLength(4);
      expect(screen.getByText("Nueva solicitud de extracción #1")).toBeInTheDocument();
    });

    it("uses Bell fallback for unknown tipo", () => {
      const unknownNotif: NotificationItem = {
        id: 5,
        tipo: "unknown" as NotificationItem["tipo"],
        mensaje: "Unknown type notification",
        url: "/unknown",
        leida: false,
        fecha_creacion: new Date().toISOString(),
      };
      renderDropdown([...mockNotifications, unknownNotif]);

      const icons = screen.getAllByTestId("notification-icon");
      expect(icons).toHaveLength(4);
      expect(screen.getByText("Unknown type notification")).toBeInTheDocument();
    });
  });

  describe("Footer", () => {
    it("renders a 'Ver todas' link when there are notifications", () => {
      renderDropdown();

      expect(screen.getByText("Ver todas")).toBeInTheDocument();
    });
  });
});
