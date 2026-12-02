import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { adminResourceSchema } from "@/lib/admin-schema";
import { adminLabels } from "@/lib/admin-config";
import { adminContentQuery, adminOptionsQuery } from "@/lib/admin-queries";
import { AdminNav } from "@/components/admin/AdminNav";
import { ContentManager } from "@/components/admin/ContentManager";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/_authenticated/admin-gestao/$resource")({
 staticData:{sitemap:false},
 validateSearch: (search: Record<string,unknown>) => ({ q:typeof search["q"] === "string" ? search["q"].slice(0,100) : "", page:Math.max(0,Math.floor(Number(search["page"]) || 0)) }),
 beforeLoad:async ({context,params}) => {
  if(!adminResourceSchema.safeParse(params.resource).success) throw notFound();
  const {data,error} = await supabase.rpc("has_role",{_user_id:context.userId,_role:"admin"});
  if(error || !data) throw redirect({to:"/painel"});
 },
 loaderDeps:({search}) => ({page:search.page,q:search.q}),
 loader:async ({context,params,deps}) => {
  const resource = adminResourceSchema.parse(params.resource);
  await Promise.all([context.queryClient.ensureQueryData(adminContentQuery(resource,deps.page,deps.q)),context.queryClient.ensureQueryData(adminOptionsQuery)]);
 },
 head:({params}) => {
  const parsed = adminResourceSchema.safeParse(params.resource);
  const label = parsed.success ? adminLabels[parsed.data] : "Administração";
  const title = `${label} — Administração Click Negócios`;
  const description = `Gestão de ${label.toLowerCase()} do guia Click Negócios.`;
  return {meta:[{title},{name:"description",content:description},{property:"og:title",content:title},{property:"og:description",content:description},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}]};
 },
 component:AdminContentPage,
 errorComponent:({reset}) => <section className="container-page py-12"><p role="alert" className="mb-4">Não foi possível carregar este módulo.</p><Button onClick={reset}>Tentar novamente</Button></section>,
});
function AdminContentPage() {
 const {resource:raw} = Route.useParams(); const resource = adminResourceSchema.parse(raw);
 const search = Route.useSearch(); const navigate = Route.useNavigate();
 return <section className="container-page py-12"><p className="eyebrow">Administração</p><h1 className="mt-1 text-3xl font-extrabold">{adminLabels[resource]}</h1><AdminNav /><ContentManager key={`${resource}:${search.page}:${search.q}`} resource={resource} page={search.page} search={search.q} onSearch={(q,page) => void navigate({search:{q,page}})} /></section>;
}
