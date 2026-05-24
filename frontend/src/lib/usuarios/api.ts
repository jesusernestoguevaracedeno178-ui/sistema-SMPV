import type { User, CreateUserPayload } from "./types";

const BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/auth`;

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const tokens = localStorage.getItem("auth_tokens");
  if (!tokens) return {};
  const { access } = JSON.parse(tokens);
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${access}`,
  };
}

export async function fetchUsers(): Promise<User[]> {
  const res = await fetch(`${BASE_URL}/users/`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al cargar usuarios");
  }
  return res.json();
}

export async function deleteUser(id: number): Promise<void> {
  const res = await fetch(`${BASE_URL}/users/${id}/`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al eliminar usuario");
  }
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const res = await fetch(`${BASE_URL}/users/`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al crear usuario");
  }
  return res.json();
}
