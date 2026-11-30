import { ArrowRight } from "lucide-react";

import { Section } from "@/components/layout/Section";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientText } from "@/components/ui/GradientText";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { siteConfig } from "@/config/site";

import { RuntimeStatus } from "./RuntimeStatus";

const swatches = [
  { name: "night", className: "bg-night" },
  { name: "midnight", className: "bg-midnight" },
  { name: "nexus-blue", className: "bg-nexus-blue" },
  { name: "nexus-cyan", className: "bg-nexus-cyan" },
  { name: "nexus-violet", className: "bg-nexus-violet" },
  { name: "foreground", className: "bg-foreground" },
];

const fonts = [
  { name: "Space Grotesk", role: "Display", className: "font-display text-3xl font-semibold" },
  { name: "Inter", role: "Body", className: "font-sans text-3xl" },
  { name: "JetBrains Mono", role: "Technical", className: "font-mono text-3xl" },
];

/**
 * TEMPORARY. A minimal page that exercises the design tokens, fonts, UI
 * primitives and animation/3D pipelines. Replace with the real homepage
 * sections and delete this folder.
 */
export function FoundationShowcase() {
  return (
    <>
      <Section fullHeight>
        <div className="flex flex-col items-start gap-8">
          <Badge tone="cyan">Foundation / v0.1</Badge>
          <h1 className="font-display text-6xl font-semibold tracking-tight sm:text-7xl lg:text-9xl">
            <GradientText>{siteConfig.name}</GradientText>
          </h1>
          <p className="max-w-xl text-lg text-muted sm:text-xl">{siteConfig.tagline}.</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" href="#tokens">
              Inspect tokens <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button size="lg" variant="glass" href="#runtime">
              Runtime checks
            </Button>
          </div>
        </div>
      </Section>

      <Section id="tokens" className="space-y-14">
        <Reveal>
          <SectionHeading
            eyebrow="Design tokens"
            title="Color and typography"
            description="Deep black and midnight surfaces with electric blue, cyan and violet accents."
          />
        </Reveal>
        <Reveal>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {swatches.map((swatch) => (
              <GlassCard key={swatch.name} padding="sm" className="space-y-3">
                <div className={`${swatch.className} h-16 rounded-lg border border-line`} />
                <p className="font-mono text-xs text-muted">{swatch.name}</p>
              </GlassCard>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {fonts.map((font) => (
              <GlassCard key={font.name} variant="strong" className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-nexus-cyan">
                  {font.role}
                </p>
                <p className={font.className}>{font.name}</p>
                <p className="text-sm text-muted">The future of intelligence.</p>
              </GlassCard>
            ))}
          </div>
        </Reveal>
      </Section>

      <Section id="runtime" className="space-y-14 pb-40">
        <Reveal>
          <SectionHeading
            eyebrow="Runtime"
            title="Systems online"
            description="Everything the homepage will build on is wired up and running."
          />
        </Reveal>
        <RuntimeStatus />
      </Section>
    </>
  );
}
