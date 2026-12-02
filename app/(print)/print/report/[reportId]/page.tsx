import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { loadReportPaper } from "@/lib/modules/reports/paper";
import { supportedMethod } from "@/lib/reports/review";
import { ReportTemplate } from "@/templates/reports/report";
import "@/templates/reports/report.css";
import { AutoPrint } from "./auto-print";

export const metadata = { title: "Report – BITA" };

// The report alone on a white page. The PDF download prints this page, so the PDF matches the screen.
export default async function PrintReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { reportId } = await params;
  const { print } = await searchParams;
  const { supabase, person } = await requireStaff();
  if (!person?.roles.some((r) => r === "reviewer" || r === "management" || r === "office")) notFound();

  const paper = await loadReportPaper(supabase, reportId);
  if (!paper || !supportedMethod(paper.method)) notFound();

  return (
    <main className="report-preview-shell bg-white">
      <ReportTemplate method={paper.method} document={paper.document} />
      {print === "1" && <AutoPrint />}
    </main>
  );
}
