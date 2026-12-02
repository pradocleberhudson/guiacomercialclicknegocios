import { describe,it,expect } from "vitest";
import { assertAdminRole, parseAdminForm, adminDeleteSchema } from "@/lib/admin-schema";
import { initialAdminForm } from "@/lib/admin-config";
describe("admin management boundaries", () => {
 it("only a verified administrator is accepted", () => {
  expect(() => assertAdminRole(false)).toThrow();
  expect(() => assertAdminRole(null)).toThrow();
  expect(() => assertAdminRole(true)).not.toThrow();
 });
 it("cannot inject counters into banner edits", () => {
  const form = {...initialAdminForm("banners"),title:"Anúncio local",impressions:999};
  expect(() => parseAdminForm("banners",form)).toThrow();
 });
 it("contacts cannot be rewritten", () => {
  expect(() => parseAdminForm("leads",{name:"Outro nome",consent:true})).toThrow();
 });
 it("taxonomy and plans cannot be deleted through the management endpoint", () => {
  for(const resource of ["cities","categories","subcategories","plans","portal_settings"]) expect(adminDeleteSchema.safeParse({resource,id:"00000000-0000-4000-8000-000000000001"}).success).toBe(false);
 });
 it("plan form preserves cent precision", () => {
  const form = {...initialAdminForm("plans"),name:"Destaque",slug:"destaque",price_cents:2990};
  expect(parseAdminForm("plans",form)).toHaveProperty("price_cents",2990);
 });
});
