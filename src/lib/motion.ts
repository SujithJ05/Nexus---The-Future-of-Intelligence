import type { Transition, Variants } from "framer-motion";

/** Shared Framer Motion primitives. Keeps component-level motion consistent. */

/** Cinematic ease-out, matches `--ease-cinematic` in globals.css. */
export const easeCinematic = [0.22, 1, 0.36, 1] as const;

export const transitionBase: Transition = {
  duration: 0.7,
  ease: easeCinematic,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: transitionBase },
};

export const staggerContainer = (stagger = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren } },
});
