// services/client.ts
export const API_URL =
  (process.env.EXPO_PUBLIC_API_URL || "http://192.168.2.69:3333").replace(/\/+$/, "");

type Json = Record<string, unknown> | unknown[] | string | number | boolean | null;

function joinURL(base: string, path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

async function parseBody(res: Response) {
  // 204 veya boş gövde durumları
  if (res.status === 204 || res.headers.get("content-length") === "0") return null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try {
      return await res.json();
    } catch {
      // Sunucu JSON başlığı atıp boş/bozuk döndüyse:
      const text = await res.text().catch(() => "");
      return text || null;
    }
  }
  // JSON değilse düz metin döndür
  return await res.text().catch(() => null);
}

export type ApiOptions = RequestInit & {
  token?: string | null;
  timeoutMs?: number; // default 15s
};

export async function api<T = Json>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { token, timeoutMs = 15000, headers: h, ...rest } = opts;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(h as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const url = joinURL(API_URL, path);
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...rest, headers, signal: ac.signal });
    const body = await parseBody(res);
    if (!res.ok) {
      const msg = typeof body === "string" ? body : (body as any)?.error || "";
      throw new Error(`${res.status} ${res.statusText}${msg ? ` - ${msg}` : ""}`);
    }
    return body as T;
  } finally {
    clearTimeout(id);
  }
}

// Şeker fonksiyonlar
export const apiGet = <T = Json>(path: string, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "GET" });

export const apiPost = <T = Json>(path: string, body?: unknown, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "POST", body: body ? JSON.stringify(body) : undefined });

export const apiPut =  <T = Json>(path: string, body?: unknown, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "PUT", body: body ? JSON.stringify(body) : undefined });

export const apiDel =  <T = Json>(path: string, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "DELETE" });