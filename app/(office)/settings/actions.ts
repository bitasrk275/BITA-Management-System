"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireStaff } from "@/lib/auth";
import type { Database, Enums, Json } from "@/lib/db/types";
import { friendlyError, text } from "@/lib/forms";
import {
  PERMISSION_ACTIONS,
  parseSettingsOptionInput,
} from "@/lib/modules/settings/schema";
import {
  buildSeedTemplates,
  getOrSeedReportTemplates,
  type TemplateFieldConfig,
  type TemplateFieldKind,
} from "@/lib/modules/settings/templates";
import {
  createSettingsOption,
  deleteSettingsOption,
  getSetting,
  listSettingsOptions,
  updateSettingsOption,
  upsertSetting,
} from "@/lib/modules/settings/service";
import {
  broadcastTelegramNotification,
  buildExecutiveSnapshot,
  formatExecutiveDigestMessage,
  generateTelegramLinkCode,
  getTelegramConfig,
  getTelegramLinksState,
  saveTelegramLinksState,
} from "@/lib/modules/telegram/service";

export async function addDropdownOption(fd: FormData) {
  const { supabase } = await requireStaff();
  const parsed = parseSettingsOptionInput({
    list_key: text(fd, "list_key") ?? "",
    value: text(fd, "value") ?? "",
    position: text(fd, "position") ?? "0",
    active: true,
  });

  if (!parsed.ok) {
    redirect("/settings?error=" + encodeURIComponent(parsed.error));
  }

  const { error } = await createSettingsOption(supabase, parsed.value);
  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }

  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function toggleDropdownOption(id: string, nextActive: boolean) {
  const { supabase } = await requireStaff();
  const { error } = await updateSettingsOption(supabase, id, { active: nextActive });
  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function removeDropdownOption(id: string) {
  const { supabase } = await requireStaff();
  const res = await deleteSettingsOption(supabase, id);
  if (!res.ok) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(res.error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

async function uploadBrandingFile(
  supabase: SupabaseClient<Database>,
  file: File,
  prefix: "logo" | "seal"
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  if (!["png", "jpg", "jpeg"].includes(ext)) {
    throw new Error(`Only PNG or JPEG images are supported for ${prefix}.`);
  }
  const cleanExt = ext === "jpg" ? "jpeg" : ext;
  const storagePath = `${prefix}-${Date.now()}.${cleanExt}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  let uploadErr: { message: string } | null = null;
  const res1 = await supabase.storage.from("branding").upload(storagePath, bytes, {
    contentType: file.type || `image/${cleanExt}`,
    upsert: true,
  });
  if (res1.error) {
    uploadErr = res1.error;
    const res2 = await supabase.storage
      .from("documents")
      .upload(`branding/${storagePath}`, bytes, {
        contentType: file.type || `image/${cleanExt}`,
        upsert: true,
      });
    if (res2.error) {
      throw new Error(
        `Failed to upload ${prefix}: ` + (uploadErr?.message || res2.error.message)
      );
    }
  }
  return storagePath;
}

export async function saveCompanyProfileAction(fd: FormData) {
  const { supabase, person } = await requireStaff();

  let logoPath: string | null = text(fd, "existing_logo_path") || null;
  if (fd.get("remove_logo") === "1") {
    logoPath = null;
  }
  const logoFile = fd.get("logo_file");
  if (logoFile instanceof File && logoFile.size > 0) {
    try {
      logoPath = await uploadBrandingFile(supabase, logoFile, "logo");
    } catch (err) {
      redirect(
        "/settings?error=" +
          encodeURIComponent(err instanceof Error ? err.message : "Logo upload failed")
      );
    }
  }

  let sealPath: string | null = text(fd, "existing_seal_path") || null;
  if (fd.get("remove_seal") === "1") {
    sealPath = null;
  }
  const sealFile = fd.get("seal_file");
  if (sealFile instanceof File && sealFile.size > 0) {
    try {
      sealPath = await uploadBrandingFile(supabase, sealFile, "seal");
    } catch (err) {
      redirect(
        "/settings?error=" +
          encodeURIComponent(err instanceof Error ? err.message : "Seal upload failed")
      );
    }
  }

  const defaultSignatoryId = text(fd, "default_signatory_id") || null;

  const payload = {
    name: text(fd, "name") ?? "BANGALORE INSPECTION & TESTING AGENCY",
    address: text(fd, "address") ?? "",
    phone: text(fd, "phone") ?? "",
    email: text(fd, "email") ?? "",
    pan: text(fd, "pan") ?? "",
    gstin: text(fd, "gstin") ?? "",
    default_sac: text(fd, "default_sac") ?? "998393",
    bank_name: text(fd, "bank_name") ?? "",
    bank_branch: text(fd, "bank_branch") ?? "",
    bank_account_no: text(fd, "bank_account_no") ?? "",
    bank_ifsc: text(fd, "bank_ifsc") ?? "",
    logo_path: logoPath,
    seal_path: sealPath,
    default_signatory_id: defaultSignatoryId,
  };

  const { error } = await upsertSetting(
    supabase,
    "company_profile",
    payload as unknown as Json,
    "BITA company header, tax identifiers, default SAC 998393, bank account details, and branding paths",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath("/invoices");
  revalidatePath("/review");
  redirect("/settings?saved=1");
}

export async function saveInvoiceNumberingAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const nextTax = Math.max(1, Number(text(fd, "next_tax_no") ?? "5388") || 5388);
  const payload = {
    tax_prefix: text(fd, "tax_prefix") ?? "",
    next_tax_no: nextTax,
    next_tax_invoice_no: nextTax,
    proforma_prefix: text(fd, "proforma_prefix") ?? "PI/",
    next_proforma_no: Math.max(1, Number(text(fd, "next_proforma_no") ?? "1") || 1),
    credit_note_prefix: text(fd, "credit_note_prefix") ?? "CN/",
    next_credit_note_no: Math.max(1, Number(text(fd, "next_credit_note_no") ?? "1") || 1),
    default_sac: text(fd, "default_sac") ?? "998393",
  };

  const { error } = await upsertSetting(
    supabase,
    "invoice_numbering",
    payload as unknown as Json,
    "Invoice, proforma, and credit note numbering counters and prefixes",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function saveReminderTimingsAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const payload = {
    before_due_days: Math.max(0, Number(text(fd, "before_due_days") ?? "2") || 0),
    on_due: fd.get("on_due") === "on" || fd.get("on_due") === "true",
    overdue_start_days: Math.max(1, Number(text(fd, "overdue_start_days") ?? "5") || 5),
    calibration_alert_days: Math.max(1, Number(text(fd, "calibration_alert_days") ?? "30") || 30),
  };

  const { error } = await upsertSetting(
    supabase,
    "reminder_timings",
    payload as unknown as Json,
    "Payment reminder schedule intervals and equipment calibration alert window",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function savePermissionsMatrixAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const validRoles: readonly Enums<"app_role">[] = [
    "management",
    "office",
    "reviewer",
    "technician",
  ];
  const matrix: Record<string, string[]> = {};

  for (const action of PERMISSION_ACTIONS) {
    const selected = fd
      .getAll(`perm_${action}`)
      .map((v) => String(v))
      .filter((r) => (validRoles as readonly string[]).includes(r));
    matrix[action] = selected.length > 0 ? selected : ["management"];
  }

  const { error } = await upsertSetting(
    supabase,
    "permissions",
    matrix as unknown as Json,
    "Role-based permission matrix for delete, salaries, report approval, and invoicing",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function addHolidayAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const date = (text(fd, "holiday_date") ?? "").trim();
  const name = (text(fd, "holiday_name") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !name) {
    redirect("/settings?error=" + encodeURIComponent("Holiday date and name are required."));
  }

  const { data } = await getSetting(supabase, "holidays");
  const existing = Array.isArray(data?.value)
    ? (data.value as Array<{ date?: string; name?: string }>)
    : [];
  const filtered = existing.filter((h) => h?.date !== date);
  filtered.push({ date, name });
  filtered.sort((a, b) => String(a.date ?? "").localeCompare(String(b.date ?? "")));

  const { error } = await upsertSetting(
    supabase,
    "holidays",
    filtered as unknown as Json,
    "Company holidays displayed on the scheduling calendar",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath("/calendar");
  redirect("/settings?saved=1");
}

export async function removeHolidayAction(date: string) {
  const { supabase, person } = await requireStaff();
  const { data } = await getSetting(supabase, "holidays");
  const existing = Array.isArray(data?.value)
    ? (data.value as Array<{ date?: string; name?: string }>)
    : [];
  const filtered = existing.filter((h) => h?.date !== date);

  const { error } = await upsertSetting(
    supabase,
    "holidays",
    filtered as unknown as Json,
    "Company holidays displayed on the scheduling calendar",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath("/calendar");
  redirect("/settings?saved=1");
}

export async function addTestMethodAction(fd: FormData) {
  const { supabase } = await requireStaff();
  const code = (text(fd, "code") ?? "").trim().toUpperCase();
  const label = (text(fd, "label") ?? "").trim();
  if (!code || !label) {
    redirect("/settings?error=" + encodeURIComponent("Test method code and label are required."));
  }

  const { data: existing } = await listSettingsOptions(supabase, { listKey: "test_methods" });
  const position = ((existing?.length ?? 0) + 1) * 10;

  const { error } = await createSettingsOption(supabase, {
    list_key: "test_methods",
    value: `${code} | ${label}`,
    position,
    active: true,
  });

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }

  revalidatePath("/settings");
  revalidatePath("/jobs");
  redirect("/settings?saved=1");
}

export async function toggleTestMethodAction(id: string, nextActive: boolean) {
  const { supabase } = await requireStaff();
  const { error } = await updateSettingsOption(supabase, id, { active: nextActive });
  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath("/jobs");
  redirect("/settings?saved=1");
}

export async function removeTestMethodAction(id: string) {
  const { supabase, person } = await requireStaff();
  const res = await deleteSettingsOption(supabase, id, person?.roles);
  if (!res.ok) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(res.error)));
  }
  revalidatePath("/settings");
  revalidatePath("/jobs");
  redirect("/settings?saved=1");
}

export async function addReportTemplateFieldAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const method = (text(fd, "method") ?? "UT").trim();
  const key = (text(fd, "field_key") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_");
  const label = (text(fd, "field_label") ?? "").trim();
  const kindRaw = (text(fd, "field_kind") ?? "typed").trim();
  const kind: TemplateFieldKind =
    kindRaw === "fixed" ? "fixed" : kindRaw === "dropdown" ? "dropdown" : "typed";
  const inputRaw = (text(fd, "field_input") ?? "text").trim();
  const validInputs = ["text", "date", "number", "textarea"];
  const input = validInputs.includes(inputRaw)
    ? (inputRaw as TemplateFieldConfig["input"])
    : "text";
  const required = fd.get("field_required") === "on" || fd.get("field_required") === "true";
  const rawOptions = text(fd, "field_options") ?? "";
  const options = rawOptions
    ? rawOptions
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  if (!key || !label) {
    redirect("/settings?error=" + encodeURIComponent("Field key and label are required."));
  }

  const current = await getOrSeedReportTemplates(supabase);
  const methodFields = current[method] ? [...current[method]] : [];
  const existingIdx = methodFields.findIndex((f) => f.key === key);
  const newField: TemplateFieldConfig = {
    key,
    label,
    kind,
    input,
    required,
    ...(options && options.length > 0 ? { options } : {}),
    ...(kind === "fixed" ? { fixed: true } : {}),
  };

  if (existingIdx >= 0) {
    methodFields[existingIdx] = newField;
  } else {
    methodFields.push(newField);
  }
  current[method] = methodFields;

  const { error } = await upsertSetting(
    supabase,
    "report_templates",
    current as unknown as Json,
    "Dynamic ordered report fields per NDT test method",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath(`/report-preview/${method}`);
  redirect(`/settings?saved=1&tab_method=${encodeURIComponent(method)}`);
}

export async function moveReportTemplateFieldAction(
  method: string,
  fieldKey: string,
  direction: "up" | "down",
) {
  const { supabase, person } = await requireStaff();
  const current = await getOrSeedReportTemplates(supabase);
  const methodFields = current[method] ? [...current[method]] : [];
  const idx = methodFields.findIndex((f) => f.key === fieldKey);

  if (idx !== -1) {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx >= 0 && targetIdx < methodFields.length) {
      const temp = methodFields[idx];
      methodFields[idx] = methodFields[targetIdx];
      methodFields[targetIdx] = temp;
      current[method] = methodFields;

      const { error } = await upsertSetting(
        supabase,
        "report_templates",
        current as unknown as Json,
        "Dynamic ordered report fields per NDT test method",
        person?.id ?? null,
      );

      if (error) {
        redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
      }
    }
  }

  revalidatePath("/settings");
  revalidatePath(`/report-preview/${method}`);
  redirect(`/settings?saved=1&tab_method=${encodeURIComponent(method)}`);
}

export async function removeReportTemplateFieldAction(method: string, fieldKey: string) {
  const { supabase, person } = await requireStaff();
  const current = await getOrSeedReportTemplates(supabase);
  const methodFields = current[method] ? [...current[method]] : [];
  current[method] = methodFields.filter((f) => f.key !== fieldKey);

  const { error } = await upsertSetting(
    supabase,
    "report_templates",
    current as unknown as Json,
    "Dynamic ordered report fields per NDT test method",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath(`/report-preview/${method}`);
  redirect(`/settings?saved=1&tab_method=${encodeURIComponent(method)}`);
}

export async function resetReportTemplateAction(method: string) {
  const { supabase, person } = await requireStaff();
  const seeds = buildSeedTemplates();
  const current = await getOrSeedReportTemplates(supabase);
  current[method] = seeds[method] ?? seeds["general_inspection"] ?? [];

  const { error } = await upsertSetting(
    supabase,
    "report_templates",
    current as unknown as Json,
    "Dynamic ordered report fields per NDT test method",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  revalidatePath(`/report-preview/${method}`);
  redirect(`/settings?saved=1&tab_method=${encodeURIComponent(method)}`);
}

export async function saveTelegramConfigAction(fd: FormData) {
  const { supabase, person } = await requireStaff();
  const payload = {
    bot_token: (text(fd, "bot_token") ?? "").trim(),
    bot_username: (text(fd, "bot_username") ?? "").trim().replace(/^@/, ""),
    enabled: fd.get("enabled") === "on" || fd.get("enabled") === "true",
    notify_on_report:
      fd.get("notify_on_report") === "on" || fd.get("notify_on_report") === "true",
    notify_on_invoice:
      fd.get("notify_on_invoice") === "on" || fd.get("notify_on_invoice") === "true",
    notify_on_payment:
      fd.get("notify_on_payment") === "on" || fd.get("notify_on_payment") === "true",
    notify_daily_digest:
      fd.get("notify_daily_digest") === "on" || fd.get("notify_daily_digest") === "true",
  };

  const { error } = await upsertSetting(
    supabase,
    "telegram_config",
    payload as unknown as Json,
    "Telegram Executive Bot configuration and notification preferences",
    person?.id ?? null,
  );

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(friendlyError(error)));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function createTelegramPairingCodeAction() {
  const { supabase, person } = await requireStaff();
  if (!person) redirect("/login");
  const res = await generateTelegramLinkCode(supabase, {
    id: person.id,
    name: person.full_name,
  });
  if (!res.ok) {
    redirect("/settings?error=" + encodeURIComponent(res.error));
  }
  revalidatePath("/settings");
  redirect(`/settings?tg_code=${encodeURIComponent(res.code)}`);
}

export async function unlinkTelegramChatAction(chatId: string) {
  const { supabase, person } = await requireStaff();
  const state = await getTelegramLinksState(supabase);
  const nextChats = state.chats.filter((c) => c.chat_id !== chatId);
  const res = await saveTelegramLinksState(
    supabase,
    { chats: nextChats, pending_codes: state.pending_codes },
    person?.id ?? null,
  );
  if (!res.ok) {
    redirect("/settings?error=" + encodeURIComponent(res.error ?? "Could not unlink chat."));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function sendTestTelegramDigestAction() {
  const { supabase } = await requireStaff();
  const snap = await buildExecutiveSnapshot(supabase);
  const msg = formatExecutiveDigestMessage(snap);
  const res = await broadcastTelegramNotification(supabase, "test", msg);
  if (res.errors.length > 0 && res.sent === 0) {
    redirect("/settings?error=" + encodeURIComponent(res.errors[0]));
  }
  revalidatePath("/settings");
  redirect("/settings?saved=1");
}

export async function registerTelegramWebhookAction() {
  const { supabase, person } = await requireStaff();
  const config = await getTelegramConfig(supabase);
  if (!config.bot_token) {
    redirect(
      "/settings?error=" +
        encodeURIComponent(
          "No Telegram Bot Token found. Add TELEGRAM_BOT_TOKEN to the server settings or paste it in Settings.",
        ),
    );
  }

  const webhookUrl = `${(process.env.APP_URL || "https://bitandt.tech").replace(/\/+$/, "")}/api/telegram/webhook`;
  const secretToken = (process.env.TELEGRAM_WEBHOOK_SECRET ?? "")
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 256);
  const body: Record<string, string> = { url: webhookUrl };
  if (secretToken) body.secret_token = secretToken;

  try {
    const [whRes, meRes] = await Promise.all([
      fetch(`https://api.telegram.org/bot${config.bot_token}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      fetch(`https://api.telegram.org/bot${config.bot_token}/getMe`),
    ]);
    const whData = (await whRes.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
    };
    const meData = (await meRes.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: { username?: string };
    };
    if (!whData.ok) {
      redirect(
        "/settings?error=" +
          encodeURIComponent(whData.description ?? "Telegram setWebhook call failed."),
      );
    }

    const detectedUsername = meData.result?.username ?? config.bot_username;
    await upsertSetting(
      supabase,
      "telegram_config",
      {
        ...config,
        bot_username: detectedUsername,
        enabled: true,
      } as unknown as Json,
      "Telegram Executive Bot configuration and notification preferences",
      person?.id ?? null,
    );
  } catch (err) {
    redirect(
      "/settings?error=" +
        encodeURIComponent(
          err instanceof Error ? err.message : "Could not reach api.telegram.org.",
        ),
    );
  }

  revalidatePath("/settings");
  redirect("/settings?saved=1&tg_webhook=1");
}
