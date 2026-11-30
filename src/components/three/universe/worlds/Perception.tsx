"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";

import { useReducedMotion } from "@/hooks/useReducedMotion";

import { Glow } from "../Glow";
import { StructurePoints } from "../StructurePoints";
import { createLattice } from "../structures";

/**
 * Perception: a geodesic lattice (42 nodes, 120 edges) enclosing a smaller
 * icosahedron, tied together by radial spokes. Pulses of light travel along
 * every edge independently, and the nodes breathe.
 */
export function Perception({ density }: { density: number }) {
  const reducedMotion = useReducedMotion();
  const body = useRef<THREE.Group>(null);

  const parts = useMemo(() => createLattice(density), [density]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 6 : clock.elapsedTime;
    if (!body.current) return;
    body.current.rotation.y = t * 0.1;
    body.current.rotation.x = Math.sin(t * 0.07) * 0.18 + 0.12;
  });

  return (
    <>
      <Glow radius={0.95} alpha={0.55} hot={0.45} />
      <group ref={body}>
        <StructurePoints
          buffers={parts.shell}
          size={1.85}
          depthCue={0.6}
          pulse={1.2}
          pulseSpeed={0.16}
        />
        <StructurePoints
          buffers={parts.inner}
          size={1.6}
          depthCue={0.6}
          pulse={1.1}
          pulseSpeed={-0.2}
        />
        <StructurePoints
          buffers={parts.spokes}
          size={1.4}
          depthCue={0.5}
          pulse={1}
          pulseSpeed={0.22}
        />
        <StructurePoints buffers={parts.nodes} size={6} node depthCue={0.5} spread={1} />
      </group>
    </>
  );
}
