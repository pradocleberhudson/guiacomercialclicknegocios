ALTER TABLE public.portal_settings ADD COLUMN IF NOT EXISTS youtube text, ADD COLUMN IF NOT EXISTS tiktok text;
UPDATE public.portal_settings SET youtube='https://www.youtube.com/@clicknegociosmidia-oficial', tiktok='https://www.tiktok.com/@clicknegociosmidia' WHERE id=1;
CREATE OR REPLACE FUNCTION public.admin_content_write(_entity text, _id text, _payload jsonb, _delete boolean DEFAULT false)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE allowed text[]; cols text; vals text; assignments text; result_id text; affected integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Acesso restrito à administração' USING ERRCODE='42501'; END IF;
 IF _delete THEN
  IF _id IS NULL THEN RAISE EXCEPTION 'Registro obrigatório'; END IF;
  CASE _entity
   WHEN 'banners' THEN DELETE FROM public.banners WHERE id=_id::uuid;
   WHEN 'promotions' THEN DELETE FROM public.promotions WHERE id=_id::uuid;
   WHEN 'leads' THEN DELETE FROM public.leads WHERE id=_id::uuid;
   ELSE RAISE EXCEPTION 'Exclusão não permitida';
  END CASE;
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected=0 THEN RAISE EXCEPTION 'Registro não encontrado'; END IF;
  result_id:=_id;
 ELSE
  CASE _entity
   WHEN 'cities' THEN allowed:=ARRAY['name','slug','state','description','seo_text','image_url','sort_order','active'];
   WHEN 'categories' THEN allowed:=ARRAY['name','slug','description','icon','image_url','sort_order','active'];
   WHEN 'subcategories' THEN allowed:=ARRAY['name','slug','category_id','sort_order','active'];
   WHEN 'plans' THEN allowed:=ARRAY['name','slug','description','price_cents','duration_days','features','priority','highlighted','sort_order','active'];
   WHEN 'banners' THEN allowed:=ARRAY['title','subtitle','image_url','link_url','placement','city_id','category_id','business_id','advertiser_name','starts_at','ends_at','active'];
   WHEN 'promotions' THEN allowed:=ARRAY['title','description','discount_label','business_id','starts_at','ends_at','active'];
   WHEN 'portal_settings' THEN allowed:=ARRAY['site_name','slogan','contact_whatsapp','contact_phone','contact_email','instagram','facebook','youtube','tiktok','about'];
   WHEN 'businesses' THEN allowed:=ARRAY['status'];
   ELSE RAISE EXCEPTION 'Área não permitida';
  END CASE;
  IF jsonb_typeof(_payload) IS DISTINCT FROM 'object' OR _payload='{}'::jsonb THEN RAISE EXCEPTION 'Dados obrigatórios'; END IF;
  IF EXISTS(SELECT 1 FROM jsonb_object_keys(_payload) k WHERE NOT (k=ANY(allowed))) THEN RAISE EXCEPTION 'Campo não permitido'; END IF;
  IF _entity='portal_settings' AND _id IS DISTINCT FROM '1' THEN RAISE EXCEPTION 'Configuração inválida'; END IF;
  IF _entity='businesses' AND _id IS NULL THEN RAISE EXCEPTION 'Empresa obrigatória'; END IF;
  SELECT string_agg(format('%I',k),', '), string_agg(format('r.%I',k),', '), string_agg(format('%I=r.%I',k,k),', ') INTO cols,vals,assignments FROM jsonb_object_keys(_payload) k;
  IF _id IS NULL THEN
   EXECUTE format('INSERT INTO public.%I (%s) SELECT %s FROM jsonb_populate_record(NULL::public.%I,$1) r RETURNING id::text',_entity,cols,vals,_entity) INTO result_id USING _payload;
  ELSE
   EXECUTE format('UPDATE public.%I t SET %s FROM jsonb_populate_record(NULL::public.%I,$1) r WHERE t.id=%s RETURNING t.id::text',_entity,assignments,_entity,CASE WHEN _entity='portal_settings' THEN '$2::integer' ELSE '$2::uuid' END) INTO result_id USING _payload,_id;
   IF result_id IS NULL THEN RAISE EXCEPTION 'Registro não encontrado'; END IF;
  END IF;
 END IF;
 INSERT INTO public.admin_logs(admin_id,action,entity,entity_id,details) VALUES(auth.uid(),CASE WHEN _delete THEN 'delete' WHEN _id IS NULL THEN 'create' ELSE 'update' END,_entity,result_id,jsonb_build_object('fields',CASE WHEN _delete THEN '[]'::jsonb ELSE (SELECT jsonb_agg(k) FROM jsonb_object_keys(_payload) k) END));
 RETURN result_id;
END $$;
REVOKE ALL ON FUNCTION public.admin_content_write(text,text,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_content_write(text,text,jsonb,boolean) TO authenticated;