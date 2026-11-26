import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPlans } from "@/lib/public.functions";
import { formatBRL } from "@/lib/format";
import { PageHero } from "@/components/site/Section";
import { cn } from "@/lib/utils";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/planos")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Planos para anunciantes — Click Negócios" },
      { name: "description", content: "Cadastre sua empresa grátis ou escolha os planos Destaque e Premium para ter mais visibilidade." },
      { property: "og:title", content: "Planos Click Negócios: Gratuito, Destaque e Premium" },
      { property: "og:description", content: "Comece grátis e ganhe mais visibilidade na sua cidade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/planos"),
    ],
    links: [canonicalLink("/planos")],
  }),
  loader: () => getPlans(),
  component: PlansPage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar os planos.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Nenhum plano disponível.</div>,
});

function PlansPage() {
  const plans = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow="Planos"
        title="Escolha como sua empresa quer aparecer"
        description="Todo cadastro começa gratuito e passa por aprovação. Os planos pagos podem ser contratados pelo painel do anunciante."
      />
      <section className="container-page py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-3xl border bg-card p-7 shadow-card",
                p.highlighted ? "border-highlight ring-2 ring-highlight" : "border-border",
              )}
            >
              {p.highlighted && (
                <span className="absolute -top-3 left-7 rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
                  Mais escolhido
                </span>
              )}
              <h2 className="text-2xl font-bold">{p.name}</h2>
              {p.description && <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>}
              <p className="mt-6 font-display text-4xl font-extrabold text-primary">
                {p.price_cents === 0 ? "Grátis" : formatBRL(p.price_cents)}
                {p.price_cents > 0 && <span className="text-base font-medium text-muted-foreground"> /mês</span>}
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" /> {f}
                  </li>
                ))}
              </ul>
              <Button asChild variant={p.highlighted ? "cta" : "default"} size="lg" className="mt-8">
                <Link to="/anuncie">{p.price_cents === 0 ? "Cadastrar grátis" : `Começar com ${p.name}`}</Link>
              </Button>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl bg-secondary p-6 sm:flex-row sm:items-center">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-highlight">
            <Megaphone className="size-6" />
          </span>
          <div className="flex-1">
            <h2 className="text-lg font-bold">Banners e campanhas avulsas</h2>
            <p className="text-sm text-muted-foreground">
              Espaços publicitários na página inicial, nas páginas de cidades e de categorias. Fale com a nossa equipe pelo WhatsApp do rodapé.
            </p>
          </div>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Os anúncios patrocinados aparecem primeiro nas vitrines, sem esconder resultados mais relevantes para a busca do cliente.
        </p>
      </section>
    </>
  );
}
