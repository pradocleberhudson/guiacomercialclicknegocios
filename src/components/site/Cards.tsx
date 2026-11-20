import { Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarClock, Megaphone, Percent } from "lucide-react";
import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import type { BannerData, CategoryData, CityData, PromotionData } from "@/lib/public.functions";
import { formatDate } from "@/lib/format";
import { trackBanner } from "@/lib/track";
import { CategoryIcon } from "./CategoryIcon";

export function CityCard({ city, count }: { city: CityData; count?: number }) {
  return (
    <Link
      to="/cidade/$slug"
      params={{ slug: city.slug }}
      className="group relative block aspect-[4/5] overflow-hidden rounded-2xl shadow-card sm:aspect-[3/4]"
    >
      {city.image_url && (
        <img
          src={city.image_url}
          alt={`Vista de ${city.name} – ${city.state}`}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      )}
      <div className="bg-photo-fade absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-highlight">{city.state}</p>
        <h3 className="mt-1 flex items-center justify-between text-xl font-bold text-primary-foreground">
          {city.name}
          <ArrowUpRight className="size-5 opacity-0 transition-opacity group-hover:opacity-100" />
        </h3>
        {typeof count === "number" && <p className="mt-1 text-sm text-primary-foreground/80">{count} empresas</p>}
      </div>
    </Link>
  );
}

export function CategoryCard({ category }: { category: CategoryData }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-shadow hover:shadow-lift">
      <Link to="/categoria/$slug" params={{ slug: category.slug }} className="relative block aspect-[16/9] overflow-hidden">
        {category.image_url && (
          <img
            src={category.image_url}
            alt={category.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <span className="absolute left-4 top-4 flex size-11 items-center justify-center rounded-xl bg-highlight text-highlight-foreground shadow-card">
          <CategoryIcon name={category.icon} className="size-5" />
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold">
          <Link to="/categoria/$slug" params={{ slug: category.slug }} className="hover:underline">
            {category.name}
          </Link>
        </h3>
        {category.description && <p className="mt-1.5 text-sm text-muted-foreground">{category.description}</p>}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {category.subcategories.slice(0, 5).map((s) => (
            <Link
              key={s.id}
              to="/busca"
              search={{ categoria: category.slug, sub: s.slug }}
              className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground hover:bg-highlight-soft"
            >
              {s.name}
            </Link>
          ))}
        </div>
      </div>
    </article>
  );
}

export function PromotionCard({ promo }: { promo: PromotionData }) {
  return (
    <article className="relative flex flex-col rounded-2xl border border-highlight/40 bg-highlight-soft p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-1 rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
          <Percent className="size-3" /> {promo.discount_label ?? "Oferta"}
        </span>
        {promo.business?.is_demo && <Badge variant="demo">Exemplo</Badge>}
      </div>
      <h3 className="mt-3 text-base font-bold">{promo.title}</h3>
      {promo.description && <p className="mt-1 text-sm text-foreground/75">{promo.description}</p>}
      <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs text-muted-foreground">
        {promo.business && (
          <Link to="/empresa/$slug" params={{ slug: promo.business.slug }} className="font-semibold text-primary hover:underline">
            {promo.business.name}
          </Link>
        )}
        {promo.ends_at && (
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="size-3" /> até {formatDate(promo.ends_at)}
          </span>
        )}
      </div>
    </article>
  );
}

/** Advertising slot. Shows live banners, or a house ad inviting businesses to advertise. */
export function BannerSlot({ banners }: { banners: BannerData[] }) {
  const banner = banners[0];
  useEffect(() => {
    if (banner) trackBanner(banner.id, "impression");
  }, [banner]);

  if (!banner) {
    return (
      <aside aria-label="Publicidade" className="pin-pattern relative overflow-hidden rounded-2xl bg-primary px-6 py-8 sm:px-10">
        <span className="absolute right-4 top-3 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground/50">
          Espaço publicitário
        </span>
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-highlight text-highlight-foreground">
              <Megaphone className="size-6" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-primary-foreground">Sua marca pode aparecer aqui</p>
              <p className="text-sm text-primary-foreground/75">Banners por cidade e categoria para quem quer ser lembrado primeiro.</p>
            </div>
          </div>
          <Link
            to="/planos"
            className="rounded-lg bg-highlight px-5 py-2.5 text-sm font-semibold text-highlight-foreground hover:brightness-105"
          >
            Conhecer opções
          </Link>
        </div>
      </aside>
    );
  }

  const content = (
    <div className="relative overflow-hidden rounded-2xl bg-primary">
      {banner.image_url && <img src={banner.image_url} alt={banner.title} className="h-40 w-full object-cover sm:h-48" loading="lazy" />}
      <div className={banner.image_url ? "bg-hero-overlay absolute inset-0 flex flex-col justify-center p-6 sm:p-10" : "p-6 sm:p-10"}>
        <p className="font-display text-xl font-bold text-primary-foreground sm:text-2xl">{banner.title}</p>
        {banner.subtitle && <p className="mt-1 max-w-lg text-sm text-primary-foreground/80">{banner.subtitle}</p>}
        {banner.advertiser_name && <p className="mt-3 text-xs text-primary-foreground/60">{banner.advertiser_name}</p>}
      </div>
      <span className="absolute right-3 top-3 rounded bg-background/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-foreground">
        Publicidade
      </span>
    </div>
  );

  return (
    <aside aria-label="Publicidade">
      {banner.link_url ? (
        <a href={banner.link_url} target="_blank" rel="noopener noreferrer sponsored" onClick={() => trackBanner(banner.id, "click")}>
          {content}
        </a>
      ) : (
        content
      )}
    </aside>
  );
}
