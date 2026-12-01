import type { buildInvoiceDocumentSpec } from "@/lib/invoices";

type InvoiceSpec = ReturnType<typeof buildInvoiceDocumentSpec>;

/** BITA's boxed invoice sheet (matching reference invoice 5387). Used on screen and for the PDF. */
export function InvoicePaper({
  spec,
  roundOff,
  isProforma,
  reportNos,
  reportCount,
}: {
  spec: InvoiceSpec;
  roundOff: number;
  isProforma: boolean;
  reportNos: string | null;
  reportCount: number;
}) {
  return (
    <>
    <div className="min-w-[680px] border border-neutral-800 bg-white text-[13px] text-neutral-900">
      {/* Row 1: Agency Header + B [ITA] Logo + Invoice No. / Date Box */}
      <div className="grid grid-cols-[1fr_140px_180px] border-b border-neutral-800">
        <div className="border-r border-neutral-800 p-3 text-center leading-snug">
          <div className="text-[15px] font-bold tracking-tight uppercase">
            {spec.seller.name}
          </div>
          <div className="mt-0.5 whitespace-pre-line text-[12.5px]">
            {spec.seller.address}
          </div>
          {spec.seller.phone && (
            <div className="text-[12.5px]">{spec.seller.phone}</div>
          )}
          {spec.seller.email && (
            <div className="text-[12.5px]">Email Id : {spec.seller.email}</div>
          )}
        </div>

        {/* Middle B [ITA] Emblem or Uploaded Logo Box */}
        <div className="flex items-center justify-center border-r border-neutral-800 p-2">
          {spec.seller.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={spec.seller.logoUrl}
              alt="Company Logo"
              className="max-h-20 max-w-[120px] object-contain"
            />
          ) : (
            <div className="relative flex h-20 w-20 items-center justify-center rounded border-2 border-neutral-900 font-serif text-4xl font-black tracking-tighter text-neutral-900">
              <span>B</span>
              <span className="ml-0.5 rounded bg-neutral-900 px-1 py-0.5 text-[11px] font-bold tracking-normal text-white">
                ITA
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Invoice No. & Date Stacked Boxes */}
        <div className="flex flex-col">
          <div className="flex-1 border-b border-neutral-800 p-2 text-center">
            <div className="text-[13px] font-medium">
              {isProforma ? "Proforma No." : "Invoice No."}
            </div>
            <div className="mt-0.5 font-mono text-[15px] font-bold">
              {spec.invoiceNoDisplay}
            </div>
          </div>
          <div className="p-2 text-center">
            <div className="text-[13px] font-medium">Date</div>
            <div className="mt-0.5 font-mono text-[14px] font-semibold">
              {spec.invoiceDateDotsDisplay}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Customer Address & GSTIN (Left) + Top-Right P.O. No. Box (Right) */}
      <div className="grid grid-cols-[1fr_180px] border-b border-neutral-800">
        <div className="border-r border-neutral-800 p-3 leading-relaxed">
          <div className="text-[14px] font-semibold">{spec.customerName}</div>
          <div className="whitespace-pre-line text-[13px]">{spec.customerAddress}</div>
          <div className="mt-2 font-semibold text-[13px]">
            GSTIN: <span className="font-mono">{spec.customerGstin}</span>
          </div>
        </div>

        {/* Top-Right P.O. No. Box — blank if without PO, filled if PO is present */}
        <div className="p-2.5 text-center">
          <div className="text-[13px] font-medium">P.O. No.</div>
          {spec.poBoxDisplay ? (
            <div className="mt-2 whitespace-pre-line font-mono text-[13px] font-semibold text-neutral-900">
              {spec.poBoxDisplay}
            </div>
          ) : (
            <div className="mt-6 text-[11px] text-neutral-400 select-none">&nbsp;</div>
          )}
        </div>
      </div>

      {/* Row 3: Line Items + Tax Rows + A/C Details & Total */}
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-neutral-800 text-center font-medium">
            <th className="w-16 border-r border-neutral-800 px-2 py-1.5">S.No.</th>
            <th className="border-r border-neutral-800 px-3 py-1.5 text-center">Description</th>
            <th colSpan={2} className="w-28 border-r border-neutral-800 px-2 py-1.5 text-center">
              Unit
            </th>
            <th className="w-28 border-r border-neutral-800 px-2 py-1.5 text-center">
              Rate in Rs.
            </th>
            <th className="w-36 px-2 py-1.5 text-center">Amount in Rs.</th>
          </tr>
        </thead>
        <tbody>
          {spec.lines.map((l, idx) => (
            <tr key={l.slNo} className="border-b border-neutral-800 align-top">
              <td className="border-r border-neutral-800 px-2 py-2.5 text-center font-medium">
                {l.slNoPadded}
              </td>
              <td className="border-r border-neutral-800 px-3 py-2.5 whitespace-pre-line leading-relaxed">
                <div>{l.description}</div>
                {idx === 0 && reportNos && !l.description.includes(reportNos) && (
                  <div className="mt-1 text-[12px] text-neutral-800">
                    As per Inspection Report{reportCount > 1 ? "s" : ""} {reportNos}
                  </div>
                )}
              </td>
              <td className="w-12 border-r border-neutral-800 px-2 py-2.5 text-center align-middle">
                {l.qty}
              </td>
              <td className="w-16 border-r border-neutral-800 px-2 py-2.5 text-center align-middle">
                {l.unit}
              </td>
              <td className="border-r border-neutral-800 px-2 py-2.5 text-center align-middle font-mono">
                {l.rateSlashDisplay}
              </td>
              <td className="px-2 py-2.5 text-center align-middle font-mono font-semibold">
                {l.amountSlashDisplay}
              </td>
            </tr>
          ))}

          {/* Tax Row (SGST / CGST / IGST) */}
          <tr className="border-b border-neutral-800">
            <td className="border-r border-neutral-800 px-2 py-2 text-center align-top font-medium">
              {String(spec.lines.length + 1).padStart(2, "0")}.
            </td>
            <td className="border-r border-neutral-800 px-4 py-2 text-right font-medium leading-relaxed">
              <div>SGST</div>
              <div>CGST</div>
              <div>IGST</div>
              {roundOff !== 0 && <div>Round-off</div>}
            </td>
            <td className="border-r border-neutral-800 px-2 py-2" />
            <td className="border-r border-neutral-800 px-2 py-2" />
            <td className="border-r border-neutral-800 px-2 py-2 text-center font-mono leading-relaxed">
              <div>9%</div>
              <div>9%</div>
              <div>18%</div>
              {roundOff !== 0 && <div>—</div>}
            </td>
            <td className="px-2 py-2 text-center font-mono leading-relaxed">
              <div>{spec.sgstSlashDisplay}</div>
              <div>{spec.cgstSlashDisplay}</div>
              <div>{spec.igstSlashDisplay}</div>
              {roundOff !== 0 && <div>{spec.roundOffDisplay}</div>}
            </td>
          </tr>

          {/* A/C Details + Total Row */}
          <tr className="border-b border-neutral-800">
            <td className="border-r border-neutral-800 px-2 py-2.5 text-left align-top text-[12px] font-medium">
              A/C
              <br />
              Details
            </td>
            <td colSpan={3} className="border-r border-neutral-800 px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="whitespace-pre-line text-[12.5px] leading-snug">
                  {spec.seller.bankDetailsPlaceholder}
                </div>
                <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-emerald-700/70 text-[10px] font-bold text-emerald-800">
                  BITA
                </div>
              </div>
            </td>
            <td className="border-r border-neutral-800 px-2 py-2.5 text-center align-bottom text-[14px] font-semibold">
              Total
            </td>
            <td className="px-2 py-2.5 text-center align-bottom font-mono text-[15px] font-bold">
              {spec.totalSlashDisplay}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Row 4: Footer (PAN/GSTIN/SAC + Amount in Words on Left, Signatory on Right) */}
      <div className="grid grid-cols-2">
        <div className="border-r border-neutral-800 flex flex-col">
          <div className="border-b border-neutral-800 p-2.5 text-[12.5px] leading-snug space-y-0.5">
            {spec.seller.pan && <div>PAN : {spec.seller.pan}</div>}
            <div>GSTIN : {spec.seller.gstin}</div>
            <div>SAC No. : {spec.defaultSac}</div>
          </div>
          <div className="p-2.5 text-[13px] leading-snug flex-1">
            <div className="font-medium">Amount in Words : {spec.amountInWords}</div>
            {spec.notes && (
              <div className="mt-1.5 text-[12px] text-neutral-700">Note: {spec.notes}</div>
            )}
          </div>
        </div>

        <div className="p-3 flex flex-col justify-between text-center">
          <div className="text-[13.5px] font-semibold">
            For {spec.seller.name}
          </div>
          {!spec.isDraft && spec.seller.sealUrl ? (
            <div className="my-1 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={spec.seller.sealUrl}
                alt="Approved company seal"
                className="h-16 w-16 object-contain"
              />
            </div>
          ) : (
            <div className="my-4 text-[11.5px] text-neutral-600 italic">
              Authorised Signatory
            </div>
          )}
          {!spec.isDraft && spec.seller.sealUrl && (
            <div className="text-[11.5px] font-semibold text-neutral-700">
              Authorised Signatory
            </div>
          )}
        </div>
      </div>
    </div>
    <div className="mt-1.5 text-center text-[12px] text-ink-2">
      This is a digitally signed original document. No physical signature is required..
    </div>
    </>
  );
}
