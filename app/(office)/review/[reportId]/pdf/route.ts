import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { renderPagePdf } from "@/lib/pdf/render";
import { generateReportPdfDownload } from "@/lib/modules/reports/service";
import { loadReportPaper } from "@/lib/modules/reports/paper";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(
  req: Request,
  context: { params: Promise<{ reportId: string }> },
) {
  const { reportId } = await context.params;
  const { supabase, person } = await requireStaff();
  if (!person) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const paper = await loadReportPaper(supabase, reportId);
  if (!paper) {
    return new NextResponse("Report not found", { status: 404 });
  }
  const filename =
    paper.reportNo.replace(/[^A-Za-z0-9._-]+/g, "-") + (paper.approved ? ".pdf" : "-draft.pdf");

  let bytes: Uint8Array;
  try {
    // Print the same page the office sees, so the PDF matches the on-screen report.
    bytes = await renderPagePdf(req, `/print/report/${reportId}`);
  } catch (err) {
    console.error("Report PDF render failed, using plain PDF", err);
    const res = await generateReportPdfDownload(supabase, reportId);
    if (!res.ok) return new NextResponse(res.error, { status: res.status });
    bytes = res.bytes;
  }

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
