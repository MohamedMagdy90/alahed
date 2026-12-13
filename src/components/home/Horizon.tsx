"use client";

import { useInView } from "framer-motion";
import { useRef, useState } from "react";
import { TextLink } from "@/components/site/primitives";
import { directions, heading, people } from "@/content/pages/what-we-do";
import type { Locale } from "@/i18n/config";
import { href } from "@/i18n/dictionary";
import { cn } from "@/lib/utils";

/**
 * "Where we're heading": the oil drop has landed and sends ripples outwards; the five growth directions of the
 * investor presentation sit on the rings. Hovering a direction (list or ring) lights its ring. Then the people and
 * leadership strip, and links for investors.
 */

/** Ring radii in % of the field (centre = 50 %). */
const RINGS = [20, 26.5, 33, 39.5, 46];
/** Where each direction sits: ring index and angle (degrees, 0 = east, clockwise because y points down). */
const NODES = [
  { ring: 0, angle: 200 },
  { ring: 1, angle: -38 },
  { ring: 2, angle: 58 },
  { ring: 3, angle: 140 },
  { ring: 4, angle: -96 },
];
/** Brightest logo colour; reads on navy (the brand rule allows the exact logo colours only). */
const GREEN = "#669F40";

export function Horizon({ locale, listing }: { locale: Locale; listing: boolean }) {
  const ar = locale === "ar";
  const [active, setActive] = useState<number | null>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inView = useInView(fieldRef, { amount: 0.2 });

  const pos = NODES.map(({ ring, angle }) => {
    const a = (angle * Math.PI) / 180;
    const x = 50 + RINGS[ring] * Math.cos(a);
    return { x: ar ? 100 - x : x, y: 50 + RINGS[ring] * Math.sin(a) };
  });

  return (
    <div className="container pb-24 md:pb-32 pin:pt-20">
      <div className="border-t border-white/10 pt-16 md:pt-20">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="text-[0.95rem] font-medium text-leaf-300">{heading.eyebrow[locale]}</p>
            <h3 className="mt-4 text-balance font-display text-display-lg font-normal">{heading.title[locale]}</h3>
          </div>
          <p className="text-pretty text-[1.05rem] leading-relaxed text-white/60 lg:col-span-5 lg:ps-10">{heading.intro[locale]}</p>
        </div>

        <div className="mt-14 grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* The ripple field */}
          <div ref={fieldRef} className="relative mx-auto aspect-square w-full max-w-[26rem] sm:max-w-[30rem] lg:col-span-5 lg:max-w-none">
            <svg viewBox="-50 -50 100 100" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
              {RINGS.map((r, i) => (
                <circle
                  key={r}
                  r={r}
                  fill="none"
                  stroke={active === i ? GREEN : "rgba(255,255,255,0.13)"}
                  strokeWidth={active === i ? 1.5 : 1}
                  vectorEffect="non-scaling-stroke"
                  style={{ transition: "stroke 400ms ease-out" }}
                />
              ))}
              {[0, 1, 2].map((k) => (
                <circle
                  key={k}
                  r={48}
                  fill="none"
                  stroke="white"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  style={{
                    transformOrigin: "0px 0px",
                    opacity: 0,
                    animation: `oilripple 7.5s cubic-bezier(0.2, 0.6, 0.35, 1) ${-k * 2.5}s infinite`,
                    animationPlayState: inView ? "running" : "paused",
                  }}
                />
              ))}
            </svg>
            {/* The sheen animates a custom property (a repaint every frame), so it only runs while on screen. */}
            <div
              aria-hidden
              className="oil-drop absolute left-1/2 top-1/2 h-[26%] w-[26%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ animationPlayState: inView ? "running" : "paused" }}
            />
            {directions.map((d, i) => {
              const on = active === i;
              return (
                <button
                  key={d.title.en}
                  type="button"
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(i)}
                  aria-label={d.title[locale]}
                  className="group absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center"
                  style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%` }}
                >
                  <span
                    className={cn(
                      "block h-3 w-3 rounded-full border transition-all duration-300",
                      on ? "scale-125 border-transparent" : "border-white/60 bg-ink-900 group-hover:border-white",
                    )}
                    style={on ? { background: GREEN, boxShadow: `0 0 0 6px ${GREEN}33` } : undefined}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute top-full mt-0.5 whitespace-nowrap text-[0.8rem] transition-colors duration-300",
                      on ? "text-white" : "text-white/55",
                    )}
                  >
                    {d.short[locale]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* The five directions */}
          <ol className="border-t border-white/10 lg:col-span-7">
            {directions.map((d, i) => {
              const on = active === i;
              return (
                <li
                  key={d.title.en}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  className="grid grid-cols-[1.5rem_1fr] gap-x-4 border-b border-white/10 py-5 md:grid-cols-[1.5rem_minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-x-8"
                >
                  <span aria-hidden className="mt-2 grid h-3 w-3 place-items-center">
                    <span
                      className={cn("block h-2 w-2 rounded-full transition-all duration-300", on ? "scale-125" : "bg-white/25")}
                      style={on ? { background: GREEN } : undefined}
                    />
                  </span>
                  <h4 className={cn("font-display text-[1.2rem] leading-snug transition-colors duration-300", on ? "text-white" : "text-white/90")}>
                    {d.title[locale]}
                  </h4>
                  <p className="col-start-2 mt-1.5 text-pretty text-[0.95rem] leading-relaxed text-white/60 md:col-start-auto md:mt-0.5">{d.body[locale]}</p>
                </li>
              );
            })}
          </ol>
        </div>

        {/* People and leadership */}
        <div className="mt-20">
          <h4 className="font-display text-[1.35rem]">{people.title[locale]}</h4>
          <div className="mt-6 grid gap-px overflow-hidden rounded-[2px] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {people.figures.map((f) => (
              <dl key={f.value} className="flex flex-col-reverse justify-end bg-ink-900 p-6 md:p-7">
                <dt className="mt-3 max-w-[18rem] text-pretty text-[0.92rem] leading-snug text-white/60">{f.label[locale]}</dt>
                <dd className="whitespace-nowrap font-display text-[clamp(2.2rem,3.4vw,3rem)] leading-none tracking-[-0.03em]">
                  <span className="num" dir="ltr">
                    {f.value}
                  </span>
                  {f.unit && <span className="ms-2 text-[0.4em] tracking-normal text-white/55">{f.unit[locale]}</span>}
                </dd>
              </dl>
            ))}
            <div className="flex flex-col justify-between gap-6 bg-ink-900 p-6 md:p-7">
              <p className="text-pretty text-[0.95rem] leading-relaxed text-white/75">{people.closing[locale]}</p>
              <div className="flex flex-col gap-3">
                <TextLink tone="dark" href={href(locale, "/leadership")}>
                  {ar ? "تعرّف على القيادة" : "Meet the leadership"}
                </TextLink>
                {listing ? (
                  <TextLink tone="dark" href={href(locale, "/investors")}>
                    {ar ? "علاقات المستثمرين" : "Investor relations"}
                  </TextLink>
                ) : (
                  <TextLink tone="dark" href={href(locale, "/governance")}>
                    {ar ? "الحوكمة والصحة والسلامة" : "Governance & HSE"}
                  </TextLink>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
