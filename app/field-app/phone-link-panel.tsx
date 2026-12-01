import { optionalUser } from "@/lib/auth";
import { getPhoneCodeAction, unlinkPhoneAction } from "./actions";

type Search = { code?: string; expires?: string; tech?: string; error?: string; unlinked?: string };

function istTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

function istDate(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })
    : "never";
}

/** For the office: link a technician's phone from here (pick, get code), and see or unlink phones. */
export async function PhoneLinkPanel({ search }: { search: Search }) {
  const { supabase, person } = await optionalUser();
  if (!person?.roles.some((r) => r === "management" || r === "office")) return null;

  const [techRes, devRes] = await Promise.all([
    supabase
      .from("people")
      .select("id, full_name")
      .contains("roles", ["technician"])
      .eq("active", true)
      .is("deleted_at", null)
      .order("full_name"),
    supabase
      .from("technician_devices")
      .select("id, person_id, device_name, paired_at, last_seen_at")
      .is("revoked_at", null)
      .order("paired_at", { ascending: false }),
  ]);
  const techs = techRes.data ?? [];
  const names = new Map(techs.map((t) => [t.id, t.full_name]));
  const devices = devRes.data ?? [];
  const codeFor = search.tech ? names.get(search.tech) : undefined;

  return (
    <section className="mx-auto mt-6 max-w-2xl space-y-4 px-4">
      <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
        <h2 className="text-[18px] font-semibold text-ink">Link a technician&apos;s phone</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          Choose the technician and get a code. They type it into the BITA app on their phone. The code works once, for 15
          minutes.
        </p>

        {search.error && (
          <p role="alert" className="mt-3 rounded-md border border-bad/30 bg-bad/5 px-3 py-2 text-[14px] text-bad">
            {search.error}
          </p>
        )}

        {search.code && (
          <div className="mt-4 rounded-xl border-2 border-sign bg-sign/[0.04] p-4 text-center">
            <p className="text-[14px] text-ink-2">Code for {codeFor ?? "the technician"}</p>
            <p className="my-1 font-mono text-[40px] font-bold tracking-[0.25em] text-ink">{search.code}</p>
            {search.expires && <p className="text-[13px] text-ink-3">Valid until {istTime(search.expires)}</p>}
          </div>
        )}

        <form action={getPhoneCodeAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-[14px] font-medium text-ink">
            Technician
            <select
              name="person_id"
              required
              defaultValue=""
              className="mt-1.5 block min-h-11 w-full rounded-md border border-line bg-white px-3 text-[16px] text-ink"
            >
              <option value="" disabled>
                Choose a technician…
              </option>
              {techs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-md bg-sign px-5 text-[15px] font-semibold text-white hover:bg-sign-deep"
          >
            Get code
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">
        <h2 className="text-[18px] font-semibold text-ink">Linked phones</h2>
        {search.unlinked && <p className="mt-2 text-[14px] text-ok">Phone unlinked. It can no longer open BITA.</p>}
        {devices.length === 0 ? (
          <p className="mt-2 text-[14px] text-ink-3">No phones linked yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {devices.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{names.get(d.person_id) ?? "Former technician"}</p>
                  <p className="text-[13px] text-ink-3">
                    {d.device_name || "Android phone"} · linked {istDate(d.paired_at)} · last used {istDate(d.last_seen_at)}
                  </p>
                </div>
                <details className="text-right">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-line px-4 text-[14px] font-medium text-bad hover:bg-bad/5">
                    Unlink
                  </summary>
                  <form action={unlinkPhoneAction.bind(null, d.id)} className="mt-2">
                    <button
                      type="submit"
                      className="min-h-11 rounded-md bg-bad px-4 text-[14px] font-semibold text-white"
                    >
                      Yes, unlink this phone
                    </button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
