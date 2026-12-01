import { describe, expect, it } from "vitest";
import { monthStart, nextMonthStart, parseSalaryPayment, salaryRow, shiftMonth } from "./schema";

describe("salary for a month", () => {
  it("adds the per-job allowance for each job worked and tracks the balance", () => {
    expect(salaryRow({ monthlySalary: 20000, perJobAllowance: 500, jobsWorked: 4, paid: 10000 })).toEqual({
      base: 20000,
      allowance: 2000,
      due: 22000,
      paid: 10000,
      balance: 12000,
      status: "part",
    });
  });

  it("marks fully paid, unpaid and no-salary rows", () => {
    expect(salaryRow({ monthlySalary: 15000, perJobAllowance: null, jobsWorked: 0, paid: 15000 }).status).toBe("paid");
    expect(salaryRow({ monthlySalary: 15000, perJobAllowance: null, jobsWorked: 0, paid: 0 }).status).toBe("unpaid");
    expect(salaryRow({ monthlySalary: null, perJobAllowance: null, jobsWorked: 3, paid: 0 }).status).toBe("none");
    // Paying more than due never shows a negative balance.
    expect(salaryRow({ monthlySalary: 1000, perJobAllowance: 0, jobsWorked: 0, paid: 1500 }).balance).toBe(0);
  });

  it("handles months", () => {
    expect(monthStart("2026-11")).toBe("2026-11-01");
    expect(monthStart("2026-13")).toBeNull();
    expect(nextMonthStart("2026-12")).toBe("2027-01-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("checks a salary payment before saving", () => {
    expect(
      parseSalaryPayment({
        person_id: "11111111-1111-4111-8111-111111111101",
        month: "2026-11",
        amount: "18500",
        paid_on: "2026-12-01",
        mode: "upi",
        note: " ",
      }),
    ).toEqual({
      person_id: "11111111-1111-4111-8111-111111111101",
      salary_month: "2026-11-01",
      amount: 18500,
      paid_on: "2026-12-01",
      mode: "upi",
      note: null,
    });
    expect(() => parseSalaryPayment({ person_id: "x", month: "2026-11", amount: "1", paid_on: "2026-12-01" })).toThrow(
      "Choose the employee.",
    );
    expect(() =>
      parseSalaryPayment({ person_id: "11111111-1111-4111-8111-111111111101", month: "2026-11", amount: "0", paid_on: "2026-12-01" }),
    ).toThrow("more than zero");
  });
});
