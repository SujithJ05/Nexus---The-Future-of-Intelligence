"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

/**
 * With `frameloop="demand"` nothing renders unless something invalidates.
 * Request a couple of frames after mount and whenever the canvas size or pixel
 * ratio changes, so effect chains (postprocessing) have a chance to settle and
 * static scenes (reduced motion) always paint.
 */
function InvalidateOnChange() {
  const invalidate = useThree((state) => state.invalidate);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      invalidate();
      frame = requestAnimationFrame(() => invalidate());
    });
    return () => cancelAnimationFrame(frame);
  }, [invalidate, size, dpr]);

  return null;
}

type SceneCanvasProps = Omit<CanvasProps, "frameloop" | "dpr" | "className"> & {
  className?: string;
  /** Upper bound for the device pixel ratio. Lowered automatically if frames drop. */
  maxDpr?: number;
};

/**
 * Performance-conscious R3F canvas wrapper used by every scene.
 *  - Render loop stops entirely while the canvas is off-screen.
 *  - Renders on demand (no continuous loop) when reduced motion is requested.
 *  - Device pixel ratio is capped, and stepped down at runtime if the frame
 *    rate drops (drei `PerformanceMonitor`), then back up when it recovers.
 *  - Antialiasing is off (better with postprocessing; particles don't need it).
 * Must only be rendered on the client (load via `next/dynamic` with ssr:false).
 */
export function SceneCanvas({
  className,
  children,
  gl,
  maxDpr = 1.75,
  ...props
}: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [dpr, setDpr] = useState(maxDpr);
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
        dpr={Math.min(dpr, maxDpr)}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: "high-performance",
          ...gl,
        }}
        {...props}
      >
        <PerformanceMonitor
          onChange={({ factor }) =>
            // Quarter-step the DPR between 1 and maxDpr to avoid thrashing.
            setDpr(Math.round((1 + (maxDpr - 1) * factor) * 4) / 4)
          }
          onFallback={() => setDpr(1)}
          flipflops={3}
        >
          <InvalidateOnChange />
          {children}
        </PerformanceMonitor>
      </Canvas>
    </div>
  );
}
