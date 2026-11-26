import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { searchBusinesses } from "@/lib/public.functions";
import { BusinessGrid } from "@/components/site/BusinessCard";
import { EmptyState, PageHero } from "@/components/site/Section";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/destaques")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Empresas em destaque — Click Negócios" },
      { name: "description", content: "Vitrine de anunciantes patrocinados do guia comercial Click Negócios." },
      { property: "og:title", content: "Empresas em destaque — Click Negócios" },
      { property: "og:description", content: "Conheça os anunciantes em destaque nas cidades do guia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/destaques"),
    ],
    links: [canonicalLink("/destaques")],
  }),
  loader: () => searchBusinesses({ data: { patrocinados: true } }),
  component: FeaturedPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar a vitrine.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Nada encontrado.</div>,
});

function FeaturedPage() {
  const items = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Vitrine patrocinada"
        title="Empresas em destaque"
        description="Anunciantes dos planos Destaque e Premium. Todo anúncio patrocinado é identificado com o selo “Patrocinado”."
      />
      <section className="container-page py-14">
        {items.length ? (
          <BusinessGrid items={items} />
        ) : (
          <EmptyState title="Nenhum anunciante em destaque no momento">
            <Button asChild variant="cta"><Link to="/planos">Quero aparecer aqui</Link></Button>
          </EmptyState>
        )}
      </section>
    </>
  );
}
