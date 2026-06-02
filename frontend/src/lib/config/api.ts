import { fetchMe } from "../auth/api";
import type { ApiError, UserPreferences } from "./types";
import type { UserProfile } from "../auth/types";

export { fetchMe };

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Change the current user's password.
 * POST /api/auth/me/change-password/
 */
export async function changePassword(
  accessToken: string,
  oldPassword: string,
  newPassword: string,
): Promise<{ detail: string }> {
  const response = await fetch(`${API_URL}/api/auth/me/change-password/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      old_password: oldPassword,
      new_password: newPassword,
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    // Extract the first field-level error message, or use the detail/generic message
    const errorMessage = extractFirstError(data);

    throw {
      message: errorMessage || data.detail || data.message || "Password change failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

/** Extract the first field-level error message from a DRF-style error response. */
function extractFirstError(data: Record<string, unknown>): string | undefined {
  for (const value of Object.values(data)) {
    if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
      return value[0];
    }
  }
  return undefined;
}

/**
 * Update the current user's email.
 * PATCH /api/auth/me/
 */
export async function updateEmail(
  accessToken: string,
  email: string,
): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/api/auth/me/`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errorMessage = extractFirstError(data);
    throw {
      message: errorMessage || data.detail || data.message || "Email update failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

/**
 * Update the current user's username.
 * PATCH /api/auth/me/
 */
export async function updateUsername(
  accessToken: string,
  username: string,
): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/api/auth/me/`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ username }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errorMessage = extractFirstError(data);
    throw {
      message: errorMessage || data.detail || data.message || "Username update failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

/**
 * Fetch user preferences.
 * GET /api/auth/me/preferences/
 */
export async function fetchPreferences(accessToken: string): Promise<UserPreferences> {
  const response = await fetch(`${API_URL}/api/auth/me/preferences/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || data.message || "Failed to fetch preferences",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

/**
 * Update user preferences (partial).
 * PATCH /api/auth/me/preferences/
 */
export async function updatePreferences(
  accessToken: string,
  prefs: Partial<UserPreferences>,
): Promise<UserPreferences> {
  const response = await fetch(`${API_URL}/api/auth/me/preferences/`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(prefs),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errorMessage = extractFirstError(data);
    throw {
      message: errorMessage || data.detail || data.message || "Preferences update failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}
