import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Pause, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/format";
import { AdminNav } from "@/components/admin/AdminNav";
import { setAdminBusinessStatus } from "@/lib/admin.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!data) throw redirect({ to: "/painel" });
  },
  head: () => ({
    meta: [
      { title: "Administração — Click Negócios" },
      { name: "description", content: "Painel administrativo do Click Negócios." },
      { property: "og:title", content: "Administração — Click Negócios" },
      { property: "og:description", content: "Gestão de empresas e aprovações no Click Negócios." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Status = "pending" | "approved" | "suspended" | "rejected";

function AdminPage() {
  const qc = useQueryClient();
  const updateStatus = useServerFn(setAdminBusinessStatus);
  const { data } = useQuery({
    queryKey: ["admin-businesses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select("id, slug, name, status, is_demo, whatsapp, phone, email, created_at, view_count, whatsapp_clicks, city:cities(name), category:categories(name), plan:plans(name, priority), plan_expires_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const setStatus = async (id: string, name: string, status: Status) => {
    try {
      await updateStatus({ data: { id, status } });
      await qc.invalidateQueries();
      toast.success("Empresa atualizada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar.");
    }
  };

  const list = data ?? [];
  const now = Date.now();
  const stats = [
    { label: "Empresas cadastradas", value: list.length },
    { label: "Aprovadas", value: list.filter((b) => b.status === "approved").length },
    { label: "Pendentes", value: list.filter((b) => b.status === "pending").length },
    { label: "Patrocinadas ativas", value: list.filter((b) => (b.plan?.priority ?? 0) > 0 && (!b.plan_expires_at || new Date(b.plan_expires_at).getTime() > now)).length },
    { label: "Visualizações", value: list.reduce((s, b) => s + b.view_count, 0) },
    { label: "Cliques no WhatsApp", value: list.reduce((s, b) => s + b.whatsapp_clicks, 0) },
  ];
  const pending = list.filter((b) => b.status === "pending");

  return (
    <section className="container-page py-12">
      <p className="eyebrow">Administração</p>
      <h1 className="mt-1 text-3xl font-extrabold">Visão geral</h1>
      <AdminNav />

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-primary">{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-bold">Aguardando aprovação ({pending.length})</h2>
      <div className="mt-4 grid gap-3">
        {pending.length === 0 && <p className="text-sm text-muted-foreground">Nenhum cadastro pendente.</p>}
        {pending.map((b) => (
          <div key={b.id} className="flex flex-col gap-3 rounded-2xl border border-highlight/50 bg-highlight-soft p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-bold text-primary">{b.name}</p>
              <p className="text-sm text-muted-foreground">
                {b.category?.name ?? "Sem categoria"} · {b.city?.name} · {b.email ?? "sem e-mail"} · enviado em {formatDate(b.created_at)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setStatus(b.id, b.name, "approved")}><Check /> Aprovar</Button>
              <Button size="sm" variant="outline" onClick={() => setStatus(b.id, b.name, "rejected")}><X /> Recusar</Button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-12 text-xl font-bold">Todas as empresas</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Empresa</th>
              <th className="p-3">Cidade</th>
              <th className="p-3">Plano</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((b) => (
              <tr key={b.id}>
                <td className="p-3 font-medium">
                  {b.status === "approved" ? (
                    <Link to="/empresa/$slug" params={{ slug: b.slug }} className="hover:underline">{b.name}</Link>
                  ) : (
                    b.name
                  )}
                  {b.is_demo && <Badge variant="demo" className="ml-2">Exemplo</Badge>}
                </td>
                <td className="p-3">{b.city?.name}</td>
                <td className="p-3">{b.plan?.name ?? "Gratuito"}</td>
                <td className="p-3">{b.status}</td>
                <td className="p-3 text-right">
                  {b.status === "approved" ? (
                    <Button size="sm" variant="ghost" onClick={() => setStatus(b.id, b.name, "suspended")}><Pause /> Suspender</Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setStatus(b.id, b.name, "approved")}><Check /> Aprovar</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
