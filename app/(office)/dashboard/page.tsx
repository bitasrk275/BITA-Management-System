import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Avatar,
  ButtonLink,
  EmptyRow,
  List,
  ListRow,
  Mono,
  PageHeader,
  SectionTitle,
  Sign,
  SignBoard,
  Stats,
  Status,
  type Tone,
} from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { daysBetween, greeting, longDateIST, shortDate, todayIST } from "@/lib/dates";
import { listLeaveRequests } from "@/lib/modules/employees/service";
import { listInvoicePendingReports } from "@/lib/modules/invoices/service";
import { homeFor } from "@/lib/roles";
import type { Enums } from "@/lib/db/types";
import {
  classifyEquipmentAlert,
  classifyQualificationAlert,
  isJobReadyToClose,
} from "../jobs/closure";
import { formatINR } from "../jobs/labels";

export const metadata = { title: "Home – BITA" };

// Management home (R39 plus "everything controllable from here").
export default async function ManagementHome() {
  const { supabase, person } = await requireStaff();
  if (!person?.roles.includes("management")) redirect(homeFor(person?.roles));

  const today = todayIST();
  const weekAhead = todayIST(7);
  const monthAhead = todayIST(30);

  const [
    jobs,
    reviewReports,
    pendingReports,
    invoices,
    draftQuotes,
    newEnquiries,
    onSite,
    leave,
    qualificationsAlert,
    equipmentAlert,
    recentEdits,
    invoicePendingReports,
    pendingLeaveRequests,
    siteUploads,
  ] = await Promise.all([
    supabase
      .from("jobs")
      .select(
        "id, job_no, status, scope, customers(name), assignments(work_date, people(full_name)), reports(status, sent_at), invoices(kind, balance)"
      )
      .neq("status", "closed")
      .order("created_at", { ascending: false }),
    supabase
      .from("reports")
      .select("id, report_no, method, jobs(id, customers(name)), inspections(missing_fields)")
      .eq("status", "in_review")
      .order("created_at"),
    supabase.from("reports").select("id", { count: "exact", head: true }).in("status", ["draft", "in_review"]),
    supabase
      .from("invoices")
      .select("id, number, balance, due_date, job_id, jobs(customers(name))")
      .eq("kind", "tax_invoice")
      .in("status", ["issued", "partly_paid"])
      .gt("balance", 0),
    supabase.from("quotations").select("id, ref_no, subject, customers(name)").eq("status", "draft").order("created_at"),
    supabase.from("enquiries").select("id, subject, source, customers(name)").eq("status", "new").order("received_at", { ascending: false }),
    supabase.from("assignments").select("id, people(full_name), jobs(job_no, site, customers(name))").eq("work_date", today),
    supabase.from("technician_messages").select("id, people(full_name)").eq("kind", "leave").gte("received_at", today),
    supabase
      .from("qualification_status")
      .select("id, method, valid_until, is_expired, people(full_name)")
      .lte("valid_until", monthAhead)
      .order("valid_until", { ascending: true }),
    supabase
      .from("equipment")
      .select("id, make, model, serial_no, calibration_due, active")
      .eq("active", true)
      .is("deleted_at", null)
      .lte("calibration_due", monthAhead)
      .order("calibration_due", { ascending: true }),
    supabase
      .from("inspection_edits")
      .select("id, edited_at, diff, old_observations, new_observations, edited_by, job_id, people!inspection_edits_edited_by_fkey(full_name), jobs(job_no, customers(name))")
      .order("edited_at", { ascending: false })
      .limit(5),
    listInvoicePendingReports(supabase).catch(() => []),
    listLeaveRequests(supabase, { status: "pending", limit: 10 }).catch(() => []),
    // Photos and files sent from the phone app in the last 2 days.
    supabase
      .from("attachments")
      .select("id, kind, job_id, uploaded_at, people(full_name), jobs(job_no, customers(name))")
      .gte("uploaded_at", new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString())
      // Office uploads to a report carry report_id; phone uploads from site do not.
      .is("report_id", null)
      .order("uploaded_at", { ascending: false }),
  ]);

  // One sign per job that has new uploads from site.
  const uploadsByJob = new Map<string, { jobNo: string; customer: string | null; by: Set<string>; photos: number; files: number }>();
  for (const a of siteUploads.data ?? []) {
    const row = uploadsByJob.get(a.job_id) ?? {
      jobNo: a.jobs?.job_no ?? "job",
      customer: a.jobs?.customers?.name ?? null,
      by: new Set<string>(),
      photos: 0,
      files: 0,
    };
    if (a.people?.full_name) row.by.add(a.people.full_name);
    if (a.kind === "site_photo" || a.kind === "defect_photo") row.photos += 1;
    else row.files += 1;
    uploadsByJob.set(a.job_id, row);
  }

  const openJobs = jobs.data ?? [];
  const unassigned = openJobs.filter(
    (j) => j.assignments.length === 0 && ["enquiry_received", "awaiting_approval", "scheduled"].includes(j.status)
  );
  const readyToCloseJobs = openJobs.filter((j) =>
    isJobReadyToClose({
      status: j.status,
      reports: j.reports,
      invoices: j.invoices,
    })
  );

  const due = invoices.data ?? [];
  const overdue = due.filter((i) => i.due_date && i.due_date < today);
  // Totals are the balances of issued invoices (drafts are not owed yet; D-017).
  const sum = (rows: typeof due) => rows.reduce((t, i) => t + (i.balance ?? 0), 0);
  const outstanding = sum(due);
  const dueThisWeek = due.filter((i) => i.due_date && i.due_date >= today && i.due_date <= weekAhead);
  const notYetDue = due.filter((i) => !i.due_date || i.due_date > weekAhead);

  const certAlerts = (qualificationsAlert.data ?? [])
    .filter((q): q is typeof q & { id: string; method: Enums<"test_method"> } => !!q.id && !!q.method)
    .map((q) => {
      const alert = classifyQualificationAlert(
        {
          id: q.id,
          method: q.method,
          valid_until: q.valid_until,
          is_expired: q.is_expired,
          people: q.people,
        },
        today
      );
      return alert ? { id: q.id, ...alert } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const calAlerts = (equipmentAlert.data ?? [])
    .map((eq) => {
      const alert = classifyEquipmentAlert(eq, today);
      return alert ? { id: eq.id, ...alert } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  type Item = { key: string; tone: Tone; title: string; detail: string; href: string; label: string; primary?: boolean };
  const attention: Item[] = [
    ...(reviewReports.data ?? []).map((r) => ({
      key: "r" + r.id,
      tone: "info" as const,
      title: `Approve ${r.method} report ${r.report_no}`,
      detail: [r.jobs?.customers?.name, r.inspections?.missing_fields.length ? `missing ${r.inspections.missing_fields.join(", ")}` : "all readings in"]
        .filter(Boolean)
        .join(" · "),
      href: `/review/${r.id}`,
      label: "Review",
      primary: true,
    })),
    ...overdue.map((i) => ({
      key: "i" + i.id,
      tone: "bad" as const,
      title: `${formatINR(i.balance)} overdue from ${i.jobs?.customers?.name ?? "customer"}`,
      detail: `${i.number ?? "Invoice"} · ${daysBetween(i.due_date!, today)} days late`,
      href: `/jobs/${i.job_id}`,
      label: "Open",
    })),
    ...certAlerts.map((c) => ({
      key: "cert" + c.id,
      tone: c.tone,
      title: c.title,
      detail: c.detail,
      href: "/employees",
      label: "Employees",
    })),
    ...calAlerts.map((eq) => ({
      key: "cal" + eq.id,
      tone: eq.tone,
      title: eq.title,
      detail: eq.detail,
      href: `/equipment/${eq.id}`,
      label: "Equipment",
    })),
    ...(draftQuotes.data ?? []).map((q) => ({
      key: "q" + q.id,
      tone: "info" as const,
      title: `Approve quotation ${q.ref_no ?? "(draft)"}`,
      detail: [q.customers?.name, q.subject].filter(Boolean).join(" · "),
      href: `/quotations/${q.id}`,
      label: "Review",
    })),
    ...unassigned.map((j) => ({
      key: "j" + j.id,
      tone: "info" as const,
      title: `Assign a technician to ${j.job_no}`,
      detail: [j.customers?.name, j.scope].filter(Boolean).join(" · "),
      href: `/jobs/${j.id}`,
      label: "Assign",
    })),
    ...readyToCloseJobs.map((j) => ({
      key: "close" + j.id,
      tone: "ok" as const,
      title: `Close completed job ${j.job_no}`,
      detail: [j.customers?.name, "report sent · no balance outstanding"].filter(Boolean).join(" · "),
      href: `/jobs/${j.id}`,
      label: "Close",
    })),
    ...(newEnquiries.data ?? []).map((e) => ({
      key: "e" + e.id,
      tone: "info" as const,
      title: `Answer enquiry: ${e.subject ?? "(no subject)"}`,
      detail: [e.source === "whatsapp" ? "WhatsApp" : e.source === "email" ? "Email" : "Phone", e.customers?.name ?? "customer not linked"].join(" · "),
      href: `/enquiries/${e.id}`,
      label: "Open",
    })),
    ...(recentEdits.data ?? []).map((edit) => {
      const diffObj = (edit.diff ?? {}) as Record<string, { old: unknown; new: unknown }>;
      const fieldNames = Object.keys(diffObj);
      const changesSummary =
        fieldNames.length > 0
          ? fieldNames.slice(0, 3).map((f) => `${f}: ${String(diffObj[f]?.old ?? "—")} → ${String(diffObj[f]?.new ?? "—")}`).join(", ")
          : "updated readings";

      return {
        key: "edit" + edit.id,
        tone: "wait" as const,
        title: `Report edit on ${edit.jobs?.job_no ?? "job"}: ${edit.people?.full_name ?? "Technician"}`,
        detail: [edit.jobs?.customers?.name, changesSummary].filter(Boolean).join(" · "),
        href: `/jobs/${edit.job_id}`,
        label: "View diff",
      };
    }),
    ...[...uploadsByJob.entries()].map(([jobId, u]) => {
      const parts = [
        u.photos ? `${u.photos} ${u.photos === 1 ? "photo" : "photos"}` : null,
        u.files ? `${u.files} ${u.files === 1 ? "file" : "files"}` : null,
      ].filter(Boolean);
      return {
        key: "upload" + jobId,
        tone: "info" as const,
        title: `New from site on ${u.jobNo}: ${parts.join(" and ")}`,
        detail: [u.by.size ? `by ${[...u.by].join(", ")}` : null, u.customer].filter(Boolean).join(" · "),
        href: `/jobs/${jobId}#site-files`,
        label: u.photos ? "See photos" : "See files",
      };
    }),
    ...pendingLeaveRequests.map((lr) => ({
      key: "leave_req_" + lr.id,
      tone: "info" as const,
      title: `Leave request from ${lr.person_name}`,
      detail: [
        lr.start_date === lr.end_date ? lr.start_date : `${lr.start_date} to ${lr.end_date}`,
        lr.reason,
      ]
        .filter(Boolean)
        .join(" · "),
      href: "/employees#leave-requests",
      label: "Review",
    })),
  ];

  const urgency: Record<Tone, number> = { bad: 0, info: 1, wait: 2, ok: 3, none: 4 };
  attention.sort((a, b) => urgency[a.tone] - urgency[b.tone]);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${person.full_name.split(" ")[0]}`}
        subtitle={`${longDateIST()} · ${attention.length === 0 ? "nothing needs you right now" : `${attention.length} ${attention.length === 1 ? "thing needs" : "things need"} you today`}`}
        action={
          <>
            <ButtonLink href="/enquiries/new" variant="secondary">
              New enquiry
            </ButtonLink>
            <ButtonLink href="/jobs/new">New job</ButtonLink>
          </>
        }
      />

      <Stats
        items={[
          { label: "Active jobs", value: openJobs.length, note: `${onSite.data?.length ?? 0} on site today` },
          { label: "Reports pending", value: pendingReports.count ?? 0, note: `${reviewReports.data?.length ?? 0} waiting for approval` },
          {
            label: "Invoices pending",
            value: invoicePendingReports.length,
            note: (
              <Link href="/review?filter=invoice_pending" className="underline hover:text-ink">
                approved reports awaiting billing
              </Link>
            ),
          },
          {
            label: "Outstanding",
            value: formatINR(outstanding),
            note: overdue.length ? <span className="text-bad">{formatINR(sum(overdue))} overdue</span> : "nothing overdue",
          },
        ]}
      />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-7">
          <section aria-labelledby="todo-title">
            <SectionTitle>
              <span id="todo-title">To do</span>
            </SectionTitle>
            {attention.length === 0 ? (
              <List>
                <EmptyRow>All clear: no reports, payments, quotations or jobs are waiting for you.</EmptyRow>
              </List>
            ) : (
              <SignBoard>
                {attention.map((a) => (
                  <Sign key={a.key} tone={a.tone} title={a.title} detail={a.detail} href={a.href} action={a.label} />
                ))}
              </SignBoard>
            )}
          </section>

          <section>
            <SectionTitle link={{ href: "/jobs", label: "View all" }}>Open jobs</SectionTitle>
            <List>
              {openJobs.slice(0, 8).map((j) => {
                const ready = isJobReadyToClose({
                  status: j.status,
                  reports: j.reports,
                  invoices: j.invoices,
                });
                const s = ready ? { label: "Ready to close", tone: "ok" as Tone } : jobStage(j.status, j.assignments);
                return (
                  <ListRow
                    key={j.id}
                    title={
                      <Link href={`/jobs/${j.id}`} className="hover:underline">
                        <Mono>{j.job_no}</Mono>
                        <span className="ml-3 font-normal text-ink-2">{j.customers?.name}</span>
                      </Link>
                    }
                    action={<Status tone={s.tone}>{s.label}</Status>}
                  />
                );
              })}
              {openJobs.length === 0 && <EmptyRow>No open jobs.</EmptyRow>}
            </List>
          </section>
        </div>

        <div className="min-w-0 space-y-7">
          <section>
            <SectionTitle>Money</SectionTitle>
            <div className="rounded-lg border border-line bg-white p-4 sm:p-5">
              <div className="text-[14px] font-medium text-ink-2">Outstanding</div>
              <div className="font-sign text-[34px] font-bold leading-tight tabular-nums">{formatINR(outstanding)}</div>
              {outstanding > 0 && (
                <div className="my-3.5 flex h-2 gap-0.5 overflow-hidden rounded">
                  <i className="bg-ok" style={{ flex: sum(notYetDue) }} />
                  <i className="bg-caution" style={{ flex: sum(dueThisWeek) }} />
                  <i className="bg-bad" style={{ flex: sum(overdue) }} />
                </div>
              )}
              <ul className="text-[15px]">
                {[
                  { label: "Not yet due", amount: sum(notYetDue), cls: "bg-ok" },
                  { label: "Due this week", amount: sum(dueThisWeek), cls: "bg-caution" },
                  { label: "Overdue", amount: sum(overdue), cls: "bg-bad" },
                ].map((b) => (
                  <li key={b.label} className="flex justify-between gap-3 border-t border-line-2 py-2">
                    <span className="flex items-center gap-2 text-ink-2">
                      <i className={`inline-block h-3 w-3 rounded-sm ${b.cls}`} />
                      {b.label}
                    </span>
                    <b className="font-semibold tabular-nums">{formatINR(b.amount)}</b>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-[14px] text-ink-3">From issued tax invoices.</p>
            </div>
          </section>

          <section>
            <SectionTitle link={{ href: "/office", label: "Schedule" }}>Today on site</SectionTitle>
            <List>
              {(onSite.data ?? []).map((a) => (
                <ListRow
                  key={a.id}
                  lead={<Avatar name={a.people?.full_name ?? "?"} />}
                  title={a.people?.full_name}
                  detail={[a.jobs?.customers?.name, a.jobs?.site, a.jobs?.job_no].filter(Boolean).join(" · ")}
                />
              ))}
              {(leave.data ?? []).map((l) => (
                <ListRow key={l.id} lead={<Avatar name={l.people?.full_name ?? "?"} />} title={l.people?.full_name} detail="On leave today" />
              ))}
              {(onSite.data?.length ?? 0) + (leave.data?.length ?? 0) === 0 && <EmptyRow>Nobody is scheduled on site today.</EmptyRow>}
            </List>
          </section>
        </div>
      </div>
    </>
  );
}

// What a job is waiting for, in plain words with a status colour.
function jobStage(status: Enums<"job_status">, assignments: { work_date: string; people: { full_name: string } | null }[]): { label: string; tone: Tone } {
  const next = [...assignments].sort((a, b) => a.work_date.localeCompare(b.work_date)).at(-1);
  switch (status) {
    case "enquiry_received":
    case "awaiting_approval":
      return next ? { label: `On site ${shortDate(next.work_date)}`, tone: "info" } : { label: "Needs technician", tone: "info" };
    case "scheduled":
      return next ? { label: `On site ${shortDate(next.work_date)} · ${next.people?.full_name.split(" ").pop() ?? ""}`, tone: "info" } : { label: "Needs technician", tone: "info" };
    case "inspection_done":
      return { label: "Field data in", tone: "info" };
    case "report_in_review":
      return { label: "Report to approve", tone: "info" };
    case "report_sent":
      return { label: "Report sent", tone: "ok" };
    case "invoiced":
      return { label: "Invoiced", tone: "ok" };
    default:
      return { label: status, tone: "none" };
  }
}
