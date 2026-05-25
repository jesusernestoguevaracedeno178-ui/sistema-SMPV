import type { LoginCredentials, LoginResponse, ApiError, UserProfile } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || data.message || "Login failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

export async function fetchMe(accessToken: string): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/api/auth/me/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || data.message || "Failed to fetch profile",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}

export async function refreshAccessToken(refresh: string): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/auth/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw {
      message: data.detail || "Token refresh failed",
      status: response.status,
      detail: data.detail,
    } as ApiError;
  }

  return response.json();
}
