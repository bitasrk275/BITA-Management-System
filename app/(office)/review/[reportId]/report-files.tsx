"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote, Input } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { addReportFiles } from "../actions";

const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.heic,.heif,image/*,application/pdf";
const MAX_MB = 25;

function safeName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").slice(-120) || "file";
}

/** Upload box for one kind of report file. Files go straight to storage, then are recorded on the report. */
export function ReportFileUpload({
  reportId,
  jobId,
  purpose,
  label,
  multiple,
}: {
  reportId: string;
  jobId: string;
  purpose: "final" | "supporting";
  label: string;
  multiple: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function upload(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const tooBig = files.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (tooBig) {
      setError(`${tooBig.name} is larger than ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    setError(null);
    setDone(null);
    const supabase = createClient();
    const uploaded: { path: string; name: string; contentType: string }[] = [];
    for (const f of files) {
      const path = `jobs/${jobId}/${Date.now()}-${safeName(f.name)}`;
      const { error: upErr } = await supabase.storage
        .from("documents")
        .upload(path, f, { contentType: f.type || "application/octet-stream", upsert: false });
      if (upErr) {
        setError(`${f.name}: ${upErr.message}`);
        setBusy(false);
        return;
      }
      uploaded.push({ path, name: f.name, contentType: f.type });
    }
    const res = await addReportFiles(reportId, purpose, uploaded);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(uploaded.length === 1 ? `${uploaded[0]!.name} added.` : `${uploaded.length} files added.`);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <label className="block text-[14px] font-semibold text-ink">{label}</label>
      <Input
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        disabled={busy}
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />
      <p className="text-[13px] text-ink-3">PDF, Word, Excel or photo, up to {MAX_MB} MB each.</p>
      {busy && <p className="text-[14px] text-ink-2">Uploading…</p>}
      {done && <p className="text-[14px] text-ok">{done}</p>}
      <ErrorNote message={error ?? undefined} />
    </div>
  );
}
