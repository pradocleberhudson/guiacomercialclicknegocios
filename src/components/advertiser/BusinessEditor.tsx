import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { Save, Upload, Trash2, ArrowUp, ArrowDown, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getMyBusiness, saveMyBusiness } from "@/lib/advertiser.functions";
import { getFilters } from "@/lib/public.functions";
import { advertiserSchema, promotionSchema } from "@/lib/advertiser-schema";
import { WEEKDAYS, formatDate } from "@/lib/format";
import { fieldClass } from "@/components/site/SearchBar";
import { MediaPreview } from "./MediaPreview";

type Props = { data: Awaited<ReturnType<typeof getMyBusiness>>; filters: Awaited<ReturnType<typeof getFilters>> };

function Field({ name, label, value, area = false }: { name: string; label: string; value: string | null; area?: boolean }) {
  return <div className="space-y-2"><Label htmlFor={name}>{label}</Label>{area ? <Textarea id={name} name={name} defaultValue={value ?? ""} rows={5} /> : <Input id={name} name={name} defaultValue={value ?? ""} />}</div>;
}

export function BusinessEditor({ data, filters }: Props) {
  const { business: b, images, promotions, leads } = data;
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const save = useServerFn(saveMyBusiness);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState(b.category_id ?? "");
  const [sub, setSub] = useState(b.subcategory_id ?? "");
  const hours = (b.hours ?? {}) as Record<string, string>;
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["my-business", b.id] }),
      queryClient.invalidateQueries({ queryKey: ["my-businesses"] }),
    ]);
    await router.invalidate();
  };
  const run = async (fn: () => Promise<void>, message: string) => {
    setBusy(true);
    try { await fn(); await refresh(); toast.success(message); }
    catch (e) { console.error(e); toast.error(e instanceof Error ? e.message : "Não foi possível concluir. Tente novamente."); }
    finally { setBusy(false); }
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const h: Record<string, string> = {};
    for (const day of WEEKDAYS) h[day.key] = String(values[`hours_${day.key}`] ?? "");
    const parsed = advertiserSchema.safeParse({ ...values, hours: h });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Confira os dados."); return; }
    void run(async () => { await save({ data: { id: b.id, form: parsed.data } }); }, "Dados salvos.");
  };
  const upload = (file: File | undefined, kind: "logo_url" | "cover_url" | "gallery") => {
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Escolha uma imagem JPG, PNG ou WebP."); return; }
    void run(async () => {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
      const path = `${user.id}/${b.id}/${crypto.randomUUID()}.${ext}`;
      const storage = supabase.storage.from("business-media");
      const uploaded = await storage.upload(path, file);
      if (uploaded.error) throw new Error("Não foi possível enviar a imagem: " + uploaded.error.message);
      const signed = await storage.createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (signed.error) { await storage.remove([path]); throw new Error("Não foi possível preparar a imagem."); }
      const url = signed.data.signedUrl;
      const result = kind === "gallery"
        ? await supabase.from("business_images").insert({ business_id: b.id, url, storage_path: path, position: Math.max(-1, ...images.map(i => i.position)) + 1 })
        : await supabase.from("businesses").update(kind === "logo_url" ? { logo_url: url } : { cover_url: url }).eq("id", b.id).eq("owner_id", user.id).select("id").single();
      if (result.error) { await storage.remove([path]); throw new Error("Não foi possível salvar a imagem."); }
    }, "Imagem salva.");
  };
  const deleteImage = (image: Props["data"]["images"][number]) => {
    if (!window.confirm("Excluir esta foto?")) return;
    void run(async () => {
      const result = await supabase.from("business_images").delete().eq("id", image.id).eq("business_id", b.id);
      if (result.error) throw new Error("Não foi possível excluir.");
      if (image.storage_path) { const removed = await supabase.storage.from("business-media").remove([image.storage_path]); if (removed.error) console.error(removed.error); }
    }, "Foto excluída.");
  };
  const move = (index: number, delta: number) => {
    const ordered = [...images];
    const target = ordered[index + delta]; const current = ordered[index];
    if (!target || !current) return;
    ordered[index] = target; ordered[index + delta] = current;
    void run(async () => {
      // Sequential updates keep the visible ordering deterministic.
      for (const [position, image] of ordered.entries()) {
        const { error } = await supabase.from("business_images").update({ position }).eq("id", image.id).eq("business_id", b.id);
        if (error) throw new Error("Não foi possível ordenar as fotos.");
      }
    }, "Ordem atualizada.");
  };
  const addPromotion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const end = String(values["ends_at"] ?? "");
    const parsed = promotionSchema.safeParse({ ...values, ends_at: end ? new Date(`${end}T23:59:59-03:00`).toISOString() : null });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Confira a oferta."); return; }
    void run(async () => {
      const { error } = await supabase.from("promotions").insert({ ...parsed.data, business_id: b.id, active: true });
      if (error) throw new Error("Não foi possível criar a oferta.");
      form.reset();
    }, "Oferta criada.");
  };
  const changePromotion = (id: string, active: boolean) => void run(async () => {
    const { error } = await supabase.from("promotions").update({ active }).eq("id", id).eq("business_id", b.id);
    if (error) throw new Error("Não foi possível atualizar a oferta.");
  }, active ? "Oferta ativada." : "Oferta encerrada.");

  return <Tabs defaultValue="dados" className="mt-8">
    <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
      <TabsTrigger value="dados">Dados e horários</TabsTrigger><TabsTrigger value="fotos">Fotos</TabsTrigger><TabsTrigger value="ofertas">Ofertas</TabsTrigger><TabsTrigger value="contatos">Contatos ({leads.length})</TabsTrigger>
    </TabsList>
    <TabsContent value="dados" className="mt-8">
      <form onSubmit={submit} className="space-y-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="name" label="Nome da empresa" value={b.name} />
          <div className="space-y-2"><Label htmlFor="city_id">Cidade</Label><select id="city_id" name="city_id" className={fieldClass} defaultValue={b.city_id}>{filters.cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="category_id">Categoria</Label><select id="category_id" name="category_id" className={fieldClass} value={category} onChange={e => { setCategory(e.target.value); setSub(""); }}>{filters.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="space-y-2"><Label htmlFor="subcategory_id">Subcategoria</Label><select id="subcategory_id" name="subcategory_id" className={fieldClass} value={sub} onChange={e => setSub(e.target.value)}><option value="">Nenhuma</option>{filters.categories.find(c => c.id === category)?.subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <Field name="phone" label="Telefone" value={b.phone} /><Field name="whatsapp" label="WhatsApp" value={b.whatsapp} />
          <Field name="email" label="E-mail comercial" value={b.email} /><Field name="website" label="Site (https://)" value={b.website} />
          <Field name="cep" label="CEP" value={b.cep} /><Field name="address" label="Endereço" value={b.address} />
          <Field name="instagram" label="Instagram" value={b.instagram} /><Field name="facebook" label="Facebook" value={b.facebook} />
          <Field name="google_maps_url" label="Link do Google Maps" value={b.google_maps_url} /><Field name="short_description" label="Resumo" value={b.short_description} />
          <div className="sm:col-span-2"><Field name="description" label="Descrição" value={b.description} area /></div>
        </div>
        <fieldset className="border-t border-border pt-6"><legend className="text-lg font-bold">Horários de funcionamento</legend><div className="mt-4 grid gap-4 sm:grid-cols-2">{WEEKDAYS.map(d => <Field key={d.key} name={`hours_${d.key}`} label={d.label} value={hours[d.key] ?? ""} />)}</div></fieldset>
        <Button type="submit" variant="cta" disabled={busy}><Save />{busy ? "Salvando..." : "Salvar alterações"}</Button>
      </form>
    </TabsContent>
    <TabsContent value="fotos" className="mt-8 space-y-8">
      <div className="grid gap-6 sm:grid-cols-2">{(["logo_url", "cover_url"] as const).map(kind => <div key={kind} className="space-y-3"><h2 className="text-lg font-bold">{kind === "logo_url" ? "Logotipo" : "Foto de capa"}</h2><MediaPreview key={b[kind]} url={b[kind]} alt={kind === "logo_url" ? `Logotipo de ${b.name}` : `Capa de ${b.name}`} contain={kind === "logo_url"} /><div className="flex flex-wrap gap-2"><UploadField id={kind} busy={busy} onUpload={f => upload(f, kind)} />{b[kind] && <Button variant="outline" disabled={busy} onClick={() => void run(async () => { if (!user) throw new Error("Entre novamente."); const { error } = await supabase.from("businesses").update(kind === "logo_url" ? { logo_url: null } : { cover_url: null }).eq("id", b.id).eq("owner_id", user.id).select("id").single(); if (error) throw new Error("Não foi possível remover."); }, "Imagem removida.")}><X />Remover</Button>}</div></div>)}</div>
      <div className="border-t border-border pt-6"><h2 className="mb-4 text-lg font-bold">Galeria</h2><UploadField id="gallery" busy={busy} onUpload={f => upload(f, "gallery")} />{images.length === 0 && <p className="mt-5 text-sm text-muted-foreground">Nenhuma foto cadastrada.</p>}<div className="mt-5 grid gap-4 sm:grid-cols-3">{images.map((image, i) => <article key={image.id} className="overflow-hidden rounded-lg border border-border"><MediaPreview url={image.url} alt={`Foto ${i + 1} de ${b.name}`} /><div className="flex justify-between p-2"><div className="flex gap-1"><Button size="icon" variant="ghost" title="Mover antes" aria-label={`Mover foto ${i + 1} antes`} disabled={busy || i === 0} onClick={() => move(i, -1)}><ArrowUp /></Button><Button size="icon" variant="ghost" title="Mover depois" aria-label={`Mover foto ${i + 1} depois`} disabled={busy || i === images.length - 1} onClick={() => move(i, 1)}><ArrowDown /></Button></div><Button size="icon" variant="ghost" title="Excluir foto" aria-label={`Excluir foto ${i + 1}`} disabled={busy} onClick={() => deleteImage(image)}><Trash2 /></Button></div></article>)}</div></div>
    </TabsContent>
    <TabsContent value="ofertas" className="mt-8 space-y-8">
      <form onSubmit={addPromotion} className="grid gap-4 sm:grid-cols-2"><Field name="title" label="Título da oferta" value="" /><Field name="discount_label" label="Desconto ou condição" value="" /><div className="sm:col-span-2"><Field name="description" label="Descrição da oferta" value="" area /></div><div className="space-y-2"><Label htmlFor="ends_at">Válida até</Label><Input id="ends_at" name="ends_at" type="date" /></div><div className="flex items-end"><Button type="submit" variant="cta" disabled={busy}><Plus />Criar oferta</Button></div></form>
      <div className="space-y-3">{promotions.length === 0 && <p className="text-muted-foreground">Nenhuma oferta cadastrada.</p>}{promotions.map(p => <article key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4"><div><h3 className="font-bold">{p.title}</h3><p className="text-sm text-muted-foreground">{p.discount_label} · {p.active ? (p.ends_at && Date.parse(p.ends_at) < Date.now() ? "Vencida" : "Ativa") : "Encerrada"}{p.ends_at ? ` · até ${formatDate(p.ends_at)}` : ""}</p><p className="mt-1 text-sm">{p.description}</p></div><div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={() => changePromotion(p.id, !p.active)}>{p.active ? "Encerrar" : "Reativar"}</Button><Button size="icon" variant="ghost" title="Excluir oferta" aria-label={`Excluir oferta ${p.title}`} disabled={busy} onClick={() => { if (!window.confirm("Excluir esta oferta?")) return; void run(async () => { const { error } = await supabase.from("promotions").delete().eq("id", p.id).eq("business_id", b.id); if (error) throw new Error("Não foi possível excluir a oferta."); }, "Oferta excluída."); }}><Trash2 /></Button></div></article>)}</div>
    </TabsContent>
    <TabsContent value="contatos" className="mt-8 space-y-4">{leads.length === 0 && <p className="text-muted-foreground">Nenhum contato recebido.</p>}{leads.map(l => <article key={l.id} className="rounded-lg border border-border p-5"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-bold">{l.name}</h2><span className="text-sm text-muted-foreground">{formatDate(l.created_at)}</span></div><div className="mt-2 flex flex-wrap gap-4 text-sm">{l.email && <a className="text-primary underline" href={`mailto:${l.email}`}>{l.email}</a>}{l.phone && <a className="text-primary underline" href={`tel:${l.phone.replace(/[^+\d]/g, "")}`}>{l.phone}</a>}</div><p className="mt-3 whitespace-pre-wrap break-words">{l.message}</p></article>)}</TabsContent>
  </Tabs>;
}

function UploadField({ id, busy, onUpload }: { id: string; busy: boolean; onUpload: (file: File | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const label = id === "gallery" ? "Adicionar foto" : id === "logo_url" ? "Enviar logotipo" : "Enviar capa";
  return <><input ref={input} id={`upload_${id}`} aria-label={label} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { onUpload(e.target.files?.[0]); e.target.value = ""; }} /><Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}><Upload />{label}</Button></>;
}
