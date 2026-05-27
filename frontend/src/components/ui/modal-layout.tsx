"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export interface ModalLayoutProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  variant?: "centered" | "slide-in";
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
  /** Optional extra content rendered next to the title in the header bar */
  header?: React.ReactNode;
  /** Optional footer section rendered below the body with a separator */
  footer?: React.ReactNode;
  loading?: boolean;
  closeOnOverlay?: boolean;
  /** When true, shows unsaved-changes confirm before closing */
  dirty?: boolean;
  /** Called after exit animation completes */
  onClosed?: () => void;
}

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const centeredVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: 10 },
};

const slideInVariants = {
  hidden: { x: "100%" },
  visible: { x: 0 },
  exit: { x: "100%" },
};

const sizeMap: Record<string, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function ModalLayout({
  open,
  onClose,
  title,
  icon,
  variant = "centered",
  size = "md",
  children,
  header: headerSlot,
  footer,
  loading = false,
  closeOnOverlay = true,
  dirty = false,
  onClosed,
}: ModalLayoutProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // ── Store trigger element on open ─────────────────────────────

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement;
    }
  }, [open]);

  // ── Restore focus on close ────────────────────────────────────

  useEffect(() => {
    if (!open && previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  // ── Body scroll lock ──────────────────────────────────────────

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // ── ESC key handler ───────────────────────────────────────────

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      attemptClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loading, dirty, onClose]);

  // ── Focus trap + auto-focus ───────────────────────────────────

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const FOCUSABLE =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function handleTab(e: KeyboardEvent) {
      if (e.key !== "Tab") return;

      const focusableElements = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (focusableElements.length === 0) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    // Auto-focus the first focusable element when modal opens,
    // but only if focus isn't already inside the dialog
    const focusableElements = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (focusableElements.length > 0 && !dialog.contains(document.activeElement)) {
      focusableElements[0].focus();
    }

    dialog.addEventListener("keydown", handleTab);
    return () => dialog.removeEventListener("keydown", handleTab);
  }, [open]);

  // ── Close logic ───────────────────────────────────────────────

  function attemptClose() {
    if (loading) return;
    if (dirty) {
      // eslint-disable-next-line no-alert
      const confirmed = window.confirm(
        "Tienes cambios sin guardar. ¿Estás seguro de que deseas cerrar?",
      );
      if (!confirmed) return;
    }
    onClose();
  }

  function handleOverlayClick() {
    if (!closeOnOverlay) return;
    attemptClose();
  }

  // ── Variants & sizing ─────────────────────────────────────────

  const modalVariants = variant === "slide-in" ? slideInVariants : centeredVariants;

  const panelClasses =
    variant === "slide-in"
      ? "relative w-full max-w-2xl h-full overflow-y-auto border-l border-border bg-background shadow-2xl"
      : `relative w-full ${sizeMap[size] ?? sizeMap.md} mx-4 rounded-xl border border-border bg-[#0a0f1e] shadow-2xl overflow-hidden`;

  // ── Render ────────────────────────────────────────────────────

  return (
    <AnimatePresence onExitComplete={onClosed}>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          style={{
            alignItems: variant === "slide-in" ? "stretch" : "center",
            justifyContent: variant === "slide-in" ? "flex-end" : "center",
          }}
        >
          {/* Overlay / Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={handleOverlayClick}
          />

          {/* Modal Panel */}
          <motion.div
            ref={dialogRef}
            className={panelClasses}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={
              variant === "slide-in"
                ? { duration: 0.3, ease: "easeOut" }
                : { type: "spring", duration: 0.25 }
            }
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Default Header ──────────────────────────────── */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div className="flex items-center gap-3">
                {icon && (
                  <div className="p-2 rounded-lg bg-bg-elevated">
                    {icon}
                  </div>
                )}
                <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
                {headerSlot && <div className="ml-2">{headerSlot}</div>}
              </div>
              <button
                type="button"
                onClick={attemptClose}
                disabled={loading}
                className="p-1.5 rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-all"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ── Body ────────────────────────────────────────── */}
            <div className="px-6 py-5">{children}</div>

            {/* ── Footer ──────────────────────────────────────── */}
            {footer && (
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-subtle">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
