import type { AdminResource, EditableResource } from "./admin-schema";
export type AdminRecord = Record<string, string | number | boolean | null | string[]> & { id: string | number };
export type AdminField = { key: string; label: string; type?: "textarea" | "number" | "money" | "toggle" | "date" | "select" | "features"; options?: string; default?: string | boolean | number };
const identity: AdminField[] = [{ key: "name", label: "Nome" }, { key: "slug", label: "Endereço da página" }];
const ordered: AdminField[] = [{ key: "sort_order", label: "Ordem", type: "number", default: 0 }, { key: "active", label: "Ativo", type: "toggle", default: true }];
const description: AdminField = { key: "description", label: "Descrição", type: "textarea" };
const image: AdminField = { key: "image_url", label: "Endereço da imagem" };
const schedule: AdminField[] = [{ key: "starts_at", label: "Início", type: "date" }, { key: "ends_at", label: "Fim", type: "date" }, { key: "active", label: "Ativo", type: "toggle", default: true }];
export const adminFields: Record<EditableResource, AdminField[]> = {
 cities: [...identity, { key: "state", label: "Estado (UF)", default: "SP" }, description, { key: "seo_text", label: "Texto da cidade", type: "textarea" }, image, ...ordered],
 categories: [...identity, description, { key: "icon", label: "Ícone", type: "select", options: "icons", default: "Store" }, image, ...ordered],
 subcategories: [...identity, { key: "category_id", label: "Categoria", type: "select", options: "categories" }, ...ordered],
 plans: [...identity, description, { key: "price_cents", label: "Preço (R$)", type: "money", default: 0 }, { key: "duration_days", label: "Duração (dias)", type: "number", default: 30 }, { key: "priority", label: "Prioridade", type: "number", default: 0 }, { key: "features", label: "Benefícios", type: "features" }, { key: "highlighted", label: "Destacar plano", type: "toggle", default: false }, ...ordered],
 banners: [{ key: "title", label: "Título" }, { key: "subtitle", label: "Subtítulo" }, image, { key: "link_url", label: "Link de destino" }, { key: "placement", label: "Exibir em", type: "select", options: "placements", default: "home" }, { key: "city_id", label: "Cidade", type: "select", options: "cities" }, { key: "category_id", label: "Categoria", type: "select", options: "categories" }, { key: "business_id", label: "Empresa", type: "select", options: "businesses" }, { key: "advertiser_name", label: "Anunciante" }, ...schedule],
 promotions: [{ key: "title", label: "Título" }, description, { key: "discount_label", label: "Desconto / oferta" }, { key: "business_id", label: "Empresa", type: "select", options: "businesses" }, ...schedule],
 portal_settings: [{ key: "site_name", label: "Nome do portal" }, { key: "slogan", label: "Slogan" }, { key: "contact_whatsapp", label: "WhatsApp" }, { key: "contact_phone", label: "Telefone" }, { key: "contact_email", label: "E-mail" }, { key: "instagram", label: "Instagram" }, { key: "facebook", label: "Facebook" }, { key: "youtube", label: "YouTube" }, { key: "tiktok", label: "TikTok" }, { key: "about", label: "Sobre o portal", type: "textarea" }],
};
export const adminLabels: Record<AdminResource, string> = { cities: "Cidades", categories: "Categorias", subcategories: "Subcategorias", plans: "Planos", banners: "Banners", promotions: "Promoções", leads: "Contatos", portal_settings: "Configurações" };
export function initialAdminForm(resource: EditableResource, row?: AdminRecord): Record<string, unknown> {
 return Object.fromEntries(adminFields[resource].map(f => [f.key, row?.[f.key] ?? f.default ?? (f.type === "features" ? [] : "")]));
}
