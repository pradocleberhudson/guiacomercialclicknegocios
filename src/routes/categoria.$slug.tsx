import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryPage } from "@/lib/public.functions";
import { BannerSlot } from "@/components/site/Cards";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { CategoryIcon } from "@/components/site/CategoryIcon";
import { EmptyState, SectionHeader } from "@/components/site/Section";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/categoria/$slug")({
  staticData: { sitemap: true },
  loader: ({ params }) => getCategoryPage({ data: { slug: params.slug } }),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Categoria não encontrada — Click Negócios" }, { name: "robots", content: "noindex" }] };
    const { category } = loaderData;
    const description = `${category.name} em Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra (SP). ${category.description ?? ""}`.trim();
    return {
      meta: [
        { title: `${category.name} na região — Click Negócios` },
        { name: "description", content: description },
        { property: "og:title", content: `${category.name} — Click Negócios` },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ogUrl(`/categoria/${category.slug}`),
      ],
      links: [canonicalLink(`/categoria/${category.slug}`)],
    };
  },
  component: CategoryPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar esta categoria.</div>,
  notFoundComponent: () => (
    <div className="container-page py-20">
      <EmptyState title="Categoria não encontrada">
        <Button asChild><Link to="/categorias">Ver categorias</Link></Button>
      </EmptyState>
    </div>
  ),
});

function CategoryPage() {
  const { category, businesses, cities, banners } = Route.useLoaderData();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-primary">
        {category.image_url && (
          <img src={category.image_url} alt={category.name} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        )}
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="container-page py-14 sm:py-20">
          <nav aria-label="Navegação estrutural" className="flex items-center gap-1 text-sm text-primary-foreground/70">
            <Link to="/" className="hover:text-primary-foreground">Início</Link>
            <ChevronRight className="size-3.5" />
            <Link to="/categorias" className="hover:text-primary-foreground">Categorias</Link>
            <ChevronRight className="size-3.5" />
            <span className="text-primary-foreground">{category.name}</span>
          </nav>
          <div className="mt-5 flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-highlight text-highlight-foreground">
              <CategoryIcon name={category.icon} className="size-7" />
            </span>
            <h1 className="text-3xl font-extrabold text-primary-foreground sm:text-5xl">{category.name}</h1>
          </div>
          {category.description && <p className="mt-4 max-w-2xl text-lg text-primary-foreground/85">{category.description}</p>}
        </div>
      </section>

      <section className="container-page py-10">
        <div className="grid gap-6 rounded-2xl border border-border bg-card p-5 shadow-card md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Subcategorias</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {category.subcategories.map((s) => (
                <Link
                  key={s.id}
                  to="/busca"
                  search={{ categoria: category.slug, sub: s.slug }}
                  className="rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground hover:bg-highlight-soft"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Por cidade</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {cities.map((c) => (
                <Link
                  key={c.id}
                  to="/busca"
                  search={{ categoria: category.slug, cidade: c.slug }}
                  className="rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:border-highlight hover:bg-highlight-soft"
                >
                  {category.name.split(",")[0]} em {c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-14">
        <SectionHeader title={`Empresas de ${category.name.toLowerCase()}`} description={`${businesses.length} empresas encontradas`} />
        {businesses.length ? (
          <BusinessGrid items={businesses} />
        ) : (
          <EmptyState title="Ainda não há empresas nesta categoria" description="Seja o primeiro a aparecer aqui.">
            <Button asChild variant="cta"><Link to="/anuncie">Cadastrar empresa</Link></Button>
          </EmptyState>
        )}
      </section>

      <div className="container-page">
        <BannerSlot banners={banners} />
      </div>
    </>
  );
}
