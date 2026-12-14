"use client";

import { useInView } from "framer-motion";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { useSafeReducedMotion } from "@/components/motion";
import { type BuildingCamera, properties } from "@/content/group";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/**
 * The Group's three buildings, one after another.
 *
 * Transition ("rising columns"): the next building comes up out of the ground in vertical columns, one after the
 * other from the reading side, with a thin line of light on each column top while it moves. The outgoing photo
 * dims a little underneath, and the incoming one settles from a slight zoom. Driven by one requestAnimationFrame
 * loop writing a single clip-path polygon (a staircase), so it costs one layer, not one copy per column.
 *
 * Camera: each photo has its own slow move (globals.css: bldpush, bldpan, bldrise): the tall legacy building
 * (Old Salata) tilts from the street up to its roofline sign, so a portrait photo works inside the 4:3 frame.
 *
 * Timing follows the home hero: the progress line is a CSS animation and its end advances the slideshow, so the
 * line, the camera move and the auto-advance pause together (off screen, pause button, keyboard focus). Reduced
 * motion: no auto-advance, no camera move, an instant swap on selection.
 */

const BUILDINGS = properties;
const COUNT = BUILDINGS.length;

type Variant = "feature" | "compact";

const TIMING: Record<Variant, { slide: number; cols: number; colMs: number; stagger: number }> = {
  feature: { slide: 7000, cols: 6, colMs: 900, stagger: 90 },
  compact: { slide: 4200, cols: 4, colMs: 760, stagger: 80 },
};

const CAMERA: Record<BuildingCamera, { name: string; ease: string; rest?: string }> = {
  push: { name: "bldpush", ease: "linear" },
  pan: { name: "bldpan", ease: "linear" },
  // At rest (reduced motion, or between turns) the tall building shows its top floors and the sign.
  rise: { name: "bldrise", ease: "cubic-bezier(0.45, 0, 0.55, 1)", rest: "translateY(-6%)" },
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const f = (n: number) => n.toFixed(3);

/** One polygon for all columns: a staircase along the bottom edge (column i is risen by ps[i], 0..1). */
function staircase(ps: number[], rtl: boolean) {
  const w = 100 / ps.length;
  const x = (v: number) => f(rtl ? 100 - v : v);
  const pts = [`${x(0)}% 100%`];
  ps.forEach((p, i) => {
    const top = f((1 - p) * 100);
    pts.push(`${x(i * w)}% ${top}%`, `${x((i + 1) * w)}% ${top}%`);
  });
  pts.push(`${x(100)}% 100%`);
  return `polygon(${pts.join(",")})`;
}

/** The light on the column tops, only for columns still moving. viewBox 0 0 100 100, stretched to the frame. */
function edges(ps: number[], rtl: boolean) {
  const w = 100 / ps.length;
  const x = (v: number) => f(rtl ? 100 - v : v);
  let d = "";
  ps.forEach((p, i) => {
    if (p <= 0.001 || p >= 0.999) return;
    const top = f((1 - p) * 100);
    d += `M${x(i * w)} ${top}H${x((i + 1) * w)}`;
  });
  return d;
}

type State = {
  active: number;
  /** The slide that was on top before the current transition (it dims underneath). */
  from: number;
  /** Slides currently painted: the active one plus any it is still rising over. */
  shown: boolean[];
  /** Stacking order: the most recently activated slide is on top. */
  stamp: number[];
  /** Restart counter per slide, so its progress line starts again from zero. */
  runs: number[];
  counter: number;
  /** The incoming slide was still painted underneath (rapid clicks): bring it up without a reveal. */
  instant: boolean;
};
type Action = { type: "go"; to: number } | { type: "step"; dir: 1 | -1 } | { type: "settled"; counter: number };

const INITIAL: State = {
  active: 0,
  from: 0,
  shown: BUILDINGS.map((_, i) => i === 0),
  stamp: BUILDINGS.map((_, i) => (i === 0 ? 1 : 0)),
  runs: BUILDINGS.map(() => 0),
  counter: 1,
  instant: false,
};

function reducer(s: State, a: Action): State {
  if (a.type === "settled") {
    if (a.counter !== s.counter) return s;
    return { ...s, shown: s.shown.map((_, i) => i === s.active) };
  }
  const to = a.type === "step" ? (s.active + a.dir + COUNT) % COUNT : a.to;
  const runs = s.runs.slice();
  runs[to] += 1;
  if (to === s.active) return { ...s, runs };
  const counter = s.counter + 1;
  const stamp = s.stamp.slice();
  stamp[to] = counter;
  const shown = s.shown.slice();
  const instant = shown[to];
  shown[to] = true;
  return { active: to, from: s.active, shown, stamp, runs, counter, instant };
}

export function BuildingsShow({
  locale,
  variant = "feature",
  sizes,
  className,
}: {
  locale: Locale;
  variant?: Variant;
  sizes: string;
  className?: string;
}) {
  const ar = locale === "ar";
  const rtl = ar;
  const T = TIMING[variant];
  const compact = variant === "compact";
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduce = useSafeReducedMotion();

  const frameRef = useRef<HTMLElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const settles = useRef<(HTMLDivElement | null)[]>([]);
  const dims = useRef<(HTMLDivElement | null)[]>([]);
  const edgeRef = useRef<SVGPathElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const inView = useInView(frameRef, { amount: 0.35 });
  // The other two photos are mounted once the frame is close to the screen, then decoded on arrival.
  const near = useInView(frameRef, { margin: "400px 0px", once: true });

  const [{ active, from, shown, stamp, runs, counter, instant }, dispatch] = useReducer(reducer, INITIAL);
  const [userPaused, setUserPaused] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);

  const auto = !reduce;
  const running = auto && !userPaused && !keyboardFocus && inView;
  const playState = running ? "running" : "paused";
  const revealMs = T.colMs + (T.cols - 1) * T.stagger;
  const cameraMs = T.slide + revealMs;

  const select = useCallback((i: number) => dispatch({ type: "go", to: i }), []);
  const step = useCallback((dir: 1 | -1) => dispatch({ type: "step", dir }), []);
  const next = useCallback(() => {
    // The global reduced-motion CSS shortens animations to ~0 ms: never let that spin the slideshow.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    dispatch({ type: "step", dir: 1 });
  }, []);

  // The reveal. Runs before paint, so the incoming photo never flashes in full before its columns start rising.
  // One reveal per activation (counter); everything else is read from that same render.
  useIsoLayoutEffect(() => {
    if (counter === 1) return;
    const layer = layers.current[active];
    const settle = settles.current[active];
    const dim = from !== active ? dims.current[from] : null;
    const edge = edgeRef.current;
    if (!layer) return;

    const finish = () => {
      layers.current.forEach((el, i) => {
        if (!el) return;
        el.style.clipPath = "";
        const s = settles.current[i];
        if (s) s.style.transform = "";
        const d = dims.current[i];
        if (d) d.style.opacity = "0";
      });
      edge?.setAttribute("d", "");
      dispatch({ type: "settled", counter });
    };

    if (instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    const ps = new Array<number>(T.cols).fill(0);
    const start = performance.now();
    let raf = 0;
    const paint = (now: number) => {
      const t = now - start;
      let sum = 0;
      for (let i = 0; i < T.cols; i++) {
        ps[i] = easeInOutCubic(clamp01((t - i * T.stagger) / T.colMs));
        sum += ps[i];
      }
      const overall = sum / T.cols;
      layer.style.clipPath = staircase(ps, rtl);
      if (settle) settle.style.transform = `scale(${f(1 + 0.06 * (1 - easeOutCubic(clamp01(t / revealMs))))})`;
      if (dim) dim.style.opacity = f(0.32 * overall);
      edge?.setAttribute("d", edges(ps, rtl));
      if (t < revealMs) raf = requestAnimationFrame(paint);
      else finish();
    };
    paint(start);
    raf = requestAnimationFrame(paint);
    // Interrupted by another selection: leave this layer where it is; the next reveal covers it, then resets all.
    return () => cancelAnimationFrame(raf);
  }, [counter]);

  // Keyboard focus inside pauses (WCAG 2.2.2); a mouse click or a tap does not.
  const pauseHandlers = {
    onFocusCapture: (e: FocusEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).matches?.(":focus-visible")) setKeyboardFocus(true);
    },
    onBlurCapture: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyboardFocus(false);
    },
  };

  const onTabsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    let to = -1;
    if (e.key === fwd) to = (active + 1) % COUNT;
    else if (e.key === back) to = (active - 1 + COUNT) % COUNT;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = COUNT - 1;
    if (to < 0) return;
    e.preventDefault();
    select(to);
    tabs.current[to]?.focus();
  };

  // Swipe on touch screens (the frame keeps vertical scrolling: touch-action pan-y).
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
    step((rtl ? dx > 0 : dx < 0) ? 1 : -1);
  };

  const cameraStyle = (cam: BuildingCamera, on: boolean): CSSProperties => {
    const c = CAMERA[cam];
    if (!on) return { transform: c.rest };
    return { transform: c.rest, animation: `${c.name} ${cameraMs}ms ${c.ease} forwards`, animationPlayState: playState };
  };

  const progress = (i: number): CSSProperties | undefined => {
    if (i !== active) return { transform: "scaleX(0)" };
    if (!auto) return undefined;
    return { animation: `heroprogress ${T.slide}ms linear forwards`, animationPlayState: playState };
  };

  const label = ar ? "مباني المجموعة" : "Group buildings";

  return (
    <figure className={className} {...pauseHandlers}>
      <section
        ref={frameRef}
        id={`${uid}panel`}
        aria-roledescription={ar ? "عرض شرائح" : "slideshow"}
        aria-label={label}
        className="relative aspect-[4/3] select-none overflow-hidden rounded-[2px] bg-pearl-200"
        style={{ touchAction: "pan-y" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null;
        }}
      >
        <div className="absolute inset-0 isolate">
          {BUILDINGS.map((b, i) => (
            <div
              key={b.image}
              ref={(el) => {
                layers.current[i] = el;
              }}
              className="absolute inset-0 overflow-hidden"
              style={{ zIndex: stamp[i], opacity: shown[i] ? 1 : 0 }}
              aria-hidden={i !== active}
            >
              <div
                ref={(el) => {
                  settles.current[i] = el;
                }}
                className="absolute inset-0"
              >
                <div
                  className={b.camera === "rise" ? "absolute inset-x-0 top-0 aspect-[2/3]" : "absolute inset-0"}
                  style={cameraStyle(b.camera, auto && shown[i])}
                >
                  {(i === 0 || near || shown[i]) && (
                    <Image
                      src={b.image}
                      alt={i === active ? b.alt[locale] : ""}
                      fill
                      sizes={sizes}
                      loading={i === 0 ? undefined : "eager"}
                      fetchPriority={i === 0 ? undefined : "low"}
                      draggable={false}
                      className="object-cover"
                      onLoad={i === 0 ? undefined : (e) => e.currentTarget.decode?.().catch(() => {})}
                    />
                  )}
                </div>
              </div>
              <div
                ref={(el) => {
                  dims.current[i] = el;
                }}
                className="pointer-events-none absolute inset-0 bg-ink-900 opacity-0"
              />
            </div>
          ))}
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        >
          <path ref={edgeRef} fill="none" stroke="white" strokeOpacity={0.9} strokeWidth={compact ? 1.5 : 2} vectorEffect="non-scaling-stroke" />
        </svg>
      </section>

      {compact ? (
        <>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {BUILDINGS.map((b, i) => (
              <button
                key={b.image}
                type="button"
                onClick={() => select(i)}
                aria-label={b.name[locale]}
                aria-current={i === active ? "true" : undefined}
                className="group py-1.5"
              >
                <span className="relative block h-[2px] overflow-hidden bg-ink/10 transition-colors group-hover:bg-ink/20">
                  <span
                    key={runs[i]}
                    className="absolute inset-0 origin-left bg-ink rtl:origin-right"
                    style={progress(i)}
                    onAnimationEnd={i === active ? next : undefined}
                  />
                </span>
              </button>
            ))}
          </div>
          <figcaption className="mt-1.5 grid text-[0.82rem] leading-snug text-haze">
            {BUILDINGS.map((b, i) => (
              <span
                key={b.image}
                className="[grid-area:1/1] transition-opacity duration-500"
                style={{ opacity: i === active ? 1 : 0 }}
                aria-hidden={i !== active}
              >
                {b.name[locale]} · {b.place[locale]}
              </span>
            ))}
          </figcaption>
        </>
      ) : (
        <>
          <div role="tablist" aria-label={label} className="mt-5 grid grid-cols-3 gap-4 sm:gap-6" onKeyDown={onTabsKey}>
            {BUILDINGS.map((b, i) => {
              const on = i === active;
              return (
                <button
                  key={b.image}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`${uid}panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => select(i)}
                  className="group text-start"
                >
                  <span className="relative block h-[2px] overflow-hidden bg-ink/10 transition-colors group-hover:bg-ink/20">
                    <span
                      key={runs[i]}
                      className="absolute inset-0 origin-left bg-ink rtl:origin-right"
                      style={progress(i)}
                      onAnimationEnd={on ? next : undefined}
                    />
                  </span>
                  <span
                    className={cn(
                      "mt-3 block font-display text-[0.95rem] leading-snug transition-colors duration-300 sm:text-[1rem]",
                      on ? "text-ink" : "text-haze group-hover:text-ink",
                    )}
                  >
                    {b.name[locale]}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-start justify-between gap-4">
            <figcaption className="grid text-[0.85rem] leading-snug text-haze" aria-live={running ? "off" : "polite"}>
              {BUILDINGS.map((b, i) => (
                <span
                  key={b.image}
                  className="[grid-area:1/1] transition-opacity duration-500"
                  style={{ opacity: i === active ? 1 : 0 }}
                  aria-hidden={i !== active}
                >
                  {b.address[locale]}
                </span>
              ))}
            </figcaption>
            {auto && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? (ar ? "تشغيل العرض" : "Play") : ar ? "إيقاف العرض مؤقتًا" : "Pause"}
                className="-mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/15 text-ink/60 transition-colors hover:border-ink/40 hover:text-ink sm:h-8 sm:w-8"
              >
                {userPaused ? <Play className="h-3.5 w-3.5 rtl:-scale-x-100" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </>
      )}
    </figure>
  );
}
