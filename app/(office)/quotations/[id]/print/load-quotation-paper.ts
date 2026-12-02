import type { requireStaff } from "@/lib/auth";
import type { QuotationPaperData } from "@/components/quotation-paper";
import { downloadBrandingImageDataUrl } from "@/lib/reports/branding.server";
import { DEFAULT_QUOTATION_TERMS, formatDateIN } from "../../labels";

type Supabase = Awaited<ReturnType<typeof requireStaff>>["supabase"];

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Everything the quotation letter needs. Branding comes from Settings → company profile. */
export async function loadQuotationPaper(
  supabase: Supabase,
  id: string,
): Promise<{ data: QuotationPaperData; status: string; isApproved: boolean } | null> {
  const { data: quotation } = await supabase.from("quotations").select("*").eq("id", id).maybeSingle();
  if (!quotation) return null;

  const isApproved = Boolean(quotation.approved_at && ["approved", "sent", "accepted"].includes(quotation.status));

  const [customerRes, itemsRes, approverRes, profileRes] = await Promise.all([
    supabase.from("customers").select("name, billing_address, gstin").eq("id", quotation.customer_id).maybeSingle(),
    supabase.from("quotation_items").select("*").eq("quotation_id", id).order("position").order("id"),
    quotation.approved_by
      ? supabase.from("people").select("full_name, signature_path").eq("id", quotation.approved_by).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("settings").select("value").eq("key", "company_profile").maybeSingle(),
  ]);

  const p = (profileRes.data?.value ?? {}) as Record<string, unknown>;
  const [logoUrl, sealUrl, signatureUrl] = await Promise.all([
    downloadBrandingImageDataUrl(supabase, str(p.logo_path) || null),
    // Signature and seal only once management has approved (R10, R27).
    isApproved ? downloadBrandingImageDataUrl(supabase, str(p.seal_path) || null) : Promise.resolve(undefined),
    isApproved ? downloadBrandingImageDataUrl(supabase, approverRes.data?.signature_path ?? null) : Promise.resolve(undefined),
  ]);

  return {
    status: quotation.status,
    isApproved,
    data: {
      company: {
        name: "Bangalore Inspection & Testing Agency",
        address: str(p.address) || "Bangalore",
        phone: str(p.phone),
        email: str(p.email),
      },
      ...(logoUrl ? { logoUrl } : {}),
      refNo: quotation.ref_no,
      date: formatDateIN(quotation.quote_date),
      customer: {
        name: customerRes.data?.name ?? "",
        address: customerRes.data?.billing_address ?? null,
        gstin: customerRes.data?.gstin ?? null,
      },
      attention: quotation.attention,
      subject: quotation.subject,
      reference: quotation.reference,
      items: itemsRes.data ?? [],
      terms: quotation.terms || DEFAULT_QUOTATION_TERMS,
      signoff: isApproved
        ? {
            name: approverRes.data?.full_name ?? "Authorised Signatory",
            ...(signatureUrl ? { signatureUrl } : {}),
            ...(sealUrl ? { sealUrl } : {}),
          }
        : null,
    },
  };
}
