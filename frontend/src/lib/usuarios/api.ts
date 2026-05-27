import type { User, CreateUserPayload, AssignedCounts, UserOption } from "./types";

const BASE_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/auth`;

export async function fetchUsers(token: string): Promise<User[]> {
  const res = await fetch(`${BASE_URL}/users/`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al cargar usuarios");
  }
  return res.json();
}

export async function deleteUser(id: number, token: string, replacementUserId?: number): Promise<AssignedCounts | void> {
  const body: Record<string, number> = {};
  if (replacementUserId !== undefined) {
    body.replacement_user_id = replacementUserId;
  }
  const res = await fetch(`${BASE_URL}/users/${id}/`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const bodyErr = await res.json().catch(() => ({}));
    throw new Error(bodyErr.error || bodyErr.detail || "Error al eliminar usuario");
  }
  // If response has body, return the reassigned object (200 with counts)
  const contentType = res.headers?.get ? res.headers.get("content-type") : null;
  if (contentType && contentType.includes("application/json")) {
    const data = await res.json();
    return data.reassigned as AssignedCounts;
  }
}

export async function createUser(payload: CreateUserPayload, token: string): Promise<User> {
  const res = await fetch(`${BASE_URL}/users/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al crear usuario");
  }
  return res.json();
}

export async function fetchUsersByRole(rol: string, token: string): Promise<UserOption[]> {
  const res = await fetch(`${BASE_URL}/users-by-role/${rol}/`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al cargar usuarios por rol");
  }
  return res.json();
}

export async function fetchAssignedCounts(id: number, token: string): Promise<AssignedCounts> {
  const res = await fetch(`${BASE_URL}/users/${id}/assigned-counts/`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.detail || "Error al cargar conteos");
  }
  return res.json();
}
