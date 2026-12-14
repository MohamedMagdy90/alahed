/**
 * Arabic noun forms for counting (العدد والمعدود): `one` / `two` are full phrases for 1 and 2 ("عميل واحد",
 * "عميلان"), `plural` follows 3–10 ("عملاء"), `acc` follows 11–99 ("عميلًا"), `sing` follows 100, 101, 102… ("عميل").
 */
export type ArNoun = { one: string; two: string; plural: string; acc: string; sing: string };

/** The noun alone, for a number shown separately (the rule applies to the last two digits). */
export function arNoun(n: number, w: ArNoun) {
  const r = Math.abs(n) % 100;
  if (n === 1) return w.sing;
  if (n === 2) return w.two;
  if (r >= 3 && r <= 10) return w.plural;
  if (r >= 11) return w.acc;
  return w.sing;
}

/** Number and noun together: "عميل واحد", "عميلان", "7 عملاء", "15 عميلًا", "100 عميل". */
export function arCount(n: number, w: ArNoun) {
  if (n === 1) return w.one;
  if (n === 2) return w.two;
  return `${n.toLocaleString("en-US")} ${arNoun(n, w)}`;
}

/** Human-readable file size (e.g. 1.4 MB). */
export function formatBytes(bytes: number, locale: "en" | "ar" = "en") {
  if (!bytes) return "";
  const units = locale === "ar" ? ["بايت", "ك.ب", "م.ب", "ج.ب"] : ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const v = bytes / 1024 ** i;
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}
