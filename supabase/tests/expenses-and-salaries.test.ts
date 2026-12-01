import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb } from "./setup";
import { computeMonthlyIncomeVsExpenses } from "../../lib/modules/finance/service";
import { monthlyIncomeVsExpensesToCsv } from "../../lib/modules/finance/schema";

const MGMT_USER = "00000000-0000-0000-0000-000000000801";
const OFFICE_USER = "00000000-0000-0000-0000-000000000802";
const TECH_PERSON = "50000000-0000-0000-0000-000000000803";

describe("Expenses & Salaries migration (20261201000000) and Finance wiring", () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;

  beforeAll(async () => {
    ctx = await createTestDb();
    await ctx.db.exec(`
      insert into auth.users (id) values ('${MGMT_USER}'), ('${OFFICE_USER}');
      insert into public.people (id, full_name, initials, user_id, roles, monthly_salary, per_job_allowance) values
        ('50000000-0000-0000-0000-000000000801', 'Demo Director', 'DD', '${MGMT_USER}', '{management}', 50000, null),
        ('50000000-0000-0000-0000-000000000802', 'Demo Office', 'DO', '${OFFICE_USER}', '{office}', 25000, null),
        ('${TECH_PERSON}', 'Demo Technician', 'DT', null, '{technician}', 20000, 500);
    `);
  }, 35000);

  it("allows general expenses with null job_id and new kinds (rent, fuel, utilities, purchases)", async () => {
    const inserted = await ctx.as<{ id: string; job_id: string | null; kind: string; amount: string }>(
      OFFICE_USER,
      `insert into public.job_expenses (job_id, expense_date, kind, amount, note)
       values (null, '2026-12-01', 'rent', 18000.00, 'Peenya office rent')
       returning id, job_id, kind, amount`,
    );
    expect(inserted.rows[0]?.job_id).toBeNull();
    expect(inserted.rows[0]?.kind).toBe("rent");
    expect(Number(inserted.rows[0]?.amount)).toBe(18000);

    for (const kind of ["fuel", "utilities", "purchases"] as const) {
      const res = await ctx.as<{ kind: string }>(
        MGMT_USER,
        `insert into public.job_expenses (job_id, expense_date, kind, amount)
         values (null, '2026-12-01', '${kind}', 500.00)
         returning kind`,
      );
      expect(res.rows[0]?.kind).toBe(kind);
    }
  });

  it("enforces view_salaries RLS on salary_payments and soft delete", async () => {
    // Office cannot insert salary payments (view_salaries defaults to management only)
    await expect(
      ctx.as(
        OFFICE_USER,
        `insert into public.salary_payments (person_id, salary_month, amount, paid_on, mode)
         values ('${TECH_PERSON}', '2026-12-01', 21000.00, '2026-12-01', 'bank')`,
      ),
    ).rejects.toThrow();

    // Management can insert and read salary payments
    const created = await ctx.as<{ id: string; amount: string }>(
      MGMT_USER,
      `insert into public.salary_payments (person_id, salary_month, amount, paid_on, mode, note)
       values ('${TECH_PERSON}', '2026-12-01', 21000.00, '2026-12-01', 'bank', 'Dec salary')
       returning id, amount`,
    );
    const paymentId = created.rows[0]!.id;
    expect(Number(created.rows[0]!.amount)).toBe(21000);

    // Office sees 0 rows
    const officeRead = await ctx.as(OFFICE_USER, `select * from public.salary_payments`);
    expect(officeRead.rows).toHaveLength(0);

    // Management can soft-delete the payment; trigger sets deleted_by and active queries hide it
    await ctx.as(
      MGMT_USER,
      `update public.salary_payments set deleted_at = now() where id = '${paymentId}'`,
    );
    const activeAfterDelete = await ctx.as(
      MGMT_USER,
      `select * from public.salary_payments where deleted_at is null`,
    );
    expect(activeAfterDelete.rows).toHaveLength(0);

    const deletedRow = await ctx.as<{ deleted_by: string | null }>(
      MGMT_USER,
      `select deleted_by from public.salary_payments where id = '${paymentId}'`,
    );
    expect(deletedRow.rows[0]?.deleted_by).toBe("50000000-0000-0000-0000-000000000801");
  });

  it("subtracts both expenses and salaries in Finance monthly surplus and exports Salaries CSV column", () => {
    const report = computeMonthlyIncomeVsExpenses(
      {
        invoices: [
          {
            id: "inv-1",
            job_id: "job-1",
            job_no: "BITA/26-27/0001",
            customer_id: "cust-1",
            customer_name: "Demo Client",
            customer_gstin: "29AAACD0000A1Z5",
            kind: "tax_invoice",
            status: "issued",
            invoice_no: "BITA/26-27/INV-0001",
            invoice_date: "2026-12-05",
            due_date: "2027-01-04",
            customer_po_number: null,
            converted_from_id: null,
            taxable_value: 100000,
            cgst: 9000,
            sgst: 9000,
            igst: 0,
            total: 118000,
            balance: 118000,
          },
        ],
        payments: [],
        creditNotes: [],
        expenses: [
          { id: "e1", job_id: "job-1", expense_date: "2026-12-06", kind: "travel", amount: 3000 },
          { id: "e2", job_id: null, expense_date: "2026-12-01", kind: "rent", amount: 18000 },
        ],
        salaries: [{ salary_month: "2026-12-01", amount: 45000 }],
      },
      "2026-27",
      "2026-12-10",
    );

    const dec = report.months.find((m) => m.month === "2026-12")!;
    expect(dec.taxable_value).toBe(100000);
    expect(dec.expenses_total).toBe(21000);
    expect(dec.salaries_total).toBe(45000);
    expect(dec.net_operating_surplus).toBe(34000);
    expect(report.totals.salaries_total).toBe(45000);
    expect(report.totals.net_operating_surplus).toBe(34000);

    const csv = monthlyIncomeVsExpensesToCsv(report);
    expect(csv).toContain("Expenses (INR),Salaries (INR),Operating Surplus (Taxable - Expenses - Salaries) (INR)");
    expect(csv).toContain("21000.00,45000.00,34000.00");
  });
});
