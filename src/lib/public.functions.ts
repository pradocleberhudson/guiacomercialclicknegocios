import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { createPublicClient } from "./public-client";
import { rankBusinesses, isSponsored, type SortMode } from "./ranking";

export const BUSINESS_CARD_SELECT =
  "id, slug, name, short_description, logo_url, cover_url, whatsapp, phone, is_demo, view_count, plan_expires_at, approved_at, created_at, city:cities!inner(name, slug), category:categories(name, slug, icon), subcategory:subcategories(name, slug), plan:plans(slug, name, priority)";

export type BusinessCardData = {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  whatsapp: string | null;
  phone: string | null;
  is_demo: boolean;
  view_count: number;
  plan_expires_at: string | null;
  approved_at: string | null;
  created_at: string;
  city: { name: string; slug: string };
  category: { name: string; slug: string; icon: string } | null;
  subcategory: { name: string; slug: string } | null;
  plan: { slug: string; name: string; priority: number } | null;
};

export type CityData = {
  id: string;
  slug: string;
  name: string;
  state: string;
  description: string | null;
  seo_text: string | null;
  image_url: string | null;
};

export type CategoryData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  image_url: string | null;
  subcategories: Array<{ id: string; slug: string; name: string }>;
};

export type PromotionData = {
  id: string;
  title: string;
  description: string | null;
  discount_label: string | null;
  ends_at: string | null;
  business: { slug: string; name: string; is_demo: boolean; city: { name: string } | null } | null;
};

export type BannerData = {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
  advertiser_name: string | null;
};

function sanitizeQuery(q: string): string {
  return q.replace(/[%,()*\\]/g, " ").trim().slice(0, 80);
}

async function loadCities(sb: ReturnType<typeof createPublicClient>): Promise<CityData[]> {
  const { data, error } = await sb
    .from("cities")
    .select("id, slug, name, state, description, seo_text, image_url")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function loadCategories(sb: ReturnType<typeof createPublicClient>): Promise<CategoryData[]> {
  const { data, error } = await sb
    .from("categories")
    .select("id, slug, name, description, icon, image_url, subcategories(id, slug, name, sort_order, active)")
    .eq("active", true)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    icon: c.icon,
    image_url: c.image_url,
    subcategories: (c.subcategories ?? [])
      .filter((s) => s.active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({ id: s.id, slug: s.slug, name: s.name })),
  }));
}

async function loadBanners(
  sb: ReturnType<typeof createPublicClient>,
  placement: "home" | "city" | "category" | "search",
  opts: { cityId?: string; categoryId?: string } = {},
): Promise<BannerData[]> {
  let q = sb
    .from("banners")
    .select("id, title, subtitle, image_url, link_url, advertiser_name, city_id, category_id")
    .eq("placement", placement)
    .limit(6);
  if (opts.cityId) q = q.or(`city_id.is.null,city_id.eq.${opts.cityId}`);
  if (opts.categoryId) q = q.or(`category_id.is.null,category_id.eq.${opts.categoryId}`);
  const { data } = await q;
  return (data ?? []).map(({ city_id: _c, category_id: _k, ...b }) => b);
}

async function loadPromotions(sb: ReturnType<typeof createPublicClient>, citySlug?: string): Promise<PromotionData[]> {
  const sel = citySlug
    ? "id, title, description, discount_label, ends_at, business:businesses!inner(slug, name, is_demo, city:cities!inner(name, slug))"
    : "id, title, description, discount_label, ends_at, business:businesses(slug, name, is_demo, city:cities(name, slug))";
  let q = sb.from("promotions").select(sel).order("created_at", { ascending: false }).limit(6);
  if (citySlug) q = q.eq("business.city.slug", citySlug);
  const { data } = await q;
  return (data ?? []) as unknown as PromotionData[];
}

export const getPortalSettings = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data } = await sb
    .from("portal_settings")
    .select("site_name, slogan, contact_whatsapp, contact_email, contact_phone, instagram, facebook, about")
    .eq("id", 1)
    .maybeSingle();
  return data;
});

export const getHomeData = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const [cities, categories, bizRes, promotions, banners] = await Promise.all([
    loadCities(sb),
    loadCategories(sb),
    sb.from("businesses").select(BUSINESS_CARD_SELECT).eq("status", "approved").limit(300),
    loadPromotions(sb),
    loadBanners(sb, "home"),
  ]);
  const all = (bizRes.data ?? []) as unknown as BusinessCardData[];
  const featured = rankBusinesses(all.filter((b) => isSponsored(b)), "relevancia").slice(0, 8);
  const popular = rankBusinesses(all, "popularidade").slice(0, 4);
  const newest = rankBusinesses(all, "recentes").slice(0, 4);
  return { cities, categories, featured, popular, newest, promotions, banners, total: all.length };
});

export const getFilters = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const [cities, categories] = await Promise.all([loadCities(sb), loadCategories(sb)]);
  return { cities, categories };
});

export const getCityPage = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => ({ slug: String(input.slug).slice(0, 80) }))
  .handler(async ({ data }) => {
    const sb = createPublicClient();
    const { data: city } = await sb
      .from("cities")
      .select("id, slug, name, state, description, seo_text, image_url")
      .eq("slug", data.slug)
      .eq("active", true)
      .maybeSingle();
    if (!city) throw notFound();
    const [categories, bizRes, promotions, banners] = await Promise.all([
      loadCategories(sb),
      sb.from("businesses").select(BUSINESS_CARD_SELECT).eq("status", "approved").eq("city_id", city.id).limit(300),
      loadPromotions(sb, city.slug),
      loadBanners(sb, "city", { cityId: city.id }),
    ]);
    const businesses = rankBusinesses((bizRes.data ?? []) as unknown as BusinessCardData[], "relevancia");
    const featured = businesses.filter((b) => isSponsored(b)).slice(0, 6);
    const counts: Record<string, number> = {};
    for (const b of businesses) if (b.category) counts[b.category.slug] = (counts[b.category.slug] ?? 0) + 1;
    return { city, categories, businesses, featured, promotions, banners, counts };
  });

export const getCategoryPage = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => ({ slug: String(input.slug).slice(0, 80) }))
  .handler(async ({ data }) => {
    const sb = createPublicClient();
    const categories = await loadCategories(sb);
    const category = categories.find((c) => c.slug === data.slug);
    if (!category) throw notFound();
    const [bizRes, cities, banners] = await Promise.all([
      sb.from("businesses").select(BUSINESS_CARD_SELECT).eq("status", "approved").eq("category_id", category.id).limit(300),
      loadCities(sb),
      loadBanners(sb, "category", { categoryId: category.id }),
    ]);
    const businesses = rankBusinesses((bizRes.data ?? []) as unknown as BusinessCardData[], "relevancia");
    return { category, businesses, cities, banners };
  });

export type SearchInput = {
  q?: string;
  cidade?: string;
  categoria?: string;
  sub?: string;
  ordem?: SortMode;
  patrocinados?: boolean;
};

export const searchBusinesses = createServerFn({ method: "GET" })
  .inputValidator((input: SearchInput) => input)
  .handler(async ({ data }) => {
    const sb = createPublicClient();
    const catSel = data.categoria ? "category:categories!inner(name, slug, icon)" : "category:categories(name, slug, icon)";
    const subSel = data.sub ? "subcategory:subcategories!inner(name, slug)" : "subcategory:subcategories(name, slug)";
    const select = BUSINESS_CARD_SELECT.replace("category:categories(name, slug, icon)", catSel).replace(
      "subcategory:subcategories(name, slug)",
      subSel,
    );
    let q = sb.from("businesses").select(select).eq("status", "approved").limit(300);
    if (data.cidade) q = q.eq("city.slug", data.cidade);
    if (data.categoria) q = q.eq("category.slug", data.categoria);
    if (data.sub) q = q.eq("subcategory.slug", data.sub);
    const term = sanitizeQuery(data.q ?? "");
    if (term) {
      const like = `%${term}%`;
      q = q.or(`name.ilike.${like},short_description.ilike.${like},description.ilike.${like},keywords.ilike.${like}`);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    let list = (rows ?? []) as unknown as BusinessCardData[];
    if (data.patrocinados) list = list.filter((b) => isSponsored(b));
    return rankBusinesses(list, data.ordem ?? "relevancia", term);
  });

export const getBusinessPage = createServerFn({ method: "GET" })
  .inputValidator((input: { slug: string }) => ({ slug: String(input.slug).slice(0, 160) }))
  .handler(async ({ data }) => {
    const sb = createPublicClient();
    const { data: biz } = await sb
      .from("businesses")
      .select(
        "id, slug, name, short_description, description, address, cep, phone, whatsapp, email, instagram, facebook, website, google_maps_url, latitude, longitude, logo_url, cover_url, hours, is_demo, view_count, plan_expires_at, approved_at, created_at, category_id, city_id, city:cities(name, slug, state), category:categories(name, slug, icon), subcategory:subcategories(name, slug), plan:plans(slug, name, priority), business_images(id, url, position)",
      )
      .eq("slug", data.slug)
      .eq("status", "approved")
      .maybeSingle();
    if (!biz) throw notFound();
    const [relRes, promoRes] = await Promise.all([
      biz.category_id
        ? sb
            .from("businesses")
            .select(BUSINESS_CARD_SELECT)
            .eq("status", "approved")
            .eq("category_id", biz.category_id)
            .neq("id", biz.id)
            .limit(30)
        : Promise.resolve({ data: [] }),
      sb
        .from("promotions")
        .select("id, title, description, discount_label, ends_at")
        .eq("business_id", biz.id)
        .order("created_at", { ascending: false }),
    ]);
    const relatedAll = rankBusinesses((relRes.data ?? []) as unknown as BusinessCardData[], "relevancia");
    const sameCity = relatedAll.filter((b) => b.city.slug === biz.city?.slug);
    const others = relatedAll.filter((b) => b.city.slug !== biz.city?.slug);
    const related = [...sameCity, ...others].slice(0, 4);
    const images = [...(biz.business_images ?? [])].sort((a, b) => a.position - b.position);
    return { business: { ...biz, business_images: images }, related, promotions: promoRes.data ?? [] };
  });

export const getPlans = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const { data } = await sb
    .from("plans")
    .select("id, slug, name, description, price_cents, duration_days, features, highlighted, priority")
    .eq("active", true)
    .order("sort_order");
  return data ?? [];
});

export const getSitemapEntries = createServerFn({ method: "GET" }).handler(async () => {
  const sb = createPublicClient();
  const [cities, categories, biz] = await Promise.all([
    sb.from("cities").select("slug").eq("active", true),
    sb.from("categories").select("slug").eq("active", true),
    sb.from("businesses").select("slug, updated_at").eq("status", "approved").limit(5000),
  ]);
  return { cities: cities.data ?? [], categories: categories.data ?? [], businesses: biz.data ?? [] };
});
