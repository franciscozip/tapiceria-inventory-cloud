import { supabase } from "./supabase";

const baseUrl = (
  (import.meta.env.VITE_API_URL as string | undefined)
  || (import.meta.env.VITE_API_BASE_URL as string | undefined)
  || "http://localhost:8000"
).replace(/\/$/, "");

export async function apiFetch(path: string, options: RequestInit = {}) {
  const session = (await supabase?.auth.getSession())?.data.session;
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (session?.access_token) {
    headers.set("Authorization", `Bearer ${session.access_token}`);
  }

  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.detail || "No fue posible completar la solicitud.");
  }
  return body;
}
