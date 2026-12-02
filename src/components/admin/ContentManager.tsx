import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Pencil, Plus, Save, Search, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { adminContentQuery, adminOptionsQuery } from "@/lib/admin-queries";
import { adminFields, adminLabels, initialAdminForm, type AdminField, type AdminRecord } from "@/lib/admin-config";
import { parseAdminForm, type AdminResource } from "@/lib/admin-schema";
import { saveAdminContent, deleteAdminContent } from "@/lib/admin.functions";
import { CategoryIcon, CATEGORY_ICON_NAMES } from "@/components/site/CategoryIcon";
import { formatDate } from "@/lib/format";

function display(value: unknown) { return value == null || value === "" ? "—" : String(value); }
function localDate(value: unknown) {
 if (!value) return "";
 const d = new Date(String(value));
 if (Number.isNaN(d.getTime())) return "";
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
export function ContentManager({ resource, page, search, onSearch }: { resource: AdminResource; page: number; search: string; onSearch: (q: string, page: number) => void }) {
 const { data } = useSuspenseQuery(adminContentQuery(resource,page,search));
 const { data: options } = useSuspenseQuery(adminOptionsQuery);
 const [term,setTerm] = useState(search);
 const [editing,setEditing] = useState<AdminRecord | "new" | null>(null);
 const [form,setForm] = useState<Record<string,unknown>>({});
 const [errors,setErrors] = useState<Record<string,string>>({});
 const [busy,setBusy] = useState(false);
 const [deleting,setDeleting] = useState<AdminRecord | null>(null);
 const [contact,setContact] = useState<AdminRecord | null>(null);
 const qc = useQueryClient();
 const router = useRouter();
 const saveFn = useServerFn(saveAdminContent);
 const deleteFn = useServerFn(deleteAdminContent);
 const editable = resource !== "leads";
 const fields = editable ? adminFields[resource] : [];
 async function refresh() {
  await qc.invalidateQueries({ predicate: q => !["my-business", "my-businesses"].includes(String(q.queryKey[0])) });
  await router.invalidate();
 }
 function open(row: AdminRecord | "new") {
  if (!editable) return;
  setForm(initialAdminForm(resource,row === "new" ? undefined : row)); setErrors({}); setEditing(row);
 }
 async function save(event: React.FormEvent) {
  event.preventDefault(); if (!editable || !editing || busy) return;
  try { parseAdminForm(resource,form); } catch (error) {
   if (error && typeof error === "object" && "issues" in error) {
    const issues = (error as { issues: Array<{ path: Array<string | number>; message: string }> }).issues;
    setErrors(Object.fromEntries(issues.map(i => [String(i.path[0]),i.message])));
   }
   return;
  }
  setBusy(true);
  try { await saveFn({ data:{resource,id:editing === "new" ? null : String(editing.id),form} }); await refresh(); setEditing(null); toast.success("Alterações salvas."); }
  catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
  finally { setBusy(false); }
 }
 async function remove() {
  if (!deleting || busy || !["banners","promotions","leads"].includes(resource)) return;
  setBusy(true);
  try { await deleteFn({ data:{resource:resource as "banners" | "promotions" | "leads",id:String(deleting.id)} }); await refresh(); setDeleting(null); toast.success("Registro excluído."); }
  catch(error) { toast.error(error instanceof Error ? error.message : "Não foi possível excluir."); }
  finally { setBusy(false); }
 }
 function choices(field: AdminField) {
  if(field.options === "icons") return CATEGORY_ICON_NAMES.map(id => ({id,name:id}));
  if(field.options === "placements") return [{id:"home",name:"Página inicial"},{id:"city",name:"Página de cidade"},{id:"category",name:"Página de categoria"},{id:"search",name:"Busca"}];
  if(field.options === "cities") return options.cities;
  if(field.options === "categories") return options.categories;
  if(field.options === "businesses") return options.businesses;
  return [];
 }
 function related(row: AdminRecord) {
  if(resource === "subcategories") return options.categories.find(c => c.id === row["category_id"])?.name ?? "—";
  if(resource === "promotions" || resource === "leads") return options.businesses.find(b => b.id === row["business_id"])?.name ?? (resource === "leads" ? "Portal" : "—");
  if(resource === "plans") return `${(Number(row["price_cents"])/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})} · ${display(row["duration_days"])} dias`;
  if(resource === "banners") return `${display(row["placement"])} · ${display(row["impressions"])} impressões · ${display(row["clicks"])} cliques`;
  return display(row["slug"] ?? row["contact_email"]);
 }
 return <>
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
   <form onSubmit={e => {e.preventDefault();onSearch(term,0);}} className="flex w-full gap-2 sm:max-w-sm">
    <Input aria-label="Buscar registros" value={term} onChange={e => setTerm(e.target.value)} placeholder="Buscar" />
    <Button type="submit" variant="outline" size="icon" aria-label="Buscar"><Search /></Button>
   </form>
   {editable && resource !== "portal_settings" && <Button onClick={() => open("new")}><Plus /> Novo registro</Button>}
  </div>
  <p className="mb-3 text-sm text-muted-foreground">{data.total} {data.total === 1 ? "registro" : "registros"}</p>
  <div className="overflow-x-auto rounded-lg border border-border">
   <table className="w-full text-left text-sm"><thead className="bg-secondary"><tr><th className="p-3">{resource === "leads" ? "Contato" : "Nome"}</th><th className="p-3">{resource === "leads" ? "Origem" : "Detalhes"}</th><th className="p-3">{resource === "leads" ? "Enviado em" : "Status"}</th><th className="p-3 text-right">Ações</th></tr></thead>
   <tbody className="divide-y divide-border">{data.rows.map(row => <tr key={row.id}>
    <td className="min-w-40 p-3 font-medium">{display(row["name"] ?? row["title"] ?? row["site_name"])}</td>
    <td className="min-w-40 p-3 text-muted-foreground">{related(row)}</td>
    <td className="p-3">{resource === "leads" ? formatDate(String(row["created_at"])) : resource === "portal_settings" ? "—" : <Badge variant={row["active"] ? "default" : "secondary"}>{row["active"] ? "Ativo" : "Inativo"}</Badge>}</td>
    <td className="p-3"><div className="flex justify-end gap-2">
     {editable ? <Button variant="ghost" size="icon" aria-label={`Editar ${display(row["name"] ?? row["title"] ?? row["site_name"])}`} title="Editar" onClick={() => open(row)}><Pencil /></Button> : <Button variant="outline" size="sm" onClick={() => setContact(row)}>Ver contato</Button>}
     {["banners","promotions","leads"].includes(resource) && <Button variant="ghost" size="icon" aria-label={`Excluir ${display(row["name"] ?? row["title"])}`} title="Excluir" onClick={() => setDeleting(row)}><Trash2 /></Button>}
    </div></td>
   </tr>)}</tbody></table>
   {!data.rows.length && <p className="p-8 text-center text-muted-foreground">Nenhum registro encontrado.</p>}
  </div>
  <div className="mt-5 flex items-center justify-end gap-3"><span className="text-sm text-muted-foreground">Página {page+1} de {Math.max(1,Math.ceil(data.total/25))}</span><Button variant="outline" size="icon" aria-label="Página anterior" disabled={page===0} onClick={() => onSearch(search,page-1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label="Próxima página" disabled={(page+1)*25>=data.total} onClick={() => onSearch(search,page+1)}><ChevronRight /></Button></div>
  <Dialog open={!!editing} onOpenChange={v => {if(!v && !busy)setEditing(null);}}><DialogContent className="max-h-[85dvh] max-w-2xl overflow-y-auto"><DialogTitle>{editing === "new" ? "Novo registro" : "Editar registro"} · {adminLabels[resource]}</DialogTitle><DialogDescription className="sr-only">{adminLabels[resource]}</DialogDescription>
   <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
    {fields.map(f => <div key={f.key} className={f.type === "textarea" || f.type === "features" ? "sm:col-span-2" : ""}>
     <Label htmlFor={`admin-${f.key}`} className="mb-2 block">{f.label}</Label>
     {f.type === "toggle" ? <Switch id={`admin-${f.key}`} checked={Boolean(form[f.key])} onCheckedChange={v => setForm(s => ({...s,[f.key]:v}))} /> : f.type === "select" ?
      <Select value={String(form[f.key] || "none")} onValueChange={v => setForm(s => ({...s,[f.key]:v === "none" ? "" : v}))}><SelectTrigger id={`admin-${f.key}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Selecionar</SelectItem>{choices(f).map(c => <SelectItem key={c.id} value={c.id}>{f.options === "icons" ? <span className="flex items-center gap-2"><CategoryIcon name={c.id} className="size-4" />{c.name}</span> : c.name}</SelectItem>)}</SelectContent></Select> :
      f.type === "textarea" || f.type === "features" ? <Textarea id={`admin-${f.key}`} rows={4} value={f.type === "features" ? (Array.isArray(form[f.key]) ? (form[f.key] as string[]).join("\n") : "") : String(form[f.key] ?? "")} onChange={e => setForm(s => ({...s,[f.key]:f.type === "features" ? e.target.value.split("\n") : e.target.value}))} /> :
      <Input id={`admin-${f.key}`} type={f.type === "date" ? "datetime-local" : f.type === "number" || f.type === "money" ? "number" : "text"} {...(f.type === "money" ? {step:"0.01",min:0} : f.type === "number" ? {step:"1",min:0} : {})} value={f.type === "date" ? localDate(form[f.key]) : f.type === "money" ? Number(form[f.key] ?? 0)/100 : String(form[f.key] ?? "")} onChange={e => setForm(s => ({...s,[f.key]:f.type === "money" ? Math.round(Number(e.target.value)*100) : f.type === "date" ? (e.target.value ? new Date(e.target.value).toISOString() : "") : e.target.value}))} />}
     {errors[f.key] && <p role="alert" className="mt-1 text-sm text-destructive">{errors[f.key]}</p>}
    </div>)}
    <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(null)}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Save />} Salvar</Button></DialogFooter>
   </form>
  </DialogContent></Dialog>
  <Dialog open={!!deleting} onOpenChange={v => {if(!v && !busy)setDeleting(null);}}><DialogContent><DialogTitle>Excluir registro?</DialogTitle><DialogDescription>{display(deleting?.["name"] ?? deleting?.["title"])}. Esta ação não pode ser desfeita.</DialogDescription><DialogFooter><Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={remove}><Trash2 /> Excluir</Button></DialogFooter></DialogContent></Dialog>
  <Dialog open={!!contact} onOpenChange={v => {if(!v)setContact(null);}}><DialogContent><DialogTitle>{display(contact?.["name"])}</DialogTitle><DialogDescription>{contact ? related(contact) : "Contato"}</DialogDescription><dl className="grid gap-3 text-sm">{["email","phone","message","consent"].map(key => <div key={key}><dt className="font-semibold">{{email:"E-mail",phone:"Telefone",message:"Mensagem",consent:"Consentimento"}[key]}</dt><dd className="whitespace-pre-wrap break-words text-muted-foreground">{key === "consent" ? contact?.[key] ? "Sim" : "Não" : display(contact?.[key])}</dd></div>)}</dl></DialogContent></Dialog>
 </>;
}
