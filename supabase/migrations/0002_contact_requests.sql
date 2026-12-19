-- Run once in the same Supabase project as 0001_reports.sql.
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  source_report_id uuid not null references public.reports (id),
  candidate_report_id uuid not null references public.reports (id),
  requester_id uuid not null references auth.users (id),
  recipient_id uuid not null references auth.users (id),
  message text not null check (char_length(btrim(message)) between 5 and 160),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  handoff_location text,
  created_at timestamptz not null default now(),
  constraint different_request_participants check (requester_id <> recipient_id),
  constraint handoff_only_after_acceptance check (
    (status = 'accepted' and handoff_location is not null and char_length(btrim(handoff_location)) >= 3)
    or (status <> 'accepted' and handoff_location is null)
  )
);

create index contact_requests_requester_created_idx
on public.contact_requests (requester_id, created_at desc);
create index contact_requests_recipient_created_idx
on public.contact_requests (recipient_id, created_at desc);
create unique index contact_requests_active_pair_idx
on public.contact_requests (requester_id, source_report_id, candidate_report_id)
where status in ('pending', 'accepted');

alter table public.contact_requests enable row level security;
revoke all on table public.contact_requests from anon, authenticated;
grant select, insert on table public.contact_requests to authenticated;
grant update (status, handoff_location) on table public.contact_requests to authenticated;

create policy "Only participants can read contact requests"
on public.contact_requests for select to authenticated
using (
  requester_id = (select auth.uid())
  or recipient_id = (select auth.uid())
);

create policy "Lost report owners can request found report owners"
on public.contact_requests for insert to authenticated
with check (
  requester_id = (select auth.uid())
  and status = 'pending'
  and handoff_location is null
  and exists (
    select 1
    from public.reports as source
    join public.reports as candidate
      on candidate.id = contact_requests.candidate_report_id
    where source.id = contact_requests.source_report_id
      and source.owner_id = requester_id
      and source.type = 'lost'
      and source.status = 'open'
      and candidate.owner_id = recipient_id
      and candidate.type = 'found'
      and candidate.status = 'open'
  )
);

create policy "Found report owners can respond once"
on public.contact_requests for update to authenticated
using (recipient_id = (select auth.uid()) and status = 'pending')
with check (recipient_id = (select auth.uid()) and status in ('accepted', 'rejected'));
