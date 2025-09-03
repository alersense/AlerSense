import { api } from "./client";

export type User = { id: string; name: string; email: string; city?: string };

export async function login(email: string, password: string) {
  return api<{ token: string; user?: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function register(payload: any) {
  return api<{ token: string; user?: User }>("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function me(token: string) {
  return api<User>("/me", {}, token);
}