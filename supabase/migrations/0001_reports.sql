-- Run once in the Supabase SQL Editor for the app's project.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('lost', 'found')),
  item_type text not null,
  item_name text not null,
  color text not null,
  location text not null,
  occurred_on date not null,
  description text not null default '',
  photo_path text,
  status text not null default 'open' check (status in ('open', 'returned')),
  created_at timestamptz not null default now(),
  constraint report_photo_in_owner_folder check (
    photo_path is null or split_part(photo_path, '/', 1) = owner_id::text
  )
);

create index reports_created_at_idx on public.reports (created_at desc);
create index reports_owner_created_at_idx on public.reports (owner_id, created_at desc);

alter table public.reports enable row level security;
grant select, insert, update on public.reports to authenticated;

create policy "Signed-in users can read reports"
on public.reports for select to authenticated
using (true);

create policy "Users can create their own open reports"
on public.reports for insert to authenticated
with check ((select auth.uid()) = owner_id and status = 'open');

create policy "Only owners can update reports"
on public.reports for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

-- Photos are private Storage objects. Signed-in users may view report photos,
-- while each user may upload only into their own user-ID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-photos', 'report-photos', false, 6291456,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
);

create policy "Signed-in users can view report photos"
on storage.objects for select to authenticated
using (bucket_id = 'report-photos');

create policy "Users can upload report photos to their own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'report-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can remove photos from their own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'report-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
