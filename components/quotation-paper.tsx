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
  /** "Ref: ..." line under the subject. */
  reference?: string | null;
  items: { id: string; description: string; notes: string | null; rate: number | null; basis: string | null; minimum_charge: number | null; section?: string | null }[];
  terms: string;
  /** Present only once management has approved the quotation. */
  signoff: { name: string; signatureUrl?: string; sealUrl?: string } | null;
};

const rs = (n: number) => `Rs. ${Number.isInteger(n) ? n : n.toFixed(2)}/-`;

/** "Rs. 2000/- per shaft OR Rs. 8500/- basic service charge, whichever is higher" */
export function chargeText(it: QuotationPaperData["items"][number]): string {
  // Older items may have been saved as "per per visit".
  const basis = it.basis?.trim().replace(/^per\s+per\s+/i, "per ");
  const main = it.rate !== null ? [rs(it.rate), basis].filter(Boolean).join(" ") : basis ?? "";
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

type Item = QuotationPaperData["items"][number];

const isCommon = (section: string) => /common/i.test(section);

/** Keeps BITA's order: sections in the order they first appear, "Common Charges" last. */
export function groupBySection(items: Item[]): { section: string | null; items: Item[] }[] {
  const groups: { section: string | null; items: Item[] }[] = [];
  for (const it of items) {
    const section = it.section?.trim() || null;
    const g = groups.find((x) => x.section === section);
    if (g) g.items.push(it);
    else groups.push({ section, items: [it] });
  }
  return [...groups.filter((g) => !(g.section && isCommon(g.section))), ...groups.filter((g) => g.section && isCommon(g.section))];
}

const exact = { printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" } as const;

function ChargesTable({ heading, common, items }: { heading: string | null; common: boolean; items: Item[] }) {
  return (
    <div className="mt-4 break-inside-avoid">
      {heading && <div className="font-bold">{heading}</div>}
      <table className="mt-1 w-full border-collapse text-[14px]" style={{ border: "1px solid #b4c0d8" }}>
        <thead>
          <tr style={{ background: NAVY, color: "#fff", ...exact }}>
            <th className="px-2 py-1 text-left font-bold">{common ? "Description" : "Item"}</th>
            <th className="w-[45%] px-2 py-1 text-left font-bold">{common ? "Charges" : "Service Charge"}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it.id} style={{ background: i % 2 ? "#e9edf5" : "#fff", borderTop: "1px solid #b4c0d8", ...exact }}>
              <td className="px-2 py-2 align-middle" style={{ borderRight: "1px solid #b4c0d8" }}>
                {it.description}
                {it.notes && <div className="text-[12px]">{it.notes}</div>}
              </td>
              <td className="px-2 py-2 align-middle text-[12.5px]">{chargeText(it)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
        {data.reference && <div>Ref: {data.reference}</div>}
      </div>

      <p className="mt-5 italic">{data.subject ? `${data.subject} – Schedule of Charges` : "Schedule of Charges"}</p>
      {data.items.length === 0 && <p className="mt-2 text-neutral-500">No priced items entered yet.</p>}
      {groupBySection(data.items).map((group, gi, groups) => (
        <ChargesTable
          key={gi}
          // Lettered like BITA's quotation (A., B., ...); "Common Charges" keeps its plain heading.
          heading={
            group.section === null
              ? null
              : isCommon(group.section)
                ? group.section
                : `${String.fromCharCode(65 + groups.slice(0, gi).filter((g) => g.section !== null && !isCommon(g.section)).length)}.  ${group.section}`
          }
          common={group.section !== null && isCommon(group.section)}
          items={group.items}
        />
      ))}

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
