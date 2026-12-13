"use client";

import { type PointerEvent, useEffect, useRef } from "react";
import { LogoMark } from "@/components/site/LogoMark";
import { cn } from "@/lib/utils";
import { type Drop, OilDrops } from "./oil-drops";

/**
 * The oil drops of "What we do". step 0 = one drop (the Group); 1-3 = it has split into the three operating
 * segments, the active one swollen; 4 = they have merged back into one (the integrated group).
 *
 * Motion is physical rather than tweened: every drop chases its target on an under-damped spring, so a split
 * stretches a neck between the drops until it snaps, and a merge overshoots and wobbles like liquid. Small
 * satellite droplets orbit and touch the big ones (the metaball field makes them bridge). The drops lean a little
 * towards the mouse. The loop only runs while the stage is on screen; reduced motion = still drops, instant steps.
 */

type Spring = { x: number; y: number; r: number; vx: number; vy: number; vr: number };

const STIFFNESS = 38;
const DAMPING = 6.4;
const SATELLITES = 4;

function springTo(b: Spring, t: { x: number; y: number; r: number }, dt: number) {
  b.vx += ((t.x - b.x) * STIFFNESS - b.vx * DAMPING) * dt;
  b.vy += ((t.y - b.y) * STIFFNESS - b.vy * DAMPING) * dt;
  b.vr += ((t.r - b.r) * STIFFNESS - b.vr * DAMPING) * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.r += b.vr * dt;
}

export function OilStage({
  step,
  rtl,
  center,
  together,
  labels,
  titles,
  onPick,
  onSwipe,
  reduce,
  className,
}: {
  step: number;
  rtl: boolean;
  /** Name inside the single drop at the start. */
  center: string;
  /** Name inside the merged drop at the end. */
  together: string;
  /** Short names inside the three segment drops. */
  labels: string[];
  /** Full segment titles (accessible names of the drop buttons). */
  titles: string[];
  onPick: (segment: number) => void;
  onSwipe?: (dir: 1 | -1) => void;
  reduce: boolean;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const centerRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(step);
  const rtlRef = useRef(rtl);
  const reduceRef = useRef(reduce);
  const hoverRef = useRef<number | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const kickRef = useRef<() => void>(() => {});
  const swipe = useRef<{ x: number; y: number } | null>(null);

  stepRef.current = step;
  rtlRef.current = rtl;
  reduceRef.current = reduce;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new step only needs a frame (the loop reads the refs).
  useEffect(() => {
    kickRef.current();
  }, [step, rtl, reduce]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    // Created about one screen before the stage arrives, not during page load (setting up WebGL and compiling the
    // shader costs time; the section sits well below the fold).
    let renderer: OilDrops | null = null;
    // Adaptive resolution: weak graphics on a large screen get a lower-resolution canvas (the drops are soft-edged
    // and antialiased in the shader, so 75 % or 50 % is hardly visible) instead of a stuttering animation.
    const QUALITY = [1, 0.75, 0.5];
    let level = 0;
    let slow = 0;
    const dprNow = () => Math.min(window.devicePixelRatio || 1, 1.5) * QUALITY[level];
    const balls: Spring[] = [0, 1, 2].map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }));
    let w = 0;
    let h = 0;
    let visible = false;
    let primed = false;
    let raf = 0;
    let last = 0;
    let time = 12 + Math.random() * 40;
    let spread = 0.9;

    const targets = () => {
      const m = Math.min(w, h);
      const cx = w / 2;
      const cy = h / 2;
      const s = stepRef.current;
      if (s === 0 || s >= 4) {
        // The field is Σ(r²/d²)², so three coincident drops of radius R/⁴√3 draw exactly one drop of radius R.
        const R = (s === 0 ? 0.3 : 0.33) * m;
        return balls.map(() => ({ x: cx, y: cy, r: R / 3 ** 0.25 }));
      }
      const active = s - 1;
      const D = 0.29 * m;
      return balls.map((_, i) => {
        const a = ((-90 + i * 120) * Math.PI) / 180;
        const k = i === active ? 0.19 : hoverRef.current === i ? 0.15 : 0.13;
        // + D/4 centres the triangle (one drop on top, two below) vertically in the stage.
        return { x: cx + Math.cos(a) * D * (rtlRef.current ? -1 : 1), y: cy + D / 4 + Math.sin(a) * D, r: k * m };
      });
    };

    const frame = (now: number) => {
      raf = 0;
      if (!w || !h) return;
      const still = reduceRef.current;
      // Real elapsed time (up to 0.1 s, so a background-tab pause does not jump): on a slow device the drops arrive
      // on time at a lower frame rate instead of moving in slow motion.
      const raw = last ? now - last : 0;
      const dt = Math.min(0.1, raw ? raw / 1000 : 0.016);
      last = now;
      if (!still) time += dt;
      // Sustained frames under 20 fps (occasional hiccups are forgiven) → one step down in resolution.
      if (!still && raw) {
        slow = raw > 50 ? slow + 1 : Math.max(0, slow - 1);
        if (slow >= 6 && level < QUALITY.length - 1) {
          level++;
          slow = 0;
          renderer?.resize(w, h, dprNow());
        }
      }
      const tg = targets();
      if (!primed || still) {
        balls.forEach((b, i) => Object.assign(b, tg[i], { vx: 0, vy: 0, vr: 0 }));
        primed = true;
      } else {
        // Sub-steps of at most ~16 ms keep the spring stable on slow frames.
        const n = Math.ceil(dt / 0.0167);
        for (let k = 0; k < n; k++) balls.forEach((b, i) => springTo(b, tg[i], dt / n));
      }
      const s = stepRef.current;
      spread += ((s === 0 || s >= 4 ? 0.88 : 1.05) - spread) * Math.min(1, dt * 2);

      const m = Math.min(w, h);
      const cx = w / 2;
      const cy = h / 2;
      const p = pointerRef.current;
      const drops: Drop[] = balls.map((b, i) => {
        const ph = i * 2.1;
        const amp = still ? 0 : 0.016 * m;
        let x = b.x + Math.sin(time * 0.55 + ph) * amp;
        let y = b.y + Math.cos(time * 0.47 + ph * 1.3) * amp;
        if (p && !still) {
          const lim = 0.03 * m;
          x += Math.max(-lim, Math.min(lim, (p.x - x) * 0.05));
          y += Math.max(-lim, Math.min(lim, (p.y - y) * 0.05));
        }
        return { x, y, r: Math.max(0, b.r * (1 + (still ? 0 : Math.sin(time * 0.9 + ph) * 0.025))) };
      });
      for (let k = 0; k < SATELLITES; k++) {
        const a = time * (0.12 + k * 0.035) * (k % 2 ? -1 : 1) + k * 1.7;
        const rho = (0.42 + 0.035 * Math.sin(time * 0.4 + k)) * m * spread;
        drops.push({
          x: cx + Math.cos(a) * rho * (w > h * 1.15 ? 1.22 : 1),
          y: cy + Math.sin(a) * rho * 0.92,
          r: (0.017 + 0.006 * k) * m * (0.82 + 0.18 * Math.sin(time * 0.7 + k)),
        });
      }
      // false while the shader is still compiling in the background: keep asking for frames until it has drawn.
      const drawn = renderer ? renderer.render(drops, time) : false;

      // Labels follow their drops; the centre label follows the drops' centre of mass.
      drops.slice(0, 3).forEach((d, i) => {
        const el = labelRefs.current[i];
        if (el) el.style.transform = `translate3d(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      });
      const c = centerRef.current;
      if (c) {
        const mx = (drops[0].x + drops[1].x + drops[2].x) / 3;
        const my = (drops[0].y + drops[1].y + drops[2].y) / 3;
        c.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
      if (visible && (!still || !drawn)) raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    kickRef.current = kick;

    const ro = new ResizeObserver(() => {
      const r = wrap.getBoundingClientRect();
      w = r.width;
      h = r.height;
      wrap.style.setProperty("--m", `${Math.min(w, h).toFixed(1)}px`);
      renderer?.resize(w, h, dprNow());
      if (reduceRef.current) primed = false;
      kick();
    });
    ro.observe(wrap);
    // getContext("webgl") is a synchronous round trip to the browser's GPU process (slow when it is busy), so it
    // runs in idle time: on a jump straight to the section the step, labels and scroll update first. Until then the
    // frame loop keeps placing the labels and asks for frames (render() reports nothing drawn).
    let idle = 0;
    // Optional on purpose: Safari has no requestIdleCallback (the DOM types assume it always exists).
    const idleApi = window as unknown as {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const ric = idleApi.requestIdleCallback?.bind(window);
    const cic = idleApi.cancelIdleCallback?.bind(window);
    const create = () => {
      idle = 0;
      if (renderer) return;
      renderer = new OilDrops(canvas);
      renderer.resize(w || 1, h || 1, dprNow());
      kick();
    };
    const warm = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || renderer || idle) return;
        warm.disconnect();
        idle = ric ? ric(create, { timeout: 1000 }) : window.setTimeout(create, 60);
      },
      { rootMargin: "100% 0px" },
    );
    warm.observe(wrap);
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          last = 0;
          kick();
        }
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(wrap);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      warm.disconnect();
      if (idle && ric && cic) cic(idle);
      else if (idle) window.clearTimeout(idle);
      io.disconnect();
      kickRef.current = () => {};
      renderer?.dispose();
    };
  }, []);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    pointerRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || !onSwipe) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
    onSwipe((rtl ? dx > 0 : dx < 0) ? 1 : -1);
  };

  const split = step >= 1 && step <= 3;

  return (
    <div
      ref={wrapRef}
      className={cn("relative select-none", className)}
      style={{ touchAction: "pan-y" }}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        pointerRef.current = null;
        hoverRef.current = null;
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        swipe.current = null;
      }}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />

      {labels.map((label, i) => {
        const on = step - 1 === i;
        return (
          <div
            key={label}
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={titles[i]}
              onClick={() => onPick(i)}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse") return;
                hoverRef.current = i;
                kickRef.current();
              }}
              onPointerLeave={() => {
                hoverRef.current = null;
              }}
              className={cn(
                "grid h-[calc(var(--m,300px)*0.3)] w-[calc(var(--m,300px)*0.3)] place-items-center rounded-full text-center",
                split ? "pointer-events-auto cursor-pointer" : "pointer-events-none",
              )}
            >
              <span
                className={cn(
                  "block text-balance font-display leading-tight transition-[opacity,font-size,color] duration-500",
                  on
                    ? "max-w-[calc(var(--m,300px)*0.27)] text-[clamp(0.85rem,calc(var(--m,300px)*0.036),1.2rem)] text-white"
                    : "max-w-[calc(var(--m,300px)*0.19)] text-[clamp(0.7rem,calc(var(--m,300px)*0.024),0.85rem)] text-white/70",
                )}
                style={{ opacity: split ? 1 : 0, transitionDelay: split ? "350ms" : "0ms" }}
              >
                {label}
              </span>
            </button>
          </div>
        );
      })}

      <div ref={centerRef} aria-hidden className="pointer-events-none absolute left-0 top-0 grid place-items-center will-change-transform">
        {[center, together].map((text, i) => {
          const on = split ? false : i === 0 ? step === 0 : step >= 4;
          return (
            <div
              key={text}
              className="flex flex-col items-center gap-3 text-center transition-opacity duration-500 [grid-area:1/1]"
              style={{ opacity: on ? 1 : 0, transitionDelay: on ? "300ms" : "0ms" }}
            >
              <LogoMark tone="white" className="h-[calc(var(--m,300px)*0.08)] w-[calc(var(--m,300px)*0.08)] opacity-90" />
              <span className="max-w-[calc(var(--m,300px)*0.42)] text-balance font-display text-[clamp(1rem,calc(var(--m,300px)*0.045),1.5rem)] leading-tight text-white">
                {text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
