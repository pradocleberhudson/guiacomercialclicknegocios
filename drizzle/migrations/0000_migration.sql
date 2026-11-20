-- ============ ENUMS ============
create type public.app_role as enum ('admin', 'user');
create type public.business_status as enum ('pending', 'approved', 'suspended', 'rejected');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- ============ USER ROLES ============
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users see own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage roles" on public.user_roles for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.admin_invites to authenticated;
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;
create policy "Admins manage invites" on public.admin_invites for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.admin_invites (email) values ('pradocleberhudson@gmail.com');

-- ============ PROFILES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Own profile read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Own profile update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- ============ CITIES ============
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  state text not null default 'SP',
  description text,
  seo_text text,
  image_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.cities to anon, authenticated;
grant insert, update, delete on public.cities to authenticated;
grant all on public.cities to service_role;
alter table public.cities enable row level security;
create policy "Public read active cities" on public.cities for select to anon, authenticated
  using (active or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage cities" on public.cities for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ============ CATEGORIES ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text not null default 'Store',
  image_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Public read active categories" on public.categories for select to anon, authenticated
  using (active or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage categories" on public.categories for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  slug text not null,
  name text not null,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);
create index subcategories_category_idx on public.subcategories(category_id);
grant select on public.subcategories to anon, authenticated;
grant insert, update, delete on public.subcategories to authenticated;
grant all on public.subcategories to service_role;
alter table public.subcategories enable row level security;
create policy "Public read subcategories" on public.subcategories for select to anon, authenticated
  using (active or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage subcategories" on public.subcategories for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ============ PLANS ============
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  price_cents int not null default 0 check (price_cents >= 0),
  duration_days int not null default 30 check (duration_days > 0),
  features text[] not null default '{}',
  priority int not null default 0,
  highlighted boolean not null default false,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.plans to anon, authenticated;
grant insert, update, delete on public.plans to authenticated;
grant all on public.plans to service_role;
alter table public.plans enable row level security;
create policy "Public read plans" on public.plans for select to anon, authenticated
  using (active or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage plans" on public.plans for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ============ BUSINESSES ============
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  slug text not null unique,
  name text not null check (char_length(name) between 2 and 120),
  short_description text check (short_description is null or char_length(short_description) <= 200),
  description text check (description is null or char_length(description) <= 4000),
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  city_id uuid not null references public.cities(id) on delete restrict,
  address text,
  cep text,
  phone text,
  whatsapp text,
  email text,
  instagram text,
  facebook text,
  website text,
  google_maps_url text,
  latitude double precision,
  longitude double precision,
  logo_url text,
  cover_url text,
  hours jsonb not null default '{}'::jsonb,
  keywords text,
  status public.business_status not null default 'pending',
  plan_id uuid references public.plans(id) on delete set null,
  plan_expires_at timestamptz,
  is_demo boolean not null default false,
  view_count int not null default 0,
  whatsapp_clicks int not null default 0,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index businesses_unique_name_city on public.businesses (lower(name), city_id);
create index businesses_status_idx on public.businesses(status);
create index businesses_city_idx on public.businesses(city_id);
create index businesses_category_idx on public.businesses(category_id);
create index businesses_owner_idx on public.businesses(owner_id);
grant select on public.businesses to anon, authenticated;
grant insert, update, delete on public.businesses to authenticated;
grant all on public.businesses to service_role;
alter table public.businesses enable row level security;
create policy "Public read approved businesses" on public.businesses for select to anon, authenticated
  using (status = 'approved' or owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Owners create businesses" on public.businesses for insert to authenticated
  with check (owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Owners update own businesses" on public.businesses for update to authenticated
  using (owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'))
  with check (owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Admins delete businesses" on public.businesses for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));
create trigger businesses_updated before update on public.businesses for each row execute function public.set_updated_at();

create or replace function public.protect_business_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
      new.approved_at = now();
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.plan_id := null;
    new.plan_expires_at := null;
    new.is_demo := false;
    new.view_count := 0;
    new.whatsapp_clicks := 0;
    new.approved_at := null;
    new.owner_id := auth.uid();
  else
    new.status := old.status;
    new.plan_id := old.plan_id;
    new.plan_expires_at := old.plan_expires_at;
    new.is_demo := old.is_demo;
    new.view_count := old.view_count;
    new.whatsapp_clicks := old.whatsapp_clicks;
    new.approved_at := old.approved_at;
    new.owner_id := old.owner_id;
    new.slug := old.slug;
  end if;
  return new;
end; $$;
create trigger businesses_protect before insert or update on public.businesses
  for each row execute function public.protect_business_fields();

create or replace function public.business_name_taken(_name text, _city_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.businesses where lower(name) = lower(trim(_name)) and city_id = _city_id)
$$;
grant execute on function public.business_name_taken(text, uuid) to anon, authenticated;

create or replace function public.slugify(_txt text)
returns text language sql immutable set search_path = public as $$
  select trim(both '-' from regexp_replace(lower(translate(coalesce(_txt,''),
    'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
    'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn')), '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.unique_business_slug(_name text, _city_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare base text; candidate text; city_slug text; n int := 1;
begin
  select slug into city_slug from public.cities where id = _city_id;
  base := public.slugify(_name);
  if base = '' then base := 'empresa'; end if;
  candidate := base;
  while exists (select 1 from public.businesses where slug = candidate) loop
    if n = 1 and city_slug is not null then candidate := base || '-' || city_slug;
    else candidate := base || '-' || n; end if;
    n := n + 1;
  end loop;
  return candidate;
end; $$;
grant execute on function public.unique_business_slug(text, uuid) to authenticated;

-- ============ BUSINESS IMAGES ============
create table public.business_images (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  url text not null,
  storage_path text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index business_images_business_idx on public.business_images(business_id);
grant select on public.business_images to anon, authenticated;
grant insert, update, delete on public.business_images to authenticated;
grant all on public.business_images to service_role;
alter table public.business_images enable row level security;
create policy "Public read images of visible businesses" on public.business_images for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id
    and (b.status = 'approved' or b.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'))));
create policy "Owners manage images" on public.business_images for all to authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id and (b.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'))))
  with check (exists (select 1 from public.businesses b where b.id = business_id and (b.owner_id = auth.uid() or public.has_role(auth.uid(), 'admin'))));

-- ============ SUBSCRIPTIONS ============
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan_id uuid not null references public.plans(id) on delete restrict,
  status text not null default 'requested' check (status in ('requested','pending_payment','active','past_due','canceled','expired')),
  provider text not null default 'mercadopago',
  provider_reference text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_business_idx on public.subscriptions(business_id);
grant select, insert, update on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "Owners read own subscriptions" on public.subscriptions for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Owners request subscriptions" on public.subscriptions for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') or (status = 'requested' and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())));
create policy "Admins update subscriptions" on public.subscriptions for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create trigger subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();

-- ============ PAYMENTS ============
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  plan_id uuid references public.plans(id) on delete set null,
  amount_cents int not null check (amount_cents >= 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected','refunded','canceled','in_process')),
  provider text not null default 'mercadopago',
  provider_payment_id text unique,
  provider_preference_id text,
  description text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_business_idx on public.payments(business_id);
grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Owners read own payments" on public.payments for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create trigger payments_updated before update on public.payments for each row execute function public.set_updated_at();

-- ============ BANNERS ============
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  link_url text,
  placement text not null default 'home' check (placement in ('home','city','category','search')),
  city_id uuid references public.cities(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  advertiser_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  impressions int not null default 0,
  clicks int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.banners to anon, authenticated;
grant insert, update, delete on public.banners to authenticated;
grant all on public.banners to service_role;
alter table public.banners enable row level security;
create policy "Public read live banners" on public.banners for select to anon, authenticated
  using ((active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now())) or public.has_role(auth.uid(), 'admin'));
create policy "Admins manage banners" on public.banners for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ============ PROMOTIONS ============
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text check (description is null or char_length(description) <= 600),
  discount_label text,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index promotions_business_idx on public.promotions(business_id);
grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
grant all on public.promotions to service_role;
alter table public.promotions enable row level security;
create policy "Public read live promotions" on public.promotions for select to anon, authenticated
  using (
    public.has_role(auth.uid(), 'admin')
    or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
    or (active and (ends_at is null or ends_at >= now())
        and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved'))
  );
create policy "Owners manage promotions" on public.promotions for all to authenticated
  using (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
  with check (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

-- ============ LEADS ============
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  kind text not null default 'contact' check (kind in ('contact','advertise')),
  name text not null check (char_length(name) between 2 and 120),
  phone text check (phone is null or char_length(phone) <= 30),
  email text check (email is null or char_length(email) <= 200),
  message text check (message is null or char_length(message) <= 1000),
  consent boolean not null default false,
  created_at timestamptz not null default now()
);
grant insert on public.leads to anon, authenticated;
grant select, delete on public.leads to authenticated;
grant all on public.leads to service_role;
alter table public.leads enable row level security;
create policy "Anyone can send a lead" on public.leads for insert to anon, authenticated with check (consent = true);
create policy "Owners and admins read leads" on public.leads for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Admins delete leads" on public.leads for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- ============ ANALYTICS ============
create table public.analytics (
  id bigint generated always as identity primary key,
  business_id uuid references public.businesses(id) on delete cascade,
  event_type text not null check (event_type in ('view','whatsapp_click','phone_click','maps_click','instagram_click','facebook_click')),
  created_at timestamptz not null default now()
);
create index analytics_business_idx on public.analytics(business_id, created_at);
grant select on public.analytics to authenticated;
grant all on public.analytics to service_role;
alter table public.analytics enable row level security;
create policy "Owners and admins read analytics" on public.analytics for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create or replace function public.track_business_event(_business_id uuid, _event text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if _event not in ('view','whatsapp_click','phone_click','maps_click','instagram_click','facebook_click') then return; end if;
  if not exists (select 1 from public.businesses where id = _business_id and status = 'approved') then return; end if;
  insert into public.analytics (business_id, event_type) values (_business_id, _event);
  if _event = 'view' then update public.businesses set view_count = view_count + 1 where id = _business_id;
  elsif _event = 'whatsapp_click' then update public.businesses set whatsapp_clicks = whatsapp_clicks + 1 where id = _business_id;
  end if;
end; $$;
grant execute on function public.track_business_event(uuid, text) to anon, authenticated;

create or replace function public.track_banner(_banner_id uuid, _kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if _kind = 'impression' then update public.banners set impressions = impressions + 1 where id = _banner_id and active;
  elsif _kind = 'click' then update public.banners set clicks = clicks + 1 where id = _banner_id and active;
  end if;
end; $$;
grant execute on function public.track_banner(uuid, text) to anon, authenticated;

-- ============ ADMIN LOGS ============
create table public.admin_logs (
  id bigint generated always as identity primary key,
  admin_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.admin_logs to authenticated;
grant all on public.admin_logs to service_role;
alter table public.admin_logs enable row level security;
create policy "Admins read logs" on public.admin_logs for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins write logs" on public.admin_logs for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') and admin_id = auth.uid());

-- ============ PORTAL SETTINGS ============
create table public.portal_settings (
  id int primary key default 1 check (id = 1),
  site_name text not null default 'Click Negócios',
  slogan text not null default 'Sua cidade. Seus negócios. Suas oportunidades.',
  contact_whatsapp text,
  contact_email text,
  contact_phone text,
  instagram text,
  facebook text,
  about text,
  updated_at timestamptz not null default now()
);
grant select on public.portal_settings to anon, authenticated;
grant update on public.portal_settings to authenticated;
grant all on public.portal_settings to service_role;
alter table public.portal_settings enable row level security;
create policy "Public read settings" on public.portal_settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.portal_settings for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
insert into public.portal_settings (contact_whatsapp) values ('11920018262');

-- ============ SIGNUP TRIGGER ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare pb jsonb; v_city uuid; v_cat uuid; v_sub uuid; v_name text;
begin
  insert into public.profiles (id, full_name, email, phone, marketing_consent)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email, new.raw_user_meta_data->>'phone',
          coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false))
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if exists (select 1 from public.admin_invites where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;

  pb := new.raw_user_meta_data->'pending_business';
  if pb is not null and jsonb_typeof(pb) = 'object' then
    begin
      v_name := left(trim(pb->>'name'), 120);
      v_city := nullif(pb->>'city_id','')::uuid;
      v_cat := nullif(pb->>'category_id','')::uuid;
      v_sub := nullif(pb->>'subcategory_id','')::uuid;
      if v_name is not null and char_length(v_name) >= 2 and v_city is not null then
        insert into public.businesses (owner_id, slug, name, short_description, description, category_id, subcategory_id, city_id,
          address, cep, phone, whatsapp, email, instagram, facebook, google_maps_url, status)
        values (new.id, public.unique_business_slug(v_name, v_city), v_name,
          left(pb->>'short_description', 200), left(pb->>'description', 4000), v_cat, v_sub, v_city,
          left(pb->>'address', 300), left(pb->>'cep', 12), left(pb->>'phone', 30), left(pb->>'whatsapp', 30),
          left(new.email, 200), left(pb->>'instagram', 200), left(pb->>'facebook', 200), left(pb->>'google_maps_url', 500), 'pending');
      end if;
    exception when others then
      raise warning 'pending business not created for %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ STORAGE POLICIES (private bucket business-media) ============
create policy "Users read own media" on storage.objects for select to authenticated
  using (bucket_id = 'business-media' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin')));
create policy "Users upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-media' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin')));
create policy "Users update own media" on storage.objects for update to authenticated
  using (bucket_id = 'business-media' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin')));
create policy "Users delete own media" on storage.objects for delete to authenticated
  using (bucket_id = 'business-media' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_role(auth.uid(), 'admin')));

-- ============ SEED DATA ============
insert into public.cities (slug, name, description, seo_text, image_url, sort_order) values
('pinhalzinho', 'Pinhalzinho', 'Cidade acolhedora da Serra da Mantiqueira paulista, com comércio local forte, produtores rurais e serviços para toda a família.', 'Encontre empresas em Pinhalzinho SP: restaurantes, lojas, prestadores de serviços, saúde e muito mais no guia comercial Click Negócios.', '/images/cidades/pinhalzinho.jpg', 1),
('tuiuti', 'Tuiuti', 'Município tranquilo do interior paulista, conhecido pela vida no campo e por um comércio próximo de quem mora e visita a cidade.', 'Encontre empresas em Tuiuti SP: restaurantes, mercados, oficinas, serviços e comércio local no guia Click Negócios.', '/images/cidades/tuiuti.jpg', 2),
('pedra-bela', 'Pedra Bela', 'Uma das cidades mais altas do estado, cercada de montanhas, mirantes e natureza — destino de turismo rural e ecológico.', 'Encontre empresas e serviços em Pedra Bela SP: pousadas, restaurantes, turismo e comércio local no guia Click Negócios.', '/images/cidades/pedra-bela.jpg', 3),
('monte-alegre-do-sul', 'Monte Alegre do Sul', 'Estância hidromineral do Circuito das Águas Paulista, com centro histórico, gastronomia, vinhos, licores e hospedagem.', 'Encontre empresas em Monte Alegre do Sul SP: pousadas, restaurantes, lojas, turismo e serviços no guia Click Negócios.', '/images/cidades/monte-alegre-do-sul.jpg', 4);

insert into public.categories (slug, name, description, icon, image_url, sort_order) values
('alimentacao-e-gastronomia', 'Alimentação e gastronomia', 'Restaurantes, padarias, lanchonetes, mercados e produtores locais.', 'UtensilsCrossed', '/images/categorias/alimentacao.jpg', 1),
('saude-e-bem-estar', 'Saúde e bem-estar', 'Farmácias, clínicas, dentistas, academias e terapias.', 'HeartPulse', '/images/categorias/saude.jpg', 2),
('casa-construcao-e-servicos', 'Casa, construção e serviços', 'Materiais de construção, reformas, eletricistas, encanadores e serviços gerais.', 'Hammer', '/images/categorias/casa.jpg', 3),
('automoveis-e-transporte', 'Automóveis e transporte', 'Oficinas, autopeças, borracharias, postos e transporte.', 'Car', '/images/categorias/automoveis.jpg', 4),
('beleza-moda-e-cuidados-pessoais', 'Beleza, moda e cuidados pessoais', 'Salões, barbearias, estética, roupas, calçados e acessórios.', 'Scissors', '/images/categorias/beleza.jpg', 5),
('turismo-hospedagem-e-lazer', 'Turismo, hospedagem e lazer', 'Pousadas, hotéis, passeios, eventos e atrações da região.', 'Mountain', '/images/categorias/turismo.jpg', 6);

insert into public.subcategories (category_id, slug, name, sort_order)
select c.id, s.slug, s.name, s.ord from public.categories c
join (values
 ('alimentacao-e-gastronomia','restaurantes','Restaurantes',1),('alimentacao-e-gastronomia','padarias','Padarias e confeitarias',2),('alimentacao-e-gastronomia','lanchonetes-e-pizzarias','Lanchonetes e pizzarias',3),('alimentacao-e-gastronomia','mercados','Mercados e mercearias',4),('alimentacao-e-gastronomia','produtores-locais','Produtores locais',5),
 ('saude-e-bem-estar','farmacias','Farmácias',1),('saude-e-bem-estar','clinicas','Clínicas e consultórios',2),('saude-e-bem-estar','odontologia','Odontologia',3),('saude-e-bem-estar','academias','Academias e esportes',4),('saude-e-bem-estar','terapias','Terapias e bem-estar',5),
 ('casa-construcao-e-servicos','materiais-de-construcao','Materiais de construção',1),('casa-construcao-e-servicos','reformas','Reformas e pedreiros',2),('casa-construcao-e-servicos','eletricistas','Eletricistas e encanadores',3),('casa-construcao-e-servicos','moveis-e-decoracao','Móveis e decoração',4),('casa-construcao-e-servicos','servicos-gerais','Serviços gerais',5),
 ('automoveis-e-transporte','oficinas','Oficinas mecânicas',1),('automoveis-e-transporte','autopecas','Autopeças',2),('automoveis-e-transporte','borracharias','Borracharias',3),('automoveis-e-transporte','postos','Postos de combustível',4),('automoveis-e-transporte','transporte','Transporte e fretes',5),
 ('beleza-moda-e-cuidados-pessoais','saloes','Salões de beleza',1),('beleza-moda-e-cuidados-pessoais','barbearias','Barbearias',2),('beleza-moda-e-cuidados-pessoais','estetica','Estética',3),('beleza-moda-e-cuidados-pessoais','roupas-e-calcados','Roupas e calçados',4),('beleza-moda-e-cuidados-pessoais','acessorios','Acessórios',5),
 ('turismo-hospedagem-e-lazer','pousadas','Pousadas e hotéis',1),('turismo-hospedagem-e-lazer','passeios','Passeios e turismo rural',2),('turismo-hospedagem-e-lazer','eventos','Eventos e festas',3),('turismo-hospedagem-e-lazer','atracoes','Atrações e lazer',4)
) as s(cat, slug, name, ord) on s.cat = c.slug;

insert into public.plans (slug, name, description, price_cents, duration_days, features, priority, highlighted, sort_order) values
('gratuito', 'Gratuito', 'Para começar a aparecer no guia.', 0, 3650, array['Cadastro básico','Nome da empresa, cidade e categoria','Telefone','Página pública','Link de contato'], 0, false, 1),
('destaque', 'Destaque', 'Mais visibilidade para atrair clientes.', 2990, 30, array['Todos os recursos do Gratuito','Logotipo','Galeria de fotos','Maior visibilidade nas buscas','WhatsApp destacado','Selo de anunciante'], 10, true, 2),
('premium', 'Premium', 'Máxima exposição em toda a região.', 5990, 30, array['Todos os recursos do Destaque','Prioridade nas vitrines patrocinadas','Posição prioritária na categoria','Estatísticas de acesso','Divulgação em espaços especiais'], 20, false, 3);

insert into public.businesses (slug, name, short_description, description, category_id, subcategory_id, city_id, address, hours, status, plan_id, plan_expires_at, is_demo, cover_url, approved_at)
select d.slug, d.name, d.short, d.descr,
  (select id from public.categories where slug = d.cat),
  (select s.id from public.subcategories s join public.categories c on c.id = s.category_id where c.slug = d.cat and s.slug = d.sub),
  (select id from public.cities where slug = d.city),
  d.addr,
  '{"seg":"08:00–18:00","ter":"08:00–18:00","qua":"08:00–18:00","qui":"08:00–18:00","sex":"08:00–18:00","sab":"08:00–12:00","dom":"Fechado"}'::jsonb,
  'approved', (select id from public.plans where slug = d.plan), now() + interval '365 days', true, d.cover, now()
from (values
 ('exemplo-restaurante-sabor-da-serra','Exemplo: Restaurante Sabor da Serra','Comida caseira no fogão a lenha — anúncio demonstrativo.','Este é um anúncio de exemplo para mostrar como uma empresa aparece no Click Negócios. Não representa um estabelecimento real.','alimentacao-e-gastronomia','restaurantes','pinhalzinho','Centro, Pinhalzinho – SP','premium','/images/categorias/alimentacao.jpg'),
 ('exemplo-pousada-vista-alta','Exemplo: Pousada Vista Alta','Chalés com vista para as montanhas — anúncio demonstrativo.','Este é um anúncio de exemplo para mostrar como uma pousada aparece no guia. Não representa um estabelecimento real.','turismo-hospedagem-e-lazer','pousadas','pedra-bela','Zona rural, Pedra Bela – SP','premium','/images/categorias/turismo.jpg'),
 ('exemplo-auto-center-modelo','Exemplo: Auto Center Modelo','Mecânica geral e revisão — anúncio demonstrativo.','Este é um anúncio de exemplo. Não representa uma oficina real.','automoveis-e-transporte','oficinas','tuiuti','Centro, Tuiuti – SP','destaque','/images/categorias/automoveis.jpg'),
 ('exemplo-studio-de-beleza-modelo','Exemplo: Studio de Beleza Modelo','Cabelo, unhas e estética — anúncio demonstrativo.','Este é um anúncio de exemplo. Não representa um salão real.','beleza-moda-e-cuidados-pessoais','saloes','monte-alegre-do-sul','Centro, Monte Alegre do Sul – SP','destaque','/images/categorias/beleza.jpg'),
 ('exemplo-farmacia-modelo','Exemplo: Farmácia Modelo','Medicamentos e perfumaria — anúncio demonstrativo.','Este é um anúncio de exemplo. Não representa uma farmácia real.','saude-e-bem-estar','farmacias','pinhalzinho','Centro, Pinhalzinho – SP','gratuito','/images/categorias/saude.jpg'),
 ('exemplo-materiais-de-construcao-modelo','Exemplo: Materiais de Construção Modelo','Tudo para sua obra — anúncio demonstrativo.','Este é um anúncio de exemplo. Não representa uma loja real.','casa-construcao-e-servicos','materiais-de-construcao','tuiuti','Centro, Tuiuti – SP','gratuito','/images/categorias/casa.jpg')
) as d(slug, name, short, descr, cat, sub, city, addr, plan, cover);

insert into public.promotions (business_id, title, description, discount_label, ends_at)
select id, 'Exemplo de oferta: almoço em família', 'Oferta demonstrativa para mostrar como as promoções aparecem no guia.', '10% OFF', now() + interval '60 days'
from public.businesses where slug = 'exemplo-restaurante-sabor-da-serra';
insert into public.promotions (business_id, title, description, discount_label, ends_at)
select id, 'Exemplo de oferta: diária de meio de semana', 'Oferta demonstrativa para mostrar como as promoções aparecem no guia.', '2ª diária com desconto', now() + interval '60 days'
from public.businesses where slug = 'exemplo-pousada-vista-alta';