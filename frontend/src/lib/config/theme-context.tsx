"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/auth/context";
import { fetchPreferences, updatePreferences } from "@/lib/config/api";

// ─── Tipos ──────────────────────────────────────────────────────────────────

export interface ThemeContextValue {
  theme: "dark" | "light";
  fontSize: "small" | "normal" | "large";
  setTheme: (theme: "dark" | "light") => void;
  setFontSize: (fontSize: "small" | "normal" | "large") => void;
}

// ─── Constantes ─────────────────────────────────────────────────────────────

const STORAGE_KEY_THEME = "smpv-theme";
const STORAGE_KEY_FONT_SIZE = "smpv-font-size";

const FONT_SIZE_MAP: Record<ThemeContextValue["fontSize"], string> = {
  small: "0.875rem",
  normal: "1rem",
  large: "1.125rem",
};

const VALID_THEMES = new Set(["dark", "light"]);
const VALID_FONT_SIZES = new Set(["small", "normal", "large"]);

const DEFAULT_THEME: ThemeContextValue["theme"] = "dark";
const DEFAULT_FONT_SIZE: ThemeContextValue["fontSize"] = "normal";

// ─── Funciones auxiliares ───────────────────────────────────────────────────

function readStoredTheme(): ThemeContextValue["theme"] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_THEME);
    if (stored && VALID_THEMES.has(stored)) {
      return stored as ThemeContextValue["theme"];
    }
  } catch {
    // localStorage unavailable (incognito, SSR, etc.)
  }
  return DEFAULT_THEME;
}

function readStoredFontSize(): ThemeContextValue["fontSize"] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_FONT_SIZE);
    if (stored && VALID_FONT_SIZES.has(stored)) {
      return stored as ThemeContextValue["fontSize"];
    }
  } catch {
    // localStorage unavailable
  }
  return DEFAULT_FONT_SIZE;
}

function applyTheme(theme: string): void {
  document.documentElement.setAttribute("data-theme", theme);
}

function applyFontSize(fontSize: ThemeContextValue["fontSize"]): void {
  const rem = FONT_SIZE_MAP[fontSize] ?? "1rem";
  document.documentElement.style.setProperty("--font-size-base", rem);
}

// ─── Contexto ───────────────────────────────────────────────────────────────

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ─── Proveedor ──────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { tokens } = useAuth();
  const token = tokens?.access ?? null;

  const [theme, setThemeState] = useState<ThemeContextValue["theme"]>(
    DEFAULT_THEME,
  );
  const [fontSize, setFontSizeState] = useState<ThemeContextValue["fontSize"]>(
    DEFAULT_FONT_SIZE,
  );

  // ── Montar: leer localStorage → aplicar inmediatamente ──────────────
  // ── Luego sincronizar desde API si hay token ────────────────────────
  useEffect(() => {
    const storedTheme = readStoredTheme();
    const storedFontSize = readStoredFontSize();

    setThemeState(storedTheme);
    setFontSizeState(storedFontSize);
    applyTheme(storedTheme);
    applyFontSize(storedFontSize);

    if (token) {
      fetchPreferences(token)
        .then((prefs) => {
          setThemeState(prefs.theme);
          setFontSizeState(prefs.font_size);
          applyTheme(prefs.theme);
          applyFontSize(prefs.font_size);
          try {
            localStorage.setItem(STORAGE_KEY_THEME, prefs.theme);
            localStorage.setItem(STORAGE_KEY_FONT_SIZE, prefs.font_size);
          } catch {
            // localStorage may be full or unavailable
          }
        })
        .catch(() => {
          // API unavailable — keep localStorage values
        });
    }
    // Only run once on mount when token reference stabilizes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // ── Sincronización entre pestañas vía StorageEvent ──────────────────
  useEffect(() => {
    function handleStorageChange(e: StorageEvent) {
      if (e.key === STORAGE_KEY_THEME && e.newValue && VALID_THEMES.has(e.newValue)) {
        const newTheme = e.newValue as ThemeContextValue["theme"];
        setThemeState(newTheme);
        applyTheme(newTheme);
      }
      if (e.key === STORAGE_KEY_FONT_SIZE && e.newValue && VALID_FONT_SIZES.has(e.newValue)) {
        const newFontSize = e.newValue as ThemeContextValue["fontSize"];
        setFontSizeState(newFontSize);
        applyFontSize(newFontSize);
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // ── Setters: actualización optimista + sincronización con API ──────
  const setTheme = useCallback(
    (newTheme: ThemeContextValue["theme"]) => {
      setThemeState(newTheme);
      applyTheme(newTheme);
      try {
        localStorage.setItem(STORAGE_KEY_THEME, newTheme);
      } catch {
        // localStorage unavailable
      }

      if (token) {
        updatePreferences(token, { theme: newTheme }).catch(() => {
          // Optimistic update already applied — no rollback needed
        });
      }
    },
    [token],
  );

  const setFontSize = useCallback(
    (newFontSize: ThemeContextValue["fontSize"]) => {
      setFontSizeState(newFontSize);
      applyFontSize(newFontSize);
      try {
        localStorage.setItem(STORAGE_KEY_FONT_SIZE, newFontSize);
      } catch {
        // localStorage unavailable
      }

      if (token) {
        updatePreferences(token, { font_size: newFontSize }).catch(() => {
          // Optimistic update already applied — no rollback needed
        });
      }
    },
    [token],
  );

  return (
    <ThemeContext.Provider value={{ theme, fontSize, setTheme, setFontSize }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
