import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  /** Heading element to render; pick to preserve document outline. */
  as?: "h1" | "h2" | "h3";
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  as: Heading = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <header
      className={cn(
        "flex max-w-3xl flex-col gap-4",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      {eyebrow ? (
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-nexus-cyan">
          {eyebrow}
        </p>
      ) : null}
      <Heading className="text-4xl font-semibold sm:text-5xl lg:text-6xl">{title}</Heading>
      {description ? (
        <p className="text-base text-muted sm:text-lg">{description}</p>
      ) : null}
    </header>
  );
}
