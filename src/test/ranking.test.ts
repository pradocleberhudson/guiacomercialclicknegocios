import { describe, expect, it } from "vitest";
import { isSponsored, rankBusinesses } from "@/lib/ranking";

const now = new Date("2026-11-20T12:00:00Z");
const premium = { slug: "premium", name: "Premium", priority: 20 };
const free = { slug: "gratuito", name: "Gratuito", priority: 0 };

describe("ranking rules", () => {
  it("a paid plan stops counting as sponsored after it expires", () => {
    expect(isSponsored({ plan: premium, plan_expires_at: "2026-11-19T00:00:00Z" }, now)).toBe(false);
    expect(isSponsored({ plan: premium, plan_expires_at: "2026-12-19T00:00:00Z" }, now)).toBe(true);
  });

  it("the free plan is never sponsored", () => {
    expect(isSponsored({ plan: free, plan_expires_at: null }, now)).toBe(false);
  });

  it("a better name match beats sponsorship in relevance order", () => {
    const list = [
      { name: "Pizzaria Bella", plan: premium, plan_expires_at: null, view_count: 0 },
      { name: "Padaria Pão Quente", plan: free, plan_expires_at: null, view_count: 0 },
    ];
    expect(rankBusinesses(list, "relevancia", "padaria", now)[0]?.name).toBe("Padaria Pão Quente");
    expect(rankBusinesses(list, "relevancia", "", now)[0]?.name).toBe("Pizzaria Bella");
  });
});
