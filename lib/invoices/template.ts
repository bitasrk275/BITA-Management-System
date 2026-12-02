// Single source of truth for BITA Tax Invoice layout (PDF and Word .docx).
// When BITA's reference invoices arrive, update DEFAULT_BITA_INVOICE_PROFILE and this file only.
// Do NOT invent BITA's bank details or terms — keep clearly marked placeholders until confirmed.

import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import {
  BITA_STATE_CODE,
  BITA_STATE_NAME,
  DEFAULT_SAC_CODE,
  formatPlaceOfSupply,
  resolvePlaceOfSupplyCode,
  roundPaise,
} from "./gst";
import { amountInWordsINR } from "./words";

function dataUrlToBuffer(
  dataUrl?: string | null,
): { buffer: Buffer; mime: string; type: "png" | "jpg" } | null {
  if (!dataUrl || !dataUrl.startsWith("data:")) return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  if (mime !== "image/png" && mime !== "image/jpeg" && mime !== "image/jpg") {
    return null;
  }
  return {
    mime,
    type: mime === "image/png" ? "png" : "jpg",
    buffer: Buffer.from(match[2], "base64"),
  };
}

export interface BitaInvoiceProfile {
  name: string;
  subtitle: string;
  address: string;
  phone?: string;
  email?: string;
  pan?: string;
  gstin: string;
  stateCode: string;
  stateName: string;
  defaultSac: string;
  bankDetailsPlaceholder: string;
  termsPlaceholder: string;
  logoUrl?: string;
  sealUrl?: string;
}

export const DEFAULT_BITA_INVOICE_PROFILE: BitaInvoiceProfile = {
  name: "BANGALORE INSPECTION & TESTING AGENCY",
  subtitle: "Non-Destructive Testing & Inspection Engineers (Estd. 1987)",
  address: "Bengaluru, Karnataka, India",
  phone: "",
  email: "",
  pan: "",
  gstin: "",
  stateCode: BITA_STATE_CODE,
  stateName: BITA_STATE_NAME,
  defaultSac: DEFAULT_SAC_CODE,
  bankDetailsPlaceholder: "",
  termsPlaceholder: "This is a digitally signed original document. No physical signature is required.",
};

export interface InvoiceTemplateLine {
  position?: number;
  description: string;
  sac?: string | null;
  qty: number;
  unit?: string | null;
  rate: number;
  amount: number;
}

export interface InvoiceTemplateInput {
  kind?: "tax_invoice" | "proforma";
  status: string;
  invoiceNo?: string | null;
  invoiceDate?: string | null;
  dueDate?: string | null;
  jobNo?: string | null;
  reportNo?: string | null;
  quotationRef?: string | null;
  poNumber?: string | null;
  poDate?: string | null;
  customerName: string;
  customerAddress?: string | null;
  customerGstin?: string | null;
  placeOfSupply?: string | null;
  lines: InvoiceTemplateLine[];
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  roundOff: number;
  total: number;
  notes?: string | null;
  profile?: Partial<BitaInvoiceProfile>;
}

export interface InvoiceDocumentSpec {
  title: string;
  isDraft: boolean;
  seller: BitaInvoiceProfile;
  invoiceNoDisplay: string;
  invoiceDateDisplay: string;
  invoiceDateDotsDisplay: string;
  dueDateDisplay: string;
  jobNoDisplay: string;
  reportNoDisplay: string;
  quotationRefDisplay: string;
  poDisplay: string;
  /** Top-right P.O. No. box content: filled when PO exists, empty string when invoice is without PO */
  poBoxDisplay: string;
  customerName: string;
  customerAddress: string;
  customerGstin: string;
  placeOfSupplyCode: string;
  placeOfSupplyDisplay: string;
  isIntraState: boolean;
  defaultSac: string;
  lines: Array<{
    slNo: number;
    slNoPadded: string;
    description: string;
    sac: string;
    qty: string;
    unit: string;
    rate: string;
    rateSlashDisplay: string;
    amount: string;
    amountSlashDisplay: string;
  }>;
  taxableValueDisplay: string;
  cgstDisplay: string;
  cgstSlashDisplay: string;
  sgstDisplay: string;
  sgstSlashDisplay: string;
  igstDisplay: string;
  igstSlashDisplay: string;
  roundOffDisplay: string;
  totalDisplay: string;
  totalSlashDisplay: string;
  amountInWords: string;
  notes: string;
}

export function formatSlashRupees(value: number | string | null | undefined): string {
  const num = roundPaise(Number(value) || 0);
  if (num === 0) return "-";
  if (Number.isInteger(num)) {
    return `${num}/-`;
  }
  return `${num.toFixed(2)}/-`;
}

export function formatDateDots(isoDate?: string | null): string {
  if (!isoDate) return "—";
  const trimmed = isoDate.trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (m) {
    return `${m[3]}.${m[2]}.${m[1]}`;
  }
  return trimmed;
}

export function formatRupeeNumber(value: number | string | null | undefined): string {
  const num = roundPaise(Number(value) || 0);
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);
  return `${sign}Rs. ${abs.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function buildInvoiceDocumentSpec(input: InvoiceTemplateInput): InvoiceDocumentSpec {
  const seller: BitaInvoiceProfile = {
    ...DEFAULT_BITA_INVOICE_PROFILE,
    ...(input.profile ?? {}),
  };

  const isDraft = input.status === "draft" || (!input.invoiceNo && input.status !== "issued" && input.status !== "paid" && input.status !== "partly_paid");
  const title =
    input.kind === "proforma"
      ? isDraft
        ? "DRAFT PROFORMA INVOICE"
        : "PROFORMA INVOICE"
      : isDraft
        ? "DRAFT TAX INVOICE"
        : "TAX INVOICE";

  const placeCode = resolvePlaceOfSupplyCode({
    placeOfSupply: input.placeOfSupply,
    gstin: input.customerGstin,
    billingAddress: input.customerAddress,
  });
  const isIntraState = placeCode === BITA_STATE_CODE;

  const formattedLines = (input.lines.length > 0
    ? input.lines
    : [{ description: "NDT Inspection Services", sac: seller.defaultSac, qty: 1, unit: "Visit", rate: 0, amount: 0 }]
  ).map((line, index) => {
    const sac = (line.sac ?? seller.defaultSac ?? "").trim();
    const qtyNum = Number(line.qty) || 0;
    const qtyStr = Number.isInteger(qtyNum) ? String(qtyNum) : qtyNum.toFixed(3).replace(/\.?0+$/, "");
    const slNo = index + 1;
    return {
      slNo,
      slNoPadded: `${String(slNo).padStart(2, "0")}.`,
      description: line.description.trim() || `Item ${slNo}`,
      sac: sac || DEFAULT_SAC_CODE || "—",
      qty: qtyStr,
      unit: line.unit?.trim() || "Visit",
      rate: formatRupeeNumber(line.rate),
      rateSlashDisplay: formatSlashRupees(line.rate),
      amount: formatRupeeNumber(line.amount),
      amountSlashDisplay: formatSlashRupees(line.amount),
    };
  });

  const roundOffNum = roundPaise(input.roundOff);
  const roundOffPrefix = roundOffNum > 0 ? "+" : "";

  const cleanPoNo = input.poNumber?.trim() || "";
  const cleanPoDate = input.poDate?.trim() || "";
  const poBoxDisplay = cleanPoNo
    ? [cleanPoNo, cleanPoDate ? `dtd. ${formatDateDots(cleanPoDate)}` : null].filter(Boolean).join("\n")
    : "";

  return {
    title,
    isDraft,
    seller,
    invoiceNoDisplay: input.invoiceNo?.trim() || "DRAFT (Unissued)",
    invoiceDateDisplay: input.invoiceDate?.trim() || "—",
    invoiceDateDotsDisplay: formatDateDots(input.invoiceDate),
    dueDateDisplay: input.dueDate?.trim() || "—",
    jobNoDisplay: input.jobNo?.trim() || "—",
    reportNoDisplay: input.reportNo?.trim() || "—",
    quotationRefDisplay: input.quotationRef?.trim() || "—",
    poDisplay: [cleanPoNo, cleanPoDate ? `dt. ${cleanPoDate}` : null].filter(Boolean).join(" ") || "—",
    poBoxDisplay,
    customerName: input.customerName.trim() || "—",
    customerAddress: input.customerAddress?.trim() || "—",
    customerGstin: input.customerGstin?.trim() || "Unregistered / Not provided",
    placeOfSupplyCode: placeCode,
    placeOfSupplyDisplay: formatPlaceOfSupply(placeCode),
    isIntraState,
    defaultSac: seller.defaultSac || DEFAULT_SAC_CODE || "—",
    lines: formattedLines,
    taxableValueDisplay: formatRupeeNumber(input.taxableValue),
    cgstDisplay: formatRupeeNumber(input.cgst),
    cgstSlashDisplay: specAmountSlash(input.cgst, isIntraState),
    sgstDisplay: formatRupeeNumber(input.sgst),
    sgstSlashDisplay: specAmountSlash(input.sgst, isIntraState),
    igstDisplay: formatRupeeNumber(input.igst),
    igstSlashDisplay: specAmountSlash(input.igst, !isIntraState),
    roundOffDisplay: `${roundOffPrefix}${formatRupeeNumber(roundOffNum)}`,
    totalDisplay: formatRupeeNumber(input.total),
    totalSlashDisplay: formatSlashRupees(input.total),
    amountInWords: amountInWordsINR(input.total),
    notes: input.notes?.trim() || "",
  };
}

function specAmountSlash(val: number, active: boolean): string {
  if (!active) return "-";
  return formatSlashRupees(val);
}

function pdfEscape(text: string): string {
  return text
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Generates a clean, self-contained PDF 1.4 document for a BITA Tax Invoice.
 */
export function generateInvoicePdfBytes(input: InvoiceTemplateInput): Uint8Array {
  const spec = buildInvoiceDocumentSpec(input);
  const lines: string[] = [];

  lines.push("==========================================================================================");
  lines.push(`  ${spec.seller.name}`);
  lines.push(`  ${spec.seller.subtitle}`);
  lines.push(`  ${spec.seller.address}`);
  lines.push(`  Supplier GSTIN: ${spec.seller.gstin}   |   State: ${spec.seller.stateCode} - ${spec.seller.stateName}`);
  lines.push("==========================================================================================");
  lines.push(`  ${spec.title}`);
  if (spec.isDraft) {
    lines.push("  [DRAFT PREVIEW - INVOICE NUMBER ASSIGNED ON ISSUE]");
  }
  lines.push("------------------------------------------------------------------------------------------");
  lines.push(`  Invoice No.     : ${spec.invoiceNoDisplay.padEnd(28)} Invoice Date    : ${spec.invoiceDateDisplay}`);
  lines.push(`  Due Date        : ${spec.dueDateDisplay.padEnd(28)} Job ID          : ${spec.jobNoDisplay}`);
  lines.push(`  Report No.      : ${spec.reportNoDisplay.padEnd(28)} Quotation Ref   : ${spec.quotationRefDisplay}`);
  lines.push(`  Customer PO     : ${spec.poDisplay.padEnd(28)} Place of Supply : ${spec.placeOfSupplyDisplay}`);
  lines.push("------------------------------------------------------------------------------------------");
  lines.push("  BILL TO (CUSTOMER):");
  lines.push(`  Name            : ${spec.customerName}`);
  lines.push(`  Billing Address : ${spec.customerAddress}`);
  lines.push(`  Customer GSTIN  : ${spec.customerGstin}`);
  lines.push("------------------------------------------------------------------------------------------");
  lines.push("  Sl  Description                                      SAC       Qty   Unit        Rate          Amount");
  lines.push("------------------------------------------------------------------------------------------");

  for (const item of spec.lines) {
    const sl = String(item.slNo).padEnd(3);
    const desc = item.description.slice(0, 46).padEnd(47);
    const sac = item.sac.slice(0, 8).padEnd(9);
    const qty = item.qty.slice(0, 5).padStart(5);
    const unit = item.unit.slice(0, 8).padEnd(8);
    const rate = item.rate.padStart(12);
    const amt = item.amount.padStart(14);
    lines.push(`  ${sl} ${desc} ${sac} ${qty} ${unit} ${rate} ${amt}`);
    if (item.description.length > 46) {
      lines.push(`      ${item.description.slice(46, 110)}`);
    }
  }

  lines.push("------------------------------------------------------------------------------------------");
  lines.push(`  Taxable Value                                                      : ${spec.taxableValueDisplay.padStart(18)}`);
  if (spec.isIntraState) {
    lines.push(`  CGST @ 9% (Intra-state Karnataka)                                  : ${spec.cgstDisplay.padStart(18)}`);
    lines.push(`  SGST @ 9% (Intra-state Karnataka)                                  : ${spec.sgstDisplay.padStart(18)}`);
  } else {
    lines.push(`  IGST @ 18% (Inter-state Supply)                                    : ${spec.igstDisplay.padStart(18)}`);
  }
  lines.push(`  Round-off                                                          : ${spec.roundOffDisplay.padStart(18)}`);
  lines.push("------------------------------------------------------------------------------------------");
  lines.push(`  GRAND TOTAL (INR)                                                  : ${spec.totalDisplay.padStart(18)}`);
  lines.push(`  Amount in Words : ${spec.amountInWords}`);
  lines.push("------------------------------------------------------------------------------------------");
  if (spec.notes) {
    lines.push(`  Notes           : ${spec.notes}`);
  }
  lines.push(`  Bank Details    : ${spec.seller.bankDetailsPlaceholder}`);
  lines.push(`  Terms           : ${spec.seller.termsPlaceholder}`);
  lines.push("------------------------------------------------------------------------------------------");
  lines.push(`  For ${spec.seller.name}`);
  lines.push("  Authorised Signatory");
  lines.push("==========================================================================================");

  const streamLines: string[] = ["BT", "/F1 8.5 Tf", "28 808 Td", "12 TL"];
  for (const rawLine of lines.slice(0, 62)) {
    const clipped = rawLine.length > 104 ? `${rawLine.slice(0, 101)}...` : rawLine;
    streamLines.push(`(${pdfEscape(clipped)}) Tj T*`);
  }
  streamLines.push("ET");
  const contentStream = streamLines.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
    `5 0 obj\n<< /Length ${Buffer.byteLength(contentStream, "utf8")} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new Uint8Array(Buffer.from(pdf, "utf8"));
}

const BORDER_LINE = {
  style: BorderStyle.SINGLE,
  size: 6,
  color: "222222",
};

const CELL_BORDERS = {
  top: BORDER_LINE,
  bottom: BORDER_LINE,
  left: BORDER_LINE,
  right: BORDER_LINE,
};

type Align = (typeof AlignmentType)[keyof typeof AlignmentType];
type Run = { text: string; bold?: boolean; size?: number; mono?: boolean };

/** One boxed cell of BITA's invoice. Each entry of `lines` is a paragraph. */
function boxCell(
  lines: Array<Run | Run[] | Paragraph>,
  opts: {
    span?: number;
    rowSpan?: number;
    align?: Align;
    vAlign?: typeof VerticalAlign.TOP | typeof VerticalAlign.CENTER | typeof VerticalAlign.BOTTOM;
  } = {},
): TableCell {
  return new TableCell({
    columnSpan: opts.span,
    rowSpan: opts.rowSpan,
    verticalAlign: opts.vAlign ?? VerticalAlign.TOP,
    borders: CELL_BORDERS,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    children: lines.map((l) =>
      l instanceof Paragraph
        ? l
        : new Paragraph({
            alignment: opts.align ?? AlignmentType.LEFT,
            children: (Array.isArray(l) ? l : [l]).map(
              (r) =>
                new TextRun({
                  text: r.text,
                  bold: r.bold,
                  font: r.mono && r.bold ? "Courier New" : "Arial",
                  size: r.size ?? 19,
                }),
            ),
          }),
    ),
  });
}

function imageParagraph(dataUrl: string | undefined, size: number, align: Align): Paragraph | null {
  const img = dataUrlToBuffer(dataUrl);
  if (!img) return null;
  return new Paragraph({
    alignment: align,
    children: [new ImageRun({ data: img.buffer, transformation: { width: size, height: size }, type: img.type })],
  });
}

/**
 * Word (.docx) copy of BITA's boxed Tax Invoice: the same layout as the downloaded PDF
 * (components/invoice-paper.tsx) and BITA's own invoice 5387. Logo and seal are always
 * included (downloads only); the signatory box stays empty for Adobe digital signing.
 */
export async function generateInvoiceDocxBytes(input: InvoiceTemplateInput): Promise<Uint8Array> {
  const spec = buildInvoiceDocumentSpec(input);
  const isProforma = input.kind === "proforma";
  const s = spec.seller;

  // Six grid columns: S.No | Description | Qty | Unit | Rate | Amount  (total 10466 twips)
  const COLS = [800, 4366, 700, 1100, 1500, 2000];
  const C = AlignmentType.CENTER;
  const R = AlignmentType.RIGHT;

  const logo = imageParagraph(s.logoUrl, 80, C);
  const seal = imageParagraph(s.sealUrl, 62, R);
  const reportNos = spec.reportNoDisplay !== "—" ? spec.reportNoDisplay : "";

  const rows: TableRow[] = [];

  // Header: company | logo | Invoice No. / Date
  rows.push(
    new TableRow({
      children: [
        boxCell(
          [
            { text: s.name.toUpperCase(), bold: true, size: 22 },
            ...s.address.split(/\r?\n/).map((t) => ({ text: t, size: 18 })),
            ...(s.phone ? [{ text: `Phone : ${s.phone}`, size: 18 }] : []),
            ...(s.email ? [{ text: `Email Id : ${s.email}`, size: 18 }] : []),
          ],
          { span: 2, rowSpan: 2, align: C, vAlign: VerticalAlign.CENTER },
        ),
        boxCell(logo ? [logo] : [{ text: "BITA", bold: true, size: 32 }], {
          span: 2,
          rowSpan: 2,
          align: C,
          vAlign: VerticalAlign.CENTER,
        }),
        boxCell(
          [
            { text: isProforma ? "Proforma No." : "Invoice No.", size: 19 },
            { text: spec.invoiceNoDisplay, bold: true, mono: true, size: 21 },
          ],
          { span: 2, align: C },
        ),
      ],
    }),
    new TableRow({
      children: [
        boxCell(
          [
            { text: "Date", size: 19 },
            { text: spec.invoiceDateDotsDisplay, bold: true, mono: true, size: 20 },
          ],
          { span: 2, align: C },
        ),
      ],
    }),
  );

  // Customer | P.O. No.
  rows.push(
    new TableRow({
      children: [
        boxCell(
          [
            { text: spec.customerName, bold: true, size: 20 },
            ...spec.customerAddress.split(/\r?\n/).map((t) => ({ text: t, size: 19 })),
            [
              { text: "GSTIN: ", bold: true, size: 19 },
              { text: spec.customerGstin, bold: true, mono: true, size: 19 },
            ],
          ],
          { span: 4 },
        ),
        boxCell(
          [
            { text: "P.O. No.", size: 19 },
            ...spec.poBoxDisplay
              .split("\n")
              .filter(Boolean)
              .map((t) => ({ text: t, bold: true, mono: true, size: 19 })),
          ],
          { span: 2, align: C },
        ),
      ],
    }),
  );

  // Column headings
  rows.push(
    new TableRow({
      children: [
        boxCell([{ text: "S.No.", bold: true }], { align: C }),
        boxCell([{ text: "Description", bold: true }], { align: C }),
        boxCell([{ text: "Unit", bold: true }], { span: 2, align: C }),
        boxCell([{ text: "Rate in Rs.", bold: true }], { align: C }),
        boxCell([{ text: "Amount in Rs.", bold: true }], { align: C }),
      ],
    }),
  );

  // Items
  spec.lines.forEach((l, idx) => {
    rows.push(
      new TableRow({
        height: { value: 900, rule: HeightRule.ATLEAST },
        children: [
          boxCell([{ text: l.slNoPadded }], { align: C }),
          boxCell([
            ...l.description.split(/\r?\n/).map((t) => ({ text: t })),
            ...(idx === 0 && reportNos && !l.description.includes(reportNos)
              ? [{ text: `As per Inspection Report${reportNos.includes(",") ? "s" : ""} ${reportNos}`, size: 17 }]
              : []),
          ]),
          boxCell([{ text: l.qty }], { align: C, vAlign: VerticalAlign.CENTER }),
          boxCell([{ text: l.unit }], { align: C, vAlign: VerticalAlign.CENTER }),
          boxCell([{ text: l.rateSlashDisplay, mono: true }], { align: C, vAlign: VerticalAlign.CENTER }),
          boxCell([{ text: l.amountSlashDisplay, bold: true, mono: true }], { align: C, vAlign: VerticalAlign.CENTER }),
        ],
      }),
    );
  });

  // SGST / CGST / IGST
  const hasRoundOff = input.roundOff !== 0;
  rows.push(
    new TableRow({
      children: [
        boxCell([{ text: `${String(spec.lines.length + 1).padStart(2, "0")}.` }], { align: C }),
        boxCell(
          [{ text: "SGST" }, { text: "CGST" }, { text: "IGST" }, ...(hasRoundOff ? [{ text: "Round-off" }] : [])],
          { align: R },
        ),
        boxCell([{ text: "" }]),
        boxCell([{ text: "" }]),
        boxCell([{ text: "9%" }, { text: "9%" }, { text: "18%" }, ...(hasRoundOff ? [{ text: "—" }] : [])], { align: C }),
        boxCell(
          [
            { text: spec.sgstSlashDisplay, mono: true },
            { text: spec.cgstSlashDisplay, mono: true },
            { text: spec.igstSlashDisplay, mono: true },
            ...(hasRoundOff ? [{ text: spec.roundOffDisplay, mono: true }] : []),
          ],
          { align: C },
        ),
      ],
    }),
  );

  // A/C Details (+ seal) | Total
  rows.push(
    new TableRow({
      children: [
        boxCell([{ text: "A/C", size: 18 }, { text: "Details", size: 18 }]),
        boxCell(
          [
            ...s.bankDetailsPlaceholder
              .split(/\r?\n/)
              .filter(Boolean)
              .map((t) => ({ text: t, size: 18 })),
            ...(seal ? [seal] : []),
          ],
          { span: 3 },
        ),
        boxCell([{ text: "Total", bold: true, size: 21 }], { align: C, vAlign: VerticalAlign.BOTTOM }),
        boxCell([{ text: spec.totalSlashDisplay, bold: true, mono: true, size: 23 }], {
          align: C,
          vAlign: VerticalAlign.BOTTOM,
        }),
      ],
    }),
  );

  // PAN / GSTIN / SAC + Amount in words | signatory (left empty for digital signing)
  rows.push(
    new TableRow({
      height: { value: 800, rule: HeightRule.ATLEAST },
      children: [
        boxCell(
          [
            ...(s.pan ? [{ text: `PAN : ${s.pan}`, size: 18 }] : []),
            { text: `GSTIN : ${s.gstin}`, size: 18 },
            { text: `SAC No. : ${spec.defaultSac}`, size: 18 },
          ],
          { span: 3 },
        ),
        boxCell([{ text: `For ${s.name.toUpperCase()}`, bold: true, size: 19 }], { span: 3, rowSpan: 2, align: C }),
      ],
    }),
    new TableRow({
      height: { value: 800, rule: HeightRule.ATLEAST },
      children: [
        boxCell(
          [
            { text: `Amount in Words : ${spec.amountInWords}`, bold: true, size: 19 },
            ...(spec.notes ? [{ text: `Note: ${spec.notes}`, size: 17 }] : []),
          ],
          { span: 3 },
        ),
      ],
    }),
  );

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
        children: [
          new Table({
            width: { size: 10466, type: WidthType.DXA },
            columnWidths: COLS,
            layout: TableLayoutType.FIXED,
            rows,
          }),
          new Paragraph({
            alignment: C,
            spacing: { before: 80 },
            children: [new TextRun({ text: s.termsPlaceholder, font: "Arial", size: 17 })],
          }),
        ],
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf);
}
