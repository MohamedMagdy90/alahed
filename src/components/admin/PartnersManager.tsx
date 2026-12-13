"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Plus, Trash2 } from "lucide-react";
import { type ClipboardEvent, type KeyboardEvent, useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { getAdminDict, tx } from "@/i18n/admin";
import { savePartners } from "@/lib/admin/partners";
import type { PartnerName, PartnersSection } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Field, LangTabs, Toggle, useAction } from "./controls";
import { Badge, Card, aBtn, aInput, aTextarea } from "./ui";

const MAX = 60;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
type ListKey = "manufacturers" | "operators";
type TextKey = Exclude<keyof PartnersSection, "visible" | ListKey>;
const TEXT_PAIRS = ["title", "intro", "inTitle", "inSub", "outTitle", "outSub", "hub"] as const;

export function PartnersManager({ locale, initial }: { locale: Locale; initial: PartnersSection }) {
  const d = getAdminDict(locale);
  const t = tx(locale);
  const { exec, busy } = useAction(locale);
  const [s, setS] = useState<PartnersSection>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [titleError, setTitleError] = useState<string | undefined>();
  const [showNameErrors, setShowNameErrors] = useState(false);
  const dirty = JSON.stringify(s) !== saved;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);

  const setText = (k: TextKey, v: string) => setS((p) => ({ ...p, [k]: v }));
  const setList = (k: ListKey, fn: (l: PartnerName[]) => PartnerName[]) => setS((p) => ({ ...p, [k]: fn(p[k]) }));

  const save = async () => {
    if (s.titleEn.trim().length < 3) {
      setLang("en");
      setTitleError(d.errors.TITLE_REQUIRED);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // Rows left completely empty are dropped; a row with only an Arabic name needs its English name.
    const clean = (l: PartnerName[]) =>
      l.filter((n) => n.name.trim() || n.nameAr.trim()).map((n) => ({ ...n, name: n.name.trim(), nameAr: n.nameAr.trim() }));
    const next = { ...s, manufacturers: clean(s.manufacturers), operators: clean(s.operators) };
    if ([...next.manufacturers, ...next.operators].some((n) => !n.name)) {
      setShowNameErrors(true);
      return;
    }
    const res = await exec(() => savePartners(next));
    if (res.ok) {
      setS(next);
      setSaved(JSON.stringify(next));
      setTitleError(undefined);
      setShowNameErrors(false);
    }
  };

  const discard = () => {
    setS(JSON.parse(saved) as PartnersSection);
    setTitleError(undefined);
    setShowNameErrors(false);
  };

  const L = lang === "en" ? "En" : "Ar";
  const dir = lang === "ar" ? "rtl" : "ltr";
  const arMissing = TEXT_PAIRS.some((k) => s[`${k}En`].trim() && !s[`${k}Ar`].trim());
  const input = (k: (typeof TEXT_PAIRS)[number], placeholder: string, extra?: string) => {
    const key = `${k}${L}` as TextKey;
    return (
      <input
        id={`p-${key}`}
        dir={dir}
        value={s[key]}
        onChange={(e) => setText(key, e.target.value)}
        placeholder={lang === "ar" ? s[`${k}En`] || placeholder : placeholder}
        className={cn(aInput, lang === "ar" && "font-arabic", extra)}
      />
    );
  };

  return (
    <div className="space-y-6 pb-4">
      <Card
        title={t("Section", "القسم")}
        description={t(
          "Texts around the diagram. Arabic fields left empty show the English text on the Arabic site.",
          "النصوص حول المخطط. الحقول العربية الفارغة تعرض النص الإنجليزي في الموقع العربي.",
        )}
      >
        <div className="space-y-6">
          <Toggle
            id="p-visible"
            checked={s.visible}
            onChange={(v) => setS((p) => ({ ...p, visible: v }))}
            label={t("Show on the home page", "إظهار في الصفحة الرئيسية")}
            description={t(
              "Switch off to hide the whole section without losing its content.",
              "أوقفه لإخفاء القسم بالكامل دون فقدان محتواه.",
            )}
          />
          <div className="border-t border-ink/[0.07] pt-6">
            <LangTabs value={lang} onChange={setLang} locale={locale} arMissing={arMissing} />
          </div>
          <Field label={t("Heading", "العنوان")} htmlFor={`p-title${L}`} required={lang === "en"} error={lang === "en" ? titleError : undefined}>
            {input("title", "From the world’s manufacturers to Qatar’s operators", "font-display text-[1rem]")}
          </Field>
          <Field label={t("Introduction", "المقدمة")} htmlFor={`p-intro${L}`}>
            <textarea
              id={`p-intro${L}`}
              dir={dir}
              rows={3}
              value={s[`intro${L}`]}
              onChange={(e) => setText(`intro${L}`, e.target.value)}
              placeholder={lang === "ar" ? s.introEn : ""}
              className={cn(aTextarea, lang === "ar" && "font-arabic")}
            />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label={t("Left column title", "عنوان العمود الأيسر")} htmlFor={`p-inTitle${L}`} hint={t("Above the manufacturers.", "فوق الشركات المصنّعة.")}>
              {input("inTitle", "Manufacturers we represent")}
            </Field>
            <Field label={t("Left column subtitle", "العنوان الفرعي للعمود الأيسر")} htmlFor={`p-inSub${L}`}>
              {input("inSub", "Through Al-Ahed T&C")}
            </Field>
            <Field label={t("Right column title", "عنوان العمود الأيمن")} htmlFor={`p-outTitle${L}`} hint={t("Above the operators.", "فوق المشغّلين.")}>
              {input("outTitle", "Who we work for")}
            </Field>
            <Field label={t("Right column subtitle", "العنوان الفرعي للعمود الأيمن")} htmlFor={`p-outSub${L}`}>
              {input("outSub", "Operators and fields")}
            </Field>
          </div>
          <Field
            label={t("Caption under the Al-Ahed mark", "النص أسفل شعار العهد")}
            htmlFor={`p-hub${L}`}
            hint={t("Shown under “Al-Ahed Holding” in the middle of the diagram.", "يظهر أسفل «العهد القابضة» في وسط المخطط.")}
          >
            {input("hub", "Al-Ahed T&C · DOPET · PEMCO")}
          </Field>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <NameList
          locale={locale}
          title={t("Manufacturers we represent", "الشركات المصنّعة التي نمثّلها")}
          description={t("Left side of the diagram, top to bottom.", "الجانب الأيسر من المخطط، من الأعلى إلى الأسفل.")}
          addPlaceholder={t("Add a manufacturer", "أضف شركة مصنّعة")}
          prefix="m"
          items={s.manufacturers}
          onChange={(fn) => setList("manufacturers", fn)}
          showErrors={showNameErrors}
        />
        <NameList
          locale={locale}
          title={t("Who we work for", "لمن نعمل")}
          description={t("Right side of the diagram, top to bottom.", "الجانب الأيمن من المخطط، من الأعلى إلى الأسفل.")}
          addPlaceholder={t("Add an operator or client", "أضف مشغّلًا أو عميلًا")}
          prefix="o"
          items={s.operators}
          onChange={(fn) => setList("operators", fn)}
          showErrors={showNameErrors}
        />
      </div>

      {/* Save bar: always in reach, also at the end of a long list */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-ink/10 bg-white/95 px-5 py-3 shadow-[0_12px_32px_-16px_rgba(6,13,34,0.35)] backdrop-blur">
        <p className="text-[0.85rem] text-haze">
          {dirty ? (
            <span className="flex items-center gap-2 text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
              {d.unsaved}
            </span>
          ) : showNameErrors ? (
            <span className="text-red-600">{d.errors.NAME_REQUIRED}</span>
          ) : (
            t("All changes saved. The home page updates as soon as you save.", "تم حفظ كل التغييرات. تتحدّث الصفحة الرئيسية فور الحفظ.")
          )}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={discard} disabled={!dirty || busy} className={aBtn("outline")}>
            {t("Discard", "تجاهل")}
          </button>
          <button type="button" onClick={save} disabled={!dirty || busy} className={aBtn("primary", "md", "min-w-[110px]")}>
            {busy && <Loader2 className="animate-spin" />}
            {busy ? d.saving : d.save}
          </button>
        </div>
      </div>
    </div>
  );
}

function NameList({
  locale,
  title,
  description,
  addPlaceholder,
  prefix,
  items,
  onChange,
  showErrors,
}: {
  locale: Locale;
  title: string;
  description: string;
  addPlaceholder: string;
  prefix: string;
  items: PartnerName[];
  onChange: (fn: (l: PartnerName[]) => PartnerName[]) => void;
  showErrors: boolean;
}) {
  const d = getAdminDict(locale);
  const t = tx(locale);
  const [draft, setDraft] = useState("");
  const shown = items.filter((n) => n.visible && n.name.trim()).length;
  const full = items.length >= MAX;
  const seen = new Set<string>();
  const dupes = new Set(
    items
      .filter((n) => {
        const k = n.name.trim().toLowerCase();
        if (!k) return false;
        if (seen.has(k)) return true;
        seen.add(k);
        return false;
      })
      .map((n) => n.id),
  );

  const add = (names: string[]) => {
    const clean = names.map((n) => n.trim()).filter(Boolean);
    if (!clean.length) return;
    onChange((l) => [...l, ...clean.slice(0, Math.max(0, MAX - l.length)).map((name) => ({ id: newId(prefix), name, nameAr: "", visible: true }))]);
    setDraft("");
  };
  const update = (id: string, patch: Partial<PartnerName>) => onChange((l) => l.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  const move = (i: number, dirn: -1 | 1) =>
    onChange((l) => {
      const j = i + dirn;
      if (j < 0 || j >= l.length) return l;
      const next = [...l];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      add([draft]);
    }
  };
  // Pasting a list (one name per line) adds every name at once.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (!/[\r\n]/.test(text.trim())) return;
    e.preventDefault();
    add(text.split(/\r?\n/));
  };

  return (
    <Card
      title={
        <span className="flex items-center gap-3">
          {title}
          <span className="num font-mono text-[0.75rem] text-haze">
            {shown}/{items.length}
          </span>
        </span>
      }
      description={description}
      bodyClassName="p-0"
    >
      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-[0.85rem] text-haze">
          {t("No names yet. This side of the diagram is hidden until you add one.", "لا توجد أسماء بعد. يبقى هذا الجانب من المخطط مخفيًا حتى تضيف اسمًا.")}
        </p>
      ) : (
        <ol>
          {items.map((n, i) => {
            const missing = showErrors && !n.name.trim() && !!n.nameAr.trim();
            return (
              <li key={n.id} className={cn("flex items-start gap-3 border-b border-ink/[0.07] px-4 py-2.5", !n.visible && "bg-pearl-50/70")}>
                <span className="num w-6 shrink-0 pt-2.5 font-mono text-[0.72rem] text-haze">{String(i + 1).padStart(2, "0")}</span>
                <div className={cn("grid min-w-0 flex-1 gap-2 sm:grid-cols-2", !n.visible && "opacity-55")}>
                  <input
                    dir="ltr"
                    value={n.name}
                    onChange={(e) => update(n.id, { name: e.target.value })}
                    aria-label={t("Name", "الاسم")}
                    aria-invalid={missing}
                    placeholder={t("Name", "الاسم")}
                    className={cn(aInput, "h-9")}
                  />
                  <input
                    dir="rtl"
                    value={n.nameAr}
                    onChange={(e) => update(n.id, { nameAr: e.target.value })}
                    aria-label={t("Arabic name (optional)", "الاسم بالعربية (اختياري)")}
                    placeholder={n.name || t("Arabic name (optional)", "الاسم بالعربية (اختياري)")}
                    className={cn(aInput, "h-9 font-arabic")}
                  />
                  {(dupes.has(n.id) || missing) && (
                    <div className="flex gap-2 sm:col-span-2">
                      {dupes.has(n.id) && <Badge tone="amber">{t("Listed twice", "مكرّر")}</Badge>}
                      {missing && <Badge tone="red">{t("English name needed", "الاسم بالإنجليزية مطلوب")}</Badge>}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => update(n.id, { visible: !n.visible })}
                    className={aBtn("ghost", "iconSm")}
                    aria-pressed={!n.visible}
                    aria-label={n.visible ? t("Hide on the site", "إخفاء في الموقع") : t("Show on the site", "إظهار في الموقع")}
                    title={n.visible ? t("Hide on the site", "إخفاء في الموقع") : t("Show on the site", "إظهار في الموقع")}
                  >
                    {n.visible ? <Eye /> : <EyeOff className="text-amber-700" />}
                  </button>
                  {([-1, 1] as const).map((dirn) => (
                    <button
                      key={dirn}
                      type="button"
                      disabled={dirn === -1 ? i === 0 : i === items.length - 1}
                      onClick={() => move(i, dirn)}
                      className={aBtn("ghost", "iconSm")}
                      aria-label={dirn === -1 ? t("Move up", "تحريك لأعلى") : t("Move down", "تحريك لأسفل")}
                    >
                      {dirn === -1 ? <ArrowUp /> : <ArrowDown />}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onChange((l) => l.filter((x) => x.id !== n.id))}
                    className={aBtn("ghost", "iconSm", "hover:bg-red-50 hover:text-red-700")}
                    aria-label={d.delete}
                    title={d.delete}
                  >
                    <Trash2 />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <div className="border-t border-ink/[0.07] bg-pearl-50/60 px-4 py-3">
        <div className="flex gap-2">
          <input
            dir="ltr"
            value={draft}
            disabled={full}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            onPaste={onPaste}
            placeholder={addPlaceholder}
            aria-label={addPlaceholder}
            className={cn(aInput, "h-9")}
          />
          <button type="button" onClick={() => add([draft])} disabled={full || !draft.trim()} className={aBtn("outline", "md", "h-9")}>
            <Plus />
            {d.add}
          </button>
        </div>
        <p className="mt-2 text-[0.72rem] leading-relaxed text-haze">
          {full
            ? t(`The list is full (${MAX} names).`, `القائمة ممتلئة (${MAX} اسمًا).`)
            : t(
                "Press Enter to add. Paste a list (one name per line) to add several at once. The Arabic name is optional: when empty, the English name is shown on the Arabic site.",
                "اضغط Enter للإضافة. الصق قائمة (اسم في كل سطر) لإضافة عدة أسماء دفعة واحدة. الاسم بالعربية اختياري: إذا تُرك فارغًا يظهر الاسم الإنجليزي في الموقع العربي.",
              )}
        </p>
      </div>
    </Card>
  );
}
