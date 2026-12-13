import { PartnersManager } from "@/components/admin/PartnersManager";
import { ALink, PageHeader } from "@/components/admin/ui";
import { getAdminDict, tx } from "@/i18n/admin";
import { type Locale, isLocale } from "@/i18n/config";
import { getPartnersSection } from "@/lib/queries";

export default async function PartnersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const d = getAdminDict(locale);
  const t = tx(locale);
  const section = await getPartnersSection();
  return (
    <>
      <PageHeader
        eyebrow={d.groups.content}
        title={d.nav.partners}
        description={t(
          "The home page section that links the manufacturers the Group represents to the operators it works for. Edit the texts, add or remove names, hide a name without deleting it, and set the order with the arrows.",
          "قسم الصفحة الرئيسية الذي يربط الشركات المصنّعة التي تمثّلها المجموعة بالمشغّلين الذين تعمل لهم. عدّل النصوص، وأضف الأسماء أو احذفها، وأخفِ اسمًا دون حذفه، وحدّد الترتيب بالأسهم.",
        )}
        actions={
          <ALink href={`/${locale}#partners`} target="_blank" variant="outline">
            {d.viewSite}
          </ALink>
        }
      />
      <PartnersManager locale={locale} initial={section} />
    </>
  );
}
