import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../lib/db/types";
import { friendlyError } from "../../lib/forms";
import { unassignJobAssignment } from "../../lib/modules/calendar/service";
import { createTestDb } from "./setup";

const MGMT_USER = "00000000-0000-0000-0000-000000000901";
const OFFICE_USER = "00000000-0000-0000-0000-000000000902";
const TECH_PERSON = "50000000-0000-0000-0000-000000000903";
const CUST_ID = "60000000-0000-0000-0000-000000000901";
const JOB_ID = "70000000-0000-0000-0000-000000000901";
const EQUIP_ID = "80000000-0000-0000-0000-000000000901";

describe("Unassigning jobs with messages/inspections (20261201010000) & QA fixes", () => {
  let ctx: Awaited<ReturnType<typeof createTestDb>>;

  beforeAll(async () => {
    ctx = await createTestDb();
    await ctx.db.exec(`
      insert into auth.users (id) values ('${MGMT_USER}'), ('${OFFICE_USER}');
      insert into public.people (id, full_name, initials, user_id, roles) values
        ('50000000-0000-0000-0000-000000000901', 'Demo Director', 'QM', '${MGMT_USER}', '{management}'),
        ('50000000-0000-0000-0000-000000000902', 'Demo Office', 'QO', '${OFFICE_USER}', '{office}'),
        ('${TECH_PERSON}', 'Demo Technician', 'QT', null, '{technician}');
      insert into public.customers (id, name, code) values
        ('${CUST_ID}', 'Test Forgings Pvt Ltd', 'TFQA');
      insert into public.jobs (id, customer_id, job_no, site, test_methods, status) values
        ('${JOB_ID}', '${CUST_ID}', 'BITA/26-27/9901', 'Peenya Test Site', '{UT}', 'scheduled');
      insert into public.equipment (id, kind, make, model, serial_no, status, current_job_id) values
        ('${EQUIP_ID}', 'ut_flaw_detector', 'Krautkramer', 'USM 36', 'QA-SN-901', 'at_site', '${JOB_ID}');
    `);
  }, 35000);

  it("deletes an assignment cleanly even with linked technician_messages, inspections, equipment, and log_book_entries", async () => {
    const created = await ctx.as<{ id: string }>(
      OFFICE_USER,
      `insert into public.assignments (job_id, person_id, work_date)
       values ('${JOB_ID}', '${TECH_PERSON}', '2026-12-01')
       returning id`,
    );
    const assignmentId = created.rows[0]!.id;

    await ctx.as(
      OFFICE_USER,
      `insert into public.assignment_equipment (assignment_id, equipment_id)
       values ('${assignmentId}', '${EQUIP_ID}')`,
    );

    const msgRes = await ctx.as<{ id: string }>(
      OFFICE_USER,
      `insert into public.technician_messages (person_id, job_id, assignment_id, kind, body)
       values ('${TECH_PERSON}', '${JOB_ID}', '${assignmentId}', 'delay', 'Gate pass delayed 30 mins')
       returning id`,
    );
    const msgId = msgRes.rows[0]!.id;

    const inspRes = await ctx.as<{ id: string }>(
      OFFICE_USER,
      `insert into public.inspections (job_id, assignment_id, method, readings)
       values ('${JOB_ID}', '${assignmentId}', 'UT', '{"item": "Shaft 1"}'::jsonb)
       returning id`,
    );
    const inspId = inspRes.rows[0]!.id;

    // Delete the assignment as office staff — must succeed without FK violation!
    await ctx.as(
      OFFICE_USER,
      `delete from public.assignments where id = '${assignmentId}'`,
    );

    // Assignment and assignment_equipment are gone
    const remAssign = await ctx.as(MGMT_USER, `select id from public.assignments where id = '${assignmentId}'`);
    expect(remAssign.rows).toHaveLength(0);
    const remEq = await ctx.as(
      MGMT_USER,
      `select equipment_id from public.assignment_equipment where assignment_id = '${assignmentId}'`,
    );
    expect(remEq.rows).toHaveLength(0);

    // technician_messages and inspections are preserved on the job with assignment_id = null
    const keptMsg = await ctx.as<{ job_id: string; assignment_id: string | null; body: string }>(
      MGMT_USER,
      `select job_id, assignment_id, body from public.technician_messages where id = '${msgId}'`,
    );
    expect(keptMsg.rows[0]).toEqual({
      job_id: JOB_ID,
      assignment_id: null,
      body: "Gate pass delayed 30 mins",
    });

    const keptInsp = await ctx.as<{ job_id: string; assignment_id: string | null }>(
      MGMT_USER,
      `select job_id, assignment_id from public.inspections where id = '${inspId}'`,
    );
    expect(keptInsp.rows[0]).toEqual({
      job_id: JOB_ID,
      assignment_id: null,
    });

    // Log book entry synced by trigger is marked cancelled with assignment_id = null
    const logRow = await ctx.as<{ status: string; assignment_id: string | null }>(
      MGMT_USER,
      `select status, assignment_id from public.log_book_entries where job_id = '${JOB_ID}'`,
    );
    expect(logRow.rows[0]).toEqual({
      status: "cancelled",
      assignment_id: null,
    });
  });

  it("unassignJobAssignment detaches references on 23503 fallback and scopes equipment release to jobId", async () => {
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const savedKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    let deleteAttempts = 0;
    const eqReleaseEq = vi.fn(async () => ({ error: null }));
    const eqReleaseIn = vi.fn(() => ({ eq: eqReleaseEq }));
    const detachMsgEq = vi.fn(async () => ({ error: null }));
    const detachInspEq = vi.fn(async () => ({ error: null }));

    const mockSupabase = {
      from: vi.fn((table: string) => {
        if (table === "assignment_equipment") {
          return {
            select: () => ({
              eq: async () => ({ data: [{ equipment_id: EQUIP_ID }], error: null }),
            }),
          };
        }
        if (table === "equipment") {
          return {
            update: () => ({
              in: eqReleaseIn,
            }),
          };
        }
        if (table === "assignments") {
          return {
            delete: () => ({
              eq: () => ({
                eq: async () => {
                  deleteAttempts += 1;
                  if (deleteAttempts === 1) {
                    return {
                      error: {
                        code: "23503",
                        message:
                          'update or delete on table "assignments" violates foreign key constraint "technician_messages_assignment_id_fkey" on table "technician_messages"',
                      },
                    };
                  }
                  return { error: null };
                },
              }),
            }),
          };
        }
        if (table === "technician_messages") {
          return { update: () => ({ eq: detachMsgEq }) };
        }
        if (table === "inspections") {
          return { update: () => ({ eq: detachInspEq }) };
        }
        throw new Error("Unexpected table " + table);
      }),
    } as unknown as SupabaseClient<Database>;

    try {
      const res = await unassignJobAssignment(mockSupabase, "assign-1", JOB_ID);
      expect(res).toEqual({ success: true });
      expect(deleteAttempts).toBe(2);
      expect(eqReleaseIn).toHaveBeenCalledWith("id", [EQUIP_ID]);
      expect(eqReleaseEq).toHaveBeenCalledWith("current_job_id", JOB_ID);
      expect(detachMsgEq).toHaveBeenCalledWith("assignment_id", "assign-1");
      expect(detachInspEq).toHaveBeenCalledWith("assignment_id", "assign-1");
    } finally {
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
      if (savedKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = savedKey;
    }
  });

  it("friendlyError hides raw Postgres foreign-key errors from users", () => {
    const raw =
      'update or delete on table "assignments" violates foreign key constraint "technician_messages_assignment_id_fkey" on table "technician_messages"';
    const msg = friendlyError(raw);
    expect(msg).not.toContain("fkey");
    expect(msg).toMatch(/linked to other data/i);
  });
});
