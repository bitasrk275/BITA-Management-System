import React, { useState } from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { colors, spacing } from "../theme";

// Tap-to-pick date field. Shows DD-MM-YYYY to the technician; the value stays YYYY-MM-DD for the server.
// Plain JS (no native date picker) so it reaches phones through the over-the-air update.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function formatDisplayDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso;
}

export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [year, setYear] = useState(parsed ? Number(parsed[1]) : new Date().getFullYear());
  const [month, setMonth] = useState(parsed ? Number(parsed[2]) - 1 : new Date().getMonth());

  function openPicker() {
    if (parsed) {
      setYear(Number(parsed[1]));
      setMonth(Number(parsed[2]) - 1);
    }
    setOpen(true);
  }

  function shiftMonth(delta: number) {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const cells: (number | null)[] = [
    ...Array<null>(leadingBlanks).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity style={styles.input} onPress={openPicker} accessibilityRole="button">
        <Text style={styles.inputText}>{formatDisplayDate(value) || "Choose date"}</Text>
        <Text style={styles.inputHint}>Change</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.sheet}>
            <View style={styles.monthRow}>
              <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.navBtn}>
                <Text style={styles.navText}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.monthTitle}>
                {MONTHS[month]} {year}
              </Text>
              <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.navBtn}>
                <Text style={styles.navText}>›</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.grid}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.cell, styles.weekday]}>
                  {w}
                </Text>
              ))}
              {cells.map((d, i) => {
                const iso = d ? toIso(year, month, d) : "";
                const selected = d !== null && iso === value;
                return (
                  <TouchableOpacity
                    key={i}
                    disabled={d === null}
                    style={[styles.cell, selected && styles.cellSelected]}
                    onPress={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.dayText, selected && styles.dayTextSelected]}>{d ?? ""}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity onPress={() => setOpen(false)} style={styles.cancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.ink2, marginBottom: 4 },
  input: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  inputText: { fontSize: 14, color: colors.ink },
  inputHint: { fontSize: 12, color: colors.info },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  sheet: { backgroundColor: colors.white, borderRadius: 12, padding: spacing.lg },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  navBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  navText: { fontSize: 24, color: colors.ink },
  monthTitle: { fontSize: 16, fontWeight: "600", color: colors.ink },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  weekday: { fontSize: 12, color: colors.ink3, textAlign: "center", textAlignVertical: "center" },
  cellSelected: { backgroundColor: colors.ink },
  dayText: { fontSize: 14, color: colors.ink },
  dayTextSelected: { color: colors.white, fontWeight: "600" },
  cancel: { alignSelf: "flex-end", marginTop: spacing.sm, padding: spacing.sm },
  cancelText: { fontSize: 14, color: colors.ink2 },
});
