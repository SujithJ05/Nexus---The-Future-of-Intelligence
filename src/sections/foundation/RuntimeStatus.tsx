"use client";

import { motion } from "framer-motion";
import { Boxes, Gauge, MousePointer2, Orbit, Sparkles, type LucideIcon } from "lucide-react";

import { GlassCard } from "@/components/ui/GlassCard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { fadeUp, staggerContainer } from "@/lib/motion";

type Check = { icon: LucideIcon; label: string; detail: string };

/**
 * Foundation-only: lists the runtime systems wired up. Uses Framer Motion for
 * mount choreography and proves hydration-safe media-query hooks work.
 * Delete together with the rest of `sections/foundation` once the real
 * homepage exists.
 */
export function RuntimeStatus() {
  const reducedMotion = useReducedMotion();

  const checks: Check[] = [
    { icon: Orbit, label: "Three.js / R3F", detail: "Ambient starfield, lazy-loaded, client-only" },
    { icon: Gauge, label: "GSAP + ScrollTrigger", detail: "Scroll reveals and the top progress bar" },
    {
      icon: MousePointer2,
      label: "Lenis smooth scroll",
      detail: reducedMotion ? "Off - reduced motion requested" : "On - synced to GSAP ticker",
    },
    { icon: Sparkles, label: "Framer Motion", detail: "Mount choreography (this list)" },
    { icon: Boxes, label: "Tailwind 4 tokens", detail: "Colors, fonts, glass and glow utilities" },
  ];

  return (
    <motion.ul
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      variants={staggerContainer(0.08)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-10% 0px" }}
    >
      {checks.map(({ icon: Icon, label, detail }) => (
        <motion.li key={label} variants={fadeUp}>
          <GlassCard className="flex h-full items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-nexus-cyan/10 text-nexus-cyan">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-display text-lg font-medium">{label}</p>
              <p className="mt-1 text-sm text-muted">{detail}</p>
            </div>
          </GlassCard>
        </motion.li>
      ))}
    </motion.ul>
  );
}
