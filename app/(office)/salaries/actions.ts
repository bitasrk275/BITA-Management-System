"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { text } from "@/lib/forms";
import { hasPermissionForRoles } from "@/lib/modules/settings/service";
import { parseSalaryPayment } from "@/lib/modules/salaries/schema";
import { validUuid } from "@/lib/reports/review";

function back(month: string | null, key: string, value: string) {
  const m = month && /^\d{4}-\d{2}$/.test(month) ? `month=${month}&` : "";
  return `/salaries?${m}${key}=${encodeURIComponent(value)}`;
}

async function requireSalaryAccess(month: string | null) {
  const ctx = await requireStaff();
  const ok = await hasPermissionForRoles(ctx.supabase, ctx.person?.roles, "view_salaries");
  if (!ok) redirect(back(month, "error", "You don't have access to salaries."));
  return ctx;
}

function revalidateAll() {
  revalidatePath("/salaries");
  revalidatePath("/expenses");
  revalidatePath("/finance");
}

export async function recordSalaryPaymentAction(fd: FormData) {
  const month = text(fd, "month");
  const { supabase } = await requireSalaryAccess(month);
  try {
    const row = parseSalaryPayment({
      person_id: text(fd, "person_id"),
      month,
      amount: text(fd, "amount"),
      paid_on: text(fd, "paid_on"),
      mode: text(fd, "mode"),
      note: text(fd, "note"),
    });
    const { error } = await supabase.from("salary_payments").insert(row);
    if (error) throw new Error(error.message);
  } catch (err) {
    redirect(back(month, "error", err instanceof Error ? err.message : "Could not record the payment."));
  }
  revalidateAll();
  redirect(back(month, "saved", "1"));
}

// Wrong entry: moved to the recycle bin (management), not erased.
export async function removeSalaryPaymentAction(paymentId: string, month: string) {
  const { supabase } = await requireSalaryAccess(month);
  if (!validUuid(paymentId)) redirect(back(month, "error", "Invalid payment."));
  const { error } = await supabase
    .from("salary_payments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", paymentId);
  if (error) redirect(back(month, "error", error.message));
  revalidateAll();
  redirect(back(month, "saved", "removed"));
}
