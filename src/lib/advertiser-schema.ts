import { z } from "zod";
import { businessFormSchema, toBusinessRow } from "./business-schema";

export const advertiserSchema = businessFormSchema.extend({
  email: z.string().trim().email("E-mail inválido").or(z.literal("")),
  website: z.string().trim().url("Informe um endereço https://").refine(v => !v || v.startsWith("https://"), "Use https://").or(z.literal("")),
  hours: z.record(z.string().trim().max(100)),
});

// Explicit projection: commercial fields must never come from an editing form.
export function toAdvertiserRow(input: unknown) {
  const f = advertiserSchema.parse(input);
  return { ...toBusinessRow(f), email: f.email || null, website: f.website || null, hours: f.hours };
}

export const promotionSchema = z.object({
  title: z.string().trim().min(2, "Informe o título").max(120),
  description: z.string().trim().max(2000),
  discount_label: z.string().trim().max(80),
  ends_at: z.string().datetime().nullable(),
});