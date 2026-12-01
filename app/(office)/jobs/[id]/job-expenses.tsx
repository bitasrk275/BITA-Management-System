import Link from "next/link";
import { Button, Card, Field, Input, SecondaryButton, Select } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { todayIST } from "@/lib/dates";
import { EXPENSE_KINDS, EXPENSE_KIND_LABELS, isExpenseKind } from "@/lib/modules/log-book/schema";
import { hasPermissionForRoles } from "@/lib/modules/settings/service";
import { addExpenseAction, deleteExpenseAction } from "../../expenses/actions";
import { formatINR } from "../labels";

/** This job's costs (travel, food, lodging, consumables...) next to what it has been invoiced. */
export async function JobExpenses({ jobId, invoicedTaxable }: { jobId: string; invoicedTaxable: number }) {
  const { supabase, person } = await requireStaff();
  const canWrite = !!person?.roles.some((r) => r === "management" || r === "office");

  const [expRes, peopleRes, canDelete] = await Promise.all([
    supabase
      .from("job_expenses")
      .select("id, expense_date, kind, amount, note, people!job_expenses_person_id_fkey(full_name)")
      .eq("job_id", jobId)
      .is("deleted_at", null)
      .order("expense_date", { ascending: false }),
    supabase.from("people").select("id, full_name").eq("active", true).is("deleted_at", null).order("full_name"),
    hasPermissionForRoles(supabase, person?.roles, "delete"),
  ]);
  const rows = expRes.data ?? [];
  const total = rows.reduce((s, e) => s + Number(e.amount), 0);
  const back = `/jobs/${jobId}#expenses`;

  return (
    <div id="expenses" className="scroll-mt-24">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-sign text-[20px] font-bold">Expenses</h2>
          <span className="font-mono text-[15px] tabular-nums text-ink">Total {formatINR(total)}</span>
        </div>
        {invoicedTaxable > 0 && (
          <p className="text-[14px] text-ink-2">
            Invoiced {formatINR(invoicedTaxable)} before GST · after expenses{" "}
            <strong className={invoicedTaxable - total < 0 ? "text-bad" : "text-ink"}>{formatINR(invoicedTaxable - total)}</strong>
          </p>
        )}

        {rows.length === 0 ? (
          <p className="text-[15px] text-ink-3">No expenses for this job yet.</p>
        ) : (
          <ul className="divide-y divide-line-2 text-[15px]">
            {rows.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-2 first:pt-0">
                <div className="min-w-0">
                  <span className="font-medium text-ink">{isExpenseKind(e.kind) ? EXPENSE_KIND_LABELS[e.kind] : e.kind}</span>
                  <span className="text-[14px] text-ink-3">
                    {" · "}
                    {[e.expense_date, (e.people as unknown as { full_name: string } | null)?.full_name, e.note]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums">{formatINR(Number(e.amount))}</span>
                  {canDelete && (
                    <details>
                      <summary className="cursor-pointer text-[13px] text-ink-3 underline">Delete</summary>
                      <form action={deleteExpenseAction.bind(null, e.id, jobId, back)} className="mt-2">
                        <SecondaryButton type="submit" className="text-bad">
                          Yes, delete
                        </SecondaryButton>
                      </form>
                    </details>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {canWrite && (
          <details className="rounded-md border border-line bg-surface-2 p-3">
            <summary className="cursor-pointer text-[15px] font-semibold text-ink">+ Add an expense</summary>
            <form action={addExpenseAction} className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="job_id" value={jobId} />
              <input type="hidden" name="back" value={back} />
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
              <div className="sm:col-span-2">
                <Field label="Note (optional)">
                  <Input name="note" placeholder="e.g. Bus fare to site, hotel bill no." />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Add expense</Button>
              </div>
            </form>
          </details>
        )}
        <p className="text-[13px] text-ink-3">
          All expenses: <Link href="/expenses" className="underline">Expenses</Link>
        </p>
      </Card>
    </div>
  );
}
