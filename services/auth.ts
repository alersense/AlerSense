import { apiGet, apiPost } from "./client";

export type User = { id: string; name: string; email: string; city?: string };

// Login
export function login(email: string, password: string) {
  return apiPost<{ token: string; user?: User }>("/auth/login", { email, password });
}

// Register
export function register(payload: Record<string, unknown>) {
  return apiPost<{ token: string; user?: User }>("/users", payload);
}

// Me
export function me(token: string) {
  return apiGet<User>("/me", { token }); // token opts içinde
}

// Email exists
export function checkEmail(email: string) {
  return apiGet<{ exists: boolean }>(`/users/exists?email=${encodeURIComponent(email)}`);
}
