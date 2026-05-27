import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "../context";

const mockTokens = { access: "access_123", refresh: "refresh_456" };
const mockNewTokens = { access: "new_access", refresh: "new_refresh" };

const mockUser = {
  id: 1,
  username: "john_doe",
  email: "john@test.com",
  rol: "director",
  rol_display: "Director",
  first_name: "John",
  last_name: "Doe",
  full_name: "John Doe",
};

const mockGetTokens = vi.fn();
const mockSaveTokens = vi.fn();
const mockClearTokens = vi.fn();
const mockRefreshAccessToken = vi.fn();
const mockApiLogin = vi.fn();
const mockFetchMe = vi.fn();

vi.mock("../storage", () => ({
  getTokens: () => mockGetTokens(),
  saveTokens: (...args: unknown[]) => mockSaveTokens(...args),
  clearTokens: () => mockClearTokens(),
}));

vi.mock("../api", () => ({
  refreshAccessToken: (...args: unknown[]) => mockRefreshAccessToken(...args),
  login: (...args: unknown[]) => mockApiLogin(...args),
  fetchMe: (...args: unknown[]) => mockFetchMe(...args),
}));

function renderAuthProvider() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe("AuthProvider mount validation", () => {
  beforeEach(() => {
    mockGetTokens.mockReset();
    mockSaveTokens.mockReset();
    mockClearTokens.mockReset();
    mockRefreshAccessToken.mockReset();
    mockApiLogin.mockReset();
    mockFetchMe.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("scenario: valid refresh token (R1a)", () => {
    beforeEach(() => {
      mockGetTokens.mockReturnValue(mockTokens);
      mockRefreshAccessToken.mockResolvedValue(mockNewTokens);
      mockFetchMe.mockResolvedValue(mockUser);
    });

    it("authenticates user with new tokens and profile after mount", async () => {
      const { result } = renderAuthProvider();

      // Optimistic restore sets tokens immediately so RouteGuard shows content
      expect(result.current.isAuthenticated).toBe(true);
      // Validation is in progress — uses stored tokens optimistically
      expect(result.current.isValidating).toBe(true);

      // Wait for async refresh to complete → new tokens stored
      await waitFor(() => {
        expect(result.current.tokens).toEqual(mockNewTokens);
      });

      expect(result.current.isValidating).toBe(false);
      expect(result.current.tokens).toEqual(mockNewTokens);
      expect(mockRefreshAccessToken).toHaveBeenCalledWith("refresh_456");
      expect(mockSaveTokens).toHaveBeenCalledWith(mockNewTokens);

      // Profile should be fetched with new access token
      await waitFor(() => {
        expect(mockFetchMe).toHaveBeenCalledWith(mockNewTokens.access);
      });
      expect(result.current.user).toEqual(mockUser);
    });
  });

  describe("scenario: invalid/expired refresh token (R1b)", () => {
    beforeEach(() => {
      mockGetTokens.mockReturnValue(mockTokens);
      mockRefreshAccessToken.mockRejectedValue({
        message: "Token is invalid or expired",
        status: 401,
      });
    });

    it("clears tokens and becomes unauthenticated after mount", async () => {
      const { result } = renderAuthProvider();

      expect(result.current.isValidating).toBe(true);

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
      });

      expect(result.current.isValidating).toBe(false);
      expect(result.current.tokens).toBeNull();
      expect(mockClearTokens).toHaveBeenCalled();
    });
  });

  describe("scenario: no tokens on mount (R1c)", () => {
    beforeEach(() => {
      mockGetTokens.mockReturnValue(null);
    });

    it("is immediately unauthenticated with isValidating=false", () => {
      const { result } = renderAuthProvider();

      expect(result.current.isValidating).toBe(false);
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.tokens).toBeNull();
      expect(mockRefreshAccessToken).not.toHaveBeenCalled();
    });
  });

  describe("scenario: network error on validation (R5a)", () => {
    beforeEach(() => {
      mockGetTokens.mockReturnValue(mockTokens);
      mockRefreshAccessToken.mockRejectedValue(
        new TypeError("Network request failed")
      );
    });

    it("clears tokens and session on network error", async () => {
      const { result } = renderAuthProvider();

      expect(result.current.isValidating).toBe(true);

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(false);
      });

      expect(result.current.isValidating).toBe(false);
      expect(result.current.tokens).toBeNull();
      expect(mockClearTokens).toHaveBeenCalled();
    });
  });

  describe("scenario: login during validation (R7a)", () => {
    beforeEach(() => {
      mockGetTokens.mockReturnValue(mockTokens);
    });

    it("login wins — session not cleared by late validation failure", async () => {
      // Make validation hang (deferred promise)
      let rejectValidation: (reason: unknown) => void;
      mockRefreshAccessToken.mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            rejectValidation = reject;
          })
      );

      // Make login API succeed
      mockApiLogin.mockResolvedValue(mockNewTokens);

      const { result } = renderAuthProvider();

      // Validation is in progress
      expect(result.current.isValidating).toBe(true);

      // Login happens during validation
      await act(async () => {
        await result.current.login({
          username: "john_doe",
          password: "securePass123",
        });
      });

      // Login succeeded — user is authenticated, isValidating is false
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isValidating).toBe(false);
      expect(mockSaveTokens).toHaveBeenCalledWith(mockNewTokens);

      // Now validation fails (late)
      mockClearTokens.mockClear();
      await act(async () => {
        rejectValidation(new Error("timeout"));
      });

      // Small delay to let the promise microtask queue drain
      await vi.waitFor(() => {
        // Login state must survive — clearTokens should NOT have been called
        expect(result.current.isAuthenticated).toBe(true);
      });

      // Ensure clearTokens was never called from the validation catch
      expect(mockClearTokens).not.toHaveBeenCalled();
    });
  });
});
