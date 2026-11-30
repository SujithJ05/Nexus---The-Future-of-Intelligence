"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef } from "react";

import { Container } from "@/components/layout/Container";
import type { SphereState } from "@/components/three/energy-sphere/uniforms";
import { Button } from "@/components/ui/Button";
import { gsap, useGSAP } from "@/lib/gsap";

// Three.js + R3F + postprocessing are code-split and never run on the server.
const HeroCanvas = dynamic(() => import("@/components/three/HeroCanvas"), { ssr: false });

const HEADLINE = ["Beyond", "What", "You", "Imagine."];

/**
 * Homepage hero.
 *
 * Animation ownership:
 *  - GSAP drives everything here: the load-in timeline (text, sphere entrance)
 *    and a scrubbed ScrollTrigger timeline across the hero's scroll runway.
 *  - The sphere never re-renders React: GSAP tweens plain numbers on
 *    `sphereState`, and the R3F frame loop reads them.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const sphereState = useRef<SphereState>({ entrance: 0, scroll: 0 });

  const entranceTween = useRef<gsap.core.Tween | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Load-in. (The sphere's entrance is started from `handleReady`.)
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .fromTo(
            "[data-hero-label]",
            { opacity: 0, y: 14, filter: "blur(6px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.4 },
            0.9,
          )
          .fromTo(
            "[data-hero-word]",
            { yPercent: 118, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 1.5, stagger: 0.09 },
            1.05,
          )
          .fromTo(
            "[data-hero-copy]",
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 1.3 },
            1.6,
          )
          .fromTo(
            "[data-hero-cta]",
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 1.3 },
            1.78,
          )
          .fromTo("[data-hero-cue]", { opacity: 0 }, { opacity: 1, duration: 1.6 }, 2.4);

        // Scroll: content lifts away while the sphere swells and disperses.
        gsap
          .timeline({
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
            },
          })
          .to(content.current, { yPercent: -16, opacity: 0, ease: "none", duration: 0.55 }, 0)
          .to(cue.current, { opacity: 0, ease: "none", duration: 0.15 }, 0)
          .to(sphereState.current, { scroll: 1, ease: "none", duration: 1 }, 0);
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  // Called by the canvas once the GPU is warm (shaders compiled, first frames drawn).
  const handleReady = useCallback(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      sphereState.current.entrance = 1;
      return;
    }
    entranceTween.current = gsap.to(sphereState.current, {
      entrance: 1,
      duration: 3.4,
      delay: 0.1,
      ease: "expo.out",
    });
  }, []);

  useEffect(() => () => void entranceTween.current?.kill(), []);

  return (
    // The tall wrapper is the scroll runway; the stage inside stays pinned.
    <section
      ref={root}
      id="hero"
      aria-label="NEXUS hero"
      className="relative h-svh motion-safe:h-[175svh]"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* 3D scene */}
        <div aria-hidden className="absolute inset-0">
          <HeroCanvas stateRef={sphereState} onReady={handleReady} />
        </div>

        {/* Atmosphere: soft midnight/violet light pools, screen-blended over the scene */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-screen bg-[radial-gradient(60%_50%_at_50%_40%,rgb(20_32_110/0.38),transparent_72%),radial-gradient(40%_35%_at_82%_8%,rgb(139_92_246/0.12),transparent_70%),radial-gradient(40%_35%_at_14%_92%,rgb(47_107_255/0.1),transparent_70%)]"
        />

        {/* Legibility: the sphere settles into the dark beneath the copy */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-night via-night/85 via-40% to-transparent"
        />

        {/* Soft dark pocket behind the copy so type stays crisp over bright particles */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[4svh] left-1/2 h-[62svh] w-[min(92vw,64rem)] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(3_4_10/0.62),rgb(3_4_10/0.3)_55%,transparent)]"
        />

        <Container className="relative z-10 h-full">
          <div
            ref={content}
            className="flex h-full flex-col items-center justify-end pb-[max(1.5rem,7svh)] text-center will-change-transform"
          >
            <p
              data-hero-label
              data-reveal
              className="flex items-center gap-4 font-mono text-[0.68rem] uppercase tracking-[0.26em] text-[#7fe6f7] [text-shadow:0_0_14px_rgb(3_4_10),0_0_2px_rgb(3_4_10)] sm:text-xs sm:tracking-[0.34em]"
            >
              <span aria-hidden className="hidden h-px w-10 bg-gradient-to-r from-transparent to-nexus-cyan/70 sm:block" />
              The Next Dimension of Intelligence
              <span aria-hidden className="hidden h-px w-10 bg-gradient-to-l from-transparent to-nexus-cyan/70 sm:block" />
            </p>

            <h1 className="mt-5 max-w-5xl font-display text-[clamp(2.25rem,min(max(2.75rem,8.4vw),12.5svh),7.25rem)] font-semibold leading-[0.96] tracking-[-0.04em] sm:mt-6 [@media(max-height:560px)]:mt-3">
              {HEADLINE.map((word, index) => (
                <span key={word}>
                  <span className="-mt-[0.06em] inline-block overflow-hidden pb-[0.14em] pt-[0.06em] align-bottom">
                    <span
                      data-hero-word
                      data-reveal
                      className="inline-block bg-gradient-to-b from-white from-40% to-foreground/55 bg-clip-text text-transparent"
                    >
                      {word}
                    </span>
                  </span>
                  {index < HEADLINE.length - 1 ? " " : null}
                </span>
              ))}
            </h1>

            <p
              data-hero-copy
              data-reveal
              className="mt-6 max-w-md text-base leading-relaxed text-foreground/75 sm:mt-7 sm:max-w-lg sm:text-lg [@media(max-height:560px)]:mt-3 [@media(max-height:560px)]:text-sm"
            >
              Explore a new dimension where intelligence meets imagination.
            </p>

            <div data-hero-cta data-reveal className="mt-8 sm:mt-10 [@media(max-height:560px)]:mt-4">
              <Button href="#explore" variant="light" size="lg">
                Explore the Experience
                <ArrowRight
                  className="size-4 transition-transform duration-300 ease-cinematic group-hover:translate-x-1"
                  aria-hidden
                />
              </Button>
            </div>
          </div>
        </Container>

        {/* Scroll cue (desktop only) */}
        <div
          ref={cue}
          aria-hidden
          className="pointer-events-none absolute bottom-[max(2.5rem,7svh)] right-12 z-10 hidden lg:block"
        >
          <div data-hero-cue data-reveal className="flex flex-col items-center gap-3">
            <span className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-subtle [writing-mode:vertical-rl]">
              Scroll
            </span>
            <span className="relative block h-12 w-px overflow-hidden bg-line-strong">
              <span className="animate-scroll-cue absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-nexus-cyan to-transparent" />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
