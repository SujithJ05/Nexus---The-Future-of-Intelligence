"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { Glow } from "./Glow";
import { StructurePoints } from "./StructurePoints";
import { createPortalRing } from "./structures";

/**
 * The threshold: three concentric particle rings (echoing the hero sphere's
 * orbit rings) with a soft backlight. The camera flies straight through it.
 * Rings are authored in the XY plane, facing the camera's approach.
 */
export function Portal({ density }: { density: number }) {
  const reducedMotion = useReducedMotion();
  const spin = useRef<THREE.Group>(null);

  const rings = useMemo(() => {
    const n = (count: number) => Math.max(40, Math.round(count * density));
    return {
      main: createPortalRing(n(2600), 4.2, 0.035, 72, 0x4e505f31),
      outer: createPortalRing(n(1000), 5.6, 0.07, 96, 0x4e505f32),
      inner: createPortalRing(n(800), 3.0, 0.03, 48, 0x4e505f33),
    };
  }, [density]);

  useFrame(({ clock }) => {
    if (spin.current) spin.current.rotation.z = reducedMotion ? 0 : clock.elapsedTime * 0.045;
  });

  return (
    <>
      <Glow radius={6.5} alpha={0.4} hot={0.1} />
      <group ref={spin}>
        <StructurePoints
          buffers={rings.main}
          size={2.4}
          pulse={1}
          pulseSpeed={0.08}
          spread={2.6}
        />
        <StructurePoints
          buffers={rings.outer}
          size={1.8}
          alpha={0.8}
          pulse={0.8}
          pulseSpeed={-0.06}
          spread={3.4}
        />
        <StructurePoints
          buffers={rings.inner}
          size={1.85}
          alpha={0.85}
          pulse={0.9}
          pulseSpeed={0.11}
          spread={2.2}
        />
      </group>
    </>
  );
}
