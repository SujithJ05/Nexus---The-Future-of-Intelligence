"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { Container } from "@/components/layout/Container";
import type { UniverseState } from "@/components/three/universe/state";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

import { chapters, convergence, threshold } from "./chapters";

// Three.js is already in the hero's chunk graph; this adds only the universe.
const UniverseCanvas = dynamic(() => import("@/components/three/universe/UniverseCanvas"), {
  ssr: false,
});

/** Scroll progress at which each of the five rail stops becomes active. */
const RAIL_STOPS = [0, 0.17, 0.4, 0.62, 0.84];

const labelClass =
  "flex items-center gap-4 font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[#7fe6f7] [text-shadow:0_0_14px_rgb(3_4_10),0_0_2px_rgb(3_4_10)] sm:text-xs sm:tracking-[0.34em]";

const silverText =
  "bg-gradient-to-b from-white from-40% to-foreground/60 bg-clip-text text-transparent";

/**
 * Explore: scrolling is a camera journey through a digital universe.
 *
 * Layout: a tall runway with a sticky full-viewport stage (the same pattern as
 * the hero, so no GSAP pinning is involved and Lenis stays in charge).
 *
 * Animation ownership (no duplicate systems):
 *  - GSAP: one scrubbed timeline across the runway. It writes `progress` into
 *    plain state, and fades the chapter copy in/out at the same positions. A
 *    second, one-shot trigger plays the arrival (heading reveal, portal).
 *  - R3F (`UniverseScene`): reads `progress` each frame; no React re-renders.
 */
export function Explore() {
  const root = useRef<HTMLElement>(null);
  const universe = useRef<UniverseState>({ progress: 0, intro: 0 });
  const [mounted, setMounted] = useState(false);

  // Mount the (heavy) canvas shortly before it is needed, and keep it mounted.
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const state = universe.current;

        // Arrival: plays once as the section scrolls in, reverses if you go back.
        gsap
          .timeline({
            defaults: { ease: "expo.out" },
            scrollTrigger: {
              trigger: root.current,
              start: "top 72%",
              toggleActions: "play none none reverse",
            },
          })
          .fromTo(
            "[data-ex-label]",
            { opacity: 0, y: 14, filter: "blur(6px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.3 },
            0,
          )
          .fromTo(
            "[data-ex-word]",
            { yPercent: 118, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 1.5, stagger: 0.09 },
            0.12,
          )
          .fromTo(
            "[data-ex-line]",
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 1.3 },
            0.75,
          )
          .to(state, { intro: 1, duration: 3.2, ease: "power2.out" }, 0);

        // Journey: one scrubbed timeline; positions below are scroll progress.
        const dots = gsap.utils.toArray<HTMLElement>("[data-ex-dot]");
        const highlight = (progress: number) => {
          let active = 0;
          RAIL_STOPS.forEach((stop, index) => {
            if (progress >= stop) active = index;
          });
          dots.forEach((dot, index) => {
            dot.dataset.active = String(index === active);
          });
        };

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            onUpdate: (self) => highlight(self.progress),
          },
        });

        tl.to(state, { progress: 1, duration: 1 }, 0)
          .fromTo("[data-ex-fill]", { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0)
          // The seam into the hero melts away as the stage settles.
          .to("[data-ex-seam]", { autoAlpha: 0, duration: 0.07 }, 0)
          // Threshold copy leaves as the camera passes through the portal.
          .to(
            "[data-ex-panel='threshold']",
            { autoAlpha: 0, y: -48, duration: 0.05, ease: "power1.in" },
            threshold.range[1] - 0.05,
          );

        for (const chapter of chapters) {
          const [start, end] = chapter.range;
          const panel = `[data-ex-panel='${chapter.id}']`;
          const tint = `[data-ex-tint='${chapter.id}']`;
          tl.fromTo(panel, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.002 }, start)
            .fromTo(
              `${panel} [data-ex-item]`,
              { autoAlpha: 0, y: 28 },
              { autoAlpha: 1, y: 0, duration: 0.04, stagger: 0.008, ease: "power2.out" },
              start,
            )
            .to(panel, { autoAlpha: 0, y: -26, duration: 0.035, ease: "power1.in" }, end - 0.035)
            // Ambient colour follows the world on screen.
            .fromTo(tint, { opacity: 0 }, { opacity: 1, duration: 0.07 }, start - 0.04)
            .to(tint, { opacity: 0, duration: 0.07 }, end - 0.04);
        }

        // Convergence: copy arrives, and all three tints return together.
        const [convStart] = convergence.range;
        tl.fromTo(
          "[data-ex-panel='convergence']",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.002 },
          convStart,
        )
          .fromTo(
            "[data-ex-panel='convergence'] [data-ex-item]",
            { autoAlpha: 0, y: 28 },
            { autoAlpha: 1, y: 0, duration: 0.05, stagger: 0.01, ease: "power2.out" },
            convStart,
          )
          .to("[data-ex-tint]", { opacity: 0.75, duration: 0.07 }, convStart - 0.02);

        highlight(0);
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="explore"
      aria-label="Explore: enter the digital universe"
      className="relative motion-safe:h-[360svh] md:motion-safe:h-[450svh]"
    >
      <div className="relative h-svh overflow-hidden motion-safe:sticky motion-safe:top-0">
        {/* 3D universe (mounted lazily) */}
        <div aria-hidden className="absolute inset-0">
          {mounted ? <UniverseCanvas stateRef={universe} /> : null}
        </div>

        {/* Atmosphere: base midnight pool + a per-world tint that follows the chapter */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-screen bg-[radial-gradient(60%_50%_at_50%_45%,rgb(20_32_110/0.26),transparent_72%)]"
        />
        <div
          aria-hidden
          data-ex-tint="cognition"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen bg-[radial-gradient(45%_55%_at_72%_50%,rgb(34_211_238/0.16),transparent_70%)] max-md:bg-[radial-gradient(75%_40%_at_50%_30%,rgb(34_211_238/0.16),transparent_70%)]"
        />
        <div
          aria-hidden
          data-ex-tint="perception"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen bg-[radial-gradient(45%_55%_at_28%_50%,rgb(47_107_255/0.2),transparent_70%)] max-md:bg-[radial-gradient(75%_40%_at_50%_30%,rgb(47_107_255/0.2),transparent_70%)]"
        />
        <div
          aria-hidden
          data-ex-tint="creation"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen bg-[radial-gradient(45%_55%_at_72%_50%,rgb(139_92_246/0.2),transparent_70%)] max-md:bg-[radial-gradient(75%_40%_at_50%_30%,rgb(139_92_246/0.2),transparent_70%)]"
        />

        {/* Legibility scrims */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[30%] bg-gradient-to-t from-night/85 via-night/40 to-transparent md:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-night/80 via-night/35 to-transparent md:hidden"
        />

        {/* Seam into the hero: the stage arrives out of the hero's own night */}
        <div
          aria-hidden
          data-ex-seam
          className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-[36%] bg-gradient-to-b from-night via-night/70 via-35% to-transparent"
        />

        {/* Threshold */}
        <div data-ex-panel="threshold" className="absolute inset-0 z-10">
          <Container className="h-full">
            <div className="relative flex h-full flex-col items-center justify-center text-center motion-reduce:justify-start motion-reduce:pt-28">
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 h-[70svh] w-[min(96vw,66rem)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(3_4_10/0.6),rgb(3_4_10/0.28)_55%,transparent)] motion-reduce:top-[22svh]"
              />
              <p data-ex-label data-reveal className={cn(labelClass, "relative")}>
                <span aria-hidden className="hidden h-px w-10 bg-gradient-to-r from-transparent to-nexus-cyan/70 sm:block" />
                {threshold.label}
                <span aria-hidden className="hidden h-px w-10 bg-gradient-to-l from-transparent to-nexus-cyan/70 sm:block" />
              </p>
              <h2 className="relative mt-5 max-w-5xl font-display text-[clamp(2.5rem,7.4vw,6.5rem)] font-semibold leading-[0.96] tracking-[-0.04em] sm:mt-6 [@media(max-height:560px)]:mt-3 [@media(max-height:560px)]:text-[clamp(2rem,12svh,4rem)]">
                {threshold.headline.map((word, index) => (
                  <span key={word}>
                    <span className="-mt-[0.06em] inline-block overflow-hidden pb-[0.14em] pt-[0.06em] align-bottom">
                      <span data-ex-word data-reveal className={cn("inline-block", silverText)}>
                        {word}
                      </span>
                    </span>
                    {index < threshold.headline.length - 1 ? " " : null}
                  </span>
                ))}
              </h2>
              <p
                data-ex-line
                data-reveal
                className="relative mt-6 max-w-md text-base leading-relaxed text-foreground/75 sm:mt-7 sm:text-lg [@media(max-height:560px)]:mt-3 [@media(max-height:560px)]:text-sm"
              >
                {threshold.line}
              </p>
            </div>
          </Container>
        </div>

        {/* Chapters: one panel per world; copy sits opposite the world */}
        {chapters.map((chapter) => (
          <div
            key={chapter.id}
            data-ex-panel={chapter.id}
            className="absolute inset-0 z-10 motion-reduce:hidden"
          >
            <Container className="h-full">
              <div
                className={cn(
                  "flex h-full items-end pb-[max(2.5rem,9svh)] md:items-center md:pb-0",
                  chapter.side === "right" ? "md:justify-start" : "md:justify-end",
                )}
              >
                <div className="relative max-w-[26rem] md:max-w-md [text-shadow:0_0_26px_rgb(3_4_10/0.9)]">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -inset-x-14 -inset-y-16 -z-10 bg-[radial-gradient(closest-side,rgb(3_4_10/0.72),rgb(3_4_10/0.3)_60%,transparent)]"
                  />
                  <p
                    data-ex-item
                    data-reveal
                    className="mb-4 flex items-center gap-3 font-mono text-xs tracking-[0.3em]"
                    style={{ color: chapter.tint }}
                  >
                    <span>{chapter.index}</span>
                    <span aria-hidden className="h-px w-8 bg-current opacity-60" />
                    <span className="text-subtle">{String(chapters.length).padStart(2, "0")}</span>
                  </p>
                  <h3
                    data-ex-item
                    data-reveal
                    className={cn(
                      "font-display text-[clamp(2.75rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.04em]",
                      silverText,
                    )}
                  >
                    {chapter.title}
                  </h3>
                  <p
                    data-ex-item
                    data-reveal
                    className="mt-5 text-base leading-relaxed text-foreground/80 sm:text-lg"
                  >
                    {chapter.line}
                  </p>
                  <p
                    data-ex-item
                    data-reveal
                    className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[0.68rem] uppercase tracking-[0.24em]"
                    style={{ color: chapter.tint }}
                  >
                    {chapter.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </p>
                </div>
              </div>
            </Container>
          </div>
        ))}

        {/* Convergence */}
        <div data-ex-panel="convergence" className="absolute inset-0 z-10 motion-reduce:hidden">
          <Container className="h-full">
            <div className="relative flex h-full flex-col items-center justify-end pb-[max(2.5rem,8svh)] text-center [text-shadow:0_0_26px_rgb(3_4_10/0.9)]">
              <p data-ex-item data-reveal className={labelClass}>
                <span aria-hidden className="hidden h-px w-10 bg-gradient-to-r from-transparent to-nexus-cyan/70 sm:block" />
                {convergence.label}
                <span aria-hidden className="hidden h-px w-10 bg-gradient-to-l from-transparent to-nexus-cyan/70 sm:block" />
              </p>
              <h2
                data-ex-item
                data-reveal
                className={cn(
                  "mt-4 max-w-3xl font-display text-[clamp(1.9rem,4.6vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]",
                  silverText,
                )}
              >
                {convergence.title}
              </h2>
              <p
                data-ex-item
                data-reveal
                className="mt-4 max-w-md text-base leading-relaxed text-foreground/75 sm:text-lg"
              >
                {convergence.line}
              </p>
            </div>
          </Container>
        </div>

        {/* Progress rail (desktop) */}
        <div
          aria-hidden
          className="pointer-events-none absolute right-6 top-1/2 z-10 hidden h-44 w-2 -translate-y-1/2 md:motion-safe:block lg:right-10"
        >
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line-strong" />
          <span
            data-ex-fill
            className="absolute inset-y-0 left-1/2 w-px origin-top -translate-x-1/2 scale-y-0 bg-gradient-to-b from-nexus-cyan to-nexus-violet"
          />
          <div className="relative flex h-full flex-col items-center justify-between">
            {RAIL_STOPS.map((stop) => (
              <span
                key={stop}
                data-ex-dot
                data-active="false"
                className="size-[7px] rounded-full bg-night ring-1 ring-white/30 transition-[background-color,box-shadow,transform] duration-500 data-[active=true]:scale-125 data-[active=true]:bg-white data-[active=true]:shadow-[0_0_12px_rgb(127_230_247/0.8)] data-[active=true]:ring-white"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Reduced motion: no runway. The same copy, as ordinary readable cards. */}
      <div className="motion-safe:hidden">
        <Container className="space-y-5 py-16">
          {chapters.map((chapter) => (
            <article key={chapter.id} className="rounded-2xl border border-line bg-white/[0.03] p-6">
              <p className="font-mono text-xs tracking-[0.3em]" style={{ color: chapter.tint }}>
                {chapter.index}
              </p>
              <h3 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em]">{chapter.title}</h3>
              <p className="mt-3 text-foreground/80">{chapter.line}</p>
              <p
                className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[0.68rem] uppercase tracking-[0.24em]"
                style={{ color: chapter.tint }}
              >
                {chapter.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </p>
            </article>
          ))}
          <div className="pt-6 text-center">
            <h3 className="font-display text-3xl font-semibold tracking-[-0.03em]">{convergence.title}</h3>
            <p className="mt-3 text-foreground/75">{convergence.line}</p>
          </div>
        </Container>
      </div>
    </section>
  );
}
