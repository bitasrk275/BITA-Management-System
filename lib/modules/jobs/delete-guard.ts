// When does an invoice stop a job from being deleted?
// An issued invoice blocks the delete until it is cancelled, or until issued
// credit notes cover its full taxable value (the GST way to cancel it).

export type InvoiceForDeleteCheck = {
  id: string;
  invoice_no?: string | null;
  number?: string | null;
  status: string;
  issued_at?: string | null;
  taxable_value?: number | string | null;
  credit_notes?: Array<{ taxable_value: number | string | null; status: string }> | null;
};

const ISSUED_STATUSES = ["issued", "partly_paid", "partially_paid", "paid"];

export function creditedTaxable(inv: Pick<InvoiceForDeleteCheck, "credit_notes">): number {
  return (inv.credit_notes ?? [])
    .filter((cn) => cn.status === "issued")
    .reduce((sum, cn) => sum + (Number(cn.taxable_value) || 0), 0);
}

export function isInvoiceBlockingDelete(inv: InvoiceForDeleteCheck): boolean {
  if (inv.status === "cancelled") return false;
  const issued = (inv.issued_at ?? null) !== null || ISSUED_STATUSES.includes(inv.status);
  if (!issued) return false;
  const taxable = Number(inv.taxable_value) || 0;
  const fullyCredited = taxable > 0 && creditedTaxable(inv) >= taxable - 0.005;
  return !fullyCredited;
}

export function invoiceLabel(inv: Pick<InvoiceForDeleteCheck, "invoice_no" | "number">): string {
  return inv.invoice_no || inv.number || "issued invoice";
}

export const DELETE_BLOCKED_HELP =
  "Open the invoice and cancel it, or issue a credit note for the full amount. Then delete the job.";
