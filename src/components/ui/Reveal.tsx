"use client";

import { useRef, type ComponentProps } from "react";

import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type RevealProps = ComponentProps<"div"> & {
  /** Initial vertical offset in px. */
  y?: number;
  /** Delay in seconds. */
  delay?: number;
};

/**
 * Scroll-triggered fade/rise reveal (GSAP + ScrollTrigger). Plays once when the
 * element enters the viewport. Initial hidden state comes from CSS
 * (`[data-reveal]`), so there is no flash of content before hydration; nothing
 * is hidden or animated when the user prefers reduced motion.
 */
export function Reveal({ y = 32, delay = 0, className, children, ...props }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ref.current,
          { opacity: 0, y },
          {
            opacity: 1,
            y: 0,
            duration: 1,
            delay,
            ease: "power3.out",
            scrollTrigger: { trigger: ref.current, start: "top 88%", once: true },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [y, delay] },
  );

  return (
    <div ref={ref} data-reveal className={cn(className)} {...props}>
      {children}
    </div>
  );
}
