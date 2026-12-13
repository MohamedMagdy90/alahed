import { CareersCta, type CtaRole } from "@/components/home/CareersCta";
import { Companies } from "@/components/home/Companies";
import { Footprint } from "@/components/home/Footprint";
import { Hero, type HeroLatest } from "@/components/home/Hero";
import { Intro } from "@/components/home/Intro";
import { InvestorTeaser } from "@/components/home/InvestorTeaser";
import { LatestNews } from "@/components/home/LatestNews";
import { Partners } from "@/components/home/Partners";
import { WhatWeDo } from "@/components/home/WhatWeDo";
import { companyLabels, postTypes } from "@/content/site";
import { type Locale, formatDate, isLocale, pick } from "@/i18n/config";
import { href } from "@/i18n/dictionary";
import { getLatestPosts, getOpenJobs, getPartnersSection, getShareInfo } from "@/lib/queries";
import { partnersView } from "@/lib/settings";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const [posts, share, jobs, partnersSection] = await Promise.all([
    getLatestPosts({ limit: 5, featuredFirst: false }),
    getShareInfo(),
    getOpenJobs(),
    getPartnersSection(),
  ]);
  // Admin → Partners & clients; null when the section is switched off or both lists are empty.
  const partners = partnersView(partnersSection, locale);
  const ar = locale === "ar";
  const roles: CtaRole[] = jobs.slice(0, 3).map((j) => ({
    id: j.id,
    title: ar && j.titleAr ? j.titleAr : j.titleEn,
    meta: [companyLabels[j.company]?.[locale], ar ? j.locationAr || j.locationEn : j.locationEn].filter(Boolean).join(" · "),
    href: `${href(locale, "/careers")}?role=${j.id}#apply`,
  }));

  // The hero's live strip shows the newest newsroom item, so the page visibly changes whenever the team publishes.
  const first = posts[0];
  const latest: HeroLatest = first
    ? {
        title: pick(first, "title", locale),
        date: formatDate(first.publishedAt, locale),
        href: href(locale, `/news/${first.slug}`),
        label: postTypes[first.type]?.[locale] ?? first.type,
      }
    : null;

  return (
    <>
      <Hero locale={locale} latest={latest} openRoles={jobs.length} />
      <Intro locale={locale} />
      <WhatWeDo locale={locale} listing={share.visible === true} />
      <Companies locale={locale} />
      <Footprint locale={locale} />
      {partners && <Partners locale={locale} content={partners} />}
      {share.visible === true && <InvestorTeaser locale={locale} share={share} />}
      <LatestNews locale={locale} posts={posts} />
      <CareersCta locale={locale} roles={roles} total={jobs.length} />
    </>
  );
}
