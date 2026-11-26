import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  ChevronRight,
  Clock,
  ExternalLink,
  Facebook,
  Globe,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getBusinessPage } from "@/lib/public.functions";
import {
  WEEKDAYS,
  facebookUrl,
  formatDate,
  formatPhone,
  instagramUrl,
  mapsDirectionsUrl,
  mapsEmbedUrl,
  mapsQuery,
  mapsSearchUrl,
  telLink,
  whatsappLink,
} from "@/lib/format";
import { isSponsored } from "@/lib/ranking";
import { trackBusiness } from "@/lib/track";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { CategoryIcon } from "@/components/site/CategoryIcon";
import { EmptyState, SectionHeader } from "@/components/site/Section";
import { absoluteUrl, canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/empresa/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => getBusinessPage({ data: { slug: params.slug } }),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Empresa não encontrada — Click Negócios" }, { name: "robots", content: "noindex" }] };
    const b = loaderData.business;
    const place = b.city ? `${b.city.name} – ${b.city.state}` : "";
    const title = `${b.name}${place ? ` em ${place}` : ""} — Click Negócios`;
    const description =
      b.short_description ?? `${b.category?.name ?? "Empresa"} em ${place}. Endereço, telefone, WhatsApp e horários.`;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: b.name },
      { property: "og:description", content: description },
      { property: "og:type", content: "business.business" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl(`/empresa/${b.slug}`),
    ];
    const absImage = [b.cover_url, b.logo_url].find((u) => u?.startsWith("https://"));
    if (absImage) {
      meta.push({ property: "og:image", content: absImage }, { name: "twitter:image", content: absImage });
    }
    if (b.is_demo) meta.push({ name: "robots", content: "noindex" });
    const jsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: b.name,
      url: absoluteUrl(`/empresa/${b.slug}`),
      description: b.description ?? b.short_description ?? undefined,
      telephone: b.phone ?? b.whatsapp ?? undefined,
      address: {
        "@type": "PostalAddress",
        streetAddress: b.address ?? undefined,
        postalCode: b.cep ?? undefined,
        addressLocality: b.city?.name,
        addressRegion: b.city?.state,
        addressCountry: "BR",
      },
      ...(b.latitude && b.longitude ? { geo: { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude } } : {}),
      sameAs: [instagramUrl(b.instagram), facebookUrl(b.facebook), b.website].filter(Boolean),
    };
    return { meta, links: [canonicalLink(`/empresa/${b.slug}`)], scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }] };
  },
  component: BusinessPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar esta empresa.</div>,
  notFoundComponent: () => (
    <div className="container-page py-20">
      <EmptyState title="Empresa não encontrada" description="Ela pode ter sido removida ou ainda está aguardando aprovação.">
        <Button asChild><Link to="/busca">Buscar empresas</Link></Button>
      </EmptyState>
    </div>
  ),
});

function BusinessPage() {
  const { business: b, related, promotions } = Route.useLoaderData();
  const sponsored = isSponsored(b);
  const gallery = [b.cover_url, ...b.business_images.map((i) => i.url)].filter((u): u is string => Boolean(u));
  const [active, setActive] = useState(0);

  useEffect(() => {
    trackBusiness(b.id, "view");
  }, [b.id]);

  const place = mapsQuery([b.address, b.city?.name, b.city?.state, "Brasil"]);
  const mapQuery = b.latitude && b.longitude ? `${b.latitude},${b.longitude}` : place;
  const wa = whatsappLink(b.whatsapp, `Olá, ${b.name}! Encontrei vocês no Click Negócios.`);
  const tel = telLink(b.phone);
  const ig = instagramUrl(b.instagram);
  const fb = facebookUrl(b.facebook);
  const reviewsUrl = b.google_maps_url || mapsSearchUrl(mapsQuery([b.name, b.city?.name, b.city?.state]));
  const hours = (b.hours ?? {}) as Record<string, string>;
  const hasHours = WEEKDAYS.some((d) => hours[d.key]);
  const mainImage = gallery[active] ?? gallery[0];

  return (
    <>
      <div className="border-b border-border bg-secondary">
        <nav aria-label="Navegação estrutural" className="container-page flex flex-wrap items-center gap-1 py-3 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-primary">Início</Link>
          <ChevronRight className="size-3.5" />
          {b.city && (
            <>
              <Link to="/cidade/$slug" params={{ slug: b.city.slug }} className="hover:text-primary">{b.city.name}</Link>
              <ChevronRight className="size-3.5" />
            </>
          )}
          {b.category && (
            <>
              <Link to="/categoria/$slug" params={{ slug: b.category.slug }} className="hover:text-primary">{b.category.name}</Link>
              <ChevronRight className="size-3.5" />
            </>
          )}
          <span className="truncate text-foreground">{b.name}</span>
        </nav>
      </div>

      {b.is_demo && (
        <div className="bg-warning-soft">
          <p className="container-page py-2.5 text-sm text-highlight-foreground">
            <strong>Anúncio de exemplo:</strong> esta página mostra como uma empresa aparece no guia e não representa um estabelecimento real.
          </p>
        </div>
      )}

      <section className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            {b.logo_url ? (
              <img src={b.logo_url} alt={`Logotipo de ${b.name}`} className="size-20 shrink-0 rounded-2xl border border-border object-cover shadow-card" />
            ) : (
              <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-primary text-highlight">
                <CategoryIcon name={b.category?.icon} className="size-9" />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap gap-1.5">
                {sponsored && <Badge variant="sponsored">Patrocinado · {b.plan?.name}</Badge>}
                {b.is_demo && <Badge variant="demo">Exemplo</Badge>}
              </div>
              <h1 className="mt-2 flex items-center gap-2 text-3xl font-extrabold sm:text-4xl">
                {b.name}
                {sponsored && <BadgeCheck className="size-6 shrink-0 text-highlight" aria-label="Anunciante verificado" />}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                {b.category && (
                  <span className="inline-flex items-center gap-1">
                    <CategoryIcon name={b.category.icon} className="size-4 text-highlight" />
                    {b.category.name}
                    {b.subcategory ? ` · ${b.subcategory.name}` : ""}
                  </span>
                )}
                {b.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-4" /> {b.city.name} – {b.city.state}
                  </span>
                )}
              </p>
            </div>
          </div>

          {mainImage && (
            <div className="mt-8">
              <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-secondary">
                <img src={mainImage} alt={`Foto de ${b.name}`} className="h-full w-full object-cover" />
              </div>
              {gallery.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {gallery.map((url, i) => (
                    <button
                      key={url}
                      onClick={() => setActive(i)}
                      className={`size-20 shrink-0 overflow-hidden rounded-xl border-2 ${i === active ? "border-highlight" : "border-transparent"}`}
                      aria-label={`Ver foto ${i + 1}`}
                    >
                      <img src={url} alt={`Foto ${i + 1} de ${b.name}`} className="h-full w-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-10">
            <h2 className="text-xl font-bold">Sobre a empresa</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/85">
              {b.description || b.short_description || "Esta empresa ainda não adicionou uma descrição."}
            </p>
          </div>

          {promotions.length > 0 && (
            <div className="mt-10">
              <h2 className="text-xl font-bold">Ofertas</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {promotions.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-highlight/40 bg-highlight-soft p-5">
                    {p.discount_label && (
                      <span className="rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">{p.discount_label}</span>
                    )}
                    <h3 className="mt-3 font-bold">{p.title}</h3>
                    {p.description && <p className="mt-1 text-sm text-foreground/75">{p.description}</p>}
                    {p.ends_at && <p className="mt-3 text-xs text-muted-foreground">Válida até {formatDate(p.ends_at)}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-10">
            <h2 className="text-xl font-bold">Localização</h2>
            {b.address && <p className="mt-2 text-sm text-muted-foreground">{b.address}{b.cep ? ` · CEP ${b.cep}` : ""}</p>}
            <div className="mt-4 overflow-hidden rounded-2xl border border-border">
              <iframe
                title={`Mapa de ${b.name}`}
                src={mapsEmbedUrl(mapQuery)}
                className="h-80 w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild variant="default">
                <a href={mapsDirectionsUrl(mapQuery)} target="_blank" rel="noopener noreferrer" onClick={() => trackBusiness(b.id, "maps_click")}>
                  <Navigation /> Como chegar
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={b.google_maps_url || mapsSearchUrl(mapQuery)} target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> Abrir no Google Maps
                </a>
              </Button>
            </div>
          </div>
        </div>

        {/* Contact sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="text-lg font-bold">Fale com a empresa</h2>
            <div className="mt-4 grid gap-2.5">
              {wa && (
                <Button asChild variant="whatsapp" size="lg">
                  <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => trackBusiness(b.id, "whatsapp_click")}>
                    <MessageCircle /> WhatsApp {formatPhone(b.whatsapp)}
                  </a>
                </Button>
              )}
              {tel && (
                <Button asChild variant="outline" size="lg">
                  <a href={tel} onClick={() => trackBusiness(b.id, "phone_click")}>
                    <Phone /> {formatPhone(b.phone)}
                  </a>
                </Button>
              )}
              {!wa && !tel && <p className="text-sm text-muted-foreground">Contato ainda não informado.</p>}
            </div>
            {(ig || fb || b.website) && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-5">
                {ig && (
                  <Button asChild variant="soft" size="sm">
                    <a href={ig} target="_blank" rel="noopener noreferrer" onClick={() => trackBusiness(b.id, "instagram_click")}>
                      <Instagram /> Instagram
                    </a>
                  </Button>
                )}
                {fb && (
                  <Button asChild variant="soft" size="sm">
                    <a href={fb} target="_blank" rel="noopener noreferrer" onClick={() => trackBusiness(b.id, "facebook_click")}>
                      <Facebook /> Facebook
                    </a>
                  </Button>
                )}
                {b.website && (
                  <Button asChild variant="soft" size="sm">
                    <a href={b.website} target="_blank" rel="noopener noreferrer">
                      <Globe /> Site
                    </a>
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Clock className="size-5 text-highlight" /> Horários</h2>
            {hasHours ? (
              <dl className="mt-4 divide-y divide-border text-sm">
                {WEEKDAYS.map((d) => (
                  <div key={d.key} className="flex justify-between py-2">
                    <dt className="text-muted-foreground">{d.label}</dt>
                    <dd className="font-medium">{hours[d.key] || "—"}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Horários não informados.</p>
            )}
          </div>

          <div className="rounded-2xl bg-secondary p-6">
            <h2 className="flex items-center gap-2 text-base font-bold"><Star className="size-5 text-highlight" /> Avaliações</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Não exibimos notas copiadas. Consulte as avaliações originais diretamente no Google.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-4">
              <a href={reviewsUrl} target="_blank" rel="noopener noreferrer">
                Ver avaliações no Google <ExternalLink />
              </a>
            </Button>
          </div>
        </aside>
      </section>

      {related.length > 0 && (
        <section className="container-page pb-6">
          <SectionHeader eyebrow="Veja também" title="Empresas relacionadas" />
          <BusinessGrid items={related} />
        </section>
      )}
    </>
  );
}
