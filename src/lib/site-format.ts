/** Display helpers shared by the public site and the coach's website editor. */

export function formatDuration(value: number, unit: "weeks" | "months", locale: "ar" | "en"): string {
  if (!value) return "";
  if (locale === "en") {
    const word = unit === "weeks" ? "week" : "month";
    return `${value} ${word}${value === 1 ? "" : "s"}`;
  }
  const n = value.toLocaleString("ar-EG");
  if (unit === "weeks") {
    if (value === 1) return "أسبوع";
    if (value === 2) return "أسبوعين";
    return value <= 10 ? `${n} أسابيع` : `${n} أسبوع`;
  }
  if (value === 1) return "شهر";
  if (value === 2) return "شهرين";
  if (value === 12) return "سنة";
  return value <= 10 ? `${n} شهور` : `${n} شهر`;
}

/** "نزل ١٥ كجم" / "−15 kg" style difference, or "" when either weight is missing. */
export function formatWeightChange(before: number | null, after: number | null, locale: "ar" | "en"): string {
  if (!before || !after) return "";
  const diff = Math.round((after - before) * 10) / 10;
  const abs = Math.abs(diff);
  if (locale === "ar") {
    // Words instead of a +/- sign, which the bidi algorithm moves to the wrong end.
    if (diff === 0) return "نفس الوزن";
    return `${diff < 0 ? "نزل" : "زاد"} ${abs.toLocaleString("ar-EG")} كجم`;
  }
  return `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${abs} kg`;
}
