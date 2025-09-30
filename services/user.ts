import { API_URL } from "./client";

export async function updateProfile(payload: {
  email: string;
  name?: string;
  age?: number;
  allergies?: string[];
  conditions?: string[];
  city?: string;
  lat?: number;
  lon?: number;
}) {
  const res = await fetch(`${API_URL}/user/update-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update profile");
  return res.json();
}

export async function updatePassword(
  email: string,
  oldPassword: string,
  newPassword: string
) {
  const res = await fetch(`${API_URL}/user/update-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, oldPassword, newPassword }),
  });

  const data = await res.json(); // backend’in mesajını yakala

  if (!res.ok) {
    // backend’den dönen error mesajını frontend’e yansıt
    throw new Error(data.error || "Failed to update password");
  }

  return data;
}

