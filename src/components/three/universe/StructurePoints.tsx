"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { pointFragment } from "../energy-sphere/shaders";
import { structureVertex } from "./shaders";
import { useUniverseUniforms, useWorld } from "./state";
import type { PointBuffers } from "./structures";

type StructurePointsProps = {
  buffers: PointBuffers;
  /** Point size in px at the reference viewing distance (before DPR). */
  size: number;
  alpha?: number;
  /** 0..1: how strongly the far side of the structure recedes. */
  depthCue?: number;
  /** Strength of the travelling energy pulses (0 disables). */
  pulse?: number;
  /** Pulses per full length of the structure. */
  pulseFreq?: number;
  pulseSpeed?: number;
  /** Glowing node: gently pulsing size. */
  node?: boolean;
  /** Filament mode: visibility grows along the structure with the world's reveal. */
  grow?: boolean;
  /** Distance points travel from when disassembled (world-local units). */
  spread?: number;
  /** Idle breathing amplitude (world-local units). */
  drift?: number;
  renderOrder?: number;
};

/**
 * One additive `THREE.Points` layer of a world: a single draw call. Shared
 * uniforms (time, pointer...) and the world's reveal / colours are passed by
 * reference, so one per-frame write drives every layer.
 *
 * Materials are built from constructor `args` on purpose: R3F copies the
 * entries of a `uniforms` prop, which would sever those shared references.
 */
export function StructurePoints({
  buffers,
  size,
  alpha = 1,
  depthCue = 0,
  pulse = 0,
  pulseFreq = 1,
  pulseSpeed = 0.12,
  node = false,
  grow = false,
  spread = 1.4,
  drift = 0.01,
  renderOrder = 0,
}: StructurePointsProps) {
  const shared = useUniverseUniforms();
  const world = useWorld();

  const materialArgs = useMemo(
    () =>
      [
        {
          vertexShader: structureVertex,
          fragmentShader: pointFragment,
          uniforms: {
            ...shared,
            uReveal: world.reveal,
            uColA: world.accent.uColA,
            uColB: world.accent.uColB,
            uSize: { value: size },
            uAlpha: { value: alpha },
            uDepthCue: { value: depthCue },
            uPulse: { value: pulse },
            uPulseFreq: { value: pulseFreq },
            uPulseSpeed: { value: pulseSpeed },
            uNode: { value: node ? 1 : 0 },
            uGrow: { value: grow ? 1 : 0 },
            uSpread: { value: grow ? 0 : spread },
            uDrift: { value: drift },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        },
      ] as [THREE.ShaderMaterialParameters],
    [shared, world, size, alpha, depthCue, pulse, pulseFreq, pulseSpeed, node, grow, spread, drift],
  );

  return (
    <points frustumCulled={false} renderOrder={renderOrder}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers.position, 3]} />
        <bufferAttribute attach="attributes-aRand" args={[buffers.rand, 4]} />
        <bufferAttribute attach="attributes-aData" args={[buffers.data, 4]} />
      </bufferGeometry>
      <shaderMaterial args={materialArgs} />
    </points>
  );
}
