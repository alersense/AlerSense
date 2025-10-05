// services/client.ts


export const API_URL = (process.env.EXPO_PUBLIC_API_URL).replace(/\/+$/, "");

function normalizeBase(u: string) {
  return (u || "").replace(/\s+/g, "").replace(/\/+$/, "");
}



type Json = Record<string, unknown> | unknown[] | string | number | boolean | null;


function joinURL(base: string, path: string) {
  const b = normalizeBase(base);
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`.replace(/([^:]\/)\/+/g, "$1");
}

async function parseBody(res: Response) {
  if ([204, 205, 304].includes(res.status)) return null;

  const ct = (res.headers.get("content-type") || "").toLowerCase();

  const text = await res.text().catch(() => "");

  if (!text) return null;

  if (ct.includes("application/json") || ct.includes("+json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  return text; 
}

export type ApiOptions = RequestInit & {
  token?: string | null;
  timeoutMs?: number; 
};

export async function api<T = Json>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { token, timeoutMs = 15000, headers: h, ...rest } = opts;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(h as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = joinURL(API_URL, path);

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...rest, headers, signal: ac.signal });
    const body = await parseBody(res);

    if (!res.ok) {
      const serverMsg =
        (typeof body === "string" ? body : (body as any)?.error || (body as any)?.message) || "";
      const pretty = `${res.status} ${res.statusText}${serverMsg ? ` - ${serverMsg}` : ""}`;
      throw new Error(pretty);
    }

    return body as T;
  } finally {
    clearTimeout(timer);
  }
}


export const apiGet = <T = Json>(path: string, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "GET" });

export const apiPost = <T = Json>(path: string, body?: unknown, opts: ApiOptions = {}) =>
  api<T>(path, {
    ...opts,
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

export const apiPut = <T = Json>(path: string, body?: unknown, opts: ApiOptions = {}) =>
  api<T>(path, {
    ...opts,
    method: "PUT",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

export const apiPatch = <T = Json>(path: string, body?: unknown, opts: ApiOptions = {}) =>
  api<T>(path, {
    ...opts,
    method: "PATCH",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

export const apiDel = <T = Json>(path: string, opts: ApiOptions = {}) =>
  api<T>(path, { ...opts, method: "DELETE" });
