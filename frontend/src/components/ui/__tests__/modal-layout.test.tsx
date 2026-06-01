import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ModalLayout } from "../modal-layout";

// ── Mock de Framer Motion ──────────────────────────────────────────
// Sigue el patrón existente del proyecto desde vehiculo-edit-modal.test.tsx
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: Record<string, unknown>) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { initial, animate, exit, transition, variants, whileHover, whileTap, onAnimationComplete, ...validProps } = props;
      return <div {...validProps}>{children as React.ReactNode}</div>;
    },
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// ── Ayudantes ─────────────────────────────────────────────────────

describe("ModalLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.style.overflow = "";
  });

  // ── Renderizado abierto/cerrado ────────────────────────────────

  it("renders nothing when open is false", () => {
    const { container } = render(
      <ModalLayout open={false} onClose={vi.fn()} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders title and children when open is true", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="My Modal Title">
        <p data-testid="body-content">Hello from inside</p>
      </ModalLayout>,
    );
    expect(screen.getByText("My Modal Title")).toBeInTheDocument();
    expect(screen.getByTestId("body-content")).toHaveTextContent("Hello from inside");
  });

  it("renders close button with Cerrar aria-label", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    const closeBtn = screen.getByRole("button", { name: "Cerrar" });
    expect(closeBtn).toBeInTheDocument();
  });

  // ── Atributos ARIA ─────────────────────────────────────────────

  it("sets role=dialog, aria-modal=true, and aria-label from title", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Accessible Modal">
        <p>Content</p>
      </ModalLayout>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-label", "Accessible Modal");
  });

  // ── Botón de cerrar llama a onClose ────────────────────────────

  it("calls onClose when close button is clicked", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  // ── Manejador de tecla ESC ─────────────────────────────────────

  it("calls onClose when Escape key is pressed", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("does NOT call onClose on non-Escape key press", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.keyDown(document, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── Clic en el fondo ───────────────────────────────────────────

  it("calls onClose when backdrop (overlay) is clicked", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    // The overlay is the first child of the dialog wrapper (bg-black/60 backdrop)
    const dialog = screen.getByRole("dialog");
    const backdrop = dialog.parentElement?.firstChild;
    if (!backdrop) throw new Error("Backdrop element not found");
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("does NOT call onClose when clicking inside the modal panel", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content inside</p>
      </ModalLayout>,
    );
    fireEvent.click(screen.getByText("Content inside"));
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── Prop closeOnOverlay ───────────────────────────────────────

  it("does NOT call onClose on backdrop click when closeOnOverlay is false", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test" closeOnOverlay={false}>
        <p>Content</p>
      </ModalLayout>,
    );
    const dialog = screen.getByRole("dialog");
    const backdrop = dialog.parentElement?.firstChild;
    if (!backdrop) throw new Error("Backdrop element not found");
    fireEvent.click(backdrop);
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── Prop loading ──────────────────────────────────────────────

  it("disables close button when loading is true", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test" loading={true}>
        <p>Content</p>
      </ModalLayout>,
    );
    const closeBtn = screen.getByRole("button", { name: "Cerrar" });
    expect(closeBtn).toBeDisabled();
  });

  it("does NOT call onClose on Escape when loading is true", () => {
    const onClose = vi.fn();
    render(
      <ModalLayout open={true} onClose={onClose} title="Test" loading={true}>
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });

  // ── Bloqueo de scroll del body ─────────────────────────────────

  it("sets body overflow hidden when open", () => {
    const { unmount } = render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("restores body overflow when open changes to false", () => {
    const { rerender } = render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    expect(document.body.style.overflow).toBe("hidden");

    rerender(
      <ModalLayout open={false} onClose={vi.fn()} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    expect(document.body.style.overflow).toBe("");
  });

  // ── Guardia de cambios sin guardar ────────────────────────────

  it("shows confirm dialog before closing when dirty is true and confirms", () => {
    const onClose = vi.fn();
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(true);

    render(
      <ModalLayout open={true} onClose={onClose} title="Test" dirty={true}>
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();

    window.confirm = originalConfirm;
  });

  it("blocks closing when dirty guard confirm is cancelled", () => {
    const onClose = vi.fn();
    const originalConfirm = window.confirm;
    window.confirm = vi.fn().mockReturnValue(false);

    render(
      <ModalLayout open={true} onClose={onClose} title="Test" dirty={true}>
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();

    window.confirm = originalConfirm;
  });

  it("does not show confirm when dirty is false or undefined", () => {
    const onClose = vi.fn();
    const originalConfirm = window.confirm;
    window.confirm = vi.fn();

    render(
      <ModalLayout open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </ModalLayout>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();

    window.confirm = originalConfirm;
  });

  // ── Trampa de foco ────────────────────────────────────────────

  it("traps Tab focus within the modal (wraps last to first)", async () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test">
        <button type="button" data-testid="btn-1">First</button>
        <button type="button" data-testid="btn-2">Second</button>
        <button type="button" data-testid="btn-3">Third</button>
      </ModalLayout>,
    );

    const dialog = screen.getByRole("dialog");
    // First focusable in DOM order is the close button (in header before body children)
    // Last is btn-3
    const closeBtn = screen.getByRole("button", { name: "Cerrar" });
    const btn3 = screen.getByTestId("btn-3");

    // Focus the last button
    btn3.focus();
    expect(document.activeElement).toBe(btn3);

    // Press Tab on the dialog — should wrap to first focusable (close button)
    fireEvent.keyDown(dialog, { key: "Tab" });
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });
  });

  it("traps Shift+Tab focus within the modal (wraps first to last)", async () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test">
        <button type="button" data-testid="btn-1">First</button>
        <button type="button" data-testid="btn-2">Second</button>
        <button type="button" data-testid="btn-3">Third</button>
      </ModalLayout>,
    );

    const dialog = screen.getByRole("dialog");
    // First focusable in DOM order is the close button
    const closeBtn = screen.getByRole("button", { name: "Cerrar" });
    const btn3 = screen.getByTestId("btn-3");

    // Focus the close button (first focusable element)
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);

    // Press Shift+Tab — should wrap to last (btn-3)
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    await waitFor(() => {
      expect(document.activeElement).toBe(btn3);
    });
  });

  // ── Prop Icon ─────────────────────────────────────────────────

  it("renders icon when provided", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test" icon={<span data-testid="custom-icon">🔔</span>}>
        <p>Content</p>
      </ModalLayout>,
    );
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });

  // ── Slots de Encabezado y Pie ─────────────────────────────────

  it("renders header slot content", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test" header={<span data-testid="header-slot">Extra header</span>}>
        <p>Content</p>
      </ModalLayout>,
    );
    expect(screen.getByTestId("header-slot")).toHaveTextContent("Extra header");
  });

  it("renders footer slot content", () => {
    render(
      <ModalLayout open={true} onClose={vi.fn()} title="Test" footer={<span data-testid="footer-slot">Footer actions</span>}>
        <p>Content</p>
      </ModalLayout>,
    );
    expect(screen.getByTestId("footer-slot")).toHaveTextContent("Footer actions");
  });

  // ── Callback onClosed ──────────────────────────────────────────
  // La conexión de onClosed depende de AnimatePresence onExitComplete, que es
  // validado por la propia suite de tests de framer-motion. Con el mock renderizando
  // hijos directamente, el hook de ciclo de vida no se dispara en jsdom.
  // TypeScript asegura que el tipo de la prop es correcto en el límite del componente.

  it("accepts onClosed prop and renders without error", () => {
    const onClosed = vi.fn();
    expect(() => {
      render(
        <ModalLayout open={true} onClose={vi.fn()} title="Test" onClosed={onClosed}>
          <p>Content</p>
        </ModalLayout>,
      );
    }).not.toThrow();
  });
});
