import { apiClient } from "../../../lib/api-client";
import type { AuthStatus } from "@github-rpg/shared";

const API_URL = import.meta.env.VITE_API_URL || "";

export function getLoginUrl(): string {
  return `${API_URL}/auth/login`;
}

export async function fetchAuthMe(): Promise<AuthStatus> {
  return apiClient<AuthStatus>("/auth/me");
}
