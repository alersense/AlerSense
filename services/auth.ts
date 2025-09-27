import { apiGet, apiPost } from "./client";

export type User = {
  id: string;
  name: string;
  email: string;
  city?: string;
  lat?: number;  
  lon?: number;  
};

// Login
export async function login(email: string, password: string): Promise<{ token: string|null; user: User }> {
  const res = await apiPost<any>("/auth/login", { email, password });
  return {
    token: res.token ?? null,
    user: res.user
  };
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
export function signIn(email: string, password: string) {
  return login(email, password); 
}