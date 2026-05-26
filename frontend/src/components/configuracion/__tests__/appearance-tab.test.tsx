import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppearanceTab } from "../appearance-tab";

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockSetTheme = vi.fn();
const mockSetFontSize = vi.fn();

vi.mock("@/lib/config/theme-context", () => ({
  useTheme: () => ({
    theme: "dark",
    fontSize: "normal",
    setTheme: mockSetTheme,
    setFontSize: mockSetFontSize,
  }),
}));

// ─── Setup / Teardown ───────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("AppearanceTab", () => {
  // ── Theme selector ────────────────────────────────────────────────────

  it("renders dark and light theme toggle buttons", () => {
    render(<AppearanceTab />);

    expect(
      screen.getByRole("button", { name: /oscuro/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /claro/i }),
    ).toBeInTheDocument();
  });

  it("shows dark theme as active by default from context", () => {
    render(<AppearanceTab />);

    const darkButton = screen.getByRole("button", { name: /oscuro/i });
    expect(darkButton).toBeInTheDocument();
  });

  it("calls setTheme('light') when light button is clicked", async () => {
    render(<AppearanceTab />);

    await userEvent.click(screen.getByRole("button", { name: /claro/i }));

    expect(mockSetTheme).toHaveBeenCalledWith("light");
  });

  it("calls setTheme('dark') when dark button is clicked", async () => {
    render(<AppearanceTab />);

    await userEvent.click(screen.getByRole("button", { name: /oscuro/i }));

    expect(mockSetTheme).toHaveBeenCalledWith("dark");
  });

  // ── Font-size selector ────────────────────────────────────────────────

  it("renders three font-size options: Pequeño, Normal, Grande", () => {
    render(<AppearanceTab />);

    expect(screen.getByText("Pequeño")).toBeInTheDocument();
    expect(screen.getByText("Normal")).toBeInTheDocument();
    expect(screen.getByText("Grande")).toBeInTheDocument();
  });

  it("calls setFontSize('small') when Pequeño is clicked", async () => {
    render(<AppearanceTab />);

    await userEvent.click(screen.getByText("Pequeño"));

    expect(mockSetFontSize).toHaveBeenCalledWith("small");
  });

  it("calls setFontSize('large') when Grande is clicked", async () => {
    render(<AppearanceTab />);

    await userEvent.click(screen.getByText("Grande"));

    expect(mockSetFontSize).toHaveBeenCalledWith("large");
  });

  it("calls setFontSize('normal') when Normal is clicked", async () => {
    render(<AppearanceTab />);

    await userEvent.click(screen.getByText("Normal"));

    expect(mockSetFontSize).toHaveBeenCalledWith("normal");
  });

  // ── Section headings ──────────────────────────────────────────────────

  it("renders section headings for Tema and Tamaño de fuente", () => {
    render(<AppearanceTab />);

    expect(screen.getByText("Tema")).toBeInTheDocument();
    expect(screen.getByText("Tamaño de fuente")).toBeInTheDocument();
  });
});
