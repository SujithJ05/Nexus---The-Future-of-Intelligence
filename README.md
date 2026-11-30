# NEXUS - The Future of Intelligence

Premium 3D interactive website. Next.js 16 / React 19 / TypeScript 5.9 / Tailwind CSS 4 /
React Three Fiber / GSAP + ScrollTrigger / Lenis / Framer Motion.

## Scripts

| Command             | Purpose                              |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Start the dev server (Turbopack)     |
| `npm run build`     | Production build                     |
| `npm run start`     | Serve the production build           |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | Generate route types + `tsc --noEmit` |

## Structure

```
src/
  app/            layout, page, globals.css (design tokens + utilities)
  components/
    layout/       Container, Section
    ui/           Button, GlassCard, Badge, GradientText, SectionHeading, Reveal, ScrollProgress
    three/        SceneCanvas (perf wrapper), Starfield, AmbientScene, AmbientBackground (lazy)
    providers/    Providers, SmoothScrollProvider (Lenis <-> GSAP ticker)
  sections/       page sections (foundation/ is a temporary showcase - delete when building the homepage)
  hooks/          useMediaQuery, useReducedMotion, usePointerParallax
  lib/            gsap (single plugin registration), motion (Framer variants), utils (cn)
  config/         site metadata, JS mirror of design tokens (for WebGL)
```

## Conventions

- Tokens live in `src/app/globals.css`; `src/config/theme.ts` mirrors them for WebGL only.
- Import GSAP only via `@/lib/gsap`. GSAP = scroll-driven/timelines, Framer Motion = component
  mount/hover/presence, `useFrame` = per-frame 3D.
- 3D is client-only and lazy: load scenes through `next/dynamic` with `ssr: false`.
- Respect `prefers-reduced-motion` (Lenis off, reveals skipped, 3D renders on demand).
