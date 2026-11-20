import { supabase } from "@/integrations/supabase/client";

type EventType = "view" | "whatsapp_click" | "phone_click" | "maps_click" | "instagram_click" | "facebook_click";

export function trackBusiness(businessId: string, event: EventType) {
  void supabase.rpc("track_business_event", { _business_id: businessId, _event: event });
}

export function trackBanner(bannerId: string, kind: "impression" | "click") {
  void supabase.rpc("track_banner", { _banner_id: bannerId, _kind: kind });
}
