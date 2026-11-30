"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { Glow } from "../Glow";
import { StructurePoints } from "../StructurePoints";
import { createGyroscope } from "../structures";

/**
 * Cognition: a three-ring gyroscope around a luminous core.
 * The rings are nested gimbals: the outer ring spins about the vertical axis,
 * the middle ring (carried by it) tumbles about X, and the inner ring (carried
 * by the middle) turns about Z, so the whole instrument precesses like a real
 * gyroscope rather than three independent hoops.
 */
export function Cognition({ density }: { density: number }) {
  const reducedMotion = useReducedMotion();
  const outer = useRef<THREE.Group>(null);
  const middle = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);

  const parts = useMemo(() => createGyroscope(density), [density]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 6 : clock.elapsedTime;
    if (outer.current) outer.current.rotation.y = t * 0.18;
    if (middle.current) middle.current.rotation.x = t * 0.27;
    if (inner.current) inner.current.rotation.z = t * 0.38;
  });

  return (
    <>
      <Glow radius={1.35} alpha={0.85} hot={0.55} />
      <Glow radius={0.5} alpha={1} hot={1} />
      <StructurePoints buffers={parts.core} size={2.1} spread={0.8} />

      <group ref={outer}>
        <group rotation={[Math.PI / 2, 0, 0]}>
          <StructurePoints
            buffers={parts.outer}
            size={1.8}
            depthCue={1}
            pulse={1}
            pulseSpeed={0.09}
          />
        </group>

        <group ref={middle}>
          <StructurePoints
            buffers={parts.middle}
            size={1.7}
            depthCue={1}
            pulse={1}
            pulseSpeed={-0.12}
          />

          <group ref={inner}>
            <group rotation={[0, 0, Math.PI / 2]}>
              <StructurePoints
                buffers={parts.inner}
                size={1.6}
                depthCue={1}
                pulse={1.1}
                pulseSpeed={0.15}
              />
            </group>
          </group>
        </group>
      </group>
    </>
  );
}
