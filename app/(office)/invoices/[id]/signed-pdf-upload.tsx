"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { saveSignedInvoicePdf } from "../actions";

const MAX_MB = 20;

function safeName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").slice(-100) || "signed-invoice";
}

/** Upload the invoice after it was digitally signed (PDF from Adobe, or any other file). */
export function SignedPdfUpload({ invoiceId, replacing }: { invoiceId: string; replacing: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`The file is larger than ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    setError(null);
    setDone(false);
    const path = `invoices/${invoiceId}/${Date.now()}-${safeName(file.name)}`;
    const { error: upErr } = await createClient()
      .storage.from("documents")
      .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (upErr) {
      setBusy(false);
      setError(upErr.message);
      return;
    }
    const res = await saveSignedInvoicePdf(invoiceId, path);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <label htmlFor={`signed-pdf-${invoiceId}`} className="block text-[14px] font-semibold text-ink">
        {replacing ? "Replace the signed invoice" : "Upload the signed invoice"}
      </label>
      <Input
        id={`signed-pdf-${invoiceId}`}
        type="file"
        disabled={busy}
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {busy && <p className="text-[14px] text-ink-2">Uploading…</p>}
      <p className="text-[13px] text-ink-3">PDF, Word, Excel or photo, up to {MAX_MB} MB.</p>
      {done && <p className="text-[14px] text-ok">Signed invoice saved.</p>}
      <ErrorNote message={error ?? undefined} />
    </div>
  );
}
