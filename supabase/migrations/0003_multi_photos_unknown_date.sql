-- Run after 0001_reports.sql and 0002_contact_requests.sql in the same Supabase project.
alter table public.reports
  alter column occurred_on drop not null,
  add column photo_paths text[] not null default '{}';

update public.reports
set photo_paths = array[photo_path]
where photo_path is not null;

create function public.report_photo_paths_belong_to_owner(photo_paths text[], report_owner uuid)
returns boolean
language sql
immutable
parallel safe
as $$
  select coalesce(bool_and(path is not null and split_part(path, '/', 1) = report_owner::text), true)
  from unnest(photo_paths) as photos(path);
$$;

revoke all on function public.report_photo_paths_belong_to_owner(text[], uuid) from public;
grant execute on function public.report_photo_paths_belong_to_owner(text[], uuid) to authenticated;

alter table public.reports
  add constraint report_photos_in_owner_folder
  check (public.report_photo_paths_belong_to_owner(photo_paths, owner_id));

alter table public.reports
  add constraint report_photos_max_five
  check (cardinality(photo_paths) <= 5);
