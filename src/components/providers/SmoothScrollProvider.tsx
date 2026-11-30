"use client";

import Lenis from "lenis";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const LenisContext = createContext<RefObject<Lenis | null> | null>(null);

/**
 * Smooth scrolling via Lenis, driven by GSAP's ticker so Lenis and
 * ScrollTrigger share one requestAnimationFrame loop (no duplicate loops, no
 * scroll/animation drift). Disabled entirely for users who prefer reduced
 * motion, who get native scrolling.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({ autoRaf: false });
    lenisRef.current = lenis;

    // Keep ScrollTrigger in sync with Lenis' virtual scroll position.
    lenis.on("scroll", ScrollTrigger.update);

    // Drive Lenis from GSAP's ticker (GSAP time is in seconds, Lenis wants ms).
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // Prevent GSAP from "catching up" after lag, which causes scroll jumps.
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33); // restore GSAP defaults
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}

/**
 * Ref to the active Lenis instance (null while disabled or before mount).
 * Read `.current` inside event handlers / effects, e.g. for anchor scrolling:
 * `useLenis().current?.scrollTo("#section")`.
 */
export function useLenis() {
  const ctx = useContext(LenisContext);
  if (!ctx) throw new Error("useLenis must be used within <SmoothScrollProvider>");
  return ctx;
}
