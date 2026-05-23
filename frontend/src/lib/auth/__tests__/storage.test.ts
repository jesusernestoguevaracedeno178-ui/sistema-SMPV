import { describe, it, expect, beforeEach } from "vitest";
import { saveTokens, getTokens, clearTokens } from "../storage";
import type { AuthTokens } from "../types";

const STORAGE_KEY = "auth_tokens";

const validTokens: AuthTokens = {
  access: "access_token_123",
  refresh: "refresh_token_456",
};

describe("storage", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  describe("saveTokens", () => {
    it("stores serialized AuthTokens in sessionStorage under 'auth_tokens'", () => {
      saveTokens(validTokens);

      const raw = sessionStorage.getItem(STORAGE_KEY);
      expect(raw).toBe(JSON.stringify(validTokens));
    });
  });

  describe("getTokens", () => {
    it("returns parsed AuthTokens when valid data is stored", () => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(validTokens));

      const result = getTokens();
      expect(result).toEqual(validTokens);
    });

    it("returns null when nothing is stored", () => {
      const result = getTokens();
      expect(result).toBeNull();
    });

    it("returns null on malformed JSON", () => {
      sessionStorage.setItem(STORAGE_KEY, "not-valid-json");

      const result = getTokens();
      expect(result).toBeNull();
    });
  });

  describe("clearTokens", () => {
    it("removes the item from sessionStorage", () => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(validTokens));

      clearTokens();

      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });
});
