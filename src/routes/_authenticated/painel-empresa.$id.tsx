import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BusinessEditor } from "@/components/advertiser/BusinessEditor";
import { getMyBusiness } from "@/lib/advertiser.functions";
import { getFilters } from "@/lib/public.functions";

const businessOptions = (id: string) => queryOptions({ queryKey: ["my-business", id], queryFn: () => getMyBusiness({ data: { id } }) });
const filterOptions = queryOptions({ queryKey: ["business-edit-filters"], queryFn: () => getFilters() });

export const Route = createFileRoute("/_authenticated/painel-empresa/$id")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Editar empresa — Click Negócios" },
    { name: "description", content: "Gerencie os dados, fotos, horários, ofertas e contatos da sua empresa no Click Negócios." },
    { property: "og:title", content: "Editar empresa — Click Negócios" },
    { property: "og:description", content: "Painel de manutenção da sua empresa no Click Negócios." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  loader: async ({ context, params }) => {
    await Promise.all([context.queryClient.fetchQuery(businessOptions(params.id)), context.queryClient.ensureQueryData(filterOptions)]);
  },
  errorComponent: () => <section className="container-page py-12"><h1 className="text-2xl font-bold">Não foi possível abrir esta empresa</h1><Button asChild variant="outline" className="mt-5"><Link to="/painel">Voltar ao painel</Link></Button></section>,
  component: EditBusiness,
});

function EditBusiness() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(businessOptions(id));
  const { data: filters } = useSuspenseQuery(filterOptions);
  return <section className="container-page py-10">
    <Button asChild variant="ghost" className="mb-5"><Link to="/painel"><ArrowLeft />Minhas empresas</Link></Button>
    <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Painel do anunciante</p><h1 className="mt-2 break-words text-3xl font-bold">{data.business.name}</h1></div>{data.business.status === "approved" && <Button asChild variant="outline"><Link to="/empresa/$slug" params={{ slug: data.business.slug }}><ExternalLink />Página pública</Link></Button>}</div>
    <BusinessEditor data={data} filters={filters} />
  </section>;
}
