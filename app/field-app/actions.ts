"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { text } from "@/lib/forms";
import { createPairingCode } from "@/lib/field/pairing";
import { getSupabaseAdmin } from "@/lib/field/service";
import { validUuid } from "@/lib/reports/review";

const PAGE = "/field-app";

function fail(message: string): never {
  redirect(`${PAGE}?error=${encodeURIComponent(message)}`);
}

async function requireOffice() {
  const ctx = await requireStaff();
  if (!ctx.person?.roles.some((r) => r === "management" || r === "office")) {
    fail("Only management or office staff can link technician phones.");
  }
  return { ...ctx, person: ctx.person! };
}

// Pick a technician, get a one-time 6-digit code (valid 15 minutes) to type into their phone.
export async function getPhoneCodeAction(fd: FormData) {
  const { supabase, person } = await requireOffice();
  const personId = text(fd, "person_id") ?? "";
  if (!validUuid(personId)) fail("Choose a technician first.");

  const { data: tech } = await supabase
    .from("people")
    .select("id, full_name, roles, active")
    .eq("id", personId)
    .maybeSingle();
  if (!tech || !tech.active || !tech.roles.includes("technician")) {
    fail("That person is not an active technician.");
  }

  let code = "";
  let expiresAt = "";
  try {
    const result = await createPairingCode(getSupabaseAdmin(), { personId, createdBy: person.id });
    code = result.code;
    expiresAt = result.expiresAt;
  } catch (err) {
    fail(err instanceof Error ? err.message : "Could not make a code. Try again.");
  }
  redirect(
    `${PAGE}?code=${encodeURIComponent(code)}&expires=${encodeURIComponent(expiresAt)}&tech=${encodeURIComponent(personId)}`,
  );
}

// A lost or replaced phone stops working at once.
export async function unlinkPhoneAction(deviceId: string) {
  const { supabase } = await requireOffice();
  if (!validUuid(deviceId)) fail("Invalid phone.");
  const { error } = await supabase
    .from("technician_devices")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", deviceId)
    .is("revoked_at", null);
  if (error) fail(error.message);
  revalidatePath(PAGE);
  revalidatePath("/employees");
  redirect(`${PAGE}?unlinked=1`);
}
