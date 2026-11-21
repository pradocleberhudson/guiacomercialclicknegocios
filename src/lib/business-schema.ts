import { z } from "zod";
import { onlyDigits } from "./format";

const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || [10, 11].includes(onlyDigits(v).length), "Informe DDD + número");

export const businessFormSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da empresa").max(120),
  city_id: z.string().uuid("Escolha a cidade"),
  category_id: z.string().uuid("Escolha a categoria"),
  subcategory_id: z.string().uuid().or(z.literal("")),
  phone,
  whatsapp: phone,
  address: z.string().trim().max(300),
  cep: z
    .string()
    .trim()
    .refine((v) => v === "" || onlyDigits(v).length === 8, "CEP com 8 dígitos"),
  short_description: z.string().trim().max(200),
  description: z.string().trim().max(4000),
  instagram: z.string().trim().max(200),
  facebook: z.string().trim().max(200),
  google_maps_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.)/.test(v), "Use um link do Google Maps"),
});

export type BusinessForm = z.infer<typeof businessFormSchema>;

export const accountSchema = z.object({
  full_name: z.string().trim().min(2, "Informe seu nome").max(120),
  email: z.string().trim().email("E-mail inválido").max(200),
  password: z.string().min(8, "Mínimo de 8 caracteres").max(72),
});

export function toBusinessRow(f: BusinessForm) {
  const n = (v: string) => (v.trim() === "" ? null : v.trim());
  return {
    name: f.name.trim(),
    city_id: f.city_id,
    category_id: f.category_id,
    subcategory_id: n(f.subcategory_id),
    phone: n(onlyDigits(f.phone)),
    whatsapp: n(onlyDigits(f.whatsapp)),
    address: n(f.address),
    cep: n(onlyDigits(f.cep)),
    short_description: n(f.short_description),
    description: n(f.description),
    instagram: n(f.instagram),
    facebook: n(f.facebook),
    google_maps_url: n(f.google_maps_url),
  };
}
