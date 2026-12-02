# Progress – where the project stands

Everyone reads the status board and the last three log entries at the start of every session.
Everyone adds a log entry at the end of every session (newest at the top of the log).

## Status board

| Area | Owner | Status | Branch / PR | Notes |
| --- | --- | --- | --- | --- |
| Repo, schema, roles, security | Naveen | Done | PR 16, feature/naveen-p1-foundation | Phase 1 + Phase 2 Foundation (P1): RLS across all tables, modules + `/api/v1`, soft delete + recycle bin, `settings` & `settings_options`, `docs/ARCHITECTURE.md` |
| Email intake + AI extraction | Naveen | Done | PR 14, PR 31, feature/naveen-g5-enquiry-ai | Inbound email webhook (`/api/enquiries/inbound`) + `/enquiries/new` AI email paste-to-fill assist (`extractEnquiry` + `matchCustomer`); live mailbox forwarding awaits BITA mailbox rule |
| Customer and enquiry screens | Naveen | Done | PR 17, PR 31, feature/naveen-g5-enquiry-ai | Login, customers with contacts & soft-delete/restore, enquiries with customer link, AI email assist, and `/api/v1/{customers,enquiries}` |
| Jobs, quotations, POs, scheduling | Naveen | Done | PR 20, PR 28, PR 30, feature/naveen-calendar | Quotations + rate card (`/price-items`), PO conversion, Jobs + register export (G3), Interactive Calendar (`/calendar` week/month view, multi-day assignments, equipment conflict check, leave days) |
| Technician field form | Naveen | Done | PR 19, feature/naveen-retire-field-web | Standalone Android APK (`BITA-Technician.apk` in `apps/technician`) + browser/PWA companion at `/field-app` and `/technician` with 29-field UT datasheet |
| Report templates + approval + PDF | Naveen | Done | PR 19, PR 27, feature/naveen-g2-api-v1 | 29-field BITA UT report + multi-method templates, technical reviewer approval with expired calibration guard, deterministic Word (`.docx`) and PDF downloads |
| AI report drafting | Naveen | Done | PR 14, feature/naveen-ai-intake | `lib/ai/draft-report.ts` + reviewer draft action (`ANTHROPIC_API_KEY` optional; works cleanly with or without key) |
| Zoho Books integration | Naveen | Done | PR 9, D-017, feature/naveen-in-house-invoicing | Replaced per D-017 by in-house GST invoicing (`/invoices`, proforma + tax invoice `5388+`, credit notes, TDS, CA GSTR-1 CSV/Excel export at `/invoices/export`) |
| Payments, reminders, job closure | Naveen | Done | PR 18, PR 30, feature/naveen-g4-job-closure | Payments with TDS, credit notes (`BITA/YY-YY/CN-0001`), configurable payment/calibration reminders (`/api/reminders/run`), automatic + manual job closure/reopen with `audit_log` (G4) |
| Dashboard | Naveen | Done | PR 19, feature/naveen-dashboard-v2 | Management & operations dashboard (`/dashboard`) with pipeline counts, overdue invoices, expiring qualifications/calibrations, and quick actions |
| WhatsApp / Telegram notifications (R3, X1, P7) | Naveen | Done | PR 19, feature/naveen-telegram | Live `@bita_executive_bot` Telegram webhook + 6-digit pairing in Settings, `/status`, `/jobs`, `/invoices`, `/overdue`, `/reports`, `/equipment`, `/schedule`, natural-language Q&A; WhatsApp adapter ready pending BITA WABA number |
| Financial reports & CA GST export (X4, G1) | Naveen | Done | PR 18, PR 26, feature/naveen-g1-finance | `/finance` management reports (receivables ageing, FY customer revenue, monthly income vs log-book expenses, monthly payments + TDS, open proformas + CSV exports) + `/invoices/export` GSTR-1 workbook |
| Submission checks + correction history view (X2, X3) | Naveen | Done | PR 8, PR 27, feature/naveen-g2-api-v1 | Required-field checks before submission, reviewer return-for-correction with note, versioned `report_revisions` + `audit_log` timeline at `/review/[reportId]/history` |
| Qualification + equipment + employee registers (R19–R20, R29–R31, A4, A5) | Naveen | Done | PR 6, PR 19, feature/naveen-registers | People, qualifications (`qualification_status`), equipment (`calibration_due` warnings + certificate storage), employee work/idle/leave register (`/employees`), and job expense log book (`/log-book`) |
| G1 – Financial reports (`X4`, management only) | Naveen | Done | PR 26, feature/naveen-g1-finance | `lib/modules/finance/`, `/finance`, `/api/v1/finance/*`, `view_finance` permission, CSV formula-injection guard |
| G2 – API v1 completeness (`client change 11`) | Naveen | Done | PR 27, feature/naveen-g2-api-v1 | Full `/api/v1/{enquiries,quotations,jobs,reports}` including report approve, return-to-technician, `.pdf` and `.docx` downloads; updated `docs/ARCHITECTURE.md` |
| G3 – Jobs register export (`R17`) | Naveen | Done | PR 28, feature/naveen-g3-jobs-export | `/jobs/export` + `/api/v1/jobs/export` CSV & multi-sheet Excel XML register with FY, month, and customer filters |
| G4 – Job closure (auto + manual) | Naveen | Done | PR 30, feature/naveen-g4-job-closure | Auto-close when all non-cancelled tax invoices are settled and all reports are sent; manual Close/Reopen for management with `audit_log` |
| G5 – Enquiry AI assist | Naveen | Done | PR 31, feature/naveen-g5-enquiry-ai | Paste customer email -> Fill from email on `/enquiries/new` using `extractEnquiry` + `matchCustomer`; hidden when `ANTHROPIC_API_KEY` is unset |
| G6 – Delete everywhere + permissions (`client change 14`) | Naveen | Done | PR 29, feature/naveen-delete-permissions | Soft delete + restore across enquiries, quotations, jobs, customers, employees, equipment, log-book, price-items, calendar, and settings options gated by `checkCanDelete` |
| G7 – Real branding on reports and invoices | Naveen | Done | PR 33, feature/naveen-branding-uploads | Uploadable company logo, company seal, and employee digital signatures in `/settings` and `/employees/[id]`, rendered in report and invoice HTML/PDF/DOCX |
| G8 – Settings: test methods and report templates | Naveen | In progress | feature/naveen-test-methods-templates | Test methods and report templates configuration in `/settings` |
| G9 – Progress status board update | Naveen | Done | PR 32, feature/naveen-g9-progress-docs | Rewrote `docs/PROGRESS.md` status board to reflect Phase 1, Phase 2, and Gap Round G1–G12 reality |
| G10 – Client acceptance test script (`docs/UAT_GUIDE.md`) | Naveen | Done | PR 25, feature/naveen-uat-guide | 18-step UAT walkthrough for BITA management & office staff, feedback sheet, and deployment checklist |
| G11 – Strip internal requirement codes from UI | Naveen | Done | feature/naveen-g11-remove-ui-codes | Removed internal codes (`R17`, `R20`, `P4a`, `A6`, etc.) from `.tsx` screens + added `tests/no-ui-requirement-codes.test.ts` guard |
| G12 – UAT database kit (`demo.sql`, `uat-reset.sql`, `docs/UAT_SETUP.md`) | Naveen | Done | PR 34, feature/naveen-g12-uat-kit | Phase 2 UAT seed with non-fake customer guard, multi-state GSTINs (CGST/SGST & IGST), `uat-reset.sql`, `docs/UAT_SETUP.md`, and `tests/uat-seed-g12.test.ts` |
| G14 – Release notes for BITA (`docs/RELEASE_NOTES.md`) | Naveen | Done | PR 35, feature/naveen-g14-release-notes | Plain-English summary of all 14 workflow steps, new post-7-Nov features, and excluded items with 6 Nov reasons |
| R3-3 – Money (job invoice/report actions, days since invoice date, quotation price-list picker, multi-job payment receipts) | Naveen | Done | feature/naveen-r3-money | `<JobMoneyActions />` on `/jobs/[id]`, direct job invoice generator + one-click `Generate & issue invoice`, days since invoice date (`N days`), quotation price-list item picker, and multi-job `Paid` checkboxes + `payment_receipts` |
| Glossary | Krishna | Done | PR 15, docs/GLOSSARY.md | NDT & inspection glossary for BITA workflows |
| Test data | Krishna | Done | PR 15, scripts/seed/ | Deterministic fake seed data (`npm run seed`) |
| Client inputs tracker | Krishna | Done | PR 15, docs/CLIENT_INPUTS.md | Tracks BITA-supplied templates, HSN/SAC codes, and pending credentials |
| Excel import | Naveen | Done | PR 13, scripts/import/ | Customer, price-item, and equipment import scripts (`scripts/import/`) |
| R3-4 – Technician phone app + office side | Naveen | Done | feature/naveen-r3-tech-app | Persistent tabs (Jobs, Calendar, Leave), camera/doc file picker uploads to job, scope-only (no prices/rates), leave request -> office approval -> calendar, site-files.tsx & site-notes.tsx, release APK |
| Smoke tests | Naveen | Done | PR 22, PR 24, feature/naveen-atlas-audit | 49 Vitest suites (PGlite RLS + API v1 + DOCX/PDF + UI code guard) + `scripts/smoke-test-live.mjs` |
| User guide | Krishna | Done | PR 15, PR 25, docs/guide/ & docs/UAT_GUIDE.md | Office, reviewer, and technician user guides + 18-step UAT guide |

Status values: Not started · In progress · In review · Done · Blocked

## Bugs (Krishna adds after each evening's testing; Naveen fixes)

| Date | Page | Steps to repeat | What happened | What should happen | Status |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## Requests (someone needs something from another area)

| Date | From | To | Request | Status |
| --- | --- | --- | --- | --- |
| | | | | |

## Open questions (for BITA, asked only by Naveen)

| Date | Asked by | Question | Answer |
| --- | --- | --- | --- |
| 2026-11-05 | Naveen | One email to BITA with 30 items: mailbox and Zoho access, WhatsApp number, separate user emails, technician mobiles, customer billing addresses and codes, report and quotation number rules, Job ID format, other report types, field datasheets, MPI yokes, past jobs and quotations, hosting account, test job and training date | Due Sat 7 Nov |

## Blockers

| Date | Who | Blocked on | Since |
| --- | --- | --- | --- |
| 2026-11-05 | Naveen | Mailbox access (email intake), Zoho Books access (BITA's migration not finished), WhatsApp Business number (R3, X1) | 2026-11-05 |

## Log

### Template (copy this for each entry)

```
### YYYY-MM-DD HH:MM – <Name> – <agent used: Codex / Claude Code / Claude>
Task: <TeamSync task title>
Done: <what was finished, in plain words>
Files changed: <main files or folders>
Next: <the next concrete step>
Blockers / questions: <or "none">
```

### 2026-12-02 – Naveen – Claude Code (Orion)
Task: BITA feedback 2 Dec (Anand) – reports, leave form, invoice format
Done:
- Report Print button now opens the report-only page (`/print/report/[id]?print=1`) and prints it, so the app menus and edit forms no longer print and the report fits one A4 page (checked UT/MT/DPT, draft and approved).
- "Approve & generate signed PDF" now says next to the button which fields are missing (e.g. "Item 1: Quantity") instead of only greying out.
- Observations/remarks start with BITA's standard sentence, with a picker for the other standard sentences.
- Technician app leave form: tap-to-pick calendar, dates shown DD-MM-YYYY (plain JS, ships by OTA update).
- Quotation rebuilt as BITA's letter (sample 027-2026): blue letterhead with logo, Ref/Date, To, Kind Attn/Sub/Ref, charges grouped under lettered section headings ("A. Forged Shafts", "B. …") with "Common Charges" last, terms, closing, signature and seal. New optional columns `quotations.reference` and `quotation_items.section` (migration 20261202000000) – must be applied in Supabase before merging.
- Report paper matched to BITA's sample UT/MT/DPT reports: seal inside the remarks box, signature block on the right with name, "Level II- PT, MT, UT & VT." and the signatory's certificate line (built from their qualifications), MT residual-field note, letterhead "Phone :" / "Email Id :". Signatory dropdown defaults to a reviewer with an uploaded signature and marks anyone without one.
- Invoice: logo and seal print only on the downloaded copy (draft or issued), not on screen; signature box stays empty for Adobe digital signing; bank details one per line, phone shown as "Phone : …" as on invoice 5387.
- Data (bita-dev, through the app's own tables/storage, no schema change): company profile filled from invoice 5387 (address, phone, email, PAN, GSTIN, bank); cleaned seal uploaded; signatures for Anand Teertha and S. Radhakrishnan uploaded; Anand's certificates corrected (real ASNT numbers BITSA/*/067x/16 and a separate EN ISO 9712 UT record 3197-CERT-NDT-0136-24); WEG GSTIN set.
Files changed: `app/(office)/review/[reportId]/page.tsx`, `app/(office)/review/[reportId]/report-editor.tsx`, `app/(print)/print/report/[reportId]/*`, `components/invoice-paper.tsx`, `app/(print)/print/invoice/[id]/page.tsx`, `app/(office)/invoices/[id]/load-template-input.ts`, `lib/invoices/template.ts`, `apps/technician/src/components/DateField.tsx`, `apps/technician/src/screens/LeaveScreen.tsx`
Next: merge, then publish the technician OTA update for the leave calendar.
Blockers / questions: customer GSTINs are not in any Excel BITA sent (customer master has contacts only) – need the list from BITA. Other technicians' certificate numbers are still placeholders (RRR-/SR-/VSK-…) – fill from their PDFs.

### 2026-12-01 – Naveen – Apollo
Task: Fix unassigning technician FK error + full app-wide button, endpoint, and mobile QA audit (PR 56)
Done:
- Fixed unassigning a technician from a job (`/jobs/[id]/assign` Remove button, `/calendar` Unassign button, and `DELETE /api/v1/calendar/assignments/[id]`) when `technician_messages` or `inspections` exist for that assignment: added shared `unassignJobAssignment` in `lib/modules/calendar/service.ts` that detaches `assignment_id` on `technician_messages` and `inspections` (preserving both records on the job), releases booked equipment only when still linked to that job, and revalidates all affected views. Added migration `supabase/migrations/20261201010000_assignment_delete_fk_set_null.sql` setting `ON DELETE SET NULL` on both foreign keys, plus cleaner foreign-key messaging in `lib/forms.ts`.
- Full audit across all 47 page routes, 40 GET/download endpoints, 7 token-gated APIs, 59 discovered links, 20 server action files, and 375 px mobile layouts caught and fixed 3 additional bugs:
  - Fixed React hydration error #418 on `/equipment/[id]` by changing `PageHeader` subtitle wrapper from `<p>` to `<div>` in `components/ui.tsx`.
  - Fixed `redirect()` / `fail()` caught inside `try/catch` (which turned errors into `?error=NEXT_REDIRECT`) in `app/(office)/employees/actions.ts` and `app/(office)/settings/actions.ts`.
  - Fixed 375 px horizontal overflow on `/settings` (`401px -> 375px`) by adding `min-w-0` to settings grid columns and `Card`.
- Added PGlite + fallback regression suite `supabase/tests/unassign-and-qa.test.ts`; verified `tsc`, `lint`, `vitest` (62/62 files, 469/469 tests), `next build` (58 routes), and headless Chrome at 1280 px & 375 px.
Files changed: `lib/modules/calendar/service.ts`, `app/(office)/jobs/[id]/assign/actions.ts`, `lib/forms.ts`, `components/ui.tsx`, `app/(office)/settings/page.tsx`, `app/(office)/employees/actions.ts`, `app/(office)/settings/actions.ts`, `supabase/migrations/20261201010000_assignment_delete_fk_set_null.sql`, `supabase/tests/unassign-and-qa.test.ts`
Next: Naveen reviews and approves merging PR #56 (VPS auto-deploys `main`), and optionally runs `20261201010000_assignment_delete_fk_set_null.sql` in Supabase SQL Editor (app-code fix works immediately either way).
Blockers / questions: none

### 2026-12-01 – Naveen – Apollo (handoff from Orion)
Task: Separate Expenses section, per-job expenses card, Money → Salaries, and salaries in Finance (PR 55)
Done:
- Moved Expenses to its own top-level menu item (`/expenses`) showing monthly job costs, office & general expenses (rent, fuel, utilities, purchases), and salaries paid in one place. `/log-book` still works and redirects cleanly or stays linked under Expenses.
- Added an Expenses card (`#expenses`) directly on every job page (`/jobs/[id]`) so office staff can record and review travel, lodging, consumables, equipment hire, and other costs without leaving the job.
- Added **Money → Salaries** (`/salaries`) for management (gated by `view_salaries` RLS permission) to calculate monthly salary due (monthly salary + per-job allowance) and record salary payments.
- Updated **Finance** (`/finance`) monthly income vs expenses report and CSV export to include salaries paid and compute net surplus (`taxable - expenses - salaries`).
- Fixed `salary_payments` RLS select policy and table grants in `supabase/migrations/20261201000000_expenses_and_salaries.sql` so management soft-delete works cleanly; tightened the 6-item phone bottom bar for 375 px with zero overflow or clipping; added PGlite RLS + Finance tests (`supabase/tests/expenses-and-salaries.test.ts`).
- Verified `tsc`, `lint`, `vitest` (61 files / 466 tests), `next build`, and local Chrome checks on `/expenses`, `/salaries`, `/jobs/[id]`, and `/finance` at 1280 px and 375 px.
Files changed: `supabase/migrations/20261201000000_expenses_and_salaries.sql`, `lib/db/types.ts`, `components/app-shell.tsx`, `app/(office)/expenses/`, `app/(office)/salaries/`, `app/(office)/jobs/[id]/{page,job-expenses}.tsx`, `app/(office)/finance/page.tsx`, `lib/modules/salaries/`, `lib/modules/log-book/`, `lib/modules/finance/`, `supabase/tests/expenses-and-salaries.test.ts`
Next: Run `supabase/migrations/20261201000000_expenses_and_salaries.sql` in Supabase (`bita-dev`), then merge PRs in order **53 → 54 → 55** (Hostinger VPS `bitandt.tech` auto-deploys `main`).
Blockers / questions: Migration `20261201000000_expenses_and_salaries.sql` needs Naveen to apply in Supabase before Salaries can save records.

### 2026-12-01 – Naveen – Claude Code (Orion)
Task: Reports round from BITA's feedback (PDF format, uploads, certificates, witnessed by, result, phone app report)
Done:
- PDF downloads now look exactly like the screen: report and invoice PDFs are printed from `/print/report/<id>` and `/print/invoice/<id>` by headless Chrome (`lib/pdf/render.ts`; `puppeteer-core` + `@sparticuz/chromium` on Vercel, local Chrome elsewhere). The old text PDF is only a fallback. Invoice sheet moved to `components/invoice-paper.tsx` so screen and PDF share it.
- Report shows a stand-in "B ITA" mark until BITA uploads its logo in Settings (same as invoices).
- "Witnessed by": optional field on every report type, printed under the items only when filled (PDF, screen and Word). Older saved templates get it at load time (`withWitnessedBy`).
- Report editor: pick which of the technician's certificates for this method prints; Result is pick-or-type.
- Report page: upload a finished report made outside the app (PDF/Word/Excel/photo, kind `final_report`, kept out of the printed report) and supporting files; files go browser → storage, then `addReportFiles` records them.
- Phone: server fills "Testing carried out by" with the submitting technician and their certificate when left empty; the app gets an "Inspected items" table (needs APK v1.2.0). Web pairing page points to Records → Employees; clearer expired-code message.
Files changed: `lib/pdf/render.ts`, `app/(print)/`, `components/invoice-paper.tsx`, `lib/modules/reports/paper.ts`, report/invoice PDF routes, `templates/reports/`, `lib/reports/{fields,docx}.ts`, `lib/modules/settings/templates.ts`, `lib/modules/reports/prefill.ts`, `app/(office)/review/[reportId]/{page,report-editor,report-files}.tsx`, `app/(office)/review/actions.ts`, `lib/field/{assignments,pairing}.ts`, `apps/technician/src/screens/ReportScreen.tsx`, `components/technician-web-app.tsx`
Next: build APK v1.2.0; report number format waits for BITA's sample; move hosting to the Hostinger VPS.
Blockers / questions: BITA's report number format.

### 2026-11-30 – Naveen – Claude Code (Orion)
Task: Fix three issues Anand (BITA) reported after using the app
Done:
- Site photos: they were saved, but the job page showed only file names, low down, twice. Now "Photos and files from site" is the first card on the job page with real picture thumbnails (tap to open full size, Download). Today shows a sign "New from site on <job>: N photos" for uploads in the last 2 days, linking straight to them.
- Invoice items: the "+ Add new item" button opened a blank price-list form, so the dropdown was missed. Now there is one "+ Add item" button; every item starts with a dropdown of the price list, with "Type my own item (not in price list)" as the manual choice and "+ Add new item to price list…" opening inline under that item.
- Delete job with an invoice: the message said "cancel by credit note", but the credit note form was hidden once an invoice was paid, and even a full credit note did not unblock the delete. Now the job page and jobs list name the invoice with a link to it; the credit note card shows on any issued tax invoice with something left to credit, pre-filled with the full amount; a credit note can't exceed what is left; an invoice fully covered by credit notes (or cancelled) no longer blocks deleting the job. Shared rule in `lib/modules/jobs/delete-guard.ts`.
Files changed: `app/(office)/jobs/[id]/site-files.tsx`, `jobs/[id]/page.tsx`, `jobs/[id]/site-notes.tsx`, `jobs/page.tsx`, `dashboard/page.tsx`, `invoices/[id]/page.tsx`, `invoices/[id]/invoice-draft-editor.tsx`, `lib/modules/jobs/delete-guard.ts`, `lib/modules/jobs/service.ts`, `lib/modules/invoices/service.ts`, `tests/delete-permissions.test.ts`
Next: BITA to retest the three items; no new APK needed (phone app unchanged).
Blockers / questions: none

### 2026-11-27 – Naveen – Claude Code (Orion)
Task: Office dashboard redesign: BITA found the UI hard to use ("can't find things", "too much on each page", "steps are confusing"); must work on any screen size
Done:
- New look "Plant Safety Signboard" (DESIGN.md rewritten): blue = act, yellow = waiting, green = done, red = overdue, each with its sign shape; Barlow lettering; bigger text and 44px touch targets.
- Navigation cut from 19 menu items to five places (Today, Jobs, Reports, Money, Records); every page is still listed under its place. Phone: bottom bar plus page tabs.
- Today is a board of signs, one per thing to do, most urgent first.
- Job page: route Enquiry → Paid plus one "Next step" box; edit form and duplicate money section folded away.
- Shorter help text on Invoices; export form on Jobs folded below the list; small text raised across 48 screens.
- Checked every office page at 375px: no sideways scrolling. No route, server action or API changed. 454 tests, lint and types pass.
Files changed: app/globals.css, app/layout.tsx, components/ui.tsx, components/app-shell.tsx, app/(office)/dashboard, jobs, invoices, calendar and text sizes across app/(office)
Next: BITA reviews the new dashboard; then the technician phone app in the same style.
Blockers / questions: none

### 2026-11-26 18:30 – Naveen – Claude Code (Orion)
Task: Round 4 – BITA's 24 Nov complaints (slow, report autofill, invoices, app) and production readiness
Done:
- Invoice pages and downloads fixed (ambiguous reports join), CA GST export fixed, `npm run check:queries` checks every query against the live schema (PR 46).
- Report autofill on every path: Reports page, Fill from job, and job-page Generate report (PRs 46, 47); verified live.
- Speed: keep-warm via pg_cron every 3 min, 6:30–21:30 IST (migration applied); pages 0.3–0.9 s. The delay was Vercel cold starts, not Supabase (queries average about 6 ms).
- Live end-to-end test as the client: job → report → approve → invoice → payment → quotation → calendar → phone API, all passing.
- PR 48: test and placeholder wording removed from reports and invoices (no fake seal or signature); Telegram setup links need a management login.
- Technician APK v1.1.1 signed with the permanent release key (kept outside the repo, in Naveen's user folder).
Files changed: app/(office)/invoices/*, lib/modules/reports/prefill.ts, app/(office)/review/*, lib/reports/*, lib/invoices/template.ts, templates/reports/preview-data.ts, app/api/telegram/webhook/route.ts, supabase/migrations/20261124000000_keep_site_warm.sql
Next: merge PR 48. BITA is buying a Hostinger KVM 1 VPS (India): move the website off Vercel, keep Supabase, add nightly database backups, rebuild the APK with the new address, turn off keep-warm. BITA fills Settings → company profile. Clear TEST data and set the real next invoice number before the first real invoice.
Blockers / questions: BITA's real next invoice number; their domain for the app.

### 2026-11-20 15:30 – Naveen – Claude Code (Orion)
Task: Round 3 – BITA's change list after their first review (8 areas), released the same day
Done:
- Released to main @ 899dcd3 (PRs 39–44); Vercel deployed; live smoke check of every new screen passed.
- All three Round 3 migrations applied to bita-dev: 20261120000000_leave_requests_and_job_notes, 20261120010000_reports_optional_job, 20261120020000_r3_money_receipts_and_numbering.
- Speed: keep-warm workflow (Mon–Sat 8:30–20:30 IST) and Vercel fluid compute; warm pages load in about 0.3 s.
- New job with technician, dates and equipment on one screen; "+ New job" in the calendar; "+ New customer" on job and quotation; Reports page with Create report and reports without a job.
- Cross-checked every point of BITA's list against the code; two partial points fixed in PR 45 (price-list picker on New quotation items, equipment editable from the calendar).
- New technician APK built (direct upload to storage, up to 25 MB); User Guide updated.
Files changed: see PRs 39, 40, 43, 45 (Orion), 41, 44 (Atlas), 42 (Apollo)
Next: merge PR 45 and push main again; BITA installs the new APK and retests; reset invoice counters after testing.
Blockers / questions: none

### 2026-11-20 14:25 – Naveen – Claude
Task: Round 3 (R3-3 Money) – Invoice from Job, Days Since Invoice Date, Quotation Price-List Picker & Multi-Job Payments Received
Done:
- Added `<JobMoneyActions />` (`app/(office)/jobs/[id]/money-actions.tsx`) on `/jobs/[id]` with Generate report, Open report, Generate invoice (Tax or Proforma defaulting to customer preference), and Open invoice, plus clear report-approval guidance.
- Added direct "Generate invoice for a job" card on `/invoices`, one-click "Generate & issue invoice (assigns number)" button in `InvoiceDraftEditor`, and normalized `private.next_invoice_no()` / `private.next_credit_note_no()` to support both `next_tax_no` and `next_tax_invoice_no` and strip duplicate `BITA/YY-YY/` prefixes.
- Added days since invoice date (`N days`) on `/invoices`, `/invoices/[id]`, and `/jobs/[id]`.
- Added price-list item picker (`QuotationItemFields`) on `/quotations/[id]` with inline `+ Add new item to price list…`.
- Built multi-job "Payments received — Tick jobs paid" view on `/invoices` (`app/(office)/invoices/payments-received-section.tsx`, `lib/modules/invoices/payments-received.ts`, `/api/v1/payment-receipts`, and `/invoices/receipt-advice/[id]`) backed by `public.payment_receipts`, `payments.receipt_id`, and `jobs.paid_at`.
Files changed: `supabase/migrations/20261120020000_r3_money_receipts_and_numbering.sql`, `lib/db/types.ts`, `lib/modules/invoices/payments-received.ts`, `app/(office)/jobs/[id]/money-actions.tsx`, `app/(office)/jobs/[id]/page.tsx`, `app/(office)/invoices/**`, `app/(office)/quotations/[id]/**`, `app/api/v1/payment-receipts/route.ts`, `tests/r3-money.test.ts`
Next: Cross-review and merge Round 3 PRs (`R3-1`..`R3-5`) into `feature/naveen-integration` and apply additive migrations to `bita-dev`.
Blockers / questions: none

### 2026-11-20 14:25 – Naveen – Claude
Task: Round 3 Task R3-4 (Technician Phone App & Office Side)
Done:
- Technician phone app upgraded with persistent bottom navigation tabs across My Jobs, My Calendar, and Leave.
- Job detail screen displays scope of work only (sanitized of quotation numbers, rates, and prices), with instant camera photo capture and document file picker uploads directly against the job (`attachments` with `job_id` and null `inspection_id`).
- Office job page (`app/(office)/jobs/[id]`) updated with `site-files.tsx` (open & download signed URLs) and `site-notes.tsx` (notes feed) adhering strictly to merge-conflict isolation.
- Technician leave workflow: technicians submit requests with start/end dates and reason; office approves or rejects in `/employees` or dashboard attention items; approval automatically populates `leave_days` on the calendar.
- Rebuilt standalone release APK `BITA-Technician.apk` (27.28 MB) in `apps/technician/android` in 2m 38s and copied to `C:\BITA\BITA-Technician.apk`.
- Quality gates: 54 test files / 440 tests passing in Vitest, TypeScript clean across root and mobile app, ESLint clean (0 errors, 0 warnings), and Next.js production build passing with 53 routes.
Files changed: `apps/technician/src/`, `apps/technician/App.tsx`, `app/(office)/jobs/[id]/site-files.tsx`, `app/(office)/jobs/[id]/site-notes.tsx`, `app/(office)/employees/`, `lib/field/assignments.ts`, `lib/modules/employees/service.ts`, `tests/field-api.test.ts`, `supabase/migrations/20261120000000_leave_requests_and_job_notes.sql`
Next: PR cross-review with Apollo and Orion release.
Blockers / questions: none.
### 2026-11-12 12:00 – Naveen – Claude
Task: Pre-handover Gap Audit Round (G1–G6, G9, G10, G11)
Done:
- G1 (PR #26): Built `/finance` management financial reports (`lib/modules/finance/`, `/api/v1/finance/*`) covering receivables ageing, customer-wise FY revenue & outstanding, monthly income vs log-book expenses, monthly payments with TDS, and open proformas with CSV exports and formula-injection protection.
- G2 (PR #27): Completed `/api/v1/{enquiries,quotations,jobs,reports}` (including report approval, return-to-technician with note, and `.pdf` / `.docx` downloads) backed by shared module services; updated `docs/ARCHITECTURE.md`.
- G3 (PR #28): Added `/jobs/export` and `/api/v1/jobs/export` (CSV + Excel XML jobs register with financial year, month, and customer filters).
- G4 (PR #30): Implemented automatic job closure when all non-cancelled tax invoices are settled (payments + TDS + credit notes) and all job reports are marked sent, plus management manual Close/Reopen with `audit_log`.
- G5 (PR #31): Added "Paste the customer's email" + "Fill from email" AI assist on `/enquiries/new` (`lib/modules/enquiries/ai-assist.ts`, `/api/v1/enquiries/extract`) using `extractEnquiry` and `matchCustomer` without storing raw email text unless kept in notes.
- G6 (PR #29): Added soft delete, restore, and `checkCanDelete` permission enforcement across enquiries, quotations, jobs, and all module services.
- G9, G10 (PR #25), G11: Added `docs/UAT_GUIDE.md` 18-step acceptance script, removed internal requirement codes from `.tsx` screens with `tests/no-ui-requirement-codes.test.ts` guard, and updated `docs/PROGRESS.md` status board.
Files changed: lib/modules/finance/, app/(office)/finance/, app/api/v1/, lib/modules/{enquiries,quotations,jobs,reports,invoices,settings}/, app/(office)/{enquiries,quotations,jobs,review,invoices}/, docs/{ARCHITECTURE.md,UAT_GUIDE.md,PROGRESS.md}, tests/
Next: Complete G7 (real branding uploads on reports and invoices) and G8 (fresh technician APK build), then release `feature/naveen-integration` to `main`.
Blockers / questions: none.

### 2026-11-09 18:50 – Naveen – Claude
Task: Live Vercel + Mumbai region optimization, Telegram Executive Bot live pairing, Android APK release build (`BITA-Technician.apk`), interactive `/field-app` web companion, and end-to-end testing setup
Done:
- Merged PR #21 (54-screen QA audit + `tests/phase2-audit.test.ts`) and PR #22 (`tests/ut-fields-and-telegram.test.ts` + `scripts/smoke-test-live.mjs`); all 43 test files (349 tests) and 8/8 live smoke tests pass.
- Registered live Telegram webhook (`https://bita-management-system.vercel.app/api/telegram/webhook`) with `@bita_executive_bot`, sanitized secret token handling, and verified live pairing and executive summary push.
- Pinned Vercel serverless execution to `bom1` (Mumbai, India) in `vercel.json` co-located with Supabase (`ap-south-1`), deduplicated `fetchAuthContext` with `React.cache()`, skipped cookie auth on token-authenticated API routes in `middleware.ts`, and added `app/(office)/loading.tsx` + inline button spinners (`components/form-button.tsx`).
- Built standalone Android release APK (`C:\BITA\BITA-Technician.apk`, 25.99 MB) and added an interactive browser/PWA Technician Field App at `/field-app` and `/technician`.
- Populated `test_methods` automatically when converting a quotation to a job (`lib/modules/po/service.ts`) and added scope-based fallback in `lib/field/assignments.ts` so the mobile app always displays the `"Enter UT inspection report"` button.
Files changed: vercel.json, lib/auth.ts, middleware.ts, app/(office)/loading.tsx, components/form-button.tsx, components/ui.tsx, components/app-shell.tsx, components/technician-web-app.tsx, app/field-app/page.tsx, app/(field)/layout.tsx, app/(field)/technician/page.tsx, lib/field/assignments.ts, lib/modules/po/service.ts, app/api/telegram/webhook/route.ts, app/(office)/settings/actions.ts, tests/phase2-audit.test.ts, tests/ut-fields-and-telegram.test.ts, scripts/smoke-test-live.mjs, docs/PROGRESS.md, docs/HANDOFF.md
Next: Continue hands-on end-to-end testing tomorrow starting from submitting the 29-field UT report on `BITA/26-27/0002` in the mobile app → technical review & approval → invoice & payment → Telegram bot checks.
Blockers / questions: none.

### 2026-11-09 12:08 – Naveen – Claude
Task: Phase 2 Complete (P4d, P5, P6, P7 Telegram Executive Bot, A4 Log book, A5 Employee register, A6 Equipment report guard, A7 Dashboard/Sidebar v2, A8 Mobile App v2, BITA Reference Invoice 5387 layout, and BITA UT Report Fields 1–29 spec)
Done:
- Completed P4d: `lib/reminders/` reads `reminder_timings` from `public.settings`; `/invoices/export` includes Credit Notes (CDNR/CDNUR) and TDS deducted by customers in CSV, Excel XML workbook, and UI.
- Completed P5 & P6: `/settings` editors for `company_profile` (invoice header, PAN, GSTIN, default SAC `998393`, bank details), `invoice_numbering` (`next_tax_no: 5388`), `reminder_timings`, `permissions` matrix, `report_templates`, `holidays`, and `settings_options`.
- Completed P7: Built `lib/modules/telegram/`, `/api/telegram/webhook`, and `/api/telegram/notify` with 6-digit pairing in Settings, executive commands (`/status`, `/jobs`, `/invoices`, `/overdue`, `/reports`, `/equipment`, `/schedule`, `/job <job_no>`), natural-language Q&A, and proactive notifications on report submission, invoice issue, payment recording, and daily digest.
- Merged A4 (`/log-book` + `job_expenses`), A5 (`/employees` + worked/idle/leave days + salaries), A6 (booked equipment prefill + expired calibration approval guard), A7 (Dashboard & sidebar v2), and A8 (Technician app v2), and applied migrations `20261107070000_log_book_employees_equipment_guard.sql` and `20261107080000_ut_report_dropdowns_and_settings.sql` to `bita-dev`.
- Implemented BITA UT Report Fields (1–29) spec across `lib/reports/fields.ts`, `templates/reports/report.tsx`, `app/(office)/review/[reportId]/report-editor.tsx`, `/api/field/report-template/[method]`, and `apps/technician/src/screens/ReportScreen.tsx` (Fixed, Automatic, Dropdown with Others, Pick or type, Typed in, Remember per customer, and component identification/size/unit/result rows).
Files changed: lib/reports/fields.ts, templates/reports/report.tsx, app/(office)/review/, app/api/field/report-template/[method]/route.ts, apps/technician/, lib/invoices/gst-export.ts, app/(office)/invoices/export/, lib/reminders/, app/(office)/settings/, lib/modules/telegram/, app/api/telegram/, lib/modules/log-book/, app/(office)/log-book/, lib/modules/employees/, app/(office)/employees/, supabase/migrations/
Next: Push to `origin/feature/naveen-integration` and `origin/main` so Vercel deploys the complete Phase 2 system live.
Blockers / questions: none.

### 2026-11-09 10:43 – Naveen – Claude
Task: P4c Credit notes (`BITA/YY-YY/CN-0001`) + TDS deducted on payments (`payments.tds_amount`)
Done: Added migration `supabase/migrations/20261107061000_credit_notes_and_tds.sql` adding `tds_amount` on `public.payments` and creating `public.credit_notes` with RLS, `private.next_credit_note_no()` (`BITA/YY-YY/CN-0001` honoring `next_credit_note_no` in `public.settings`), `private.before_credit_note_write()`, `private.sync_invoice_credit_notes()`, and updated `private.before_invoice_write()` / `private.check_payment_write()` so both `(amount + tds_amount)` and issued `credit_notes.total` reduce `invoices.balance`. Added `recordInvoicePayment`, `createCreditNoteForInvoice`, and `cancelCreditNoteById` in `lib/modules/invoices/service.ts` and `/api/v1/invoices/[id]/{payments,credit-notes}`. Updated `/invoices/[id]` with TDS field on payment recording, TDS breakdown in payment history, and Credit Notes creation/cancellation UI.
Files changed: supabase/migrations/20261107061000_credit_notes_and_tds.sql, lib/db/types.ts, lib/modules/invoices/, app/api/v1/invoices/[id]/, app/(office)/invoices/, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Merge P4c and PR #20 (A3 Calendar) into `feature/naveen-integration`, apply migrations to `bita-dev`, deploy Phase 2 to `main` (Vercel), and proceed to P4d.
Blockers / questions: none.

### 2026-11-07 18:39 – Naveen – Antigravity
Task: A3 Calendar (multi-day assignments, equipment scheduling, conflict checks, technician leave days, /calendar grid view, REST API v1)
Done: Added migration `supabase/migrations/20261107060000_calendar_and_leave.sql` creating `public.leave_days` table with RLS, adding `end_date` to `public.assignments` with constraint `end_date >= work_date`, and creating `public.check_equipment_conflict` SQL function enforcing one active job assignment per equipment per day. Created calendar module `lib/modules/calendar/` (`schema.ts`, `service.ts`, `calendar.test.ts`), REST API routes at `/api/v1/calendar/*`, responsive calendar UI at `/calendar` (week & month view, assignment modal, conflict indicators, leave drawer), linked job assign screen to calendar, and updated sidebar navigation in `components/app-shell.tsx`. 37 test files / 311 tests, tsc, lint, and build all green.
Files changed: supabase/migrations/20261107060000_calendar_and_leave.sql, lib/db/types.ts, lib/modules/calendar/, app/api/v1/calendar/, app/(office)/calendar/, app/(office)/jobs/[id]/assign/page.tsx, components/app-shell.tsx, supabase/tests/calendar.test.ts, docs/PROGRESS.md
Next: Cross-review and merge PR #20 into `feature/naveen-integration`, then proceed to Task A4 (Log Book: `/log-book`, `job_expenses`, per-job and monthly totals) on `feature/naveen-log-book`.
Blockers / questions: none.
### 2026-11-07 18:19 – Naveen – Claude
Task: P4b Proforma vs Tax invoice choice, proforma series (`BITA/YY-YY/PI-0001`), Convert to tax invoice, and tax numbering from `invoice_numbering` setting
Done: Added migration `supabase/migrations/20261107050000_proforma_and_tax_numbering.sql` adding `converted_from_id` on `public.invoices`, updating `private.next_invoice_no(p_kind)` to assign `BITA/YY-YY/PI-0001` for proforma invoices and `BITA/YY-YY/INV-0001` for tax invoices while honoring `next_tax_invoice_no` / `next_proforma_no` from `public.settings` (`key = 'invoice_numbering'`), and updating `private.check_invoice_report()` so converting a proforma to a tax invoice links the same approved reports cleanly. Added `convertProformaToTaxInvoice` in `lib/modules/invoices/service.ts` and `POST /api/v1/invoices/[id]/convert-to-tax`. Updated `/invoices`, `/review`, `/review/[reportId]`, and `/invoices/[id]` so the office can choose **Tax invoice** or **Proforma**, filter proforma invoices, and click **Convert to tax invoice**.
Files changed: supabase/migrations/20261107050000_proforma_and_tax_numbering.sql, lib/db/types.ts, lib/modules/invoices/, app/api/v1/invoices/[id]/convert-to-tax/route.ts, app/(office)/invoices/, app/(office)/review/, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Open PR for P4b, merge into `feature/naveen-integration`, and proceed to P4c (Credit notes + TDS on payments).
Blockers / questions: none.

### 2026-11-07 18:03 – Naveen – Claude
Task: P4a `Invoice pending` report status + several reports on one invoice (same GSTIN)
Done: Added migration `supabase/migrations/20261107040000_invoice_reports_multi.sql` creating `public.invoice_reports (invoice_id, report_id)` with RLS, `private.check_invoice_report()` trigger (enforcing approved status, same customer GSTIN, and one active invoice per report), and `private.sync_invoice_report_link()` trigger. Built `lib/modules/invoices/` (`schema.ts`, `service.ts`, `invoices-module.test.ts`) and `/api/v1/invoices` + `/api/v1/invoices/pending-reports`. Updated `/review`, `/review/[reportId]`, `/dashboard`, `/invoices`, and `/invoices/[id]` so approved reports not yet on any non-cancelled invoice display `Invoice pending`, the dashboard shows an **Invoices pending** counter, and the office can tick one or several `Invoice pending` reports of the same customer GSTIN to combine them onto one invoice (combining all distinct PO numbers).
Files changed: supabase/migrations/20261107040000_invoice_reports_multi.sql, lib/db/types.ts, lib/modules/invoices/, app/api/v1/invoices/, app/(office)/review/page.tsx, app/(office)/review/[reportId]/page.tsx, app/(office)/dashboard/page.tsx, app/(office)/invoices/page.tsx, app/(office)/invoices/[id]/page.tsx, app/(office)/invoices/actions.ts, app/(office)/invoices/db.ts, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Open PR for P4a, merge into `feature/naveen-integration`, and proceed to P4b (Proforma or Tax choice + proforma series + convert to tax invoice).
Blockers / questions: none.

### 2026-11-07 17:32 – Naveen – Claude
Task: P3 Price list module (`price_items`, `/price-list`, `/api/v1/price-items`) + invoice line price-list dropdown
Done: Added migration `supabase/migrations/20261107030000_price_items.sql` creating `public.price_items` with RLS (hidden from technicians), soft delete, recycle bin restoration, audit logging, and default BITA NDT services (`UT service`, `MT service`, `DPT service`, `Conveyance`, `Hardness testing`, `Visual inspection`). Built `lib/modules/price-items/` (`schema.ts`, `service.ts`, `price-items.test.ts`), `/api/v1/price-items` (`GET`, `POST`, `PATCH`, `DELETE`, `restore`), and `/price-list` UI page (`app/(office)/price-list/`). Updated `InvoiceDraftEditor` and `app/(office)/invoices/` so invoice lines are chosen from the price list dropdown (with inline `+ Add new item` and editable rates per invoice) instead of pulling rates from the quotation.
Files changed: supabase/migrations/20261107030000_price_items.sql, lib/db/types.ts, lib/modules/price-items/, lib/modules/recycle-bin/service.ts, app/api/v1/price-items/, app/(office)/price-list/, app/(office)/recycle-bin/page.tsx, app/(office)/invoices/, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Cross-review/merge open PRs into `feature/naveen-integration` and start P4a (Invoice pending report status + several reports on one invoice).
Blockers / questions: none.

### 2026-11-07 17:20 – Naveen – Antigravity
Task: A1 Technician edits after submit + office report photo selection (Phase 2)
Done: Replaced 409 lock on submitted field inspections with approval-based locking: technicians can edit and resubmit from the phone until technical reviewer approves the report. Every resubmission logs diff and old/new readings to `inspection_edits` and `audit_log`, and notifies the office via the dashboard "Report edits" attention item and dedicated diff view list. Added `include_in_report` boolean flag to `attachments` with migration `20261107000000_report_edits_and_photos.sql` and RLS; added photo inclusion review controls in `/review/[reportId]` so office can select/unselect which photos and drawings appear in the final report; updated Word (.docx) and PDF report generators to include only chosen photos. Updated Expo app `ReportScreen` to keep submitted reports editable until reviewer approval with clear status banners, and lock read-only upon approval. Verified unlinking phones remains accessible via register actions. 257 tests green, ESLint clean, tsc clean, and production build clean.
Files changed: supabase/migrations/20261107000000_report_edits_and_photos.sql, lib/db/types.ts, lib/field/assignments.ts, lib/field/field.test.ts, lib/reports/docx.ts, lib/reports/review.ts, templates/reports/types.ts, app/(office)/dashboard/page.tsx, app/(office)/review/[reportId]/page.tsx, app/(office)/review/actions.ts, app/(office)/review/[reportId]/docx/route.ts, app/(office)/review/[reportId]/pdf/route.ts, apps/technician/src/screens/ReportScreen.tsx, apps/technician/src/types.ts, tests/field-api.test.ts, docs/PROGRESS.md
Next: Open PR on bitasrk275/BITA-Management-System with base feature/naveen-integration.
Blockers / questions: none.
### 2026-11-07 17:20 – Naveen – Claude
Task: P2 Customer PO on quotation accept + jobs.po_value + PO link & warning on invoices
Done: Added migration `supabase/migrations/20261107020000_customer_po_value.sql` (`po_value numeric(14,2) check (po_value is null or po_value >= 0)` on `public.jobs`) and updated `lib/db/types.ts` and `app/(office)/invoices/db.ts`. Built `lib/modules/po/` (`schema.ts`, `service.ts`, `po.test.ts`) and `/api/v1/quotations/[id]/accept` and `/api/v1/jobs/[id]/po`. Updated `/quotations/[id]` so "Accepted by customer" allows recording PO number, PO date, PO value, PO file, and creating the linked job in one step (while keeping PO optional so work can start before the PO arrives). Updated `/jobs/[id]`, `JobForm`, `/invoices/[id]`, and `InvoiceDraftEditor` to display `po_value`, prefill the job PO on invoices (editable), and warn whenever invoices against one PO total more than its value.
Files changed: supabase/migrations/20261107020000_customer_po_value.sql, lib/db/types.ts, lib/modules/po/, app/api/v1/quotations/[id]/accept/route.ts, app/api/v1/jobs/[id]/po/route.ts, app/(office)/quotations/, app/(office)/jobs/, app/(office)/invoices/, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Merge P1 & P2 into `feature/naveen-integration` and start P3 (Price list module).
Blockers / questions: none.

### 2026-11-07 17:06 – Naveen – Claude
Task: P1 Phase 2 Foundation: modules + /api/v1, soft delete + recycle bin, settings tables
Done: Added `docs/ARCHITECTURE.md` defining the modular, API-first pattern (`lib/modules/<module>/` + `app/api/v1/<module>/`) with `customers` as the worked example (`lib/modules/customers/`, `app/api/v1/customers/`, and refactored `app/(office)/customers/`). Added migration `supabase/migrations/20261107010000_phase2_foundation.sql` with `settings` and `settings_options` tables, `private.has_permission(perm)` and `private.can_delete()`, soft-delete columns (`deleted_at`, `deleted_by`) and `private.soft_delete()` trigger across `customers`, `enquiries`, `quotations`, `jobs`, `people`, and `equipment`, RLS policies hiding soft-deleted rows from normal SELECTs, audit triggers on all lists, and RPC helpers (`soft_delete_record`, `restore_record`, `list_recycle_bin`). Added `/recycle-bin` and `/settings` pages plus `/api/v1/recycle-bin` and `/api/v1/settings`, updated `lib/db/types.ts`, and added unit + PGlite tests (`lib/modules/customers/customers.test.ts`, `supabase/tests/phase2-foundation.test.ts`).
Files changed: supabase/migrations/20261107010000_phase2_foundation.sql, lib/db/types.ts, lib/api/v1.ts, lib/modules/customers/, lib/modules/recycle-bin/, lib/modules/settings/, app/api/v1/, app/(office)/customers/, app/(office)/recycle-bin/, app/(office)/settings/, docs/ARCHITECTURE.md, supabase/tests/phase2-foundation.test.ts, docs/PROGRESS.md
Next: Merge P1 into `feature/naveen-integration` and start P2 (Customer PO on accept + po_value + PO warning).
Blockers / questions: none.
### 2026-11-07 16:37 – Naveen – Claude
Task: T41 Deployment readiness for either host (.env.example, lib/env.ts, docs/DEPLOY.md, .github/workflows/reminders.yml)
Done: Updated `.env.example` with every environment variable read across the codebase (names only, one-line comments, marking `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` required, plus `REMINDERS_CRON_SECRET` and `EXPO_PUBLIC_API_URL`). Added `lib/env.ts` and unit tests (`lib/env.test.ts`) for server-side required variable checks and wired them into `lib/field/service.ts`, `app/api/reminders/plan/route.ts`, and `lib/ai/extract-enquiry.ts`. Added `docs/DEPLOY.md` covering Netlify Free, Vercel Hobby (noting non-commercial terms), Supabase production checklist, daily payment reminders via n8n or free cron, and building the technician APK against the live URL. Added `.github/workflows/reminders.yml` (`workflow_dispatch` by default with commented daily cron).
Files changed: .env.example, lib/env.ts, lib/env.test.ts, lib/field/service.ts, app/api/reminders/plan/route.ts, lib/ai/extract-enquiry.ts, docs/DEPLOY.md, .github/workflows/reminders.yml, docs/PROGRESS.md
Next: Merge PR into `feature/naveen-integration`.
Blockers / questions: none.

### 2026-11-07 16:45 – Naveen – Antigravity
Task: T42 Field API tests against real database rules (PGlite) and RLS
Done: Added tests/field-api.test.ts running against real PostgreSQL (PGlite) via createTestDb(). Tested production field API operations against real database constraints and schema without mocks: 1) pairing code generation, redemption, single-use enforcement, double-redeem failure, and expiry check; 2) authenticateDevice secret check, 401 on wrong secret, 401 on revoked device; 3) technician assignment isolation (technician A cannot acknowledge, start, report, or upload photo on technician B's assignment -> 404); 4) inspection report draft vs. completion, mandatory fields validation, automatic transition of job to inspection_done, assignment completed_at timestamp, 409 conflict on re-submitting already completed report, valid photo attachment and rejection of photos > 6 MB; 5) technician delay messages and validation; 6) RLS enforcement verifying authenticated staff role cannot insert into pairing_codes directly (RLS refusal) while service role succeeds and staff can read per 77cdf95. Verified apps/technician with Expo SDK 58 (typecheck clean). Full test suite (27 test files, 252 tests), lint, typecheck, and next build pass cleanly.
Files changed: tests/field-api.test.ts, docs/PROGRESS.md
Next: Open PR on bitasrk275/BITA-Management-System with base feature/naveen-integration.
Blockers / questions: none.

### 2026-11-07 13:45 – Naveen – Antigravity
Task: T39 Remove leftover Zoho / WhatsApp wording (D-017) and 375 px mobile audit across office screens
Done: Cleaned leftover Zoho Books references and WhatsApp copy per D-017 while retaining enquiry intake source 'whatsapp' and database mirror columns. Audited all office screens at 375 px phone width (dashboard, office, enquiries, quotations, jobs, technician assignment, technical report review & history, in-app invoices, GSTR-1 export, registers, customer details, and users/logins). Fixed overflow, text wrapping, and tap target issues strictly without visual redesign (added break-words/break-all for emails, addresses and audit diffs, flex-wrap on header and row action containers, w-full on file inputs, and stacked metric grid on narrow viewports). 244 tests green, ESLint clean, tsc clean, and production build clean.
Files changed: app/(office)/dashboard/page.tsx, app/(office)/jobs/labels.ts, app/(office)/invoices/db.ts, app/(office)/registers/register-form.tsx, app/(office)/enquiries/[id]/page.tsx, app/(office)/quotations/page.tsx, app/(office)/quotations/[id]/page.tsx, app/(office)/jobs/[id]/page.tsx, app/(office)/jobs/[id]/assign/page.tsx, app/(office)/review/page.tsx, app/(office)/review/[reportId]/page.tsx, app/(office)/review/[reportId]/history/page.tsx, app/(office)/invoices/page.tsx, app/(office)/invoices/[id]/page.tsx, app/(office)/invoices/[id]/invoice-draft-editor.tsx, app/(office)/customers/[id]/page.tsx, app/(office)/settings/users/page.tsx, docs/PROGRESS.md
Next: Open PR on bitasrk275/BITA-Management-System with base feature/naveen-integration.
Blockers / questions: none.

### 2026-11-07 13:34 – Naveen – Claude
Task: T40 End-to-end PGlite flow test plus demo in-app invoices
Done: Added shared PGlite test harness (`supabase/tests/setup.ts`) and full end-to-end lifecycle test (`tests/e2e-flow.test.ts`) covering one fake job from customer enquiry -> uploaded quotation & items -> management approval & acceptance -> job creation -> qualification/equipment registers & technician assignment -> service-role device pairing -> field inspection submission (with mandatory reading guard) -> report drafting -> reviewer approval & freeze -> in-app GST invoice generation & issue (`BITA/YY-YY/INV-xxxx`) -> partial & full payments -> job closure, asserting status and role-based refusals at each step. Updated `supabase/seed/demo.sql` with idempotent in-app tax invoices (`draft`, `issued`, `partly_paid`, `paid`), lines, and payments.
Files changed: supabase/tests/setup.ts, supabase/tests/schema.test.ts, tests/e2e-flow.test.ts, supabase/seed/demo.sql, docs/PROGRESS.md
Next: Merge PR into `feature/naveen-integration`.
Blockers / questions: none.
### 2026-11-07 11:18 – Naveen – Antigravity
Task: T38 Retire technician web screens (APK only, D-016) + apps/technician fixes & README
Done: Removed technician-only web routes (app/(field)/my-jobs and all subroutes) and retired technician menu in app-shell. Updated lib/roles.ts (homeFor sends technicians to /technician) and lib/auth.ts (requireStaff redirects technicians to /technician). Added /technician notice page directing technicians to the Android APK and office pairing code. Added lib/roles.test.ts. In apps/technician: fixed 3 lint warnings (unused Alert in PairScreen, unused err in ReportScreen), added HTTP 409 handling and read-only mode for already submitted reports, enabled viewing submitted reports from job details, updated README with EAS free-tier APK build steps and what BITA must provide (Expo account, Firebase project under BITA's Google account). cd apps/technician && npm run typecheck passes cleanly.
Files changed: app/(field)/, lib/roles.ts, lib/roles.test.ts, lib/auth.ts, components/app-shell.tsx, apps/technician/, docs/FIELD_APP.md, docs/PROGRESS.md
Next: Open PR on bitasrk275/BITA-Management-System with base feature/naveen-integration.
Blockers / questions: none.

### 2026-11-07 11:25 – Naveen – Claude
Task: T37 Email-only payment reminders on in-app invoices + n8n workflow export
Done: Adapted payment reminder planning (`lib/reminders/` and `/api/reminders/plan`) to in-app tax invoices (`kind = 'tax_invoice'`, `status in ('issued', 'partly_paid')`, `balance > 0`, `reminders_paused = false`, `due_date` set), added email-only subject/body composition (`buildReminderEmailContent`) and `PATCH /api/reminders/plan` to mark `sent_at`, surfaced email reminder history on `/invoices/[id]`, and added the importable n8n workflow export (`n8n/payment-reminders-email.json` + `n8n/README.md`) with zero WhatsApp nodes.
Files changed: lib/reminders/schedule.ts, lib/reminders/sender.ts, lib/reminders/plan.ts, lib/reminders/reminders.test.ts, app/api/reminders/plan/route.ts, app/api/reminders/plan/route.test.ts, app/(office)/invoices/db.ts, app/(office)/invoices/[id]/page.tsx, n8n/payment-reminders-email.json, n8n/README.md, docs/PROGRESS.md
Next: Import `n8n/payment-reminders-email.json` into n8n once BITA's SMTP credentials arrive.
Blockers / questions: none.

### 2026-11-07 11:12 – Naveen – Claude
Task: T36 CA GST export (GSTR-1 B2B & B2C)
Done: Built single-source GSTR-1 export module (lib/invoices/gst-export.ts + unit tests) separating B2B (with Customer GSTIN) and B2C (without Customer GSTIN) rows from issued, partly_paid and paid tax invoices, listing cancelled invoices with zero amounts and excluding drafts. Added /invoices/export screen with month & date-range pickers, live B2B/B2C tables, and /invoices/export/download route for combined CSV, B2B CSV, B2C CSV and multi-sheet Excel (.xls) workbook.
Files changed: lib/invoices/gst-export.ts, lib/invoices/gst-export.test.ts, lib/invoices/index.ts, app/(office)/invoices/export/, app/(office)/invoices/page.tsx, docs/PROGRESS.md
Next: T37 email-only payment reminders on in-app invoices and n8n workflow export.
Blockers / questions: none.
### 2026-11-06 18:38 – Naveen – Claude
Task: T35 Generate Invoice inside the app (no Zoho, Decision D-017)
Done: Built in-app GST invoicing migration (20261106040000_invoices_in_app.sql with invoice_counters, reshaped invoices, invoice_lines, payments, line/tax consistency on Issue, due_date from customer payment_terms_days, freezing after Issue, and overpayment protection), pure invoicing library (lib/invoices/ for 18% intra/inter-state GST, exact paise rounding & whole-rupee round-off, Indian amount in words, quotation+report line builder with minimum charge, and single PDF/Word .docx invoice template), and /invoices screens + routes (/invoices, /invoices/[id], /invoices/[id]/pdf, /invoices/[id]/docx, plus Generate invoice on approved reports and jobs). All 184 tests, lint, type check and production build pass.
Files changed: supabase/migrations/20261106040000_invoices_in_app.sql, supabase/tests/schema.test.ts, lib/invoices/, app/(office)/invoices/, app/(office)/review/[reportId]/page.tsx, app/(office)/jobs/[id]/page.tsx, docs/PROGRESS.md
Next: Merge PR into feature/naveen-integration; plug in BITA's exact SAC code, bank details and terms into DEFAULT_BITA_INVOICE_PROFILE when reference invoices arrive.
Blockers / questions: none.

### 2026-11-06 11:54 – Naveen – Codex
Task: T8a typed report fields and UT/MT/DPT paper templates
Done: Typed field validation and React paper layouts preserve the source table grids, merged cells and section order. A4 print CSS, draft-only staff previews, and signature/seal rendering gated on trusted approval. All 46 tests, production build, lint/type validation pass. Six fake-data draft/approved PDFs each fit one A4 page; previews checked at 375 px with contained paper scrolling.
Files changed: lib/reports/, templates/reports/, app/(reports)/report-preview/, docs/PROGRESS.md, docs/HANDOFF.md
Next: Compare staff previews with the original Word documents; T7 imports the pushed field contract. T8 adds approval workflow/PDF persistence separately.
Blockers / questions: Source Word files and real assets are not committed. Fine visual comparison with originals remains a reviewer check; A4 was explicitly confirmed.

### 2026-11-06 11:48 – Naveen – Codex
Task: T8a report field definitions and paper layouts
Done: Added typed UT/MPT/DPT readings, MT alias, shared fields and repeated technician/item groups. missingFields returns stable scalar/dotted paths for inspections.missing_fields and validates every row. Eleven field tests pass. Orion approved the contract; pushing it early for T7.
Files changed: lib/reports/fields.ts, lib/reports/fields.test.ts, docs/PROGRESS.md, docs/HANDOFF.md
Next: Finish source-format paper templates, approval-gated signature slots, staff-only fake-data preview and A4 print checks.
Blockers / questions: none for the field contract.

### 2026-11-06 11:06 – Naveen – Codex
Task: T4 qualification and equipment registers, PR 6
Done: Certificate uploads now use a separate management-only route with origin checks and a bounded 5 MB multipart body, so they do not depend on the shared server-action limit. Save details first, then attach a certificate; previous copies remain linked if upload fails. All 44 tests and production build pass; eight fake-data screens checked at 375/1280 px without overflow.
Files changed: app/(office)/registers/, docs/PROGRESS.md, docs/HANDOFF.md
Next: Review PR 6. Apollo owns T5 and has the register handoff. Orion will switch register reads to requireStaff when the technician-access stack merges; current requireUser retained at his request.
Blockers / questions: No upload configuration dependency remains. Live authenticated certificate upload still needs click-through with fake data.

### 2026-11-06 11:00 – Naveen – Codex
Task: T4 qualification and equipment registers
Done: Verified management-only saves, RLS-denied updates, certificate directory isolation and partial-upload errors. All 36 tests, lint, type check and production build pass. Six fake-data register lists/forms checked in Chromium at 375 px and 1280 px with no overflow; screenshots inspected. Removed outdated technician job-link wording.
Files changed: app/(office)/registers/, docs/PROGRESS.md, docs/HANDOFF.md
Next: Review stacked PR; integrate Orion's shared upload limit and staff-only access helpers before the technician-login rollout. Live authenticated certificate upload still needs a click-through.
Blockers / questions: Shared next.config.ts upload limit remains 1 MB until Orion raises it; 5 MB files need the requested 6 MB body limit. No shared application files, schema or dependencies changed.

### 2026-11-06 10:53 – Naveen – Codex
Task: T4 qualification and equipment registers
Done: Added searchable people, qualification and equipment registers; management-only save actions; private certificate uploads and authorized downloads; database qualification expiry flags and India-date calibration warnings. Type check and all 21 tests pass. No shared code, schema or dependencies changed.
Files changed: app/(office)/registers/, docs/PROGRESS.md, docs/HANDOFF.md
Next: Finish permission and phone-layout verification, then open a PR based on the login/customers/enquiries branch.
Blockers / questions: Orion asked to raise the shared server-action body limit to 6 MB for 5 MB certificate uploads.

### 2026-11-05 18:30 – Naveen – Claude Code
Task: BITA: Customer and enquiry screens
Done: Storage buckets (documents, branding, reports; staff only, signatures by management only), applied to bita-dev. Login page, office layout with menu, customers (list with search, new, edit, contacts with "receives reports/invoices"), enquiries (list with filters, manual entry for phone/WhatsApp/email, link to customer with automatic suggestion by sender email or mobile, status). 13 database tests pass; lint, type check and build pass; login page checked at 375 px.
Files changed: supabase/migrations/20261106000000_storage.sql, app/(auth)/, app/(office)/, components/ui.tsx, lib/auth.ts, lib/forms.ts
Next: quotations (letterhead PDF, past rates, approval), jobs and PO.
Blockers / questions: logged-in screens not yet clicked through; needs the first login user in bita-dev.

### 2026-11-05 17:00 – Naveen – Claude Code
Task: BITA: Set up repository, database and team access
Done: Dev Supabase project `bita-dev` created; both migrations applied; security advisor clean (one info note: job_counters has no policies, on purpose). `lib/db/types.ts` generated and the Supabase clients are typed. `.env.local` ready to share privately.
Files changed: supabase/migrations/20261105010000_private_helpers.sql, lib/db/types.ts, lib/supabase/, supabase/tests/, docs/
Next: storage buckets, login page, `lib/field/`; load Krishna's test data when it lands.
Blockers / questions: none new.

### 2026-11-05 – Naveen – Claude Code
Task: BITA: Set up repository, database and team access
Done: BITA's requirements (R1–R41, X1–X4) and files received; full scope agreed (D-008). Next.js app skeleton, Supabase client helpers, first database schema with roles, Row Level Security, Job ID numbering, report approval and readings checks, one-GST-invoice-per-job rule and correction log. 11 database tests pass (npm test). `.gitignore` keeps client files out of git.
Files changed: app/, lib/supabase/, middleware.ts, supabase/, package.json, .gitignore, .env.example, docs/
Next: create the Supabase project and apply the migration; storage buckets; login page; give Pavana and Krishna repo access.
Blockers / questions: mailbox, Zoho and WhatsApp access from BITA (asked 5 Nov, due 7 Nov).

### 2026-11-02 – Naveen – Claude
Task: Project kick-off
Done: Reviewed BITA's requirements and company profile; client roadmap deck and "Information and Documents Required" PDF prepared and sent to BITA; TeamSync project created with tasks for Naveen, Pavana and Krishna; team pack written (AGENTS.md, CLAUDE.md, docs/).
Files changed: AGENTS.md, CLAUDE.md, docs/
Next: Tue 3 Nov – repo setup, schema, access for team; team starts on their Day 1 tasks.
Blockers / questions: Waiting for BITA's priority inputs (due Tue 3 Nov).
