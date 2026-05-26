import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider, useTheme } from "../theme-context";

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockUseAuth = vi.fn();
vi.mock("@/lib/auth/context", () => ({
  useAuth: () => mockUseAuth(),
}));

const mockFetchPreferences = vi.fn();
const mockUpdatePreferences = vi.fn();
vi.mock("@/lib/config/api", () => ({
  fetchPreferences: (...args: unknown[]) => mockFetchPreferences(...args),
  updatePreferences: (...args: unknown[]) => mockUpdatePreferences(...args),
}));

// ─── Test consumer ──────────────────────────────────────────────────────────

function TestConsumer() {
  const { theme, fontSize, setTheme, setFontSize } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <span data-testid="font-size-value">{fontSize}</span>
      <button data-testid="set-light" onClick={() => setTheme("light")}>
        Light
      </button>
      <button data-testid="set-dark" onClick={() => setTheme("dark")}>
        Dark
      </button>
      <button data-testid="set-large" onClick={() => setFontSize("large")}>
        Large
      </button>
      <button data-testid="set-normal" onClick={() => setFontSize("normal")}>
        Normal
      </button>
      <button data-testid="set-small" onClick={() => setFontSize("small")}>
        Small
      </button>
    </div>
  );
}

function renderThemeProvider(token: string | null = "test-token") {
  mockUseAuth.mockReturnValue({
    tokens: token ? { access: token, refresh: "test-refresh" } : null,
  });
  return render(
    <ThemeProvider>
      <TestConsumer />
    </ThemeProvider>,
  );
}

// ─── Setup / Teardown ───────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("--font-size-base");

  mockFetchPreferences.mockResolvedValue({
    theme: "dark",
    font_size: "normal",
  });
  mockUpdatePreferences.mockResolvedValue({
    theme: "dark",
    font_size: "normal",
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("ThemeProvider", () => {
  // ── Mount: localStorage → html attributes ──────────────────────────────

  it("reads theme and font-size from localStorage and applies them to <html>", async () => {
    localStorage.setItem("smpv-theme", "light");
    localStorage.setItem("smpv-font-size", "large");
    // Make API return matching values so it doesn't overwrite
    mockFetchPreferences.mockResolvedValue({
      theme: "light",
      font_size: "large",
    });

    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    expect(screen.getByTestId("font-size-value")).toHaveTextContent("large");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("1.125rem");
  });

  it("falls back to dark/normal defaults when localStorage is empty", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });
    expect(screen.getByTestId("font-size-value")).toHaveTextContent("normal");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("1rem");
  });

  it("handles invalid localStorage values gracefully — falls back to defaults", async () => {
    localStorage.setItem("smpv-theme", "neon");
    localStorage.setItem("smpv-font-size", "huge");

    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });
    expect(screen.getByTestId("font-size-value")).toHaveTextContent("normal");
  });

  // ── Mount: API sync ────────────────────────────────────────────────────

  it("calls fetchPreferences on mount when token exists", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(mockFetchPreferences).toHaveBeenCalledWith("test-token");
    });
  });

  it("does NOT call fetchPreferences on mount when token is null", async () => {
    renderThemeProvider(null);

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    expect(mockFetchPreferences).not.toHaveBeenCalled();
  });

  it("syncs from API and updates localStorage when API returns different values", async () => {
    localStorage.setItem("smpv-theme", "dark");
    localStorage.setItem("smpv-font-size", "normal");
    mockFetchPreferences.mockResolvedValue({
      theme: "light",
      font_size: "large",
    });

    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    expect(screen.getByTestId("font-size-value")).toHaveTextContent("large");
    // localStorage should be overwritten with API values
    expect(localStorage.getItem("smpv-theme")).toBe("light");
    expect(localStorage.getItem("smpv-font-size")).toBe("large");
    // html attributes should reflect API values
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("1.125rem");
  });

  it("keeps localStorage values when fetchPreferences fails (API unavailable)", async () => {
    localStorage.setItem("smpv-theme", "light");
    localStorage.setItem("smpv-font-size", "small");
    mockFetchPreferences.mockRejectedValue(new Error("Network error"));

    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    expect(screen.getByTestId("font-size-value")).toHaveTextContent("small");
    // HTML attributes should reflect localStorage values, not API
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("0.875rem");
  });

  // ── setTheme: optimistic + API sync ────────────────────────────────────

  it("setTheme updates localStorage, data-theme attribute, and calls updatePreferences", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    await userEvent.click(screen.getByTestId("set-light"));

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    // Immediate visual update
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    // localStorage updated
    expect(localStorage.getItem("smpv-theme")).toBe("light");
    // API called with new value
    expect(mockUpdatePreferences).toHaveBeenCalledWith("test-token", {
      theme: "light",
    });
  });

  it("setTheme from dark to light then back to dark calls API both times", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    await userEvent.click(screen.getByTestId("set-light"));
    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });

    await userEvent.click(screen.getByTestId("set-dark"));
    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    // Two API calls: one for light, one for dark
    expect(mockUpdatePreferences).toHaveBeenCalledTimes(2);
    expect(mockUpdatePreferences).toHaveBeenNthCalledWith(1, "test-token", {
      theme: "light",
    });
    expect(mockUpdatePreferences).toHaveBeenNthCalledWith(2, "test-token", {
      theme: "dark",
    });
  });

  // ── setFontSize: optimistic + API sync ─────────────────────────────────

  it("setFontSize updates localStorage, CSS variable, and calls updatePreferences", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent(
        "normal",
      );
    });

    await userEvent.click(screen.getByTestId("set-large"));

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent("large");
    });
    // Immediate CSS variable update on <html>
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("1.125rem");
    // localStorage updated
    expect(localStorage.getItem("smpv-font-size")).toBe("large");
    // API called
    expect(mockUpdatePreferences).toHaveBeenCalledWith("test-token", {
      font_size: "large",
    });
  });

  it("setFontSize small applies 0.875rem CSS variable", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent(
        "normal",
      );
    });

    await userEvent.click(screen.getByTestId("set-small"));

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent("small");
    });
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("0.875rem");
    expect(localStorage.getItem("smpv-font-size")).toBe("small");
  });

  // ── Cross-tab sync via StorageEvent ────────────────────────────────────

  it("syncs theme changes from another tab via StorageEvent", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "smpv-theme",
          newValue: "light",
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("syncs font-size changes from another tab via StorageEvent", async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent(
        "normal",
      );
    });

    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "smpv-font-size",
          newValue: "small",
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("font-size-value")).toHaveTextContent("small");
    });
    expect(
      document.documentElement.style.getPropertyValue("--font-size-base"),
    ).toBe("0.875rem");
  });

  // ── Error: useTheme without Provider ───────────────────────────────────

  it("throws error when useTheme is called outside ThemeProvider", () => {
    // Suppress console.error for expected error
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => render(<TestConsumer />)).toThrow(
      "useTheme must be used within a ThemeProvider",
    );

    consoleSpy.mockRestore();
  });

  // ── No token: setTheme still updates localStorage and html ─────────────

  it("setTheme updates localStorage and html even without auth token", async () => {
    renderThemeProvider(null);

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("dark");
    });

    await userEvent.click(screen.getByTestId("set-light"));

    await waitFor(() => {
      expect(screen.getByTestId("theme-value")).toHaveTextContent("light");
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("smpv-theme")).toBe("light");
    // API should NOT be called — no token
    expect(mockUpdatePreferences).not.toHaveBeenCalled();
  });
});
