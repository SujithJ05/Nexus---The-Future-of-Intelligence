"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type SceneCanvasProps = Omit<CanvasProps, "frameloop" | "dpr" | "className"> & {
  className?: string;
};

/**
 * Performance-conscious R3F canvas wrapper used by every scene.
 *  - Render loop stops entirely while the canvas is off-screen.
 *  - Renders on demand (no continuous loop) when reduced motion is requested.
 *  - Device pixel ratio is capped to avoid fill-rate blowups on hi-dpi screens.
 *  - Antialiasing is off (better with postprocessing; stars don't need it).
 * Must only be rendered on the client (load via `next/dynamic` with ssr:false).
 */
export function SceneCanvas({ className, children, gl, ...props }: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={cn("size-full", className)}>
      <Canvas
        frameloop={!inView ? "never" : reducedMotion ? "demand" : "always"}
        dpr={[1, 1.75]}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
          ...gl,
        }}
        {...props}
      >
        {children}
      </Canvas>
    </div>
  );
}
