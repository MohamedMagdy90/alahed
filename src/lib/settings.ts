// Shared (client-safe) settings shapes and defaults.

export type ShareInfo = {
  /**
   * Master switch for everything about the listing on the public website: the header status line, the home page
   * share section, the Investors page and every link to it, the "next chapter" milestone, the investor enquiry
   * type and the securities clauses of the disclaimer. Off until the company is listed.
   */
  visible: boolean;
  status: "pre-listing" | "listed";
  exchange: string;
  ticker: string;
  isin: string;
  currency: string;
  price: number | null;
  change: number | null; // absolute
  changePct: number | null;
  asOf: string | null; // ISO date
  noteEn: string;
  noteAr: string;
};

export const defaultShare: ShareInfo = {
  visible: false,
  status: "pre-listing",
  exchange: "QSE",
  ticker: "",
  isin: "",
  currency: "QAR",
  price: null,
  change: null,
  changePct: null,
  asOf: null,
  noteEn:
    "Al-Ahed Holding is preparing for a proposed listing on the Qatar Stock Exchange. Any offering will be made only in accordance with the rules of the Qatar Financial Markets Authority.",
  noteAr:
    "تستعد العهد القابضة لإدراج مقترح في بورصة قطر. ويتم أي طرح وفقًا لأحكام وقواعد هيئة قطر للأسواق المالية فقط.",
};

export type IrContact = {
  nameEn: string;
  nameAr: string;
  email: string;
  phone: string;
};

export const defaultIrContact: IrContact = {
  nameEn: "Investor Relations Department",
  nameAr: "إدارة علاقات المستثمرين",
  email: "ir@alahedholding.com",
  phone: "+974 4441 4022",
};

/**
 * Messages from the leadership (e.g. Chairman, Vice Chairman & President) shown on the Leadership page. Each message
 * is linked to a Person, whose portrait, name and position are used, so a new photo only has to be uploaded once.
 */
export type LeaderMessage = {
  id: string;
  personId: string | null;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  visible: boolean;
};
export type LeaderMessages = { items: LeaderMessage[] };
export const defaultLeaderMessages: LeaderMessages = { items: [] };

/**
 * Home page "From the world's manufacturers to Qatar's operators" section (Partners.tsx), edited in Admin → Partners &
 * clients. Names are brand names, so the Arabic name is optional (the English one is used on /ar when it is empty).
 */
export type PartnerName = { id: string; name: string; nameAr: string; visible: boolean };
export type PartnersSection = {
  visible: boolean;
  titleEn: string;
  titleAr: string;
  introEn: string;
  introAr: string;
  inTitleEn: string;
  inTitleAr: string;
  inSubEn: string;
  inSubAr: string;
  outTitleEn: string;
  outTitleAr: string;
  outSubEn: string;
  outSubAr: string;
  hubEn: string;
  hubAr: string;
  manufacturers: PartnerName[];
  operators: PartnerName[];
};
const nameId = (prefix: string, name: string) => `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
const names = (prefix: string, list: string[]): PartnerName[] => list.map((name) => ({ id: nameId(prefix, name), name, nameAr: "", visible: true }));
/** Exactly what the home page showed before the section became editable (nothing changes until it is saved). */
export const defaultPartners: PartnersSection = {
  visible: true,
  titleEn: "From the world’s manufacturers to Qatar’s operators",
  titleAr: "من كبرى الشركات المصنّعة في العالم إلى مشغّلي الطاقة في قطر",
  introEn:
    "Al-Ahed T&C and DOPET Sales & Technologies represent more than 50 international brands in Qatar; a selection is shown here. The Group’s four companies serve the country’s major operators and industrial companies.",
  introAr:
    "تمثّل العهد للتجارة والمقاولات ودوبت للمبيعات والتكنولوجيا أكثر من 50 علامة تجارية عالمية في قطر، نعرض هنا مجموعة مختارة منها. وتخدم شركات المجموعة الأربع كبرى المشغّلين والشركات الصناعية في الدولة.",
  inTitleEn: "Manufacturers we represent",
  inTitleAr: "شركات مصنّعة نمثّلها",
  inSubEn: "Through Al-Ahed T&C",
  inSubAr: "عبر العهد للتجارة والمقاولات",
  outTitleEn: "Who we work for",
  outTitleAr: "لمن نعمل",
  outSubEn: "Operators and fields",
  outSubAr: "المشغّلون والحقول",
  hubEn: "Al-Ahed T&C · DOPET · PEMCO",
  hubAr: "العهد للتجارة والمقاولات · دوبت · بمكو",
  manufacturers: names("m", [
    "John Crane",
    "Sundyne",
    "SPX FLOW",
    "NOV",
    "Celeros",
    "Flexitallic",
    "CECO Environmental",
    "Barton Firtop",
    "PCI Gases",
    "Elegar Kerpen",
    "Cortem",
    "Spink Controls",
    "PPG",
    "ESAB",
  ]),
  operators: names("o", [
    "QatarEnergy",
    "QatarEnergy LNG",
    "Shell",
    "TotalEnergies",
    "Dolphin Energy",
    "North Oil Company",
    "ORYX GTL",
    "Occidental (OXY)",
    "QAFCO",
    "QAPCO",
    "Q-Chem",
  ]),
};
/** A stored value may be partial or older: every field falls back to the default, every list item is made whole. */
export function normalizePartners(raw: Partial<PartnersSection> | null | undefined): PartnersSection {
  const s = { ...defaultPartners, ...(raw ?? {}) };
  const str = (v: unknown, fb: string) => (typeof v === "string" ? v : fb);
  const list = (v: unknown, fb: PartnerName[], prefix: string): PartnerName[] =>
    Array.isArray(v)
      ? v
          .filter((x): x is Partial<PartnerName> => !!x && typeof x === "object" && typeof (x as PartnerName).name === "string")
          .map((x, i) => ({
            id: typeof x.id === "string" && x.id ? x.id : `${nameId(prefix, x.name ?? "")}-${i}`,
            name: (x.name ?? "").trim(),
            nameAr: typeof x.nameAr === "string" ? x.nameAr.trim() : "",
            visible: x.visible !== false,
          }))
      : fb;
  const out = { ...defaultPartners };
  for (const k of Object.keys(defaultPartners) as (keyof PartnersSection)[]) {
    if (k === "visible" || k === "manufacturers" || k === "operators") continue;
    out[k] = str(s[k], defaultPartners[k]);
  }
  return {
    ...out,
    visible: s.visible !== false,
    manufacturers: list(s.manufacturers, defaultPartners.manufacturers, "m"),
    operators: list(s.operators, defaultPartners.operators, "o"),
  };
}
/** What the public section renders, in one language (Arabic falls back to English field by field). */
export type PartnersView = {
  title: string;
  intro: string;
  inTitle: string;
  inSub: string;
  outTitle: string;
  outSub: string;
  hub: string;
  manufacturers: { id: string; name: string }[];
  operators: { id: string; name: string }[];
};
export function partnersView(s: PartnersSection, locale: "en" | "ar"): PartnersView | null {
  const ar = locale === "ar";
  const pick = (en: string, arText: string) => (ar && arText.trim() ? arText : en).trim();
  const shown = (l: PartnerName[]) => l.filter((n) => n.visible && n.name.trim()).map((n) => ({ id: n.id, name: pick(n.name, n.nameAr) }));
  const manufacturers = shown(s.manufacturers);
  const operators = shown(s.operators);
  if (!s.visible || (!manufacturers.length && !operators.length)) return null;
  return {
    title: pick(s.titleEn, s.titleAr),
    intro: pick(s.introEn, s.introAr),
    inTitle: pick(s.inTitleEn, s.inTitleAr),
    inSub: pick(s.inSubEn, s.inSubAr),
    outTitle: pick(s.outTitleEn, s.outTitleAr),
    outSub: pick(s.outSubEn, s.outSubAr),
    hub: pick(s.hubEn, s.hubAr),
    manufacturers,
    operators,
  };
}
export const SETTING_KEYS = { share: "share", irContact: "irContact", messages: "messages", partners: "partners" } as const;
