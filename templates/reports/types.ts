import type { ReportReadings } from "../../lib/reports/fields";

export type ReportLetterhead = {
  name: string;
  addressLines: readonly string[];
  contactLines?: readonly string[];
  logoUrl?: string;
};

export type ReportApproval = { approved: false } | {
  approved: true;
  approvedAt: string;
  signatoryName: string;
  signatoryQualification?: string;
  /** Small line under the name, e.g. "(ASNT- UT Level II – BITSA/UT/0677/16 valid upto 27.07.2031)". */
  signatoryCertificate?: string;
  signatureUrl?: string;
  sealUrl?: string;
};

export type ReportDocument = {
  reportNumber: string;
  reportDate: string;
  letterhead: ReportLetterhead;
  readings: ReportReadings;
  approval: ReportApproval;
  footerNotes?: readonly string[];
  attachments?: ReadonlyArray<{
    kind: string;
    caption?: string | null;
    storagePath: string;
  }>;
};
