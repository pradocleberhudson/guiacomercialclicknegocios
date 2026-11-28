import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { advertiserSchema, toAdvertiserRow } from "./advertiser-schema";

export const getMyBusinesses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("businesses")
      .select("id, slug, name, status, view_count, whatsapp_clicks, plan_expires_at, created_at, city:cities(name), plan:plans(name)")
      .eq("owner_id", context.userId).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getMyBusiness = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string }) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { data: business, error } = await context.supabase.from("businesses")
      .select("*").eq("id", data.id).eq("owner_id", context.userId).maybeSingle();
    if (error || !business) throw new Error("Empresa não encontrada ou sem acesso.");
    const [images, promotions, leads] = await Promise.all([
      context.supabase.from("business_images").select("id, url, storage_path, position").eq("business_id", data.id).order("position"),
      context.supabase.from("promotions").select("*").eq("business_id", data.id).order("created_at", { ascending: false }),
      context.supabase.from("leads").select("id, name, email, phone, message, created_at").eq("business_id", data.id).order("created_at", { ascending: false }),
    ]);
    for (const result of [images, promotions, leads]) if (result.error) throw new Error(result.error.message);
    return { business, images: images.data ?? [], promotions: promotions.data ?? [], leads: leads.data ?? [] };
  });

export const saveMyBusiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; form: z.infer<typeof advertiserSchema> }) =>
    z.object({ id: z.string().uuid(), form: advertiserSchema }).parse(data))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase.from("businesses")
      .update(toAdvertiserRow(data.form)).eq("id", data.id).eq("owner_id", context.userId).select("id").maybeSingle();
    if (error || !row) throw new Error("Não foi possível salvar a empresa. Confira os dados e tente novamente.");
    return { saved: true };
  });