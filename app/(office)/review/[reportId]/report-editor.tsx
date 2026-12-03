"use client";

import { useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  SecondaryButton,
  SectionTitle,
  Select,
  Status,
  Textarea,
} from "@/components/ui";
import {
  DEFAULT_REPORT_DROPDOWN_OPTIONS,
  fieldsForMethod,
  REPEATING_GROUPS,
  type FieldDefinition,
  type ItemReadings,
  type ReportMethod,
  type ReportReadings,
  type TechnicianReadings,
} from "@/lib/reports/fields";
import type { ReportLookups } from "@/lib/modules/reports/prefill";

type ExtendedFieldDefinition = FieldDefinition & {
  options?: readonly string[];
  readOnly?: boolean;
  fixed?: boolean;
};

function ScalarFieldControl({
  definition,
  initialValue,
  disabled,
  optionsOverride,
  onPick,
}: {
  definition: ExtendedFieldDefinition;
  initialValue: string;
  disabled: boolean;
  optionsOverride?: readonly string[];
  onPick?: (key: string, value: string) => void;
}) {
  const options = optionsOverride && optionsOverride.length > 0 ? optionsOverride : definition.options;
  const isFixed = Boolean(definition.readOnly || definition.fixed);
  const initialInOptions =
    options && initialValue !== "" ? options.includes(initialValue) : true;

  const [selectedOption, setSelectedOption] = useState<string>(() => {
    if (!options || options.length === 0) return initialValue;
    if (!initialValue) return "";
    return initialInOptions ? initialValue : "__OTHER__";
  });
  const [otherValue, setOtherValue] = useState<string>(() =>
    options && initialValue && !initialInOptions ? initialValue : ""
  );

  const labelText = `${definition.label}${definition.required ? " *" : ""}`;

  if (options && options.length > 0) {
    return (
      <Field label={labelText} hint={isFixed ? "Fixed constant value" : "Choose a value or Others"}>
        <div className="space-y-2">
          <Select
            name={`reading_${definition.key}`}
            value={selectedOption}
            onChange={(e) => {
              setSelectedOption(e.target.value);
              if (e.target.value !== "__OTHER__") onPick?.(definition.key, e.target.value);
            }}
            disabled={disabled || isFixed}
          >
            <option value="">Select {definition.label.toLowerCase()}…</option>
            {options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
            <option value="__OTHER__">Others (type custom value)</option>
          </Select>
          {selectedOption === "__OTHER__" && (
            <Input
              name={`reading_${definition.key}__other`}
              value={otherValue}
              onChange={(e) => setOtherValue(e.target.value)}
              placeholder={`Enter custom ${definition.label.toLowerCase()}…`}
              disabled={disabled || isFixed}
            />
          )}
        </div>
      </Field>
    );
  }

  if (definition.input === "textarea") {
    return (
      <Field label={labelText} hint={isFixed ? "Fixed constant value" : undefined}>
        <Textarea
          name={`reading_${definition.key}`}
          defaultValue={initialValue}
          readOnly={isFixed}
          disabled={disabled}
        />
      </Field>
    );
  }

  return (
    <Field label={labelText} hint={isFixed ? "Fixed constant value" : undefined}>
      <Input
        name={`reading_${definition.key}`}
        type={definition.input === "number" ? "number" : definition.input === "date" ? "date" : "text"}
        step={definition.input === "number" ? "any" : undefined}
        defaultValue={initialValue}
        readOnly={isFixed}
        disabled={disabled}
      />
    </Field>
  );
}

export function ReportEditor({
  method,
  reportDate,
  readings,
  isApproved,
  defaultOpen = false,
  action,
  fields,
  lookups,
}: {
  method: ReportMethod;
  reportDate: string;
  readings: ReportReadings;
  isApproved: boolean;
  defaultOpen?: boolean;
  action: (fd: FormData) => Promise<void>;
  fields?: readonly FieldDefinition[];
  lookups?: ReportLookups;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const formRef = useRef<HTMLFormElement>(null);
  const equipmentOptions = (lookups?.equipment ?? []).map((e) => e.label);

  // Autofill inside the form: set a field's value by its input name.
  function setValue(name: string, value: string) {
    const el = formRef.current?.elements.namedItem(name);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) el.value = value;
  }
  // Picking equipment fills its serial number and calibration from the equipment register.
  function handlePick(key: string, value: string) {
    if (key !== "equipment") return;
    const eq = lookups?.equipment.find((e) => e.label === value);
    if (!eq) return;
    setValue("reading_equipment_serial", eq.serial);
    setValue("reading_equipment_calibration", eq.calibration);
  }
  // Typing or choosing a technician's name fills their qualification and certificate.
  function handleTechnicianName(idx: number, name: string) {
    setTechNames((prev) => ({ ...prev, [idx]: name }));
    const t = lookups?.technicians.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
    if (!t) return;
    setValue(`technicians.${idx}.qualification`, t.qualification);
    setValue(`technicians.${idx}.certificate_no`, t.certificate_no);
    setValue(`technicians.${idx}.issued_on`, t.issued_on);
    setValue(`technicians.${idx}.valid_until`, t.valid_until);
  }
  const scalarDefinitions = (fields ?? fieldsForMethod(method)) as readonly ExtendedFieldDefinition[];
  const techGroup = REPEATING_GROUPS[0];
  const itemGroup = REPEATING_GROUPS[1];

  // Name typed in each technician row, so its certificates for this method can be offered.
  const [techNames, setTechNames] = useState<Record<number, string>>({});
  function pickCertificate(idx: number, certNo: string) {
    const name = techNames[idx] ?? String(techRows[idx]?.name ?? "");
    const t = lookups?.technicians.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
    const c = t?.certificates?.find((x) => x.certificate_no === certNo);
    if (!c) return;
    setValue(`technicians.${idx}.qualification`, c.qualification);
    setValue(`technicians.${idx}.certificate_no`, c.certificate_no);
    setValue(`technicians.${idx}.issued_on`, c.issued_on);
    setValue(`technicians.${idx}.valid_until`, c.valid_until);
  }

  const [techRows, setTechRows] = useState<TechnicianReadings[]>(() => {
    const existing = readings.technicians;
    return existing && existing.length > 0 ? [...existing] : [{}];
  });

  const [itemRows, setItemRows] = useState<ItemReadings[]>(() => {
    const existing = readings.items;
    return existing && existing.length > 0 ? [...existing] : [{}];
  });

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <SectionTitle>Edit report readings, observations &amp; items</SectionTitle>
          <p className="text-[14px] text-ink-2">
            Every saved change updates <span className="font-mono text-[13px]">reports.content</span> and is recorded in the
            correction history log automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isApproved && <Badge>Frozen (approved)</Badge>}
          <SecondaryButton type="button" onClick={() => setOpen((v) => !v)}>
            {open ? "Hide editor" : "Edit report"}
          </SecondaryButton>
        </div>
      </div>

      {isApproved && (
        <Status tone="wait">
          This report is approved and frozen in the database. To edit readings or observations, use{" "}
          <strong>Return to technician</strong> above first.
        </Status>
      )}

      {open && (
        <form ref={formRef} action={action} className="space-y-6 border-t border-line pt-4">
          <datalist id="report-result-options">
            {["Accepted", "Rejected", "Accepted with remarks"].map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
          {lookups && lookups.technicians.length > 0 && (
            <datalist id="report-technician-names">
              {lookups.technicians.map((t) => (
                <option key={t.name} value={t.name} />
              ))}
            </datalist>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Report date *">
              <Input
                name="report_date"
                type="date"
                required
                defaultValue={reportDate}
                disabled={isApproved}
              />
            </Field>
            {scalarDefinitions.map((def) => {
              const rawVal = readings[def.key as keyof ReportReadings];
              const strVal =
                rawVal === null || rawVal === undefined ? "" : String(rawVal);
              return (
                <ScalarFieldControl
                  key={def.key}
                  definition={def}
                  initialValue={strVal}
                  disabled={isApproved}
                  optionsOverride={def.key === "equipment" ? equipmentOptions : undefined}
                  onPick={handlePick}
                />
              );
            })}
          </div>

          {/* Technician qualification rows */}
          <div className="space-y-3 border-t border-line-2 pt-4">
            <div className="flex items-center justify-between">
              <SectionTitle>{techGroup.label}</SectionTitle>
              {!isApproved && (
                <SecondaryButton
                  type="button"
                  onClick={() => setTechRows((prev) => [...prev, {}])}
                >
                  + Add technician row
                </SecondaryButton>
              )}
            </div>
            <input type="hidden" name="technicians_count" value={techRows.length} />

            {techRows.map((row, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-md border border-line-2 bg-surface-2 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-ink-2">
                    Technician #{idx + 1}
                  </span>
                  {!isApproved && techRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setTechRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[13px] text-ink-3 underline hover:text-ink"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {techGroup.fields.map((f) => {
                    const val = row[f.key];
                    return (
                      <Field
                        key={f.key}
                        label={`${f.label}${f.required ? " *" : ""}`}
                      >
                        <Input
                          name={`technicians.${idx}.${f.key}`}
                          type={f.input === "date" ? "date" : "text"}
                          defaultValue={val === null || val === undefined ? "" : String(val)}
                          disabled={isApproved}
                          {...(f.key === "name"
                            ? {
                                list: "report-technician-names",
                                onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                                  handleTechnicianName(idx, e.target.value),
                              }
                            : {})}
                        />
                      </Field>
                    );
                  })}
                </div>
                {(() => {
                  const name = techNames[idx] ?? String(row.name ?? "");
                  const t = lookups?.technicians.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
                  const certs = t?.certificates ?? [];
                  if (isApproved || certs.length === 0) return null;
                  return (
                    <Field
                      label={`Certificate to print (${method})`}
                      hint={certs.length > 1 ? `${certs.length} certificates for ${method}. Pick the one for this report.` : undefined}
                    >
                      <Select
                        defaultValue={String(row.certificate_no ?? "")}
                        onChange={(e) => pickCertificate(idx, e.target.value)}
                        className="mt-1.5 block w-full sm:max-w-xl"
                      >
                        <option value="">Choose a certificate…</option>
                        {certs.map((c) => (
                          <option key={c.certificate_no || c.qualification} value={c.certificate_no}>
                            {[c.qualification, c.certificate_no, c.valid_until ? `valid to ${c.valid_until}` : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  );
                })()}
              </div>
            ))}
          </div>

          {/* Inspected items & observations rows */}
          <div className="space-y-3 border-t border-line-2 pt-4">
            <div className="flex items-center justify-between">
              <SectionTitle>{itemGroup.label}</SectionTitle>
              {!isApproved && (
                <SecondaryButton
                  type="button"
                  onClick={() => setItemRows((prev) => [...prev, {}])}
                >
                  + Add item row
                </SecondaryButton>
              )}
            </div>
            <input type="hidden" name="items_count" value={itemRows.length} />

            {itemRows.map((row, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-md border border-line-2 bg-surface-2 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-ink-2">
                    Inspected item #{idx + 1}
                  </span>
                  {!isApproved && itemRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setItemRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[13px] text-ink-3 underline hover:text-ink"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_7rem_7rem]">
                  <Field label="Component description *" hint="Pick one or type your own">
                    <Input
                      name={`items.${idx}.description`}
                      list={`item_desc_list_${idx}`}
                      defaultValue={
                        row.description === null || row.description === undefined
                          ? ""
                          : String(row.description)
                      }
                      placeholder="Pick from the list or type your own"
                      disabled={isApproved}
                    />
                    <datalist id={`item_desc_list_${idx}`}>
                      <option value="Proof Machined Shaft Forging" />
                      <option value="Shaft forging" />
                      <option value="Rotor forging" />
                      <option value="Casting" />
                      <option value="Weld joint" />
                      <option value="Plate" />
                    </datalist>
                  </Field>
                  <Field label="Qty. *">
                    <Input
                      name={`items.${idx}.quantity`}
                      type="number"
                      step="any"
                      defaultValue={
                        row.quantity === null || row.quantity === undefined
                          ? ""
                          : String(row.quantity)
                      }
                      disabled={isApproved}
                    />
                  </Field>
                  <Field label="Unit">
                    <Select
                      name={`items.${idx}.qty_unit`}
                      defaultValue={
                        row.qty_unit === null || row.qty_unit === undefined
                          ? "No."
                          : String(row.qty_unit)
                      }
                      disabled={isApproved}
                    >
                      <option value="No.">No.</option>
                      <option value="Nos.">Nos.</option>
                      <option value="Sets">Sets</option>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Identification numbers (SR No. / H No. / Mat Code)">
                    <Textarea
                      name={`items.${idx}.identification_no`}
                      defaultValue={
                        row.identification_no === null || row.identification_no === undefined
                          ? ""
                          : String(row.identification_no)
                      }
                      placeholder={"SR No: 258\nH No: P 15747\nMat Code: 18756140"}
                      disabled={isApproved}
                    />
                  </Field>
                  <div className="space-y-3">
                    <Field label="Size (Ø / thickness × length mm)">
                      <Input
                        name={`items.${idx}.size`}
                        defaultValue={
                          row.size === null || row.size === undefined
                            ? ""
                            : String(row.size)
                        }
                        placeholder="e.g. Ø 265 X 3500 Lg."
                        disabled={isApproved}
                      />
                    </Field>
                    <Field label="Result" hint="Pick one or type your own">
                      <Input
                        name={`items.${idx}.result`}
                        list="report-result-options"
                        defaultValue={
                          row.result === null || row.result === undefined
                            ? "Accepted"
                            : String(row.result)
                        }
                        disabled={isApproved}
                      />
                    </Field>
                  </div>
                </div>
                <ObservationsField
                  name={`items.${idx}.observations`}
                  initial={
                    row.observations === null ||
                    row.observations === undefined ||
                    String(row.observations).trim() === ""
                      ? STANDARD_REMARKS[0] ?? ""
                      : String(row.observations)
                  }
                  disabled={isApproved}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-line pt-3">
            <Button type="submit" disabled={isApproved}>
              Save report changes
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

const STANDARD_REMARKS = DEFAULT_REPORT_DROPDOWN_OPTIONS.observation_sentences ?? [];

// Empty remarks start with BITA's standard sentence; the picker swaps in another standard one.
function ObservationsField({
  name,
  initial,
  disabled,
}: {
  name: string;
  initial: string;
  disabled: boolean;
}) {
  const [text, setText] = useState(initial);
  return (
    <Field label="Observations / remarks *" hint="Filled with the standard remark. Pick another or edit the text.">
      <div className="space-y-2">
        {!disabled && STANDARD_REMARKS.length > 0 && (
          <Select
            value=""
            onChange={(e) => {
              if (e.target.value) setText(e.target.value);
            }}
          >
            <option value="">Use a standard remark…</option>
            {STANDARD_REMARKS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        )}
        <Textarea
          name={name}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
        />
      </div>
    </Field>
  );
}
