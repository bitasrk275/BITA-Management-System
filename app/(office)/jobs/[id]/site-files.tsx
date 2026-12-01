import { Badge, Card } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { formatIST } from "../../enquiries/labels";

const KIND_LABEL: Record<string, string> = {
  site_photo: "Site photo",
  site_file: "Site file",
  defect_photo: "Defect photo",
  drawing: "Drawing",
  supporting_document: "Document",
  purchase_order: "PO file",
  final_report: "Finished report",
  other: "File",
};

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

export async function SiteFiles({ jobId }: { jobId: string }) {
  const { supabase } = await requireStaff();

  const { data: attachments } = await supabase
    .from("attachments")
    .select("id, kind, caption, storage_path, uploaded_at, people(full_name)")
    .eq("job_id", jobId)
    .order("uploaded_at", { ascending: false });

  const list = attachments ?? [];

  const withUrls = await Promise.all(
    list.map(async (att) => {
      const rawName = att.storage_path.split("/").pop() || att.storage_path;
      const cleanFileName = rawName.replace(/^\d+-/, "");
      const [openRes, downloadRes] = await Promise.all([
        supabase.storage
          .from("documents")
          .createSignedUrl(att.storage_path, 3600),
        supabase.storage
          .from("documents")
          .createSignedUrl(att.storage_path, 3600, { download: cleanFileName }),
      ]);
      const personRow = att.people as unknown as { full_name?: string } | null;
      return {
        ...att,
        fileName: cleanFileName,
        isImage: IMAGE_EXT.test(att.storage_path),
        uploaderName: personRow?.full_name ?? null,
        openUrl: openRes.data?.signedUrl ?? null,
        downloadUrl:
          downloadRes.data?.signedUrl ?? openRes.data?.signedUrl ?? null,
      };
    }),
  );

  const photos = withUrls.filter((f) => f.isImage && f.openUrl);
  const files = withUrls.filter((f) => !(f.isImage && f.openUrl));

  return (
    <div id="site-files" className="scroll-mt-24">
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-sign text-[20px] font-bold">
            Photos and files from site
          </h2>
          <Badge>{withUrls.length}</Badge>
        </div>
        {withUrls.length === 0 ? (
          <p className="text-[15px] text-ink-3">
            Nothing uploaded yet. Photos and files the technician sends from the
            phone app show here.
          </p>
        ) : (
          <div className="space-y-4">
            {photos.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((f) => (
                  <li key={f.id} className="min-w-0">
                    <a
                      href={f.openUrl!}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-md border border-line bg-side"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={f.openUrl!}
                        alt={
                          f.caption ||
                          `${KIND_LABEL[f.kind] ?? "Photo"} from site`
                        }
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover"
                      />
                    </a>
                    <p className="mt-1 truncate text-[13px] text-ink-3">
                      {[
                        f.caption || KIND_LABEL[f.kind] || "Photo",
                        f.uploaderName,
                        f.uploaded_at ? formatIST(f.uploaded_at) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {f.downloadUrl && (
                      <a
                        href={f.downloadUrl}
                        download={f.fileName}
                        className="text-[13px] font-medium text-ink underline"
                      >
                        Download
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {files.length > 0 && (
              <ul className="divide-y divide-line-2 text-[15px]">
                {files.map((f) => (
                  <li
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-medium text-ink">
                          {f.caption || f.fileName}
                        </span>
                        <Badge>{KIND_LABEL[f.kind] ?? f.kind}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-ink-3">
                        {[
                          f.caption ? f.fileName : null,
                          f.uploaderName ? `by ${f.uploaderName}` : null,
                          f.uploaded_at ? formatIST(f.uploaded_at) : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[14px] font-medium">
                      {f.openUrl ? (
                        <a
                          href={f.openUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-ink underline"
                        >
                          Open
                        </a>
                      ) : (
                        <span className="text-ink-3">{f.fileName}</span>
                      )}
                      {f.downloadUrl && (
                        <a
                          href={f.downloadUrl}
                          download={f.fileName}
                          className="text-ink underline"
                        >
                          Download
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
