// Salary for one month: what is due (monthly salary + per-job allowance x jobs worked)
// against what was paid. The office can always pay a different amount; this only guides.

export const SALARY_PAYMENT_MODES = ["bank", "cash", "upi", "cheque"] as const;
export type SalaryPaymentMode = (typeof SALARY_PAYMENT_MODES)[number];

export const SALARY_MODE_LABELS: Record<SalaryPaymentMode, string> = {
  bank: "Bank transfer",
  cash: "Cash",
  upi: "UPI",
  cheque: "Cheque",
};

export type SalaryRowInput = {
  monthlySalary: number | null;
  perJobAllowance: number | null;
  jobsWorked: number;
  paid: number;
};

export type SalaryRow = {
  base: number;
  allowance: number;
  due: number;
  paid: number;
  balance: number;
  status: "paid" | "part" | "unpaid" | "none";
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function salaryRow(input: SalaryRowInput): SalaryRow {
  const base = r2(Math.max(0, input.monthlySalary ?? 0));
  const allowance = r2(Math.max(0, input.perJobAllowance ?? 0) * Math.max(0, input.jobsWorked));
  const due = r2(base + allowance);
  const paid = r2(Math.max(0, input.paid));
  const balance = r2(Math.max(0, due - paid));
  const status: SalaryRow["status"] =
    due === 0 && paid === 0 ? "none" : paid >= due ? "paid" : paid > 0 ? "part" : "unpaid";
  return { base, allowance, due, paid, balance, status };
}

/** "2026-11" -> "2026-11-01"; null when not a valid month. */
export function monthStart(month: string | null | undefined): string | null {
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
  return `${month}-01`;
}

/** First day of the next month, for date-range queries. */
export function nextMonthStart(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function parseSalaryPayment(raw: {
  person_id?: string | null;
  month?: string | null;
  amount?: string | null;
  paid_on?: string | null;
  mode?: string | null;
  note?: string | null;
}): { person_id: string; salary_month: string; amount: number; paid_on: string; mode: SalaryPaymentMode; note: string | null } {
  const person = (raw.person_id ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(person)) throw new Error("Choose the employee.");
  const salaryMonth = monthStart(raw.month);
  if (!salaryMonth) throw new Error("Choose the month this salary is for.");
  const amount = Number(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter the amount paid (more than zero).");
  const paidOn = (raw.paid_on ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn)) throw new Error("Enter the date it was paid.");
  const mode = (raw.mode ?? "bank").trim() as SalaryPaymentMode;
  if (!(SALARY_PAYMENT_MODES as readonly string[]).includes(mode)) throw new Error("Choose how it was paid.");
  const note = (raw.note ?? "").trim();
  return { person_id: person, salary_month: salaryMonth, amount: r2(amount), paid_on: paidOn, mode, note: note || null };
}
