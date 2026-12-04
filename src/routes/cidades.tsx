import { createFileRoute } from "@tanstack/react-router";
import { getFilters } from "@/lib/public.functions";
import { CityCard } from "@/components/site/Cards";
import { PageHero } from "@/components/site/Section";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/cidades")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Cidades atendidas — Click Negócios" },
      { name: "description", content: "Guia comercial de Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra (SP)." },
      { property: "og:title", content: "Cidades atendidas pelo Click Negócios" },
      { property: "og:description", content: "Escolha sua cidade e encontre empresas, serviços e turismo locais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/cidades"),
    ],
    links: [canonicalLink("/cidades")],
  }),
  loader: () => getFilters(),
  component: CitiesPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar as cidades.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Nenhuma cidade encontrada.</div>,
});

function CitiesPage() {
  const { cities } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Cidades"
        title="Cidades atendidas"
        description="Selecione um município para ver empresas, categorias, destaques e ofertas locais."
      />
      <section className="container-page py-14">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cities.map((c) => (
            <CityCard key={c.id} city={c} />
          ))}
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {cities.map((c) => (
            <div key={c.id} className="rounded-2xl border border-border bg-card p-6">
              <h2 className="text-xl font-bold">{c.name} – {c.state}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
