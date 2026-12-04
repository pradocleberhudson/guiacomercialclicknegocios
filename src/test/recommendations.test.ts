import { describe, expect, it } from "vitest";
import { resolveRecommendations } from "@/lib/recommendations";
import type { BusinessCardData } from "@/lib/public.functions";

function business(id: string, name: string, isDemo = false): BusinessCardData {
  return {
    id,
    slug: id,
    name,
    short_description: "Descrição",
    logo_url: null,
    cover_url: null,
    whatsapp: null,
    phone: null,
    is_demo: isDemo,
    view_count: 0,
    plan_expires_at: null,
    approved_at: null,
    created_at: "2026-12-04T00:00:00Z",
    city: { name: "Pinhalzinho", slug: "pinhalzinho" },
    category: null,
    subcategory: null,
    plan: null,
  };
}

describe("AI recommendation safety rules", () => {
  it("only displays IDs that resolve to companies present in the guide", () => {
    const actual = business("real-1", "Empresa real");
    const output = JSON.stringify({
      recomendacoes: [
        { business_id: "invented-id", motivo: "Empresa inventada pelo modelo" },
        { business_id: "real-1", motivo: "Oferece o serviço descrito" },
      ],
    });

    const result = resolveRecommendations(output, [actual]);
    expect(result.map((item) => item.business.id)).toEqual(["real-1"]);
    expect(result[0]?.reason).toBe("Oferece o serviço descrito");
  });

  it("never displays a demo company even when the model selects its ID", () => {
    const demo = business("demo-1", "Exemplo: empresa", true);
    const output = JSON.stringify({ recomendacoes: [{ business_id: "demo-1", motivo: "Combina com o pedido" }] });

    expect(resolveRecommendations(output, [demo])).toEqual([]);
  });

  it("removes duplicate company recommendations and preserves model order", () => {
    const first = business("real-1", "Primeira");
    const second = business("real-2", "Segunda");
    const output = JSON.stringify({
      recomendacoes: [
        { business_id: "real-2", motivo: "Segunda opção" },
        { business_id: "real-2", motivo: "Repetida" },
        { business_id: "real-1", motivo: "Primeira opção" },
      ],
    });

    expect(resolveRecommendations(output, [first, second]).map((item) => item.business.id)).toEqual(["real-2", "real-1"]);
  });
});
