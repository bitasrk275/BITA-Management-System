import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Status } from "@/components/ui";
import { QuotationPaper } from "@/components/quotation-paper";
import { requireStaff } from "@/lib/auth";
import { QUOTATION_STATUS_LABEL } from "../../labels";
import { loadQuotationPaper } from "./load-quotation-paper";

// R8: Quotation on BITA letterhead, laid out like BITA's own quotation 027-2026.
// Signature and seal are shown only once approved by management (R10, R27).
export default async function QuotationPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const loaded = await loadQuotationPaper(supabase, id);
  if (!loaded) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/quotations/${id}`} className="text-sm font-medium underline">
            ← Back to quotation
          </Link>
          <Badge>{QUOTATION_STATUS_LABEL[loaded.status as keyof typeof QUOTATION_STATUS_LABEL]}</Badge>
          {!loaded.isApproved && (
            <Status tone="wait">Draft preview – management approval required before sending</Status>
          )}
        </div>
        {/* Prints the quotation alone, without the app menus. */}
        <ButtonLink href={`/print/quotation/${id}?print=1`}>Print / Save as PDF</ButtonLink>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-300 bg-white p-6 shadow-sm sm:p-10">
        <QuotationPaper data={loaded.data} />
      </div>
    </div>
  );
}
