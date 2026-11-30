"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Logo } from "@/components/ui/Logo";
import { navLinks } from "@/config/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { easeCinematic } from "@/lib/motion";

const linkClass =
  "rounded-full px-4 py-2 text-sm text-muted transition-colors duration-300 hover:bg-white/[0.06] hover:text-foreground";

/**
 * Floating glass navigation.
 *  - GSAP: entrance + a "scrolled" state toggle (ScrollTrigger).
 *  - Framer Motion: the mobile menu panel's mount/unmount (AnimatePresence).
 */
export function Navbar() {
  const bar = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          bar.current,
          { opacity: 0, y: -28 },
          { opacity: 1, y: 0, duration: 1.4, delay: 0.5, ease: "expo.out" },
        );
      });

      const trigger = ScrollTrigger.create({
        start: 24,
        end: "max",
        onToggle: (self) => {
          if (bar.current) bar.current.dataset.scrolled = String(self.isActive);
        },
      });

      return () => {
        mm.revert();
        trigger.kill();
      };
    },
    { scope: bar },
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6 sm:pt-5">
      <div
        ref={bar}
        data-reveal
        data-scrolled="false"
        className="relative mx-auto max-w-5xl"
      >
        <nav
          aria-label="Primary"
          className="flex items-center justify-between rounded-full border border-line-strong bg-midnight/80 py-2 pl-5 pr-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_10px_36px_-10px_rgb(0_0_0/0.85)] backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color] duration-500 sm:pl-6 sm:pr-3 [[data-scrolled=true]_&]:bg-night/90"
        >
          <Logo />

          <ul className="hidden items-center gap-1 sm:flex">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClass}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-white/[0.06] sm:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </nav>

        <AnimatePresence>
          {open ? (
            <motion.div
              id="mobile-menu"
              key="mobile-menu"
              className="glass-strong absolute inset-x-0 top-full mt-2 origin-top rounded-3xl p-2 sm:hidden"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.35, ease: easeCinematic }}
            >
              <ul className="flex flex-col">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-2xl px-4 py-3.5 font-display text-lg text-foreground transition-colors hover:bg-white/[0.06]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
