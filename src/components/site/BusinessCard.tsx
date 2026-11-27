import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BusinessCardData } from "@/lib/public.functions";
import { whatsappLink } from "@/lib/format";
import { isSponsored } from "@/lib/ranking";
import { trackBusiness } from "@/lib/track";
import { CategoryIcon } from "./CategoryIcon";

export function BusinessCard({ business: b }: { business: BusinessCardData }) {
  const sponsored = isSponsored(b);
  const wa = whatsappLink(b.whatsapp, `Olá, ${b.name}! Encontrei vocês no Click Negócios.`);
  const image = b.cover_url || b.logo_url;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-shadow hover:shadow-lift">
      <Link to="/empresa/$slug" params={{ slug: b.slug }} aria-label={`Ver ${b.name}`} className="relative block aspect-[16/10] overflow-hidden bg-secondary">
        {image ? (
          <img
            src={image}
            alt={b.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-primary/30">
            <CategoryIcon name={b.category?.icon} className="size-14" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {sponsored && <Badge variant="sponsored">Patrocinado</Badge>}
          {b.is_demo && <Badge variant="demo" className="bg-background/90">Exemplo</Badge>}
        </div>
        {b.logo_url && b.cover_url && (
          <img
            src={b.logo_url}
            alt={`Logotipo de ${b.name}`}
            loading="lazy"
            className="absolute -bottom-6 left-4 size-14 rounded-xl border-4 border-card bg-card object-cover shadow-card"
          />
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 pt-7">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          {b.category && (
            <span className="inline-flex items-center gap-1">
              <CategoryIcon name={b.category.icon} className="size-3.5 text-highlight" />
              {b.subcategory?.name ?? b.category.name}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 flex items-center gap-1.5 text-lg font-bold leading-snug">
          <Link to="/empresa/$slug" params={{ slug: b.slug }} className="hover:underline">
            {b.name}
          </Link>
          {sponsored && <BadgeCheck className="size-4 shrink-0 text-highlight" aria-label="Anunciante verificado" />}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5" /> {b.city.name} – SP
        </p>
        {b.short_description && <p className="mt-3 line-clamp-2 text-sm text-foreground/80">{b.short_description}</p>}
        <div className="mt-auto flex gap-2 pt-5">
          <Button asChild variant="default" size="sm" className="flex-1">
            <Link to="/empresa/$slug" params={{ slug: b.slug }}>Ver empresa</Link>
          </Button>
          {wa && (
            <Button asChild variant="whatsapp" size="sm" className="flex-1">
              <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackBusiness(b.id, "whatsapp_click")}>
                <MessageCircle /> WhatsApp
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function BusinessGrid({ items }: { items: BusinessCardData[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((b) => (
        <BusinessCard key={b.id} business={b} />
      ))}
    </div>
  );
}
