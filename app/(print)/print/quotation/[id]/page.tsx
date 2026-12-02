import { notFound } from "next/navigation";
import { QuotationPaper } from "@/components/quotation-paper";
import { requireStaff } from "@/lib/auth";
import { validUuid } from "@/lib/reports/review";
import { loadQuotationPaper } from "../../../../(office)/quotations/[id]/print/load-quotation-paper";
import { AutoPrint } from "../../report/[reportId]/auto-print";

export const metadata = { title: "Quotation – BITA" };

// The quotation letter alone on a white A4 page, for printing / Save as PDF.
export default async function PrintQuotationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { id } = await params;
  const { print } = await searchParams;
  if (!validUuid(id)) notFound();
  const { supabase } = await requireStaff();

  const loaded = await loadQuotationPaper(supabase, id);
  if (!loaded) notFound();

  return (
    <main className="bg-white">
      <style>{"@page { size: A4 portrait; margin: 12mm 15mm; } html, body { background: #fff !important; }"}</style>
      <QuotationPaper data={loaded.data} />
      {print === "1" && <AutoPrint />}
    </main>
  );
}
