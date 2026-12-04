import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CheckCircle2, MailCheck, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getFilters } from "@/lib/public.functions";
import { accountSchema, businessFormSchema, toBusinessRow } from "@/lib/business-schema";
import { formatPhone, whatsappLink } from "@/lib/format";
import { fieldClass } from "@/components/site/SearchBar";
import { DEFAULT_WHATSAPP, usePortalSettings } from "@/components/site/Footer";
import { PageHero } from "@/components/site/Section";
import { cn } from "@/lib/utils";
import { canonicalLink, ogUrl } from "@/lib/seo";

export const Route = createFileRoute("/anuncie")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Cadastre sua empresa grátis — Click Negócios" },
      { name: "description", content: "Cadastre sua empresa gratuitamente no guia comercial de Pinhalzinho, Tuiuti, Pedra Bela, Monte Alegre do Sul, Bragança Paulista, Socorro, Amparo e Serra Negra." },
      { property: "og:title", content: "Anuncie sua empresa no Click Negócios" },
      { property: "og:description", content: "Cadastro gratuito, revisado pela nossa equipe antes da publicação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ogUrl("/anuncie"),
    ],
    links: [canonicalLink("/anuncie")],
  }),
  loader: () => getFilters(),
  component: AdvertisePage,
  errorComponent: () => <div className="container-page py-20 text-center">Não foi possível carregar o formulário.</div>,
  notFoundComponent: () => <div className="container-page py-20 text-center">Página não encontrada.</div>,
});

type Errors = Record<string, string>;

function AdvertisePage() {
  const { cities, categories } = Route.useLoaderData();
  const { user } = useAuth();
  const { data: settings } = usePortalSettings();
  const [categoryId, setCategoryId] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | "email" | "created">(null);
  const subcategories = categories.find((c) => c.id === categoryId)?.subcategories ?? [];
  const wa = settings?.contact_whatsapp || DEFAULT_WHATSAPP;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    // Honeypot: real visitors never see or fill this field; automated submissions get a fake success.
    if (f["company_site"]) {
      setDone("email");
      return;
    }
    const next: Errors = {};
    const biz = businessFormSchema.safeParse({ subcategory_id: "", ...f });
    if (!biz.success) for (const i of biz.error.issues) next[String(i.path[0])] = i.message;
    const acc = user ? null : accountSchema.safeParse(f);
    if (acc && !acc.success) for (const i of acc.error.issues) next[String(i.path[0])] = i.message;
    if (!f["consent"]) next["consent"] = "É preciso aceitar os termos";
    setErrors(next);
    if (Object.keys(next).length || !biz.success) {
      toast.error("Confira os campos destacados.");
      return;
    }
    setBusy(true);
    try {
      const { data: taken } = await supabase.rpc("business_name_taken", { _name: biz.data.name, _city_id: biz.data.city_id });
      if (taken) {
        setErrors({ name: "Já existe uma empresa com este nome nesta cidade." });
        toast.error("Esta empresa já está cadastrada nesta cidade.");
        return;
      }
      const row = toBusinessRow(biz.data);
      if (user) {
        const { data: slug } = await supabase.rpc("unique_business_slug", { _name: row.name, _city_id: row.city_id });
        const { error } = await supabase
          .from("businesses")
          .insert({ ...row, slug: slug ?? `${Date.now()}`, owner_id: user.id, email: user.email ?? null });
        if (error) throw error;
        setDone("created");
      } else if (acc?.success) {
        const { data, error } = await supabase.auth.signUp({
          email: acc.data.email,
          password: acc.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/painel`,
            data: {
              full_name: acc.data.full_name,
              phone: row.phone,
              marketing_consent: f["marketing"] === "on",
              pending_business: row,
            },
          },
        });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) {
          toast.error("Este e-mail já tem conta. Entre para cadastrar sua empresa.");
          return;
        }
        setDone("email");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      toast.error("Não foi possível enviar o cadastro. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <section className="container-page flex justify-center py-16">
        <div className="max-w-lg rounded-3xl border border-border bg-card p-9 text-center shadow-card">
          {done === "email" ? (
            <MailCheck className="mx-auto size-12 text-highlight" />
          ) : (
            <CheckCircle2 className="mx-auto size-12 text-success" />
          )}
          <h1 className="mt-4 text-2xl font-bold">Cadastro recebido!</h1>
          <p className="mt-3 text-muted-foreground">
            {done === "email"
              ? "Enviamos um link para o seu e-mail. Confirme a conta para acompanhar o cadastro no painel."
              : "Sua empresa foi enviada e aparece no guia assim que for aprovada pela nossa equipe."}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">Depois da aprovação, adicione logotipo, fotos e horários pelo painel.</p>
          <div className="mt-6 flex justify-center gap-3">
            {done === "created" ? (
              <Button asChild><Link to="/painel">Ir para o painel</Link></Button>
            ) : (
              <Button asChild><Link to="/">Voltar ao início</Link></Button>
            )}
          </div>
        </div>
      </section>
    );
  }

  const err = (k: string) => errors[k] && <p className="text-xs font-medium text-destructive">{errors[k]}</p>;

  return (
    <>
      <PageHero
        eyebrow="Anuncie sua empresa"
        title="Cadastre sua empresa gratuitamente"
        description="Preencha os dados abaixo. Nossa equipe revisa cada cadastro antes de publicar no guia."
      />
      <section className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_320px]">
        <form onSubmit={submit} noValidate className="space-y-10">
          {!user && (
            <fieldset className="space-y-4">
              <legend className="font-display text-lg font-bold text-primary">1. Seus dados de acesso</legend>
              <p className="text-sm text-muted-foreground">
                Já tem conta? <Link to="/auth" className="font-semibold text-primary underline">Entre primeiro</Link>.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nome do responsável *" htmlFor="full_name">
                  <Input id="full_name" name="full_name" maxLength={120} autoComplete="name" />
                  {err("full_name")}
                </Field>
                <Field label="E-mail *" htmlFor="email">
                  <Input id="email" name="email" type="email" autoComplete="email" />
                  {err("email")}
                </Field>
                <Field label="Senha * (mín. 8 caracteres)" htmlFor="password">
                  <Input id="password" name="password" type="password" autoComplete="new-password" />
                  {err("password")}
                </Field>
              </div>
            </fieldset>
          )}

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-bold text-primary">{user ? "1." : "2."} Dados da empresa</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome da empresa *" htmlFor="name" className="sm:col-span-2">
                <Input id="name" name="name" maxLength={120} />
                {err("name")}
              </Field>
              <Field label="Cidade *" htmlFor="city_id">
                <select id="city_id" name="city_id" className={cn(fieldClass, "h-10")} defaultValue="">
                  <option value="" disabled>Selecione</option>
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {err("city_id")}
              </Field>
              <Field label="Categoria *" htmlFor="category_id">
                <select
                  id="category_id"
                  name="category_id"
                  className={cn(fieldClass, "h-10")}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="" disabled>Selecione</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {err("category_id")}
              </Field>
              <Field label="Subcategoria" htmlFor="subcategory_id">
                <select id="subcategory_id" name="subcategory_id" className={cn(fieldClass, "h-10")} defaultValue="" disabled={!subcategories.length}>
                  <option value="">Selecione</option>
                  {subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Telefone" htmlFor="phone">
                <Input id="phone" name="phone" inputMode="tel" placeholder="(11) 0000-0000" />
                {err("phone")}
              </Field>
              <Field label="WhatsApp" htmlFor="whatsapp">
                <Input id="whatsapp" name="whatsapp" inputMode="tel" placeholder="(11) 90000-0000" />
                {err("whatsapp")}
              </Field>
              <Field label="CEP" htmlFor="cep">
                <Input id="cep" name="cep" inputMode="numeric" placeholder="00000-000" />
                {err("cep")}
              </Field>
              <Field label="Endereço" htmlFor="address" className="sm:col-span-2">
                <Input id="address" name="address" maxLength={300} placeholder="Rua, número, bairro" />
              </Field>
              <Field label="Resumo (aparece nos cartões)" htmlFor="short_description" className="sm:col-span-2">
                <Input id="short_description" name="short_description" maxLength={200} />
              </Field>
              <Field label="Descrição comercial" htmlFor="description" className="sm:col-span-2">
                <Textarea id="description" name="description" rows={5} maxLength={4000} />
              </Field>
              <Field label="Instagram" htmlFor="instagram">
                <Input id="instagram" name="instagram" placeholder="@suaempresa" />
              </Field>
              <Field label="Facebook" htmlFor="facebook">
                <Input id="facebook" name="facebook" placeholder="facebook.com/suaempresa" />
              </Field>
              <Field label="Link do Google Maps" htmlFor="google_maps_url" className="sm:col-span-2">
                <Input id="google_maps_url" name="google_maps_url" placeholder="https://maps.app.goo.gl/..." />
                {err("google_maps_url")}
              </Field>
            </div>
          </fieldset>

          <div className="hidden" aria-hidden="true">
            <label htmlFor="company_site">Não preencha este campo</label>
            <input id="company_site" name="company_site" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="consent" className="mt-1" />
              <span>
                Li e aceito os <Link to="/termos" className="underline">termos de uso</Link> e a{" "}
                <Link to="/privacidade" className="underline">política de privacidade</Link>. *
              </span>
            </label>
            {err("consent")}
            <label className="flex items-start gap-2 text-sm text-muted-foreground">
              <input type="checkbox" name="marketing" className="mt-1" /> Quero receber novidades e ofertas do Click Negócios.
            </label>
          </div>

          <Button type="submit" variant="cta" size="xl" disabled={busy} className="w-full sm:w-auto">
            {busy ? "Enviando..." : "Enviar cadastro para aprovação"}
          </Button>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-secondary p-6">
            <h2 className="text-lg font-bold">Como funciona</h2>
            <ol className="mt-3 space-y-3 text-sm text-foreground/80">
              <li><strong>1.</strong> Você envia o cadastro gratuito.</li>
              <li><strong>2.</strong> Nossa equipe revisa as informações.</li>
              <li><strong>3.</strong> Sua página entra no guia e você gerencia tudo pelo painel.</li>
            </ol>
            <Button asChild variant="outline" size="sm" className="mt-5">
              <Link to="/planos">Conhecer os planos pagos</Link>
            </Button>
          </div>
          <div className="rounded-2xl border border-border p-6">
            <h2 className="text-base font-bold">Dúvidas?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fale com a equipe do Click Negócios.</p>
            {whatsappLink(wa) && (
              <Button asChild variant="whatsapp" className="mt-4 w-full">
                <a href={whatsappLink(wa, "Olá! Quero anunciar no Click Negócios.") ?? "#"} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> {formatPhone(wa)}
                </a>
              </Button>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}

function Field({ label, htmlFor, className, children }: { label: string; htmlFor: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
