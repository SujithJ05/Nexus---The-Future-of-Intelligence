"use client";

import { useMemo } from "react";
import * as THREE from "three";

import { glowFragment, glowVertex } from "./shaders";
import { useUniverseUniforms, useWorld } from "./state";

type GlowProps = {
  /** Radius in world units. */
  radius: number;
  alpha?: number;
  /** How white-hot the very centre is (0 = pure accent colour). */
  hot?: number;
  position?: [number, number, number];
};

/**
 * Soft camera-facing glow in the world's accent colour. Used for the luminous
 * cores and the portal's backlight. Additive, no depth write.
 */
export function Glow({ radius, alpha = 1, hot = 0.5, position }: GlowProps) {
  const shared = useUniverseUniforms();
  const world = useWorld();

  const materialArgs = useMemo(
    () =>
      [
        {
          vertexShader: glowVertex,
          fragmentShader: glowFragment,
          uniforms: {
            uTime: shared.uTime,
            uReveal: world.reveal,
            uColor: world.accent.uColA,
            uSize: { value: radius },
            uAlpha: { value: alpha },
            uHot: { value: hot },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        },
      ] as [THREE.ShaderMaterialParameters],
    [shared, world, radius, alpha, hot],
  );

  return (
    <mesh frustumCulled={false} position={position} renderOrder={1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial args={materialArgs} />
    </mesh>
  );
}
