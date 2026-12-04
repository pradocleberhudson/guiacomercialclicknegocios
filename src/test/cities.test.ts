import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// Integration checks: the public guide and registration form share these rows.
describe("New cities available to the public guide", () => {
  const cases = [
    { slug: "braganca-paulista", name: "Bragança Paulista" },
    { slug: "socorro", name: "Socorro" },
    { slug: "amparo", name: "Amparo" },
    { slug: "serra-negra", name: "Serra Negra" },
  ];

  for (const city of cases) {
    it(`${city.name} is active and belongs to São Paulo`, async () => {
      const url = import.meta.env["VITE_SUPABASE_URL"];
      const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
      if (!url || !key) throw new Error("Public backend configuration required for integration checks");
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
              headers.delete("Authorization");
            }
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          },
        },
      });
      const { data, error } = await client.from("cities").select("name, state, active").eq("slug", city.slug).single();
      expect(error).toBeNull();
      expect(data).toEqual({ name: city.name, state: "SP", active: true });
    });
  }
});