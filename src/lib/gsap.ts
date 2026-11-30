import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

/**
 * Single registration point for GSAP. Always import gsap, ScrollTrigger and
 * useGSAP from here (never from "gsap" directly) so plugins are registered
 * exactly once. Client-side only: import from Client Components.
 *
 * Division of labour across animation libraries:
 *  - GSAP + ScrollTrigger: scroll-driven animation and timelines.
 *  - Framer Motion: component-level mount / hover / presence / layout motion.
 *  - useFrame (R3F): per-frame 3D animation.
 */
gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, ScrollTrigger, useGSAP };
