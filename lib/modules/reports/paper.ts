import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Enums } from "@/lib/db/types";
import { loadReportApprovalAssets } from "@/lib/reports/branding.server";
import {
  type BookedJobEquipmentItem,
  extractReadings,
  prefillReadingsFromBookedEquipment,
  validUuid,
} from "@/lib/reports/review";
import type { ReportDocument } from "@/templates/reports/types";

const NO_JOB_ID = "00000000-0000-0000-0000-000000000000";

type RawBookedAssign = {
  work_date: string;
  assignment_equipment: Array<{
    equipment: {
      id: string;
      make: string | null;
      model: string | null;
      serial_no: string | null;
      calibration_due: string | null;
    } | null;
  }>;
};

/** Builds the printed report exactly as the review page shows it (same readings, equipment and approval). */
export async function loadReportPaper(
  supabase: SupabaseClient<Database>,
  reportId: string,
): Promise<{ method: Enums<"test_method">; reportNo: string; approved: boolean; document: ReportDocument } | null> {
  if (!validUuid(reportId)) return null;
  const { data: report } = await supabase.from("reports").select("*").eq("id", reportId).maybeSingle();
  if (!report) return null;
  const jobId = report.job_id ?? NO_JOB_ID;

  const [inspectionRes, bookedRes] = await Promise.all([
    report.inspection_id
      ? supabase.from("inspections").select("readings").eq("id", report.inspection_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("assignments")
      .select(
        "work_date, assignment_equipment(equipment:equipment!assignment_equipment_equipment_id_fkey(id, make, model, serial_no, calibration_due))",
      )
      .eq("job_id", jobId)
      .order("work_date", { ascending: true }),
  ]);

  const booked: BookedJobEquipmentItem[] = [];
  const seen = new Set<string>();
  for (const a of (bookedRes.data as unknown as RawBookedAssign[]) ?? []) {
    for (const ae of a.assignment_equipment ?? []) {
      const eq = ae.equipment;
      if (!eq || seen.has(eq.id)) continue;
      seen.add(eq.id);
      booked.push({
        ...eq,
        work_date: a.work_date,
        is_expired_on_work_date: Boolean(eq.calibration_due && eq.calibration_due < a.work_date),
      });
    }
  }

  const readings = prefillReadingsFromBookedEquipment(
    extractReadings(report.content, inspectionRes.data?.readings),
    booked,
  );
  const approved = (report.status === "approved" || report.status === "sent") && !!report.approved_at;
  const assets = await loadReportApprovalAssets(supabase, {
    approved,
    approvedAt: report.approved_at,
    signatoryId: report.signatory_id,
    approvedBy: report.approved_by,
    method: report.method,
  });

  return {
    method: report.method,
    reportNo: report.report_no,
    approved,
    document: {
      reportNumber: report.report_no,
      reportDate: report.report_date,
      letterhead: assets.letterhead,
      readings,
      approval: assets.approval,
    },
  };
}
