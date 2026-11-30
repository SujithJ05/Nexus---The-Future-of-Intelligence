import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** NEXUS wordmark with a small orbital mark. Server-component safe. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-6 text-foreground transition-transform duration-700 ease-cinematic group-hover:rotate-[120deg]"
        fill="none"
        aria-hidden
      >
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.4" />
        <ellipse
          cx="12"
          cy="12"
          rx="10.5"
          ry="4.4"
          transform="rotate(-35 12 12)"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <circle cx="19.4" cy="6.2" r="1.7" className="fill-nexus-cyan" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[0.28em] text-foreground">
        {siteConfig.name}
      </span>
    </Link>
  );
}
