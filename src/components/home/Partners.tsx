"use client";

import { useInView } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSafeReducedMotion } from "@/components/motion";
import { LogoMark } from "@/components/site/LogoMark";
import type { Locale } from "@/i18n/config";
import type { PartnersView } from "@/lib/settings";
import { cn } from "@/lib/utils";

const ROW = 46; // px per row of the longer list (desktop)
const IN = "#3F9A2C"; // leaf-600: flows into the Group
const OUT = "#1F4FA8"; // brand: flows out to operators

type Side = "in" | "out";
type Geo = { w: number; h: number; hub: { x: number; y: number; r: number }; in: string[]; out: string[]; inPts: [number, number][]; outPts: [number, number][] };

// Deterministic timing so server, client and every visit look the same.
const dur = (i: number, side: Side) => `${(side === "in" ? 3.6 : 3.1) + ((i * 37) % 17) / 10}s`;
const delay = (i: number) => `${-(((i * 53) % 29) / 10)}s`;

/**
 * Manufacturers → Al-Ahed → operators. Content (texts and both lists) comes from Admin → Partners & clients; the lists
 * can be any length: both columns are as tall as the longer list, and the shorter one spreads evenly along it.
 */
export function Partners({ locale, content }: { locale: Locale; content: PartnersView }) {
  const ar = locale === "ar";
  const ins = content.manufacturers;
  const outs = content.operators;
  const rows = Math.max(ins.length, outs.length, 1);
  // Long lists get slightly tighter rows so the diagram stays within reach.
  const row = rows > 16 ? Math.max(32, Math.floor((ROW * 16) / rows)) : ROW;
  const listKey = `${ins.map((n) => n.id).join(",")}|${outs.map((n) => n.id).join(",")}`;
  const reduce = useSafeReducedMotion();

  const wrap = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const inRefs = useRef<(HTMLLIElement | null)[]>([]);
  const outRefs = useRef<(HTMLLIElement | null)[]>([]);
  // Drop refs left over from a longer list (after an edit in the admin panel).
  inRefs.current.length = ins.length;
  outRefs.current.length = outs.length;
  const [geo, setGeo] = useState<Geo | null>(null);
  const inView = useInView(wrap, { amount: 0.2 });
  // The phone/tablet diagram is a separate block: it animates only while it is on screen too (it used to run from
  // page load, repainting a blurred mask every frame while the visitor was still reading the hero).
  const flowRef = useRef<HTMLDivElement>(null);
  const flowInView = useInView(flowRef, { amount: 0.2 });
  const flowRunning = flowInView && !reduce;
  const [hl, setHl] = useState<{ side: Side; i: number } | null>(null);
  const [pointer, setPointer] = useState(false);

  const measure = useCallback(() => {
    const box = wrap.current?.getBoundingClientRect();
    const hb = hubRef.current?.getBoundingClientRect();
    if (!box || !hb || box.width === 0) return;
    const hub = { x: hb.left - box.left + hb.width / 2, y: hb.top - box.top + hb.height / 2, r: hb.width / 2 };
    const ring = hub.r + 16;

    const build = (els: (HTMLLIElement | null)[], side: Side) => {
      const n = els.length;
      const paths: string[] = [];
      const pts: [number, number][] = [];
      els.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const cy = r.top - box.top + r.height / 2;
        const leftOfHub = r.left + r.width / 2 - box.left < hub.x;
        const ax = leftOfHub ? r.right - box.left + 12 : r.left - box.left - 12;
        const hx = hub.x + (leftOfHub ? -ring : ring);
        const hy = hub.y + (n > 1 ? (i / (n - 1) - 0.5) : 0) * hub.r * 1.15;
        const c1 = ax + (hx - ax) * 0.55;
        const c2 = hx - (hx - ax) * 0.45;
        // Into the Group: label → hub. Out to operators: hub → label. Pulses travel along the path direction.
        paths.push(
          side === "in"
            ? `M${ax.toFixed(1)} ${cy.toFixed(1)}C${c1.toFixed(1)} ${cy.toFixed(1)} ${c2.toFixed(1)} ${hy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`
            : `M${hx.toFixed(1)} ${hy.toFixed(1)}C${c2.toFixed(1)} ${hy.toFixed(1)} ${c1.toFixed(1)} ${cy.toFixed(1)} ${ax.toFixed(1)} ${cy.toFixed(1)}`,
        );
        pts.push([ax, cy]);
      });
      return { paths, pts };
    };
    const a = build(inRefs.current, "in");
    const b = build(outRefs.current, "out");
    setGeo({ w: box.width, h: box.height, hub, in: a.paths, out: b.paths, inPts: a.pts, outPts: b.pts });
  }, []);

  // Re-measured on resize, once the fonts are in, and whenever the lists change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: listKey is the trigger (the lists are read through refs)
  useEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    if (wrap.current) ro.observe(wrap.current);
    document.fonts?.ready.then(() => measure()).catch(() => {});
    return () => ro.disconnect();
  }, [measure, listKey]);

  // When nobody is pointing, the diagram quietly traces one connection at a time, alternating sides.
  useEffect(() => {
    if (!inView || pointer || reduce) return;
    const sides = ([["in", ins.length], ["out", outs.length]] as [Side, number][]).filter(([, n]) => n > 0);
    if (!sides.length) return;
    let k = 0;
    const tick = () => {
      const [side, n] = sides[k % sides.length];
      setHl({ side, i: (k * 5 + 2) % n });
      k += 1;
    };
    tick();
    const id = window.setInterval(tick, 1900);
    return () => window.clearInterval(id);
  }, [inView, pointer, reduce, ins.length, outs.length]);

  const running = inView && !reduce;
  const isOn = (side: Side, i: number) => hl?.side === side && hl.i === i;

  const header = (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
      <h2 className="text-balance font-display text-display-lg font-normal text-ink lg:col-span-7">{content.title}</h2>
      {content.intro && <p className="max-w-xl text-pretty text-[1.05rem] leading-relaxed text-haze lg:col-span-5">{content.intro}</p>}
    </div>
  );

  const colTitle = (t: string, sub: string, align: "end" | "start") =>
    t || sub ? (
      <div className={cn("pb-6", align === "end" ? "text-end lg:pe-7" : "text-start lg:ps-7")}>
        {t && <p className="font-display text-[1.15rem] text-ink">{t}</p>}
        {sub && <p className="mt-1 text-[0.85rem] text-haze">{sub}</p>}
      </div>
    ) : (
      <div />
    );

  return (
    <section id="partners" className="relative scroll-mt-24 overflow-hidden bg-pearl-50 py-24 md:py-32">
      <div className="container">
        {header}

        {/* ------------------------------------------------ desktop: live network */}
        <div className="mt-16 hidden lg:block" onPointerEnter={() => setPointer(true)} onPointerLeave={() => setPointer(false)}>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
            {ins.length ? colTitle(content.inTitle, content.inSub, "end") : <div />}
            <div />
            {outs.length ? colTitle(content.outTitle, content.outSub, "start") : <div />}
          </div>

          <div ref={wrap} className="relative grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] border-t border-ink/10 pt-6">
            {/* curves */}
            {geo && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                viewBox={`0 0 ${geo.w} ${geo.h}`}
                aria-hidden
              >
                <circle
                  cx={geo.hub.x}
                  cy={geo.hub.y}
                  r={geo.hub.r + 16}
                  fill="none"
                  stroke="#0A1430"
                  strokeOpacity={0.12}
                  strokeDasharray="2 6"
                  className="animate-spin-slower"
                  style={{ transformBox: "fill-box", transformOrigin: "center", animationPlayState: running ? "running" : "paused" }}
                />
                {(["in", "out"] as const).map((side) =>
                  geo[side].map((d, i) => {
                    const on = isOn(side, i);
                    const col = side === "in" ? IN : OUT;
                    const [px, py] = side === "in" ? geo.inPts[i] : geo.outPts[i];
                    return (
                      <g key={`${side}${d}`}>
                        <path
                          d={d}
                          fill="none"
                          stroke={on ? col : "#0A1430"}
                          strokeOpacity={on ? 0.85 : 0.1}
                          strokeWidth={on ? 1.6 : 1}
                          className="transition-[stroke,stroke-opacity,stroke-width] duration-500"
                        />
                        <path
                          d={d}
                          pathLength={1}
                          fill="none"
                          stroke={col}
                          strokeWidth={on ? 3 : 2.2}
                          strokeLinecap="round"
                          strokeDasharray="0.07 1.43"
                          strokeOpacity={on ? 1 : 0.7}
                          style={{
                            strokeDashoffset: 0.07,
                            animationName: "flow",
                            animationDuration: on ? "1.6s" : dur(i, side),
                            animationTimingFunction: "linear",
                            animationIterationCount: "infinite",
                            animationDelay: delay(i),
                            animationPlayState: running ? "running" : "paused",
                          }}
                        />
                        <circle cx={px} cy={py} r={on ? 3.6 : 2.4} fill={on ? col : "#0A1430"} fillOpacity={on ? 1 : 0.25} className="transition-all duration-300" />
                      </g>
                    );
                  }),
                )}
              </svg>
            )}

            {/* manufacturers */}
            <ul className="flex flex-col justify-around" style={{ height: rows * row }}>
              {ins.map((n, i) => (
                <li
                  key={n.id}
                  ref={(el) => {
                    inRefs.current[i] = el;
                  }}
                  onPointerEnter={() => setHl({ side: "in", i })}
                  className="flex items-center justify-end pe-7 text-end"
                  style={{ height: row }}
                >
                  <span
                    dir="auto"
                    className={cn(
                      "font-display text-[1.08rem] leading-none transition-colors duration-300 xl:text-[1.14rem]",
                      isOn("in", i) ? "text-ink" : "text-ink/55",
                    )}
                  >
                    {n.name}
                  </span>
                </li>
              ))}
            </ul>

            {/* hub */}
            <div className="relative flex items-center justify-center">
              <div ref={hubRef} className="relative aspect-square w-[46%] max-w-[250px]">
                <LogoMark className="h-full w-full" tone="brand" glint paused={!running} title={ar ? "شعار العهد القابضة" : "Al-Ahed Holding mark"} />
                <div className="absolute inset-x-[-60%] top-full mt-10 text-center">
                  <p className="font-display text-[1.2rem] text-ink">{ar ? "العهد القابضة" : "Al-Ahed Holding"}</p>
                  {content.hub && <p className="mt-1 text-[0.85rem] text-haze">{content.hub}</p>}
                </div>
              </div>
            </div>

            {/* operators */}
            <ul className="flex flex-col justify-around" style={{ height: rows * row }}>
              {outs.map((n, i) => (
                <li
                  key={n.id}
                  ref={(el) => {
                    outRefs.current[i] = el;
                  }}
                  onPointerEnter={() => setHl({ side: "out", i })}
                  className="flex items-center ps-7 text-start"
                  style={{ height: row }}
                >
                  <span
                    dir="auto"
                    className={cn(
                      "font-display text-[1.2rem] leading-none transition-colors duration-300 xl:text-[1.3rem]",
                      isOn("out", i) ? "text-ink" : "text-ink/60",
                    )}
                  >
                    {n.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ------------------------------------------------ mobile / tablet: stacked flow */}
        <div className="mt-14 lg:hidden">
          {ins.length > 0 && (
            <>
              {colTitle(content.inTitle, content.inSub, "start")}
              <ul className="grid grid-cols-2 gap-x-6 border-t border-ink/10 sm:grid-cols-3">
                {ins.map((n) => (
                  <li key={n.id} className="border-b border-ink/10 py-3.5 font-display text-[1rem] text-ink/80">
                    <span dir="auto">{n.name}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div ref={flowRef} className="flex flex-col items-center py-4" aria-hidden>
            {ins.length > 0 && <FlowLine color={IN} running={flowRunning} />}
            <LogoMark className="my-3 h-24 w-24" tone="brand" glint paused={!flowRunning} />
            <p className="font-display text-[1.05rem] text-ink">{ar ? "العهد القابضة" : "Al-Ahed Holding"}</p>
            {outs.length > 0 && <FlowLine color={OUT} running={flowRunning} />}
          </div>

          {outs.length > 0 && (
            <>
              {colTitle(content.outTitle, content.outSub, "start")}
              <ul className="grid grid-cols-2 gap-x-6 border-t border-ink/10 sm:grid-cols-3">
                {outs.map((n) => (
                  <li key={n.id} className="border-b border-ink/10 py-3.5 font-display text-[1rem] text-ink/80">
                    <span dir="auto">{n.name}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function FlowLine({ color, running }: { color: string; running: boolean }) {
  return (
    <span className="relative my-2 block h-14 w-px overflow-hidden bg-ink/10">
      <span
        className="absolute inset-x-0 top-0 h-5"
        style={{
          background: `linear-gradient(to bottom, transparent, ${color})`,
          animation: running ? "scrollcue 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite" : undefined,
        }}
      />
    </span>
  );
}
