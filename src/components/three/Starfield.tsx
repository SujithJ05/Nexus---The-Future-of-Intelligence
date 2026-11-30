"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { palette } from "@/config/theme";
import { usePointerParallax } from "@/hooks/usePointerParallax";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type StarfieldProps = {
  /** Star count on desktop. Mobile viewports use roughly a third. */
  count?: number;
  /** Minimum / maximum distance of stars from the origin. */
  radius?: [number, number];
};

/** Small deterministic PRNG so geometry generation is pure and reproducible. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft round sprite so points render as glows, not hard squares. */
function createStarTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.25, "rgba(255,255,255,0.55)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const DEFAULT_RADIUS: [number, number] = [4, 24];

const STAR_COLORS = [palette.white, palette.white, palette.cyan, palette.blue, palette.violet];

/**
 * Ambient starfield: a single `THREE.Points` draw call with per-star colour.
 * Slow drift plus subtle pointer parallax; fully static under reduced motion.
 */
export function Starfield({ count = 3500, radius = DEFAULT_RADIUS }: StarfieldProps) {
  const group = useRef<THREE.Group>(null);
  const viewportWidth = useThree((state) => state.size.width);
  const reducedMotion = useReducedMotion();
  const pointer = usePointerParallax(!reducedMotion);

  const isMobile = viewportWidth < 768;
  const starCount = isMobile ? Math.round(count / 3) : count;

  const { positions, colors } = useMemo(() => {
    const random = mulberry32(0x4e455855); // "NEXU"
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const color = new THREE.Color();
    const [minR, maxR] = radius;

    for (let i = 0; i < starCount; i++) {
      // Uniform direction on a sphere, radius biased outward for depth.
      const u = random() * 2 - 1;
      const theta = random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = minR + (maxR - minR) * Math.cbrt(random());
      positions.set([r * s * Math.cos(theta), r * u, r * s * Math.sin(theta)], i * 3);

      color.set(STAR_COLORS[Math.floor(random() * STAR_COLORS.length)]);
      // Dim most stars so only a few pop; keeps it ambient, not busy.
      color.multiplyScalar(0.35 + random() * 0.65);
      colors.set([color.r, color.g, color.b], i * 3);
    }
    return { positions, colors };
  }, [starCount, radius]);

  const texture = useMemo(() => createStarTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g || reducedMotion) return;
    g.rotation.y += delta * 0.012;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.current.y * 0.06, 2, delta);
    g.position.x = THREE.MathUtils.damp(g.position.x, pointer.current.x * 0.25, 2, delta);
  });

  return (
    <group ref={group}>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={texture}
          size={isMobile ? 0.14 : 0.11}
          sizeAttenuation
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
