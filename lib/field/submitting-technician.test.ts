import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../db/types";
import { withSubmittingTechnician } from "./assignments";

function mock(person: unknown) {
  return {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: person, error: null }) }) }),
    }),
  } as unknown as SupabaseClient<Database>;
}

const sampleTech = {
  full_name: "Sample Technician",
  qualifications: [
    { method: "UT", level: "Level II", scheme: "ASNT", certifying_body: "ASNT", certificate_no: "U-9", issued_on: "2025-01-01", valid_until: "2030-01-01" },
    { method: "MPT", level: "Level II", scheme: "ASNT", certifying_body: "ASNT", certificate_no: "M-9", issued_on: "2025-01-01", valid_until: "2030-01-01" },
  ],
};

describe("phone report: Testing carried out by", () => {
  it("fills the submitting technician and their certificate for the method when empty", async () => {
    const out = (await withSubmittingTechnician(mock(sampleTech), { client: "X", technicians: [{}] }, "p1", "UT")) as {
      technicians: Record<string, unknown>[];
    };
    expect(out.technicians).toEqual([
      { name: "Sample Technician", qualification: "ASNT Level II (UT)", certificate_no: "U-9", issued_on: "2025-01-01", valid_until: "2030-01-01" },
    ]);
  });

  it("keeps rows the technician already filled", async () => {
    const readings = { technicians: [{ name: "Someone Else" }] };
    expect(await withSubmittingTechnician(mock(sampleTech), readings, "p1", "UT")).toBe(readings);
  });

  it("leaves readings alone when the person can't be found", async () => {
    const readings = { technicians: [] };
    expect(await withSubmittingTechnician(mock(null), readings, "p1", "UT")).toBe(readings);
  });
});
