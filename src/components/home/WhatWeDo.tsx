"use client";

import { useInView } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useSafeReducedMotion } from "@/components/motion";
import { CompanyLogo } from "@/components/site/CompanyLogo";
import { type WhatStep, deliveredBy, whatSteps, whatWeDoHeading } from "@/content/pages/what-we-do";
import { companyById } from "@/content/site";
import type { Locale } from "@/i18n/config";
import { href } from "@/i18n/dictionary";
import { cn } from "@/lib/utils";
import { Horizon } from "./Horizon";
import { OilStage } from "./OilStage";

/**
 * Home "What we do". On screens with room for it (`pin:` = lg and at least 700 px tall) the section is pinned while
 * the visitor scrolls through five steps: the Group as one oil drop → it splits into the three operating segments,
 * one after another → the drops merge back into one integrated group with the headline figures. Elsewhere the same
 * stage and panels work by tap / swipe (the drop splits once it comes into view). "Where we're heading" follows.
 */

const PIN_QUERY = "(min-width: 1024px) and (min-height: 700px)";
/** Scroll progress at which each step starts (step 0 is already on screen while the section scrolls in). */
const BOUNDS = [0, 0.12, 0.34, 0.56, 0.78, 1];
const SEGMENTS = whatSteps.filter((s): s is Extract<WhatStep, { kind: "segment" }> => s.kind === "segment");
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const stepAt = (p: number) => {
  for (let i = BOUNDS.length - 2; i >= 0; i--) if (p >= BOUNDS[i]) return i;
  return 0;
};

/** Enter: fade + small rise after a short beat. Leave: fade only (same feel as the hero captions). */
function swap(on: boolean): CSSProperties {
  return on
    ? {
        opacity: 1,
        transform: "none",
        visibility: "visible",
        transition: `opacity 600ms ${EASE_OUT} 180ms, transform 800ms ${EASE_OUT} 180ms, visibility 0s`,
      }
    : {
        opacity: 0,
        transform: "translateY(12px)",
        visibility: "hidden",
        transition: "opacity 260ms ease-out, transform 0s linear 260ms, visibility 0s linear 260ms",
      };
}

function Panel({ step, locale }: { step: WhatStep; locale: Locale }) {
  const ar = locale === "ar";
  if (step.kind === "group") {
    return (
      <div>
        <h3 className="font-display text-display-md font-normal pin-short:text-[1.65rem]">{step.title[locale]}</h3>
        <p className="mt-4 max-w-xl text-pretty text-[1.02rem] leading-relaxed text-white/65 pin-short:mt-3 pin-short:text-[0.97rem]">{step.body[locale]}</p>
        <ul className="mt-7 grid gap-x-6 gap-y-3 sm:grid-cols-2 pin-short:mt-5">
          {step.pillars.map((p) => (
            <li key={p.en} className="flex items-start gap-3 text-[0.95rem] leading-snug text-white/85">
              <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-leaf-300" strokeWidth={2.2} />
              {p[locale]}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (step.kind === "together") {
    return (
      <div>
        <h3 className="font-display text-display-md font-normal pin-short:text-[1.65rem]">{step.title[locale]}</h3>
        <p className="mt-4 max-w-xl text-pretty text-[1.02rem] leading-relaxed text-white/65 pin-short:mt-3 pin-short:text-[0.97rem]">{step.body[locale]}</p>
        <dl className="mt-8 grid grid-cols-2 pin-short:mt-5 gap-px overflow-hidden rounded-[2px] border border-white/10 bg-white/10">
          {step.figures.map((f) => (
            <div key={f.label.en} className="flex flex-col-reverse justify-end bg-ink-900 p-5 pin-short:p-4">
              <dt className="mt-2 text-[0.88rem] leading-snug text-white/60">{f.label[locale]}</dt>
              <dd className="num font-display text-[clamp(2rem,3vw,2.75rem)] leading-none tracking-[-0.03em]" dir="ltr" style={{ textAlign: ar ? "right" : "left" }}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div>
      <h3 className="font-display text-display-md font-normal pin-short:text-[1.65rem]">{step.title[locale]}</h3>
      <p className="mt-3 text-pretty text-[1.02rem] leading-relaxed text-white/65 pin-short:mt-2 pin-short:text-[0.97rem]">{step.lead[locale]}</p>
      <ul className="mt-6 border-t border-white/10 pin-short:mt-4">
        {step.items.map((it) => (
          <li key={it.en} className="flex items-start gap-3 border-b border-white/10 py-3 text-[0.97rem] pin-short:py-2 leading-snug text-white/85">
            <span aria-hidden className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-leaf-300" />
            {it[locale]}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 pin-short:mt-4">
        <span className="text-[0.85rem] text-white/50">{deliveredBy[locale]}</span>
        {step.companies.map((id) => {
          const c = companyById(id);
          if (!c) return null;
          return (
            <Link
              key={id}
              href={href(locale, `/companies/${c.slug}`)}
              className="flex h-10 items-center opacity-80 transition-opacity hover:opacity-100"
              aria-label={c.name[locale]}
            >
              <CompanyLogo id={id} locale={locale} size={26} tone="white" decorative />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function WhatWeDo({ locale, listing }: { locale: Locale; listing: boolean }) {
  const ar = locale === "ar";
  const reduce = useSafeReducedMotion();
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const chipsRef = useRef<HTMLOListElement>(null);
  const touched = useRef(false);
  const stageInView = useInView(stageBoxRef, { amount: 0.6 });

  useEffect(() => {
    const mq = window.matchMedia(PIN_QUERY);
    const on = () => setPinned(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // Pinned: the scroll position inside the tall track picks the step and fills the step bar continuously.
  useEffect(() => {
    if (!pinned) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = trackRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = clamp01(-r.top / span);
      setStep(stepAt(p));
      fills.current.forEach((f, i) => {
        if (f) f.style.transform = `scaleX(${clamp01((p - BOUNDS[i]) / (BOUNDS[i + 1] - BOUNDS[i])).toFixed(3)})`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned]);

  // Not pinned: the step bar shows the current step only.
  useEffect(() => {
    if (pinned) return;
    fills.current.forEach((f, i) => {
      if (f) f.style.transform = i === step ? "scaleX(1)" : "scaleX(0)";
    });
  }, [pinned, step]);

  // Not pinned: keep the current chip visible in its row (after a swipe it may be off to the side). Only the row
  // scrolls, never the page; a relative scrollBy works the same in both reading directions.
  useEffect(() => {
    const ol = chipsRef.current;
    const chip = ol?.querySelectorAll("button")[step];
    if (pinned || !ol || !chip) return;
    const o = ol.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    if (c.left >= o.left && c.right <= o.right) return;
    ol.scrollBy({ left: c.left + c.width / 2 - (o.left + o.width / 2), behavior: reduce ? "auto" : "smooth" });
  }, [pinned, step, reduce]);

  // Not pinned: the drop splits by itself shortly after it comes into view (once, unless the visitor chose already).
  useEffect(() => {
    if (pinned || !stageInView || touched.current || step !== 0) return;
    const t = window.setTimeout(() => {
      if (!touched.current) setStep(1);
    }, 700);
    return () => window.clearTimeout(t);
  }, [pinned, stageInView, step]);

  const goTo = useCallback(
    (i: number) => {
      touched.current = true;
      const el = trackRef.current;
      if (pinned && el) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        const span = el.offsetHeight - window.innerHeight;
        const mid = (BOUNDS[i] + BOUNDS[i + 1]) / 2;
        window.scrollTo({ top: Math.round(top + mid * span), behavior: reduce ? "auto" : "smooth" });
        // An instant jump shows the new step right away instead of on the next scroll frame.
        if (reduce) setStep(i);
        return;
      }
      setStep(i);
    },
    [pinned, reduce],
  );

  const stepBar = (variant: "bar" | "chips") => (
    <ol
      className={cn(
        variant === "bar"
          ? "hidden grid-cols-5 gap-4 pin:grid"
          : // Bleeds to the screen edge by exactly the container padding (1.25rem below 2xl in this config).
            "no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0 pin:hidden",
      )}
      ref={variant === "chips" ? chipsRef : undefined}
      aria-label={ar ? "خطوات القسم" : "Section steps"}
    >
      {whatSteps.map((s, i) => {
        const on = i === step;
        return (
          <li key={s.id} className={variant === "chips" ? "shrink-0" : undefined}>
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-current={on ? "step" : undefined}
              className={cn(
                "group block w-full text-start",
                variant === "chips" && cn("rounded-full border px-4 py-2 transition-colors", on ? "border-white/60 bg-white/10" : "border-white/15"),
              )}
            >
              {variant === "bar" && (
                <span className="relative block h-[2px] overflow-hidden bg-white/15">
                  <span
                    ref={(el) => {
                      fills.current[i] = el;
                    }}
                    className="absolute inset-0 origin-left bg-white rtl:origin-right"
                    style={{ transform: "scaleX(0)" }}
                  />
                </span>
              )}
              <span
                className={cn(
                  "block whitespace-nowrap text-[0.88rem] transition-colors duration-300",
                  variant === "bar" && "mt-3",
                  on ? "text-white" : "text-white/50 group-hover:text-white/80",
                )}
              >
                {s.label[locale]}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section id="what-we-do" aria-labelledby="what-we-do-title" className="relative bg-ink-900 text-white">
      <div ref={trackRef} className="relative pin:h-[340vh]">
        <div className="pin:sticky pin:top-0 pin:h-[100svh] pin:overflow-hidden">
          <div className="container flex flex-col pb-16 pt-24 md:pt-32 pin:h-full pin:pb-8 pin:pt-[calc(var(--header-h)+2.25rem)] pin-short:pb-5 pin-short:pt-[calc(var(--header-h)+1.25rem)]">
            <div className="max-w-4xl pin-short:max-w-none">
              <p className="text-[0.95rem] font-medium text-leaf-300">{whatWeDoHeading.eyebrow[locale]}</p>
              <h2 id="what-we-do-title" className="mt-4 text-balance font-display text-display-lg font-normal pin-short:mt-2 pin-short:text-[clamp(1.75rem,2.5vw,2.25rem)]">
                {whatWeDoHeading.title[locale]}
              </h2>
            </div>

            <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12 pin:mt-4 pin:min-h-0 pin:flex-1 pin:grid-rows-[minmax(0,1fr)]">
              {/* min-w-0: grid items grow to their content by default, and the scrolling chip row is wide. */}
              <div ref={stageBoxRef} className="min-w-0 lg:col-span-7 pin:h-full">
                <OilStage
                  step={step}
                  rtl={ar}
                  reduce={reduce}
                  center={whatSteps[0].drop[locale]}
                  together={whatSteps[4].drop[locale]}
                  labels={SEGMENTS.map((s) => s.drop[locale])}
                  titles={SEGMENTS.map((s) => s.title[locale])}
                  onPick={(i) => goTo(i + 1)}
                  onSwipe={(dir) => goTo(Math.max(0, Math.min(whatSteps.length - 1, step + dir)))}
                  className="mx-auto aspect-square w-full max-w-[34rem] lg:max-w-none pin:aspect-auto pin:h-full"
                />
              </div>
              <div className="flex min-w-0 flex-col justify-center gap-8 lg:col-span-5">
                {stepBar("chips")}
                <div className="grid" aria-live={pinned ? "off" : "polite"}>
                  {whatSteps.map((s, i) => (
                    <div key={s.id} className="[grid-area:1/1]" style={swap(i === step)} aria-hidden={i !== step}>
                      <Panel step={s} locale={locale} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="hidden pin:mt-6 pin:block pin-short:mt-4">{stepBar("bar")}</div>
          </div>
        </div>
      </div>

      <Horizon locale={locale} listing={listing} />
    </section>
  );
}
