"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { Glow } from "../Glow";
import { StructurePoints } from "../StructurePoints";
import { createKnot } from "../structures";

/**
 * Creation: a (2,3) torus knot drawn as a hollow particle tube with a hot
 * centre filament, wrapped by two complementary helices (half a turn apart)
 * joined by sparse rungs.
 */
export function Creation({ density }: { density: number }) {
  const reducedMotion = useReducedMotion();
  const body = useRef<THREE.Group>(null);

  const parts = useMemo(() => createKnot(density), [density]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 6 : clock.elapsedTime;
    if (!body.current) return;
    body.current.rotation.y = t * 0.12;
    body.current.rotation.x = 0.35 + Math.sin(t * 0.09) * 0.14;
  });

  return (
    <>
      <Glow radius={0.9} alpha={0.45} hot={0.3} />
      <group ref={body}>
        <StructurePoints
          buffers={parts.tube}
          size={1.7}
          depthCue={0.35}
          pulse={0.7}
          pulseFreq={3}
          pulseSpeed={0.08}
        />
        <StructurePoints
          buffers={parts.spine}
          size={1.4}
          depthCue={0.35}
          pulse={1.4}
          pulseFreq={2}
          pulseSpeed={0.14}
        />
        <StructurePoints
          buffers={parts.strandA}
          size={1.8}
          depthCue={0.35}
          pulse={1}
          pulseFreq={2}
          pulseSpeed={0.12}
        />
        <StructurePoints
          buffers={parts.strandB}
          size={1.8}
          depthCue={0.35}
          pulse={1}
          pulseFreq={2}
          pulseSpeed={-0.12}
        />
        <StructurePoints buffers={parts.rungs} size={1} alpha={0.8} depthCue={0.35} />
      </group>
    </>
  );
}
