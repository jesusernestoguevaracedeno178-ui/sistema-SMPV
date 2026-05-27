"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { loginSchema } from "./schema";
import { login as apiLogin, refreshAccessToken, fetchMe } from "./api";
import { saveTokens, getTokens, clearTokens } from "./storage";
import type { AuthContextValue, LoginCredentials, AuthTokens, UserProfile } from "./types";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(false);
  const loginSucceededRef = useRef(false);

  // Mount-time token validation
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;

    const stored = getTokens();
    if (!stored) {
      setIsValidating(false);
      return;
    }

    // Optimistically restore tokens so RouteGuard can show proper UI
    setTokens(stored);
    setIsValidating(true);

    refreshAccessToken(stored.refresh)
      .then(async (newTokens) => {
        saveTokens(newTokens);
        setTokens(newTokens);
        setError(null);

        // Fetch user profile after token refresh
        try {
          const me = await fetchMe(newTokens.access);
          setUser(me);
        } catch {
          // Profile fetch failed — only clear if not already logged in
          if (!loginSucceededRef.current) {
            clearTokens();
            setTokens(null);
          }
        }
      })
      .catch(() => {
        if (!loginSucceededRef.current) {
          clearTokens();
          setTokens(null);
        }
      })
      .finally(() => {
        setIsValidating(false);
      });
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);

    try {
      // Validate with Zod schema
      const validated = loginSchema.parse(credentials);

      // Call API
      const response = await apiLogin(validated);

      // Store tokens and user profile
      loginSucceededRef.current = true;
      saveTokens(response);
      setTokens(response);
      setUser(response.user);
      setIsValidating(false);
    } catch (err: unknown) {
      if (err instanceof Error && "name" in err && err.name === "ZodError") {
        // Re-throw Zod errors for form-level handling
        throw err;
      }
      const apiErr = err as { message?: string };
      setError(apiErr.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    loginSucceededRef.current = false;
    setIsValidating(false);
    clearTokens();
    setTokens(null);
    setUser(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const isAuthenticated = tokens !== null;

  const value: AuthContextValue = {
    tokens,
    user,
    isAuthenticated,
    isLoading,
    isValidating,
    error,
    login,
    logout,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
