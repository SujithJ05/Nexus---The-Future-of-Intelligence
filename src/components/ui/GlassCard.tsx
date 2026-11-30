import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const glassCardVariants = cva("relative overflow-hidden rounded-2xl", {
  variants: {
    variant: {
      default: "glass",
      strong: "glass-strong",
    },
    padding: {
      none: "",
      sm: "p-4 sm:p-5",
      md: "p-6 sm:p-7",
      lg: "p-8 sm:p-10",
    },
    glow: {
      none: "",
      blue: "shadow-glow-blue",
      cyan: "shadow-glow-cyan",
      violet: "shadow-glow-violet",
    },
  },
  defaultVariants: { variant: "default", padding: "md", glow: "none" },
});

export type GlassCardProps = ComponentProps<"div"> &
  VariantProps<typeof glassCardVariants>;

/** Glassmorphism surface. Server-component safe. */
export function GlassCard({
  variant,
  padding,
  glow,
  className,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(glassCardVariants({ variant, padding, glow }), className)}
      {...props}
    />
  );
}
