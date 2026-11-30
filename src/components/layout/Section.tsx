import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { Container } from "./Container";

type SectionProps = ComponentProps<"section"> & {
  /** Make the section at least one viewport tall. */
  fullHeight?: boolean;
  /** Extra classes for the inner Container. */
  containerClassName?: string;
};

/** Vertical-rhythm wrapper for page sections. */
export function Section({
  fullHeight = false,
  className,
  containerClassName,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(
        "relative py-20 sm:py-28 lg:py-32",
        fullHeight && "flex min-h-dvh items-center",
        className,
      )}
      {...props}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
