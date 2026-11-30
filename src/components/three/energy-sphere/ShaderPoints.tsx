"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { pointFragment } from "./shaders";
import type { SphereUniforms } from "./uniforms";

type ShaderPointsProps = {
  vertexShader: string;
  shared: SphereUniforms;
  /** Per-layer tuning, merged over the shared uniforms. */
  size: number;
  alpha: number;
  inner?: boolean;
  position: Float32Array;
  rand: Float32Array;
  /** Present only for orbiting layers. */
  orbit?: Float32Array;
  renderOrder?: number;
  rotation?: [number, number, number];
};

/**
 * Additive, depth-write-free `THREE.Points` driven by a custom vertex shader
 * and the sphere's shared uniforms. One draw call per layer.
 */
export function ShaderPoints({
  vertexShader,
  shared,
  size,
  alpha,
  inner = false,
  position,
  rand,
  orbit,
  renderOrder = 0,
  rotation,
}: ShaderPointsProps) {
  // Built via constructor `args` so the shared uniform objects stay shared by
  // reference (R3F would copy entries of a `uniforms` prop; see EnergySphere).
  const materialArgs = useMemo(
    () =>
      [
        {
          vertexShader,
          fragmentShader: pointFragment,
          uniforms: {
            ...shared,
            uSize: { value: size },
            uAlpha: { value: alpha },
            uInner: { value: inner ? 1 : 0 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        },
      ] as [THREE.ShaderMaterialParameters],
    [vertexShader, shared, size, alpha, inner],
  );

  return (
    <points frustumCulled={false} renderOrder={renderOrder} rotation={rotation}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[position, 3]} />
        <bufferAttribute attach="attributes-aRand" args={[rand, 4]} />
        {orbit ? <bufferAttribute attach="attributes-aOrbit" args={[orbit, 4]} /> : null}
      </bufferGeometry>
      <shaderMaterial args={materialArgs} />
    </points>
  );
}
