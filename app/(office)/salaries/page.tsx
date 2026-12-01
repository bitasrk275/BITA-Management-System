import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Button,
  ButtonLink,
  Card,
  ErrorNote,
  Field,
  Input,
  PageHeader,
  SavedNote,
  SecondaryButton,
  SectionTitle,
  Select,
  Stats,
  Status,
} from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { currentMonthIST } from "@/lib/modules/log-book/schema";
import { hasPermissionForRoles } from "@/lib/modules/settings/service";
import {
  SALARY_MODE_LABELS,
  SALARY_PAYMENT_MODES,
  monthStart,
  nextMonthStart,
  salaryRow,
  shiftMonth,
} from "@/lib/modules/salaries/schema";
import { homeFor } from "@/lib/roles";
import { formatINR } from "../jobs/labels";
import { recordSalaryPaymentAction, removeSalaryPaymentAction } from "./actions";

export const metadata = { title: "Salaries – BITA" };

function monthLabel(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

const TONE = { paid: "ok", part: "wait", unpaid: "info", none: "none" } as const;
const STATUS_WORD = { paid: "Paid", part: "Part paid", unpaid: "To pay", none: "No salary set" } as const;

export default async function SalariesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; saved?: string; error?: string }>;
}) {
  const { month: rawMonth, saved, error } = await searchParams;
  const { supabase, person } = await requireStaff();
  if (!(await hasPermissionForRoles(supabase, person?.roles, "view_salaries"))) redirect(homeFor(person?.roles));

  const month = monthStart(rawMonth) ? rawMonth! : currentMonthIST();
  const from = `${month}-01`;
  const to = nextMonthStart(month);

  const [peopleRes, assignRes, payRes] = await Promise.all([
    supabase
      .from("people")
      .select("id, full_name, position, monthly_salary, per_job_allowance")
      .eq("active", true)
      .is("deleted_at", null)
      .order("full_name"),
    supabase.from("assignments").select("person_id, job_id").gte("work_date", from).lt("work_date", to),
    supabase
      .from("salary_payments")
      .select("id, person_id, amount, paid_on, mode, note")
      .eq("salary_month", from)
      .is("deleted_at", null)
      .order("paid_on", { ascending: false }),
  ]);
  const missingTable = Boolean(payRes.error);

  // Jobs worked = different jobs a person was booked on this month.
  const jobsBy = new Map<string, Set<string>>();
  for (const a of assignRes.data ?? []) {
    if (!a.person_id) continue;
    const set = jobsBy.get(a.person_id) ?? new Set<string>();
    set.add(a.job_id);
    jobsBy.set(a.person_id, set);
  }
  const payments = payRes.data ?? [];
  const paidBy = new Map<string, number>();
  for (const p of payments) paidBy.set(p.person_id, (paidBy.get(p.person_id) ?? 0) + Number(p.amount));

  const rows = (peopleRes.data ?? [])
    .map((p) => ({
      person: p,
      jobs: jobsBy.get(p.id)?.size ?? 0,
      ...salaryRow({
        monthlySalary: p.monthly_salary,
        perJobAllowance: p.per_job_allowance,
        jobsWorked: jobsBy.get(p.id)?.size ?? 0,
        paid: paidBy.get(p.id) ?? 0,
      }),
    }))
    .filter((r) => r.status !== "none" || r.paid > 0);
  const noSalarySet = (peopleRes.data ?? []).filter((p) => p.monthly_salary == null && p.per_job_allowance == null);
  const names = new Map((peopleRes.data ?? []).map((p) => [p.id, p.full_name]));

  const totals = rows.reduce(
    (t, r) => ({ due: t.due + r.due, paid: t.paid + r.paid, balance: t.balance + r.balance }),
    { due: 0, paid: 0, balance: 0 },
  );
  const today = todayIST();

  return (
    <>
      <PageHeader
        title="Salaries"
        subtitle={`${monthLabel(month)}. Salary due is the monthly salary plus the per-job allowance for each job worked.`}
        action={
          <div className="flex gap-2">
            <ButtonLink href={`/salaries?month=${shiftMonth(month, -1)}`} variant="secondary" size="sm">
              ← {monthLabel(shiftMonth(month, -1)).split(" ")[0]}
            </ButtonLink>
            <ButtonLink href={`/salaries?month=${shiftMonth(month, 1)}`} variant="secondary" size="sm">
              {monthLabel(shiftMonth(month, 1)).split(" ")[0]} →
            </ButtonLink>
          </div>
        }
      />
      <ErrorNote message={error} />
      {saved && <SavedNote />}
      {missingTable && (
        <ErrorNote message="Salary payments can't be saved yet: the database update for salaries hasn't been applied." />
      )}

      <Stats
        items={[
          { label: "Due this month", value: formatINR(totals.due) },
          { label: "Paid", value: formatINR(totals.paid) },
          { label: "Still to pay", value: formatINR(totals.balance) },
          { label: "Employees", value: rows.length, note: <Link href="/employees" className="underline">Set salaries</Link> },
        ]}
      />

      <SectionTitle>Employees</SectionTitle>
      <div className="mb-8 space-y-3">
        {rows.length === 0 && (
          <Card>
            <p className="text-[15px] text-ink-3">
              No salaries set yet. Add each person&apos;s monthly salary and per-job allowance in{" "}
              <Link href="/employees" className="underline">Records → Employees</Link>.
            </p>
          </Card>
        )}
        {rows.map((r) => (
          <Card key={r.person.id} className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/employees/${r.person.id}?month=${month}`} className="font-sign text-[19px] font-bold text-ink hover:underline">
                  {r.person.full_name}
                </Link>
                <p className="text-[14px] text-ink-3">
                  {[
                    `Salary ${formatINR(r.base)}`,
                    r.allowance > 0 ? `+ ${r.jobs} job${r.jobs === 1 ? "" : "s"} × ${formatINR(r.person.per_job_allowance ?? 0)} = ${formatINR(r.allowance)}` : `${r.jobs} job${r.jobs === 1 ? "" : "s"} this month`,
                  ].join(" · ")}
                </p>
              </div>
              <div className="text-right">
                <Status tone={TONE[r.status]}>{STATUS_WORD[r.status]}</Status>
                <p className="mt-1 font-mono text-[15px] tabular-nums text-ink">
                  {formatINR(r.paid)} / {formatINR(r.due)}
                </p>
              </div>
            </div>
            {r.balance > 0 && !missingTable && (
              <form action={recordSalaryPaymentAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                <input type="hidden" name="person_id" value={r.person.id} />
                <input type="hidden" name="month" value={month} />
                <Field label="Amount paid (₹)">
                  <Input name="amount" type="number" step="0.01" min="0.01" defaultValue={r.balance.toFixed(2)} required />
                </Field>
                <Field label="Paid on">
                  <Input name="paid_on" type="date" defaultValue={today} required />
                </Field>
                <Field label="How">
                  <Select name="mode" defaultValue="bank">
                    {SALARY_PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {SALARY_MODE_LABELS[m]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button type="submit">Record payment</Button>
                <div className="sm:col-span-4">
                  <Field label="Note (optional)">
                    <Input name="note" placeholder="e.g. Advance adjusted, UTR number" />
                  </Field>
                </div>
              </form>
            )}
          </Card>
        ))}
        {noSalarySet.length > 0 && (
          <p className="text-[14px] text-ink-3">
            No salary set for: {noSalarySet.map((p) => p.full_name).join(", ")}.{" "}
            <Link href="/employees" className="underline">Set it in Employees</Link>.
          </p>
        )}
      </div>

      <SectionTitle>Payments for {monthLabel(month)}</SectionTitle>
      <Card>
        {payments.length === 0 ? (
          <p className="text-[15px] text-ink-3">No salary paid for this month yet.</p>
        ) : (
          <ul className="divide-y divide-line-2">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{names.get(p.person_id) ?? "Former employee"}</p>
                  <p className="text-[14px] text-ink-3">
                    {[p.paid_on, SALARY_MODE_LABELS[p.mode as keyof typeof SALARY_MODE_LABELS] ?? p.mode, p.note].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[15px] tabular-nums text-ink">{formatINR(Number(p.amount))}</span>
                  <details>
                    <summary className="cursor-pointer text-[14px] text-ink-3 underline">Remove</summary>
                    <form action={removeSalaryPaymentAction.bind(null, p.id, month)} className="mt-2">
                      <SecondaryButton type="submit" className="text-bad">Yes, remove this payment</SecondaryButton>
                    </form>
                  </details>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-4 text-[14px] text-ink-3">
        Salaries paid are counted in <Link href="/expenses" className="underline">Expenses</Link> and in{" "}
        <Link href="/finance" className="underline">Finance</Link> (monthly income vs expenses).
      </p>
    </>
  );
}
