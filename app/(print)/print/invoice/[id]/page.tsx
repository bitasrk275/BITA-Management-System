import { notFound } from "next/navigation";
import { InvoicePaper } from "@/components/invoice-paper";
import { requireStaff } from "@/lib/auth";
import { buildInvoiceDocumentSpec } from "@/lib/invoices";
import { validUuid } from "@/lib/reports/review";
import { loadInvoiceTemplateInput } from "../../../../(office)/invoices/[id]/load-template-input";

export const metadata = { title: "Invoice – BITA" };

// The invoice sheet alone on a white A4 page. The PDF download prints this page.
export default async function PrintInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validUuid(id)) notFound();
  const { supabase, person } = await requireStaff();
  if (!person?.roles.some((r) => r === "management" || r === "office")) notFound();

  const loaded = await loadInvoiceTemplateInput(supabase, id);
  if (!loaded) notFound();
  const spec = buildInvoiceDocumentSpec(loaded.input);

  return (
    <main className="bg-white text-neutral-900">
      <style>{"@page { size: A4 portrait; margin: 10mm; } html, body { background: #fff !important; }"}</style>
      <InvoicePaper
        spec={spec}
        roundOff={loaded.input.roundOff ?? 0}
        isProforma={loaded.input.kind === "proforma"}
        reportNos={loaded.input.reportNo ?? null}
        reportCount={loaded.input.reportNo ? loaded.input.reportNo.split(", ").length : 0}
        forDownload
      />
    </main>
  );
}
