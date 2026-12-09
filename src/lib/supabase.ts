import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Lovable Cloud writes these to .env when Cloud is enabled. Only the publishable
// (anon) key is ever used in the browser; row-level security does the rest.
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
  import.meta.env["VITE_SUPABASE_ANON_KEY"]) as string | undefined;

export const isBackendConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** The shared browser client, or null when the backend isn't connected yet. */
export function getSupabase(): SupabaseClient | null {
  if (!isBackendConfigured) return null;
  client ??= createClient(url!, key!, {
    auth: {
      persistSession: typeof window !== "undefined",
      autoRefreshToken: typeof window !== "undefined",
      storageKey: "trackpoint-auth",
    },
  });
  return client;
}

export function requireSupabase(): SupabaseClient {
  const c = getSupabase();
  if (!c) throw new Error("Backend not connected. Enable Lovable Cloud for this project.");
  return c;
}

export const supabaseUrl = url ?? "";
