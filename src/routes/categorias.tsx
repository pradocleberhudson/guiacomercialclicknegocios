import { createFileRoute } from "@tanstack/react-router";
import { getFilters } from "@/lib/public.functions";
import { CategoryCard } from "@/components/site/Cards";
import { PageHero } from "@/components/site/Section";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/categorias")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Categorias de empresas e serviços — Click Negócios" },
      {
        name: "description",
        content: "Alimentação, saúde, casa e construção, automóveis, beleza e turismo: navegue pelas categorias do guia comercial.",
      },
      { property: "og:title", content: "Categorias do guia Click Negócios" },
      { property: "og:description", content: "Encontre empresas por categoria e subcategoria na sua cidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/categorias"),
    ],
    links: [canonicalLink("/categorias")],
  }),
  loader: () => getFilters(),
  component: CategoriesPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar as categorias.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Nenhuma categoria encontrada.</div>,
});

function CategoriesPage() {
  const { categories } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Categorias"
        title="Todas as categorias"
        description="Escolha uma área e encontre empresas e profissionais em todas as cidades do guia."
      />
      <section className="container-page py-14">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
      </section>
    </>
  );
}
