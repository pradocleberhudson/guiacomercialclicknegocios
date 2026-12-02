import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminResourceSchema, assertAdminRole, parseAdminForm, adminDeleteSchema } from "./admin-schema";
import type { Database, Json } from "@/integrations/supabase/types";
import type { AdminRecord } from "./admin-config";

async function requireAdmin(client: SupabaseClient<Database>, userId: string) {
 const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
 if (error) throw new Error("Não foi possível verificar seu acesso.");
 assertAdminRole(data);
}
function writeError(code: string) {
 if (code === "23505") return "Já existe um registro com esse nome ou endereço.";
 if (code === "23503") return "Há registros vinculados. Desative este item em vez de excluí-lo.";
 return "Não foi possível salvar a alteração. Confira os dados e tente novamente.";
}
export const getAdminContent = createServerFn({ method: "GET" })
 .middleware([requireSupabaseAuth])
 .inputValidator((input: { resource: string; page?: number; search?: string }) => z.object({ resource: adminResourceSchema, page: z.number().int().min(0).default(0), search: z.string().max(100).default("") }).parse(input))
 .handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const column = data.resource === "portal_settings" ? "site_name" : ["banners", "promotions"].includes(data.resource) ? "title" : "name";
  let query = context.supabase.from(data.resource).select("*", { count: "exact" });
  const term = data.search.replace(/[%_,()*\\]/g, " ").trim();
  if (term) query = query.ilike(column, `%${term}%`);
  const result = await query.order(data.resource === "portal_settings" ? "id" : "created_at", { ascending: data.resource === "portal_settings" }).range(data.page * 25, data.page * 25 + 24);
  if (result.error) throw new Error("Não foi possível carregar os registros.");
  return { rows: (result.data ?? []).map(row => ({ ...row })) as AdminRecord[], total: result.count ?? 0 };
 });
export const getAdminOptions = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
 .handler(async ({ context }) => {
  await requireAdmin(context.supabase, context.userId);
  const [cities, categories, businesses] = await Promise.all([
   context.supabase.from("cities").select("id,name").order("name"),
   context.supabase.from("categories").select("id,name").order("name"),
   context.supabase.from("businesses").select("id,name,city:cities(name)").order("name").limit(1000),
  ]);
  for (const result of [cities,categories,businesses]) if (result.error) throw new Error("Não foi possível carregar as opções.");
  return { cities: cities.data ?? [], categories: categories.data ?? [], businesses: (businesses.data ?? []).map(b => ({ id:b.id,name:`${b.name} · ${b.city?.name ?? ""}` })) };
 });
export const saveAdminContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
 .inputValidator((input: { resource: string; id: string | null; form: unknown }) => z.object({ resource: adminResourceSchema, id: z.string().uuid().or(z.literal("1")).nullable(), form: z.unknown() }).parse(input))
 .handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const payload = parseAdminForm(data.resource, data.form);
  const { data: id, error } = await context.supabase.rpc("admin_content_save", { _entity: data.resource, _id: data.id ?? "", _payload: payload as Json });
  if (error) throw new Error(writeError(error.code));
  return { id };
 });
export const deleteAdminContent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
 .inputValidator((input: unknown) => adminDeleteSchema.parse(input))
 .handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const { error } = await context.supabase.rpc("admin_content_write", { _entity: data.resource, _id: data.id, _payload: {}, _delete: true });
  if (error) throw new Error(writeError(error.code));
  return { deleted: true };
 });
export const setAdminBusinessStatus = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
 .inputValidator((input: { id: string; status: string }) => z.object({ id: z.string().uuid(), status: z.enum(["pending","approved","suspended","rejected"]) }).parse(input))
 .handler(async ({ context, data }) => {
  await requireAdmin(context.supabase, context.userId);
  const { error } = await context.supabase.rpc("admin_content_write", { _entity: "businesses", _id: data.id, _payload: { status: data.status }, _delete: false });
  if (error) throw new Error(writeError(error.code));
  return { saved: true };
 });
