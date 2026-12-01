-- Expenses section and salary tracking (requested by BITA, 1 Dec 2026).
--
-- 1. General expenses: job_expenses now also holds costs not tied to a job (job_id empty),
--    so job expenses and office expenses are one list, one total, one Finance figure.
-- 2. salary_payments: salary actually paid to each employee for a month. What is due comes
--    from people.monthly_salary and people.per_job_allowance x jobs worked that month.
--    Visible only to roles with the "view_salaries" permission (management by default).

-- 1. General expenses ---------------------------------------------------------------

alter table public.job_expenses alter column job_id drop not null;

alter table public.job_expenses drop constraint if exists job_expenses_kind_check;
alter table public.job_expenses
  add constraint job_expenses_kind_check
  check (kind in ('travel', 'food', 'lodging', 'consumables', 'fuel', 'rent', 'utilities', 'purchases', 'other'));

create index if not exists job_expenses_expense_date_idx on public.job_expenses (expense_date);

-- 2. Salary payments ------------------------------------------------------------------

create table if not exists public.salary_payments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people(id) on delete restrict,
  -- First day of the month the payment is for (e.g. 2026-11-01 for November's salary).
  salary_month date not null check (extract(day from salary_month) = 1),
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  mode text not null default 'bank' check (mode in ('bank', 'cash', 'upi', 'cheque')),
  note text,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.people(id)
);

create index if not exists salary_payments_month_idx on public.salary_payments (salary_month);
create index if not exists salary_payments_person_idx on public.salary_payments (person_id);

alter table public.salary_payments enable row level security;

drop policy if exists salary_payments_select on public.salary_payments;
create policy salary_payments_select on public.salary_payments
  for select to authenticated
  using (private.has_permission('view_salaries'));

drop policy if exists salary_payments_insert on public.salary_payments;
create policy salary_payments_insert on public.salary_payments
  for insert to authenticated
  with check (private.has_permission('view_salaries') and deleted_at is null);

drop policy if exists salary_payments_update on public.salary_payments;
create policy salary_payments_update on public.salary_payments
  for update to authenticated
  using (private.has_permission('view_salaries'))
  with check (private.has_permission('view_salaries'));

drop trigger if exists soft_delete_salary_payments on public.salary_payments;
create trigger soft_delete_salary_payments
  before insert or update on public.salary_payments
  for each row execute function private.soft_delete();

drop trigger if exists audit_salary_payments on public.salary_payments;
create trigger audit_salary_payments
  after insert or update or delete on public.salary_payments
  for each row execute function private.audit_row();

revoke all on public.salary_payments from anon;
grant select, insert, update on public.salary_payments to authenticated, service_role;
