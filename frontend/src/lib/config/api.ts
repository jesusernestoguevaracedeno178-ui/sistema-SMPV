import { fetchMe } from "../auth/api";
import type { ApiError } from "./types";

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
