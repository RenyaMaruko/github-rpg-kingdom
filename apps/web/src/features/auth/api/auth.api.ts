import { client } from "../../../lib/api-client";
import type { AuthStatus } from "@github-rpg/shared";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export function getLoginUrl(): string {
  return `${API_URL}/auth/login`;
}

export async function fetchAuthMe(): Promise<AuthStatus> {
  const res = await client.auth.me.$get();
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  const data = await res.json();
  return data as AuthStatus;
}
