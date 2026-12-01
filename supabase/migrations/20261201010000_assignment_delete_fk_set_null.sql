-- Allow unassigning / removing a technician assignment even after the technician
-- has sent messages or recorded field inspections on that assignment.
-- The messages and inspection records stay attached to the job (job_id) with
-- assignment_id cleared to NULL.

alter table public.technician_messages
  drop constraint if exists technician_messages_assignment_id_fkey;

alter table public.technician_messages
  add constraint technician_messages_assignment_id_fkey
  foreign key (assignment_id) references public.assignments (id) on delete set null;

alter table public.inspections
  drop constraint if exists inspections_assignment_id_fkey;

alter table public.inspections
  add constraint inspections_assignment_id_fkey
  foreign key (assignment_id) references public.assignments (id) on delete set null;
