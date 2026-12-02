import { z } from "zod";

const name = z.string().trim().min(2, "Informe ao menos 2 caracteres").max(120);
const text = (max = 4000) => z.string().trim().max(max).nullable().transform(v => v || null);
const url = z.string().trim().max(2000).refine(v => !v || /^https:\/\//.test(v) || /^\/(?!\/)/.test(v), "Use https:// ou um endereço interno").nullable().transform(v => v || null);
const social = z.string().trim().max(500).refine(v => !v || /^https:\/\//.test(v), "Use um endereço https://").nullable().transform(v => v || null);
const uuid = z.string().uuid("Escolha uma opção");
const optionalId = uuid.or(z.literal("")).nullable().transform(v => v || null);
const date = z.string().datetime().or(z.literal("")).nullable().transform(v => v || null);
const ordered = { active: z.boolean(), sort_order: z.coerce.number().int().min(0) };
const identity = { name, slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens") };
const schedule = { starts_at: date, ends_at: date };
const validPeriod = (v: { starts_at: string | null; ends_at: string | null }) => !v.starts_at || !v.ends_at || new Date(v.ends_at) > new Date(v.starts_at);
export const adminSchemas = {
  cities: z.object({ ...identity, ...ordered, state: z.string().trim().length(2).transform(v => v.toUpperCase()), description: text(), seo_text: text(12000), image_url: url }).strict(),
  categories: z.object({ ...identity, ...ordered, description: text(), icon: z.string().trim().min(1).max(80), image_url: url }).strict(),
  subcategories: z.object({ ...identity, ...ordered, category_id: uuid }).strict(),
  plans: z.object({ ...identity, ...ordered, description: text(), price_cents: z.coerce.number().int().min(0), duration_days: z.coerce.number().int().positive(), features: z.array(z.string().trim().min(1).max(300)).max(30), priority: z.coerce.number().int().min(0), highlighted: z.boolean() }).strict(),
  banners: z.object({ title: name, subtitle: text(500), image_url: url, link_url: url, placement: z.enum(["home", "city", "category", "search"]), city_id: optionalId, category_id: optionalId, business_id: optionalId, advertiser_name: text(120), ...schedule, active: z.boolean() }).strict().refine(validPeriod, { message: "O fim deve ser posterior ao início", path: ["ends_at"] }),
  promotions: z.object({ title: z.string().trim().min(3).max(120), description: text(600), discount_label: text(80), business_id: uuid, ...schedule, active: z.boolean() }).strict().refine(validPeriod, { message: "O fim deve ser posterior ao início", path: ["ends_at"] }),
  portal_settings: z.object({ site_name: name, slogan: z.string().trim().min(2).max(300), contact_whatsapp: text(30), contact_phone: text(30), contact_email: z.string().trim().email("E-mail inválido").or(z.literal("")).nullable().transform(v => v || null), instagram: social, facebook: social, youtube: social, tiktok: social, about: text(12000) }).strict(),
};
export const adminResourceSchema = z.enum(["cities", "categories", "subcategories", "plans", "banners", "promotions", "leads", "portal_settings"]);
export type AdminResource = z.infer<typeof adminResourceSchema>;
export type EditableResource = keyof typeof adminSchemas;
export function assertAdminRole(isAdmin: boolean | null) {
  if (isAdmin !== true) throw new Error("Acesso restrito à administração.");
}
export function parseAdminForm(resource: AdminResource, form: unknown) {
  if (resource === "leads") throw new Error("Contatos não podem ser alterados.");
  return adminSchemas[resource].parse(form);
}
export const adminDeleteSchema = z.object({ resource: z.enum(["banners", "promotions", "leads"]), id: uuid });
