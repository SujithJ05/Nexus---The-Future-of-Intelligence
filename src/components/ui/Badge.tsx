import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs uppercase tracking-[0.14em]",
  {
    variants: {
      tone: {
        neutral: "glass text-muted",
        cyan: "border border-nexus-cyan/30 bg-nexus-cyan/10 text-nexus-cyan",
        blue: "border border-nexus-blue/30 bg-nexus-blue/10 text-nexus-blue",
        violet: "border border-nexus-violet/30 bg-nexus-violet/10 text-nexus-violet",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ tone, className, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
