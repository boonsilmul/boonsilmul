-- Apply after 0002_contact_requests.sql so found reporters can contact lost reporters.
create policy "Found report owners can request lost report owners"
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
      and source.type = 'found'
      and source.status = 'open'
      and candidate.owner_id = recipient_id
      and candidate.type = 'lost'
      and candidate.status = 'open'
  )
);
