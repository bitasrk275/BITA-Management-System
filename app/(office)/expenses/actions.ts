"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createJobExpense, deleteJobExpense } from "@/lib/modules/log-book/service";
import { parseJobExpenseInput } from "@/lib/modules/log-book/schema";
import { validUuid } from "@/lib/reports/review";

// Where to go back to: only our own pages (the Expenses page or a job page).
function safeBack(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return /^\/(expenses|jobs\/[0-9a-f-]{36})(\?[^#]*)?(#[a-z-]+)?$/i.test(v) ? v : "/expenses";
}

function withParam(back: string, key: string, value: string): string {
  const [pathAndQuery, hash] = back.split("#");
  const sep = pathAndQuery!.includes("?") ? "&" : "?";
  return `${pathAndQuery}${sep}${key}=${encodeURIComponent(value)}${hash ? `#${hash}` : ""}`;
}

function revalidateAll(jobId: string | null) {
  revalidatePath("/expenses");
  revalidatePath("/log-book");
  revalidatePath("/finance");
  if (jobId) revalidatePath(`/jobs/${jobId}`);
}

// One expense: for a job (travel, food, lodging, consumables) or general (rent, fuel, purchases).
export async function addExpenseAction(fd: FormData) {
  const back = safeBack(fd.get("back"));
  const { supabase, user, person } = await requireStaff();
  if (!person?.roles.some((r) => r === "management" || r === "office")) {
    redirect(withParam(back, "error", "Only management or office can add expenses."));
  }
  let jobId: string | null = null;
  try {
    const input = parseJobExpenseInput({
      job_id: fd.get("job_id"),
      person_id: fd.get("person_id"),
      kind: fd.get("kind"),
      amount: fd.get("amount"),
      expense_date: fd.get("expense_date"),
      note: fd.get("note"),
    });
    jobId = input.job_id;
    await createJobExpense(supabase, input, user.id);
  } catch (err) {
    redirect(withParam(back, "error", err instanceof Error ? err.message : "Could not add the expense."));
  }
  revalidateAll(jobId);
  redirect(withParam(back, "saved", "expense"));
}

export async function deleteExpenseAction(expenseId: string, jobId: string | null, back: string) {
  const target = safeBack(back);
  if (!validUuid(expenseId)) redirect(target);
  const { supabase, person } = await requireStaff();
  try {
    await deleteJobExpense(supabase, expenseId, person?.roles);
  } catch (err) {
    redirect(withParam(target, "error", err instanceof Error ? err.message : "Could not delete the expense."));
  }
  revalidateAll(jobId);
  redirect(withParam(target, "saved", "deleted"));
}
