import { z } from "zod";
import type { BusinessCardData } from "@/lib/public.functions";

export const RECOMMENDATION_ERROR_MESSAGE =
  "Não foi possível concluir a busca inteligente agora. Tente novamente ou use a busca comum.";

export const recommendationRequestSchema = z
  .object({
    query: z
      .string()
      .trim()
      .min(8, "Conte um pouco mais sobre o produto ou serviço que você procura.")
      .max(500, "Use até 500 caracteres na descrição."),
    cidade: z.string().trim().max(80).regex(/^[a-z0-9-]*$/).optional(),
  })
  .strict();

export type RecommendationRequest = z.infer<typeof recommendationRequestSchema>;

const recommendationOutputSchema = z
  .object({
    recomendacoes: z
      .array(
        z
          .object({
            business_id: z.string().trim().min(1).max(80),
            motivo: z.string().trim().min(1).max(280),
          })
          .strict(),
      )
      .max(4),
  })
  .strict();

export type Recommendation = {
  business: BusinessCardData;
  reason: string;
};

export type RecommendationResponse =
  | { status: "success"; recommendations: Recommendation[] }
  | { status: "error"; message: string };

/** Accept model output only when every displayed ID resolves to a real, non-demo public card. */
export function resolveRecommendations(text: string, businesses: BusinessCardData[]): Recommendation[] {
  const parsed = recommendationOutputSchema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new Error("Formato de recomendação inválido");

  const available = new Map(businesses.filter((business) => !business.is_demo).map((business) => [business.id, business]));
  const seen = new Set<string>();
  const recommendations: Recommendation[] = [];

  for (const item of parsed.data.recomendacoes) {
    const business = available.get(item.business_id);
    if (!business || seen.has(item.business_id)) continue;
    seen.add(item.business_id);
    recommendations.push({ business, reason: item.motivo });
    if (recommendations.length === 4) break;
  }

  return recommendations;
}
