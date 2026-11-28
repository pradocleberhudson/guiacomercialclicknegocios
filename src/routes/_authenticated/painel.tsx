import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Eye, MessageCircle, Plus, Store, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMyBusinesses } from "@/lib/advertiser.functions";
import { formatDate } from "@/lib/format";
import { EmptyState } from "@/components/site/Section";

const myBusinessesOptions = queryOptions({ queryKey: ["my-businesses"], queryFn: () => getMyBusinesses() });

export const Route = createFileRoute("/_authenticated/painel")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.fetchQuery(myBusinessesOptions),
  head: () => ({
    meta: [
      { title: "Painel do anunciante — Click Negócios" },
      { name: "description", content: "Acompanhe sua empresa no Click Negócios." },
      { property: "og:title", content: "Painel do anunciante — Click Negócios" },
      { property: "og:description", content: "Gerencie suas empresas, fotos, horários, ofertas e contatos no Click Negócios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdvertiserPanel,
});

const STATUS: Record<string, { label: string; variant: "warning" | "success" | "destructive" | "secondary" }> = {
  pending: { label: "Aguardando aprovação", variant: "warning" },
  approved: { label: "Publicada", variant: "success" },
  suspended: { label: "Suspensa", variant: "destructive" },
  rejected: { label: "Não aprovada", variant: "secondary" },
};

function AdvertiserPanel() {
  const { data } = useSuspenseQuery(myBusinessesOptions);

  return (
    <section className="container-page py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Painel do anunciante</p>
          <h1 className="mt-1 text-3xl font-extrabold">Minhas empresas</h1>
        </div>
        <Button asChild variant="cta"><Link to="/anuncie"><Plus /> Cadastrar empresa</Link></Button>
      </div>

      <div className="mt-8 grid gap-4">
        {data && data.length === 0 && (
          <EmptyState title="Você ainda não cadastrou nenhuma empresa" description="O cadastro é gratuito e leva poucos minutos.">
            <Button asChild variant="cta"><Link to="/anuncie">Cadastrar agora</Link></Button>
          </EmptyState>
        )}
        {data?.map((b) => {
          const s = STATUS[b.status] ?? { label: b.status, variant: "secondary" as const };
          return (
            <article key={b.id} className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-card md:grid-cols-[1fr_auto] md:items-center">
              <div className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Store className="size-6" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{b.name}</h2>
                    <Badge variant={s.variant}>{s.label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {b.city?.name} · Plano {b.plan?.name ?? "Gratuito"}
                    {b.plan_expires_at && b.plan ? ` · válido até ${formatDate(b.plan_expires_at)}` : ""}
                  </p>
                  <div className="mt-2 flex gap-4 text-sm">
                    <span className="inline-flex items-center gap-1"><Eye className="size-4 text-muted-foreground" /> {b.view_count} visualizações</span>
                    <span className="inline-flex items-center gap-1"><MessageCircle className="size-4 text-muted-foreground" /> {b.whatsapp_clicks} cliques no WhatsApp</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="cta"><Link to="/painel-empresa/$id" params={{ id: b.id }}><Pencil />Editar empresa</Link></Button>
              {b.status === "approved" && (
                <Button asChild variant="outline"><Link to="/empresa/$slug" params={{ slug: b.slug }}>Ver página pública</Link></Button>
              )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
