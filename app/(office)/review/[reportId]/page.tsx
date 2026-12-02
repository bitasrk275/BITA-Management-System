import { notFound, redirect } from "next/navigation";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  ErrorNote,
  Field,
  Input,
  List,
  ListRow,
  Mono,
  PageHeader,
  SavedNote,
  SecondaryButton,
  SectionTitle,
  Select,
  Status,
} from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { shortDate } from "@/lib/dates";
import {
  REPEATING_GROUPS,
  type ItemReadings,
  type TechnicianReadings,
} from "@/lib/reports/fields";
import { resolveFieldsForMethod } from "@/lib/modules/settings/templates";
import { loadReportLookups } from "@/lib/modules/reports/prefill";
import { loadReportApprovalAssets } from "@/lib/reports/branding.server";
import {
  type BookedJobEquipmentItem,
  checkReportReadiness,
  extractReadings,
  fieldLabelFor,
  prefillReadingsFromBookedEquipment,
  supportedMethod,
  validUuid,
} from "@/lib/reports/review";
import {
  isReportInvoicePending,
  loadActiveInvoiceReportMap,
} from "@/lib/modules/invoices/service";
import { homeFor } from "@/lib/roles";
import { ReportTemplate } from "@/templates/reports/report";
import type { ReportDocument } from "@/templates/reports/types";
import { METHOD_LABEL } from "../../jobs/labels";
import {
  approveReport,
  fillReportFromJob,
  linkReportToJob,
  markReportSent,
  refreshReportFromInspection,
  returnReportToTechnician,
  sendReportForReview,
  toggleAttachmentInclude,
  updateReportContent,
} from "../actions";
import { generateInvoiceFromReport } from "../../invoices/actions";
import { ReportEditor } from "./report-editor";
import { ReportFileUpload } from "./report-files";
import "@/templates/reports/report.css";

export const metadata = { title: "Technical report review – BITA" };

// "items.0.quantity" -> "Item 1: Quantity", so the reviewer knows what to fill before approving.
function missingLabel(path: string, fields: readonly { key: string; label: string }[]): string {
  const [groupKey, index, fieldKey] = path.split(".");
  const group = REPEATING_GROUPS.find((g) => g.key === groupKey);
  if (group && index !== undefined && fieldKey) {
    const label = group.fields.find((f) => f.key === fieldKey)?.label ?? fieldKey;
    return `${groupKey === "items" ? "Item" : "Technician"} ${Number(index) + 1}: ${label}`;
  }
  if (group) return group.label;
  return fields.find((f) => f.key === path)?.label ?? path;
}

function displayVal(val: unknown): string {
  if (val === null || val === undefined || String(val).trim() === "") return "—";
  return String(val);
}

export default async function ReportReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<{ error?: string; saved?: string; edit?: string }>;
}) {
  const { reportId } = await params;
  const { error, saved, edit } = await searchParams;

  if (!validUuid(reportId)) notFound();

  const { supabase, person } = await requireStaff();
  if (!person?.roles.some((r) => r === "reviewer" || r === "management" || r === "office")) {
    redirect(homeFor(person?.roles));
  }

  const { data: report } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) notFound();
  const linkableJobs = report.job_id
    ? []
    : (
        await supabase
          .from("jobs")
          .select("id, job_no, customers(name)")
          .is("deleted_at", null)
          .neq("status", "closed")
          .order("created_at", { ascending: false })
          .limit(200)
      ).data ?? [];
  // Not linked to a job yet: job lookups match nothing.
  const reportJobId = report.job_id ?? "00000000-0000-0000-0000-000000000000";

  const [inspectionRes, jobRes, signatoriesRes, approverRes, attachmentsRes, activeInvoiceMap, bookedAssignmentsRes, methodFields, reportLookups] =
    await Promise.all([
      report.inspection_id
        ? supabase.from("inspections").select("*").eq("id", report.inspection_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("jobs")
        .select("id, job_no, status, customers(name)")
        .eq("id", reportJobId)
        .maybeSingle(),
      supabase
        .from("people")
        .select("id, full_name, position, signature_path")
        .eq("active", true)
        .contains("roles", ["reviewer"])
        .order("full_name"),
      report.approved_by
        ? supabase.from("people").select("full_name").eq("id", report.approved_by).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("attachments")
        .select("id, kind, caption, storage_path, include_in_report, uploaded_at")
        .eq("job_id", reportJobId)
        .order("uploaded_at", { ascending: true }),
      loadActiveInvoiceReportMap(supabase),
      supabase
        .from("assignments")
        .select(`
          work_date,
          assignment_equipment(
            equipment:equipment!assignment_equipment_equipment_id_fkey(
              id,
              make,
              model,
              serial_no,
              calibration_due
            )
          )
        `)
        .eq("job_id", reportJobId)
        .order("work_date", { ascending: true }),
      resolveFieldsForMethod(supabase, report.method),
      loadReportLookups(supabase, report.method),
    ]);

  const inspection = inspectionRes.data;
  const job = jobRes.data;
  const signatories = signatoriesRes.data ?? [];
  const approverName = approverRes.data?.full_name ?? null;
  const allAttachments = attachmentsRes.data ?? [];
  // A finished report uploaded by the office is kept apart from the photos printed in the report.
  const attachments = allAttachments.filter((a) => a.kind !== "final_report");
  const finalFile = [...allAttachments].reverse().find((a) => a.kind === "final_report") ?? null;
  const finalFileName = finalFile ? (finalFile.storage_path.split("/").pop() ?? "").replace(/^\d+-/, "") : "";
  const finalFileUrls = finalFile
    ? await Promise.all([
        supabase.storage.from("documents").createSignedUrl(finalFile.storage_path, 3600),
        supabase.storage.from("documents").createSignedUrl(finalFile.storage_path, 3600, { download: finalFileName }),
      ])
    : null;
  const activeInvoiceLink = activeInvoiceMap.get(report.id) ?? null;
  const isInvoicePending = isReportInvoicePending(report, activeInvoiceMap);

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

  const bookedEquipment: BookedJobEquipmentItem[] = [];
  const seenEqIds = new Set<string>();
  for (const a of (bookedAssignmentsRes.data as unknown as RawBookedAssign[]) ?? []) {
    for (const ae of a.assignment_equipment ?? []) {
      const eq = ae.equipment;
      if (!eq || seenEqIds.has(eq.id)) continue;
      seenEqIds.add(eq.id);
      bookedEquipment.push({
        id: eq.id,
        make: eq.make,
        model: eq.model,
        serial_no: eq.serial_no,
        calibration_due: eq.calibration_due,
        work_date: a.work_date,
        is_expired_on_work_date: Boolean(
          eq.calibration_due && eq.calibration_due < a.work_date
        ),
      });
    }
  }
  const expiredBookedEquipment = bookedEquipment.filter((e) => e.is_expired_on_work_date);

  const readings = prefillReadingsFromBookedEquipment(
    extractReadings(report.content, inspection?.readings),
    bookedEquipment
  );
  const readiness = checkReportReadiness(report.method, inspection, readings, methodFields);
  const isApproved = (report.status === "approved" || report.status === "sent") && !!report.approved_at;
  const isReviewer = person.roles.includes("reviewer");
  const canBill = person.roles.some((r) => r === "management" || r === "office");

  const assets = await loadReportApprovalAssets(supabase, {
    approved: isApproved,
    approvedAt: report.approved_at,
    signatoryId: report.signatory_id,
    approvedBy: report.approved_by,
    method: report.method,
  });

  const paperDoc: ReportDocument = {
    reportNumber: report.report_no,
    reportDate: report.report_date,
    letterhead: assets.letterhead,
    readings,
    approval: assets.approval,
  };

  const statusTone =
    report.status === "approved" || report.status === "sent"
      ? "ok"
      : report.status === "returned"
        ? "bad"
        : "wait";

  const statusLabel: Record<string, string> = {
    draft: "Draft",
    in_review: "Waiting for review",
    returned: "Returned to technician",
    approved: "Approved · signed PDF ready",
    sent: "Sent to customer",
  };

  const technicians = (readings.technicians ?? []) as readonly TechnicianReadings[];
  const items = (readings.items ?? []) as readonly ItemReadings[];

  return (
    <>
      <div className="report-preview-controls space-y-6">
        <PageHeader
          title={report.report_no}
          subtitle={
            <span className="inline-flex flex-wrap items-center gap-3">
              <Status tone={statusTone}>{statusLabel[report.status] ?? report.status}</Status>
              {isInvoicePending && <Status tone="wait">Invoice pending</Status>}
              {activeInvoiceLink && (
                <Status tone="ok">Invoiced · {activeInvoiceLink.invoice_no}</Status>
              )}
              <span>
                {job?.job_no ?? "Job"} · {METHOD_LABEL[report.method]} ·{" "}
                {job?.customers?.name ?? String(readings.client ?? "Customer")} · Report date{" "}
                {shortDate(report.report_date)}
              </span>
            </span>
          }
          action={
            <>
              <ButtonLink href="/review" variant="secondary" size="sm">
                Review queue
              </ButtonLink>
              {job && (
                <ButtonLink href={`/jobs/${job.id}`} variant="secondary" size="sm">
                  Job {job.job_no}
                </ButtonLink>
              )}
              <ButtonLink href={`/review/${report.id}/history`} variant="secondary" size="sm">
                Correction history
              </ButtonLink>
              {supportedMethod(report.method) && (
                <ButtonLink href={`/review/${report.id}/docx`} variant="secondary" size="sm">
                  Download Word (.docx)
                </ButtonLink>
              )}
              <ButtonLink
                href={`/review/${report.id}/pdf`}
                variant={isApproved ? "primary" : "secondary"}
                size="sm"
              >
                {isApproved ? "Download signed PDF" : "Download PDF"}
              </ButtonLink>
              {/* The review page carries the app menus and edit forms; print the report-only page instead. */}
              <ButtonLink href={`/print/report/${report.id}?print=1`} variant="secondary" size="sm">
                Print / Save as PDF
              </ButtonLink>
            </>
          }
        />

        <ErrorNote message={error} />
        {saved && <SavedNote />}

        {!report.job_id && (
          <Card>
            <form action={linkReportToJob.bind(null, report.id)} className="space-y-3">
              <Status tone="wait">This report is not linked to a job yet</Status>
              <p className="text-[14px] text-ink-2">
                You can keep filling it in. Link it to a job before sending it for review; approval,
                sending and invoicing need the job.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Job">
                  <Select name="job_id" required defaultValue="">
                    <option value="" disabled>
                      Choose a job…
                    </option>
                    {linkableJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.job_no} · {j.customers?.name ?? "Customer"}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button type="submit">Link to this job</Button>
              </div>
            </form>
          </Card>
        )}

        {!readiness.ready && (
          <Card>
            <div className="space-y-2">
              <Status tone="bad">
                Mandatory field readings are incomplete — approval is blocked
              </Status>
              <ul className="list-disc pl-5 text-[14px] text-ink-2">
                {readiness.blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          </Card>
        )}

        {/* Booked Equipment & Calibration Check */}
        {bookedEquipment.length > 0 && (
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle>Booked equipment for this job</SectionTitle>
              {expiredBookedEquipment.length > 0 ? (
                <Status tone="bad">
                  {expiredBookedEquipment.length} expired calibration on job date
                </Status>
              ) : (
                <Status tone="ok">All booked equipment in calibration</Status>
              )}
            </div>
            <p className="text-[13px] text-ink-2">
              Equipment booked on the calendar automatically fills into the report readings when blank. If any booked instrument had expired calibration on the job date, approval requires an override note.
            </p>
            <List>
              {bookedEquipment.map((eq) => (
                <ListRow
                  key={eq.id}
                  tone={eq.is_expired_on_work_date ? "bad" : "ok"}
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      <span>{[eq.make, eq.model].filter(Boolean).join(" ") || "Instrument"}</span>
                      {eq.serial_no && (
                        <Badge>
                          <Mono>{eq.serial_no}</Mono>
                        </Badge>
                      )}
                    </span>
                  }
                  detail={`Work date: ${shortDate(eq.work_date)} · Calibration due: ${
                    eq.calibration_due ? shortDate(eq.calibration_due) : "Not recorded"
                  }`}
                  action={
                    <Status tone={eq.is_expired_on_work_date ? "bad" : "ok"}>
                      {eq.is_expired_on_work_date ? "Expired on work date" : "Valid"}
                    </Status>
                  }
                />
              ))}
            </List>
          </Card>
        )}

        {/* Workflow Actions */}
        <div className="grid gap-5 lg:grid-cols-2">
          {["draft", "returned"].includes(report.status) && (
            <Card className="space-y-4">
              <SectionTitle>1. Draft & review submission</SectionTitle>
              <p className="text-[14px] text-ink-2">
                Verify the readings below. When all mandatory readings are present, send this report to the technical reviewer queue.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <form action={sendReportForReview.bind(null, report.id)}>
                  <Button type="submit" disabled={!readiness.ready}>
                    Send for review
                  </Button>
                </form>
                {report.inspection_id && (
                  <form action={refreshReportFromInspection.bind(null, report.id)}>
                    <SecondaryButton type="submit">
                      Refresh from field data
                    </SecondaryButton>
                  </form>
                )}
              </div>
            </Card>
          )}

          {["in_review", "draft"].includes(report.status) && (
            <Card className="space-y-4">
              <SectionTitle>Technical reviewer approval</SectionTitle>
              <p className="text-[14px] text-ink-2">
                Approving attaches the signatory&apos;s signature and company seal and generates the signed PDF in <Mono>reports/{report.job_id}/</Mono>.
              </p>
              <form action={approveReport.bind(null, report.id)} className="space-y-3">
                <Field label="Signatory on report">
                  <Select
                    name="signatory_id"
                    defaultValue={
                      report.signatory_id ??
                      signatories.find((s) => s.signature_path)?.id ??
                      person.id
                    }
                  >
                    {signatories.map((sig) => (
                      <option key={sig.id} value={sig.id}>
                        {sig.full_name}
                        {sig.position ? ` (${sig.position})` : ""}
                        {sig.signature_path ? "" : " — no signature uploaded"}
                      </option>
                    ))}
                    {!signatories.some((s) => s.id === person.id) && (
                      <option value={person.id}>{person.full_name}</option>
                    )}
                  </Select>
                </Field>
                {expiredBookedEquipment.length > 0 && (
                  <div className="rounded-lg border border-bad/30 bg-bad/5 p-3 space-y-2">
                    <div className="text-[13px] font-semibold text-bad">
                      Expired calibration guard: Booked equipment{" "}
                      {expiredBookedEquipment
                        .map((e) =>
                          [e.make, e.model, e.serial_no].filter(Boolean).join(" ")
                        )
                        .join(", ")}{" "}
                      had expired calibration on the job date.
                    </div>
                    <Field
                      label="Calibration override reason *"
                      hint="Required to approve a report that used equipment past its calibration due date."
                    >
                      <Input
                        name="calibration_override_note"
                        required
                        defaultValue={report.calibration_override_note ?? ""}
                        placeholder="e.g. Verified against master reference block V1 prior to inspection"
                      />
                    </Field>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!isReviewer && (
                    <span className="text-[13px] text-bad">
                      Reviewer role required to approve.
                    </span>
                  )}
                  {!readiness.ready && (
                    <span className="text-[13px] text-bad">
                      Cannot approve yet — fill these first:{" "}
                      {readiness.missing.length > 0
                        ? readiness.missing.map((m) => missingLabel(m, methodFields)).join(", ")
                        : readiness.blockers.join(" ")}
                    </span>
                  )}
                  <Button type="submit" disabled={!readiness.ready || !isReviewer}>
                    Approve & generate signed PDF
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {report.status !== "sent" && (
            <Card className="space-y-4">
              <SectionTitle>Return to technician for correction</SectionTitle>
              <form action={returnReportToTechnician.bind(null, report.id)} className="space-y-3">
                <Field
                  label="Correction note for technician *"
                  hint="Sets report status to Returned and sends this note to the technician's assignment."
                >
                  <Input
                    name="note"
                    required
                    maxLength={2000}
                    placeholder="e.g. Please re-check probe angle and couplant batch on Item 1"
                  />
                </Field>
                <SecondaryButton type="submit">Return to technician</SecondaryButton>
              </form>
            </Card>
          )}

          {isApproved && (
            <Card className="space-y-4">
              <SectionTitle>Approval & delivery status</SectionTitle>
              <div className="space-y-1.5 text-[14px] text-ink-2">
                <p>
                  Approved by <strong className="text-ink">{approverName ?? "Technical Reviewer"}</strong> on{" "}
                  <strong className="text-ink">
                    {report.approved_at
                      ? new Date(report.approved_at).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "—"}
                  </strong>{" "}
                  IST
                </p>
                {report.pdf_path && (
                  <p className="break-all">
                    Signed PDF path: <Mono>{report.pdf_path}</Mono>
                  </p>
                )}
                {report.sent_at && (
                  <p className="break-all">
                    Marked sent on{" "}
                    <strong className="text-ink">
                      {new Date(report.sent_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </strong>{" "}
                    to <Mono>{report.sent_to.join(", ")}</Mono>
                  </p>
                )}
              </div>

              <form action={markReportSent.bind(null, report.id)} className="space-y-3 border-t border-line pt-3">
                <Field
                  label="Customer recipient email(s) *"
                  hint="Comma-separated emails. Records manual send and advances Job status to Report sent."
                >
                  <Input
                    name="sent_to"
                    required
                    defaultValue={report.sent_to.join(", ")}
                    placeholder="qa@customer.test, purchase@customer.test"
                  />
                </Field>
                <Button type="submit">
                  {report.status === "sent" ? "Update sent recipients" : "Mark as sent"}
                </Button>
              </form>

              {canBill && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                  <p className="text-[14px] text-ink-2">
                    {activeInvoiceLink ? (
                      <>
                        This report is linked to invoice{" "}
                        <strong className="text-ink">{activeInvoiceLink.invoice_no}</strong>.
                      </>
                    ) : (
                      <>
                        <strong className="text-ink">Invoice pending:</strong> prepare a draft invoice from this report (or combine several reports on the Invoices page).
                      </>
                    )}
                  </p>
                  {activeInvoiceLink ? (
                    <ButtonLink href={`/invoices/${activeInvoiceLink.invoice_id}`} size="sm">
                      Open invoice {activeInvoiceLink.invoice_no}
                    </ButtonLink>
                  ) : (
                    <form
                      action={generateInvoiceFromReport.bind(null, report.id)}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <Select name="kind" defaultValue="tax_invoice" className="w-52">
                        <option value="tax_invoice">Tax invoice (INV-xxxx)</option>
                        <option value="proforma">Proforma (PI-xxxx)</option>
                      </Select>
                      <Button type="submit">Prepare invoice</Button>
                    </form>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>

        {supportedMethod(report.method) && (
          <>
            {report.job_id && !isApproved && (
              <form action={fillReportFromJob.bind(null, report.id)} className="flex flex-wrap items-center gap-2">
                <SecondaryButton type="submit">Fill from job</SecondaryButton>
                <span className="text-[14px] text-ink-3">
                  Fills empty fields with the client, site, date, technicians with their certificates, and the booked
                  equipment with serial number and calibration. Anything already typed is kept.
                </span>
              </form>
            )}
            <ReportEditor
              method={report.method}
              reportDate={report.report_date}
              readings={readings}
              isApproved={isApproved}
              defaultOpen={edit === "1" || !isApproved}
              action={updateReportContent.bind(null, report.id)}
              fields={methodFields}
              lookups={reportLookups}
            />
          </>
        )}

        {/* Files uploaded by the office: a finished report made outside the app, and supporting files */}
        {canBill && (
          <Card className="space-y-5">
            <SectionTitle>Upload report files</SectionTitle>
            {!report.job_id ? (
              <p className="text-[15px] text-ink-3">Link this report to a job first, then you can upload files.</p>
            ) : (
              <>
                {finalFile && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 p-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold uppercase text-ink-3">Finished report on file</p>
                      <p className="truncate text-[15px] font-medium text-ink">{finalFileName}</p>
                      <p className="text-[13px] text-ink-3">Uploaded {shortDate(finalFile.uploaded_at)}</p>
                    </div>
                    <div className="flex gap-3 text-[14px] font-medium">
                      {finalFileUrls?.[0].data?.signedUrl && (
                        <a href={finalFileUrls[0].data.signedUrl} target="_blank" rel="noreferrer" className="text-ink underline">
                          Open
                        </a>
                      )}
                      {finalFileUrls?.[1].data?.signedUrl && (
                        <a href={finalFileUrls[1].data.signedUrl} className="text-ink underline">
                          Download
                        </a>
                      )}
                    </div>
                  </div>
                )}
                <div className="grid gap-5 md:grid-cols-2">
                  <ReportFileUpload
                    reportId={report.id}
                    jobId={report.job_id}
                    purpose="final"
                    label={finalFile ? "Replace finished report" : "Upload a finished report (made outside the app)"}
                    multiple={false}
                  />
                  <ReportFileUpload
                    reportId={report.id}
                    jobId={report.job_id}
                    purpose="supporting"
                    label="Add photos, drawings or documents"
                    multiple
                  />
                </div>
              </>
            )}
          </Card>
        )}

        {/* Photos & Attachments Selection */}
        <Card className="space-y-4">
          <SectionTitle>Report photos & attachments</SectionTitle>
          <p className="text-[14px] text-ink-2">
            Tick which inspection photos and drawing attachments to include in the final report PDF and Word download.
          </p>
          {attachments.length === 0 ? (
            <p className="text-[15px] text-ink-3">No photos or drawings uploaded for this job yet.</p>
          ) : (
            <div className="space-y-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold uppercase text-ink-3">
                        {att.kind.replace("_", " ")}
                      </span>
                      <span className="text-[13px]">
                        <Mono>{att.storage_path.split("/").pop()}</Mono>
                      </span>
                    </div>
                    {att.caption && <p className="text-[13px] text-ink-2">{att.caption}</p>}
                  </div>
                  <form
                    action={toggleAttachmentInclude.bind(
                      null,
                      report.id,
                      att.id,
                      !att.include_in_report
                    )}
                  >
                    <SecondaryButton
                      type="submit"
                      className={att.include_in_report ? "border-ok/30 bg-ok/10 text-ok" : ""}
                    >
                      {att.include_in_report ? "✓ Included in report" : "Excluded (click to include)"}
                    </SecondaryButton>
                  </form>
                </div>
              ))}
            </div>
          )}
        </Card>

        <SectionTitle>
          BITA paper report preview ({isApproved ? "Approved with signature & seal" : "Draft — signature & seal withheld"})
        </SectionTitle>
      </div>

      {/* Exact BITA A4 Report Paper Layout */}
      {supportedMethod(report.method) ? (
        <div className="report-preview-paper my-5">
          <ReportTemplate method={report.method} document={paperDoc} />
        </div>
      ) : (
        <Card className="my-5">
          <p className="text-[15px] text-ink-2">
            Paper layout template for <Mono>{report.method}</Mono> uses the structured field table below.
          </p>
        </Card>
      )}

      {/* Field Data Checklist */}
      <div className="report-preview-controls mt-8 space-y-6">
        <SectionTitle>Field readings & mandatory check</SectionTitle>

        {methodFields.length > 0 && (
          <List>
            {methodFields.map((f) => {
              const isMissing = readiness.missing.includes(f.key);
              const val = readings[f.key as keyof typeof readings];
              return (
                <ListRow
                  key={f.key}
                  tone={isMissing ? "bad" : "ok"}
                  title={
                    <span className="flex items-center gap-2">
                      <span>{f.label}</span>
                      {f.required && <Badge>Mandatory</Badge>}
                    </span>
                  }
                  detail={<Mono>{ f.key }</Mono>}
                  action={
                    isMissing ? (
                      <Status tone="bad">Missing</Status>
                    ) : (
                      <span className="text-[15px] font-medium text-ink">{displayVal(val)}</span>
                    )
                  }
                />
              );
            })}
          </List>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="min-w-0">
            <SectionTitle>Testing carried out by ({technicians.length})</SectionTitle>
            <List>
              {technicians.map((t, idx) => {
                const rowMissing = REPEATING_GROUPS[0].fields.some((f) =>
                  readiness.missing.includes(`technicians.${idx}.${f.key}`)
                );
                return (
                  <ListRow
                    key={idx}
                    tone={rowMissing ? "bad" : "ok"}
                    title={`${t.name ?? "Unnamed technician"} · ${t.qualification ?? "No qualification"}`}
                    detail={`Cert: ${t.certificate_no ?? "—"} · Issued: ${t.issued_on ?? "—"} · Valid until: ${t.valid_until ?? "—"}`}
                    action={
                      rowMissing ? (
                        <Status tone="bad">Incomplete</Status>
                      ) : (
                        <Status tone="ok">Complete</Status>
                      )
                    }
                  />
                );
              })}
              {technicians.length === 0 && (
                <ListRow
                  tone="bad"
                  title="No technician qualification rows recorded"
                  detail={fieldLabelFor(report.method, "technicians")}
                  action={<Status tone="bad">Missing</Status>}
                />
              )}
            </List>
          </section>

          <section className="min-w-0">
            <SectionTitle>Inspected items & observations ({items.length})</SectionTitle>
            <List>
              {items.map((item, idx) => {
                const rowMissing = REPEATING_GROUPS[1].fields.some((f) =>
                  readiness.missing.includes(`items.${idx}.${f.key}`)
                );
                return (
                  <ListRow
                    key={idx}
                    tone={rowMissing ? "bad" : "ok"}
                    title={`Item ${idx + 1} (Qty: ${item.quantity ?? "—"}): ${item.description ?? "—"}`}
                    detail={`Observations: ${item.observations ?? "—"}`}
                    action={
                      rowMissing ? (
                        <Status tone="bad">Incomplete</Status>
                      ) : (
                        <Status tone="ok">Complete</Status>
                      )
                    }
                  />
                );
              })}
              {items.length === 0 && (
                <ListRow
                  tone="bad"
                  title="No inspected items recorded"
                  detail={fieldLabelFor(report.method, "items")}
                  action={<Status tone="bad">Missing</Status>}
                />
              )}
            </List>
          </section>
        </div>
      </div>
    </>
  );
}
