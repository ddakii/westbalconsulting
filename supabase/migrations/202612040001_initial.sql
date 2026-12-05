create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '', last_name text not null default '', phone text,
  country text, role text not null default 'client' check (role in ('client','employee','admin','owner')),
  locale text not null default 'sq' check (locale in ('sq','en','de')),
  privacy_accepted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role);

create table public.applications (
  id uuid primary key default gen_random_uuid(), reference text unique not null default ('WB-'||upper(substr(encode(gen_random_bytes(8),'hex'),1,10))),
  client_id uuid not null references public.profiles(id), visa_category text not null, purpose text not null,
  status text not null default 'received' check (status in ('received','in_review','documents_required','consultation','prepared','completed','closed')),
  assigned_to uuid references public.profiles(id), submitted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index applications_client_idx on public.applications(client_id,created_at desc);
create index applications_status_idx on public.applications(status,updated_at desc);

create table public.application_status_history (
 id uuid primary key default gen_random_uuid(), application_id uuid not null references public.applications(id) on delete cascade,
 changed_by uuid references public.profiles(id), old_status text, new_status text not null, note text, created_at timestamptz not null default now()
);
create table public.uploaded_documents (
 id uuid primary key default gen_random_uuid(), application_id uuid not null references public.applications(id) on delete cascade,
 client_id uuid not null references public.profiles(id), storage_path text not null unique, original_name text not null,
 mime_type text not null, size_bytes bigint not null check(size_bytes between 1 and 12582912), review_status text not null default 'pending' check(review_status in ('pending','approved','rejected','additional_information')),
 reviewed_by uuid references public.profiles(id), review_note text, created_at timestamptz not null default now()
);
create index uploaded_documents_app_idx on public.uploaded_documents(application_id,created_at desc);

create table public.conversations (id uuid primary key default gen_random_uuid(), application_id uuid references public.applications(id) on delete cascade, client_id uuid not null references public.profiles(id), created_at timestamptz not null default now());
create table public.messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade, sender_id uuid not null references public.profiles(id), body text not null check(length(body) between 1 and 5000), read_at timestamptz, created_at timestamptz not null default now());
create table public.tasks (id uuid primary key default gen_random_uuid(), application_id uuid references public.applications(id) on delete cascade, assigned_to uuid references public.profiles(id), created_by uuid references public.profiles(id), title text not null, details text, due_at timestamptz, completed_at timestamptz, created_at timestamptz not null default now());
create table public.notifications (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, kind text not null, title text not null, body text not null, read_at timestamptz, created_at timestamptz not null default now());
create table public.email_logs (id uuid primary key default gen_random_uuid(), recipient text not null, template_key text not null, provider_id text, status text not null, error text, created_by uuid references public.profiles(id), created_at timestamptz not null default now());
create table public.faqs (id uuid primary key default gen_random_uuid(), question jsonb not null default '{}', answer jsonb not null default '{}', sort_order int not null default 0, is_published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.services (id uuid primary key default gen_random_uuid(), title jsonb not null default '{}', description jsonb not null default '{}', sort_order int not null default 0, is_published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.company_settings (key text primary key, value jsonb not null default '{}', updated_by uuid references public.profiles(id), updated_at timestamptz not null default now());
create table public.audit_logs (id uuid primary key default gen_random_uuid(), actor_id uuid references public.profiles(id), action text not null, entity_type text not null, entity_id uuid, details jsonb not null default '{}', created_at timestamptz not null default now());

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('employee','admin','owner'));
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','owner'));
$$;
create or replace function public.create_profile_for_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,first_name,last_name,phone,country,privacy_accepted_at)
 values(new.id,coalesce(new.raw_user_meta_data->>'first_name',''),coalesce(new.raw_user_meta_data->>'last_name',''),new.raw_user_meta_data->>'phone',new.raw_user_meta_data->>'country',nullif(new.raw_user_meta_data->>'privacy_accepted_at','')::timestamptz);
 return new;
end; $$;
create trigger auth_user_profile after insert on auth.users for each row execute procedure public.create_profile_for_user();
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger profile_updated before update on public.profiles for each row execute procedure public.touch_updated_at();
create trigger application_updated before update on public.applications for each row execute procedure public.touch_updated_at();

alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.application_status_history enable row level security;
alter table public.uploaded_documents enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.tasks enable row level security;
alter table public.notifications enable row level security;
alter table public.email_logs enable row level security;
alter table public.faqs enable row level security;
alter table public.services enable row level security;
alter table public.company_settings enable row level security;
alter table public.audit_logs enable row level security;

create policy "profile read self or staff" on public.profiles for select using (id=auth.uid() or public.is_staff());
create policy "client updates own nonprivileged profile" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid() and role='client');
create policy "admin manages profiles" on public.profiles for all using(public.is_admin()) with check(public.is_admin());
create policy "client sees own applications" on public.applications for select using(client_id=auth.uid() or public.is_staff());
create policy "client creates own applications" on public.applications for insert with check(client_id=auth.uid());
create policy "staff manages applications" on public.applications for update using(public.is_staff()) with check(public.is_staff());
create policy "history readable by case owner or staff" on public.application_status_history for select using(public.is_staff() or exists(select 1 from public.applications a where a.id=application_id and a.client_id=auth.uid()));
create policy "staff writes status history" on public.application_status_history for insert with check(public.is_staff());
create policy "documents readable by owner or staff" on public.uploaded_documents for select using(public.is_staff() or client_id=auth.uid());
create policy "client records own document" on public.uploaded_documents for insert with check(client_id=auth.uid() and exists(select 1 from public.applications a where a.id=application_id and a.client_id=auth.uid()));
create policy "staff reviews documents" on public.uploaded_documents for update using(public.is_staff()) with check(public.is_staff());
create policy "conversation participants read" on public.conversations for select using(client_id=auth.uid() or public.is_staff());
create policy "client starts own conversation" on public.conversations for insert with check(client_id=auth.uid());
create policy "messages read by participants" on public.messages for select using(public.is_staff() or exists(select 1 from public.conversations c where c.id=conversation_id and c.client_id=auth.uid()));
create policy "participants send messages" on public.messages for insert with check(sender_id=auth.uid() and (public.is_staff() or exists(select 1 from public.conversations c where c.id=conversation_id and c.client_id=auth.uid())));
create policy "staff manages tasks" on public.tasks for all using(public.is_staff()) with check(public.is_staff());
create policy "user reads own notifications" on public.notifications for select using(user_id=auth.uid());
create policy "user updates own notifications" on public.notifications for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "admin reads email logs" on public.email_logs for select using(public.is_admin());
create policy "admin inserts email logs" on public.email_logs for insert with check(public.is_admin());
create policy "staff creates notifications" on public.notifications for insert with check(public.is_staff());
create policy "public sees published faqs" on public.faqs for select using(is_published or public.is_admin());
create policy "admin edits faqs" on public.faqs for all using(public.is_admin()) with check(public.is_admin());
create policy "public sees published services" on public.services for select using(is_published or public.is_admin());
create policy "admin edits services" on public.services for all using(public.is_admin()) with check(public.is_admin());
create policy "public reads public settings" on public.company_settings for select using(key in ('public_contact','social_links','announcement'));
create policy "admin manages settings" on public.company_settings for all using(public.is_admin()) with check(public.is_admin());
create policy "admin reads audit" on public.audit_logs for select using(public.is_admin());
create policy "staff records audit" on public.audit_logs for insert with check(public.is_staff());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('client-documents','client-documents',false,12582912,array['application/pdf','image/jpeg','image/png']) on conflict(id) do nothing;
create policy "client uploads within own folder" on storage.objects for insert to authenticated with check(bucket_id='client-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "client and staff read permitted documents" on storage.objects for select to authenticated using(bucket_id='client-documents' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_staff()));
create policy "client deletes own documents" on storage.objects for delete to authenticated using(bucket_id='client-documents' and (storage.foldername(name))[1]=auth.uid()::text);

-- Restrict writeable fields as a second boundary in addition to row-level policies.
revoke insert, update on public.applications from authenticated;
grant insert(client_id,visa_category,purpose) on public.applications to authenticated;
grant update(status,assigned_to,updated_at) on public.applications to authenticated;
revoke insert, update on public.uploaded_documents from authenticated;
grant insert(application_id,client_id,storage_path,original_name,mime_type,size_bytes) on public.uploaded_documents to authenticated;
grant update(review_status,reviewed_by,review_note) on public.uploaded_documents to authenticated;
