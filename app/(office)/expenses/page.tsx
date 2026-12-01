import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Button,
  ButtonLink,
  Card,
  ErrorNote,
  Field,
  Input,
  Mono,
  PageHeader,
  SavedNote,
  SecondaryButton,
  SectionTitle,
  Select,
  Stats,
} from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { EXPENSE_KINDS, EXPENSE_KIND_LABELS, currentMonthIST, isExpenseKind } from "@/lib/modules/log-book/schema";
import { monthStart, nextMonthStart, shiftMonth } from "@/lib/modules/salaries/schema";
import { hasPermissionForRoles } from "@/lib/modules/settings/service";
import { homeFor } from "@/lib/roles";
import { formatINR } from "../jobs/labels";
import { addExpenseAction, deleteExpenseAction } from "./actions";

export const metadata = { title: "Expenses – BITA" };

function monthLabel(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; kind?: string; saved?: string; error?: string }>;
}) {
  const { month: rawMonth, kind, saved, error } = await searchParams;
  const { supabase, person } = await requireStaff();
  if (!person?.roles.some((r) => r === "management" || r === "office")) redirect(homeFor(person?.roles));

  const month = monthStart(rawMonth) ? rawMonth! : currentMonthIST();
  const from = `${month}-01`;
  const to = nextMonthStart(month);
  const kindFilter = kind && isExpenseKind(kind) ? kind : null;

  const [expRes, jobsRes, peopleRes, canSeeSalaries, canDelete] = await Promise.all([
    supabase
      .from("job_expenses")
      .select("id, job_id, person_id, expense_date, kind, amount, note, jobs(job_no, customers(name)), people!job_expenses_person_id_fkey(full_name)")
      .is("deleted_at", null)
      .gte("expense_date", from)
      .lt("expense_date", to)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("jobs")
      .select("id, job_no, customers(name)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("people").select("id, full_name").eq("active", true).is("deleted_at", null).order("full_name"),
    hasPermissionForRoles(supabase, person?.roles, "view_salaries"),
    hasPermissionForRoles(supabase, person?.roles, "delete"),
  ]);

  const salariesRes = canSeeSalaries
    ? await supabase.from("salary_payments").select("amount").eq("salary_month", from).is("deleted_at", null)
    : { data: [] as { amount: number }[] };
  const salaries = (salariesRes.data ?? []).reduce((s, r) => s + Number(r.amount), 0);

  const all = expRes.data ?? [];
  const jobTotal = all.filter((e) => e.job_id).reduce((s, e) => s + Number(e.amount), 0);
  const generalTotal = all.filter((e) => !e.job_id).reduce((s, e) => s + Number(e.amount), 0);
  const byKind = EXPENSE_KINDS.map((k) => ({
    kind: k,
    total: all.filter((e) => e.kind === k).reduce((s, e) => s + Number(e.amount), 0),
  })).filter((k) => k.total > 0);
  const shown = kindFilter ? all.filter((e) => e.kind === kindFilter) : all;
  const back = `/expenses?month=${month}`;

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle={`${monthLabel(month)}. Job costs, office costs and salaries in one place.`}
        action={
          <div className="flex gap-2">
            <ButtonLink href={`/expenses?month=${shiftMonth(month, -1)}`} variant="secondary" size="sm">
              ← {monthLabel(shiftMonth(month, -1)).split(" ")[0]}
            </ButtonLink>
            <ButtonLink href={`/expenses?month=${shiftMonth(month, 1)}`} variant="secondary" size="sm">
              {monthLabel(shiftMonth(month, 1)).split(" ")[0]} →
            </ButtonLink>
          </div>
        }
      />
      <ErrorNote message={error} />
      {saved && <SavedNote />}

      <Stats
        items={[
          { label: "For jobs", value: formatINR(jobTotal) },
          { label: "Office & general", value: formatINR(generalTotal) },
          canSeeSalaries
            ? { label: "Salaries paid", value: formatINR(salaries), note: <Link href={`/salaries?month=${month}`} className="underline">Salaries</Link> }
            : { label: "Entries", value: all.length },
          { label: "Total", value: formatINR(jobTotal + generalTotal + (canSeeSalaries ? salaries : 0)) },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTitle>All expenses</SectionTitle>
            {byKind.length > 0 && (
              <div className="flex flex-wrap gap-2 text-[14px]">
                <Link href={back} className={`rounded-md border px-2.5 py-1 ${!kindFilter ? "border-ink font-semibold" : "border-line"}`}>
                  All
                </Link>
                {byKind.map((k) => (
                  <Link
                    key={k.kind}
                    href={`${back}&kind=${k.kind}`}
                    className={`rounded-md border px-2.5 py-1 ${kindFilter === k.kind ? "border-ink font-semibold" : "border-line"}`}
                  >
                    {EXPENSE_KIND_LABELS[k.kind]} {formatINR(k.total)}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Card>
            {shown.length === 0 ? (
              <p className="text-[15px] text-ink-3">No expenses recorded for {monthLabel(month)} yet.</p>
            ) : (
              <ul className="divide-y divide-line-2">
                {shown.map((e) => {
                  const job = e.jobs as unknown as { job_no: string; customers: { name: string } | null } | null;
                  const who = (e.people as unknown as { full_name: string } | null)?.full_name;
                  return (
                    <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-ink">
                          {isExpenseKind(e.kind) ? EXPENSE_KIND_LABELS[e.kind] : e.kind}
                          {" · "}
                          {e.job_id && job ? (
                            <Link href={`/jobs/${e.job_id}#expenses`} className="underline">
                              <Mono>{job.job_no}</Mono>
                            </Link>
                          ) : (
                            <span className="text-ink-2">General</span>
                          )}
                        </p>
                        <p className="text-[14px] text-ink-3">
                          {[e.expense_date, job?.customers?.name, who, e.note].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[15px] tabular-nums text-ink">{formatINR(Number(e.amount))}</span>
                        {canDelete && (
                          <details>
                            <summary className="cursor-pointer text-[14px] text-ink-3 underline">Delete</summary>
                            <form action={deleteExpenseAction.bind(null, e.id, e.job_id, back)} className="mt-2">
                              <SecondaryButton type="submit" className="text-bad">
                                Yes, delete
                              </SecondaryButton>
                            </form>
                          </details>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="min-w-0">
          <SectionTitle>Add an expense</SectionTitle>
          <Card>
            <form action={addExpenseAction} className="space-y-3">
              <input type="hidden" name="back" value={back} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Field label="Type">
                  <Select name="kind" defaultValue="travel" required>
                    {EXPENSE_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {EXPENSE_KIND_LABELS[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Amount (₹)">
                  <Input name="amount" type="number" step="0.01" min="0.01" required />
                </Field>
                <Field label="Date">
                  <Input name="expense_date" type="date" defaultValue={todayIST()} required />
                </Field>
                <Field label="For job">
                  <Select name="job_id" defaultValue="">
                    <option value="">General (not for a job)</option>
                    {(jobsRes.data ?? []).map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.job_no} · {(j.customers as unknown as { name: string } | null)?.name ?? ""}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Paid by / for (optional)">
                  <Select name="person_id" defaultValue="">
                    <option value="">Nobody in particular</option>
                    {(peopleRes.data ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Note (optional)">
                  <Input name="note" placeholder="e.g. Bus fare Pune, bill no." />
                </Field>
              </div>
              <Button type="submit">Add expense</Button>
            </form>
          </Card>
          <p className="mt-3 text-[14px] text-ink-3">
            Job expenses also show on each job page and in the <Link href="/log-book" className="underline">Log book</Link>.
            Everything here is counted in <Link href="/finance" className="underline">Finance</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
