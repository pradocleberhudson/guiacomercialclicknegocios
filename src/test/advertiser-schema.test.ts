import { describe, it, expect } from "vitest";
import { toAdvertiserRow } from "@/lib/advertiser-schema";

describe("advertiser editing boundary", () => {
  it("editing a business cannot change approval, ownership, plan or counters", () => {
    const row = toAdvertiserRow({
      name: "Loja da Serra", city_id: "00000000-0000-4000-8000-000000000001", category_id: "00000000-0000-4000-8000-000000000002",
      subcategory_id: "", phone: "", whatsapp: "", address: "", cep: "", short_description: "", description: "", instagram: "", facebook: "", google_maps_url: "", email: "", website: "", hours: { seg: "08:00–18:00" },
      status: "approved", owner_id: "attacker", plan_id: "premium", plan_expires_at: "2099-01-01", view_count: 999, whatsapp_clicks: 999,
    });
    expect(row.name).toBe("Loja da Serra");
    expect(row.hours["seg"]).toBe("08:00–18:00");
    for (const key of ["status", "owner_id", "plan_id", "plan_expires_at", "view_count", "whatsapp_clicks"]) expect(row).not.toHaveProperty(key);
  });
});