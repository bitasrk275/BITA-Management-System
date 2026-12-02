/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

// BITA's quotation letter, laid out like their sample 027-2026 (WEG, forged shafts).
// Used on the quotation preview and on the print page, so the PDF matches the screen.

export type QuotationPaperData = {
  company: { name: string; address: string; phone: string; email: string };
  logoUrl?: string;
  refNo: string | null;
  date: string;
  customer: { name: string; address: string | null; gstin: string | null };
  attention: string | null;
  subject: string | null;
  items: { id: string; description: string; notes: string | null; rate: number | null; basis: string | null; minimum_charge: number | null }[];
  terms: string;
  /** Present only once management has approved the quotation. */
  signoff: { name: string; signatureUrl?: string; sealUrl?: string } | null;
};

const rs = (n: number) => `Rs. ${Number.isInteger(n) ? n : n.toFixed(2)}/-`;

/** "Rs. 2000/- per shaft OR Rs. 8500/- basic service charge, whichever is higher" */
export function chargeText(it: QuotationPaperData["items"][number]): string {
  const main = it.rate !== null ? [rs(it.rate), it.basis?.trim()].filter(Boolean).join(" ") : it.basis?.trim() ?? "";
  if (it.minimum_charge) {
    return main
      ? `${main} OR ${rs(it.minimum_charge)} basic service charge, whichever is higher`
      : `${rs(it.minimum_charge)} basic service charge`;
  }
  return main || "—";
}

const NAVY = "#1f3864";
const BLUE = "#1a1aa6";

function Letterhead({ data }: { data: QuotationPaperData }): ReactNode {
  return (
    <header className="pb-1 text-center" style={{ borderBottom: `1px solid ${BLUE}`, color: BLUE }}>
      <div className="flex items-end justify-center gap-3">
        {data.logoUrl && <img src={data.logoUrl} alt="BITA" className="h-16 w-auto object-contain" />}
        <div className="text-[26px] leading-tight">{data.company.name}</div>
      </div>
      <div className="text-[15px]">{data.company.address.replace(/\s*\n\s*/g, " ")}</div>
      <div className="text-[12.5px]">
        {data.company.phone && <>Phone: {data.company.phone}</>}
        {data.company.email && <>&nbsp;&nbsp;&nbsp; E-mail: {data.company.email}</>}
      </div>
    </header>
  );
}

export function QuotationPaper({ data }: { data: QuotationPaperData }) {
  return (
    <article
      className="quotation-paper mx-auto max-w-[190mm] bg-white text-[14px] leading-snug text-black"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      <Letterhead data={data} />

      <div className="mt-4 flex justify-end">
        <div>
          <div>Ref. No.: {data.refNo ?? "DRAFT"}</div>
          <div>Date : {data.date}</div>
        </div>
      </div>

      <div className="mt-4">
        <div>To,</div>
        <div>{data.customer.name},</div>
        {data.customer.address && <div className="whitespace-pre-line">{data.customer.address}</div>}
        {data.customer.gstin && <div>GSTIN: {data.customer.gstin}</div>}
      </div>

      <p className="mt-6">Dear Sir,</p>

      <div className="mt-4 ml-[38%]">
        {data.attention &&
          data.attention
            .split(/\r?\n/)
            .filter((l) => l.trim())
            .map((line, i) =>
              i === 0 ? (
                <div key={i}>Kind Attn: {line.trim()}</div>
              ) : (
                <div key={i} className="pl-[5.3em]">
                  {line.trim()}
                </div>
              ),
            )}
        {data.subject && <div>Sub: Quotation for {data.subject}</div>}
      </div>

      <p className="mt-5 italic">Schedule of Charges</p>
      <table className="mt-2 w-full border-collapse text-[14px]" style={{ border: "1px solid #b4c0d8" }}>
        <thead>
          <tr style={{ background: NAVY, color: "#fff", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
            <th className="px-2 py-1 text-left font-bold">Item</th>
            <th className="w-[45%] px-2 py-1 text-left font-bold">Service Charge</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && (
            <tr>
              <td colSpan={2} className="px-2 py-3 text-center text-neutral-500">No priced items entered yet.</td>
            </tr>
          )}
          {data.items.map((it, i) => (
            <tr
              key={it.id}
              style={{
                background: i % 2 ? "#e9edf5" : "#fff",
                borderTop: "1px solid #b4c0d8",
                printColorAdjust: "exact",
                WebkitPrintColorAdjust: "exact",
              }}
            >
              <td className="px-2 py-2 align-middle" style={{ borderRight: "1px solid #b4c0d8" }}>
                {it.description}
                {it.notes && <div className="text-[12px]">{it.notes}</div>}
              </td>
              <td className="px-2 py-2 align-middle text-[12.5px]">{chargeText(it)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6">
        <div className="font-bold">Terms &amp; Conditions</div>
        {data.terms
          .split(/\r?\n|;\s*/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => (
            <div key={t}>• {t}</div>
          ))}
      </div>

      <div className="mt-6 break-inside-avoid">
        <div>Hope this is in order.</div>
        <div>Awaiting your esteemed orders.</div>
        <div className="mt-4">Thanking You,</div>
        {data.signoff?.signatureUrl ? (
          <img src={data.signoff.signatureUrl} alt="Signature" className="my-1 h-12 w-auto object-contain" />
        ) : (
          <div className="h-12" />
        )}
        <div>Yours faithfully,</div>
        <div>{data.signoff?.name ?? ""}</div>
        {data.signoff?.sealUrl && <img src={data.signoff.sealUrl} alt="Company seal" className="mt-4 h-24 w-24 object-contain" />}
      </div>
    </article>
  );
}
