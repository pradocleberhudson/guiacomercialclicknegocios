import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { resolvePublicBackend } from "./backend-config";

/** Read-only publishable client for server functions (public data under RLS). */
export function createPublicClient() {
  const { url, key } = resolvePublicBackend(
    { url: process.env["SUPABASE_URL"], key: process.env["SUPABASE_PUBLISHABLE_KEY"] },
    { url: import.meta.env["VITE_SUPABASE_URL"], key: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] },
  );
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
