import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { getCityPage, getFilters } from "@/lib/public.functions";
import { SearchBar } from "@/components/site/SearchBar";
import { BannerSlot, PromotionCard } from "@/components/site/Cards";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { CategoryIcon } from "@/components/site/CategoryIcon";
import { EmptyState, SectionHeader } from "@/components/site/Section";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/cidade/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => getCityPage({ data: { slug: params.slug } }),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Cidade não encontrada — Click Negócios" }, { name: "robots", content: "noindex" }] };
    const { city } = loaderData;
    const title = `Empresas em ${city.name} ${city.state} — Guia comercial | Click Negócios`;
    const description = city.seo_text ?? `Encontre empresas, comércio e serviços em ${city.name} – ${city.state}.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: `Empresas em ${city.name} – ${city.state}` },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(city.image_url?.startsWith("https://")
          ? [
              { property: "og:image", content: city.image_url },
              { name: "twitter:image", content: city.image_url },
            ]
          : []),
        ogUrl(`/cidade/${city.slug}`),
      ],
      links: [canonicalLink(`/cidade/${city.slug}`)],
    };
  },
  component: CityPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar esta cidade.</div>,
  notFoundComponent: () => (
    <EmptyStateWrap title="Cidade não encontrada" description="Esta cidade ainda não faz parte do guia." />
  ),
});

function EmptyStateWrap({ title, description }: { title: string; description: string }) {
  return (
    <div className="container-page py-20">
      <EmptyState title={title} description={description}>
        <Button asChild><Link to="/cidades">Ver cidades atendidas</Link></Button>
      </EmptyState>
    </div>
  );
}

function CityPage() {
  const { city, categories, businesses, featured, promotions, banners, counts } = Route.useLoaderData();
  const filters = useFilters();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-primary">
        {city.image_url && (
          <img src={city.image_url} alt={`Vista de ${city.name}`} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        )}
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="container-page py-14 sm:py-20">
          <nav aria-label="Navegação estrutural" className="flex items-center gap-1 text-sm text-primary-foreground/70">
            <Link to="/" className="hover:text-primary-foreground">Início</Link>
            <ChevronRight className="size-3.5" />
            <Link to="/cidades" className="hover:text-primary-foreground">Cidades</Link>
            <ChevronRight className="size-3.5" />
            <span className="text-primary-foreground">{city.name}</span>
          </nav>
          <h1 className="mt-4 text-4xl font-extrabold text-primary-foreground sm:text-5xl">
            Empresas em {city.name} <span className="text-highlight">– {city.state}</span>
          </h1>
          {city.description && <p className="mt-4 max-w-2xl text-lg text-primary-foreground/85">{city.description}</p>}
          <SearchBar cities={filters.cities} categories={categories} initial={{ cidade: city.slug }} className="mt-8 max-w-5xl" />
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeader eyebrow="Categorias" title={`O que encontrar em ${city.name}`} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              to="/busca"
              search={{ cidade: city.slug, categoria: c.slug }}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-lift"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-highlight-soft text-primary">
                <CategoryIcon name={c.icon} className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-primary">{c.name}</span>
                <span className="text-sm text-muted-foreground">{counts[c.slug] ?? 0} empresas</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="bg-secondary py-14">
          <div className="container-page">
            <SectionHeader eyebrow="Patrocinados" title={`Destaques em ${city.name}`} />
            <BusinessGrid items={featured} />
          </div>
        </section>
      )}

      <section className="container-page py-14">
        <SectionHeader
          eyebrow="Guia completo"
          title={`Empresas cadastradas em ${city.name}`}
          description={`${businesses.length} empresas aprovadas`}
        />
        {businesses.length ? (
          <BusinessGrid items={businesses} />
        ) : (
          <EmptyState title="Ainda não há empresas nesta cidade" description="Tem um negócio aqui? Cadastre-se gratuitamente.">
            <Button asChild variant="cta"><Link to="/anuncie">Cadastrar empresa</Link></Button>
          </EmptyState>
        )}
      </section>

      <div className="container-page">
        <BannerSlot banners={banners} />
      </div>

      {promotions.length > 0 && (
        <section className="container-page py-14">
          <SectionHeader eyebrow="Ofertas locais" title={`Promoções em ${city.name}`} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.map((p) => (
              <PromotionCard key={p.id} promo={p} />
            ))}
          </div>
        </section>
      )}

      {city.seo_text && (
        <section className="container-page pt-6">
          <div className="rounded-2xl bg-secondary p-6 text-sm text-muted-foreground">
            <h2 className="mb-2 text-base font-semibold">Guia comercial de {city.name} – {city.state}</h2>
            <p>{city.seo_text}</p>
          </div>
        </section>
      )}
    </>
  );
}

function useFilters() {
  const { data } = useQuery({ queryKey: ["filters"], queryFn: () => getFilters(), staleTime: 5 * 60_000 });
  return { cities: data?.cities ?? [] };
}
