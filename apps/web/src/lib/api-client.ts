import { hc } from "hono/client";
import type { AppType } from "@github-rpg/api";
import { getToken, removeToken } from "./auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

/**
 * Custom fetch that adds Authorization header and handles 401 responses.
 */
const authFetch: typeof globalThis.fetch = async (input, init) => {
  const token = getToken();

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await globalThis.fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    removeToken();
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  return response;
};

/**
 * Type-safe Hono RPC client.
 * Usage: const res = await client.auth.me.$get();
 */
export const client = hc<AppType>(API_URL, {
  fetch: authFetch,
});

/**
 * Legacy apiClient for gradual migration. Uses raw fetch under the hood.
 * Prefer using the typed `client` (Hono RPC) for new code.
 */
export async function apiClient<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeToken();
      window.location.href = "/login";
      throw new Error("Unauthorized");
    }
    throw new Error(`API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
