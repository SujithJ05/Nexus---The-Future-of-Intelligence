"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePointerParallax } from "@/hooks/usePointerParallax";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import {
  createInnerBuffers,
  createOrbitBuffers,
  createSurfaceBuffers,
} from "./geometry";
import { ShaderPoints } from "./ShaderPoints";
import {
  coreFragment,
  coreVertex,
  haloFragment,
  orbitVertex,
  surfaceVertex,
} from "./shaders";
import {
  createSharedUniforms,
  setFrameUniforms,
  setPointerUniforms,
  type SphereState,
} from "./uniforms";

type EnergySphereProps = {
  /** Page-driven values (entrance / scroll), written by GSAP, read per frame. */
  stateRef: RefObject<SphereState>;
};

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

/**
 * The NEXUS energy sphere.
 *
 * Layers (back to front):
 *   1. Atmosphere halo   - back-faced shell, fresnel-shaped additive glow.
 *   2. Dark glass core   - gives the object real volume + a lit rim.
 *   3. Inner volume      - sparse particles inside the core, counter-rotating.
 *   4. Surface shell     - the main particle skin: noise undulation, travelling
 *                          energy band, fresnel/lighting, pointer swell.
 *   5. Orbit rings       - two sheared, tilted bands of orbiting particles.
 *   6. Dust              - slow ambient particles around the sphere.
 *
 * All particle motion is computed on the GPU from one shared uniform set; the
 * CPU only updates a handful of uniforms and two transforms per frame.
 */
export function EnergySphere({ stateRef }: EnergySphereProps) {
  const width = useThree((state) => state.size.width);
  const reducedMotion = useReducedMotion();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const pointer = usePointerParallax(!reducedMotion);

  const pivot = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);

  const shared = useMemo(() => createSharedUniforms(), []);

  // NOTE: materials are built from `args` (constructor) on purpose. R3F copies
  // each entry of a `uniforms` *prop*, which would sever the shared references
  // the per-frame updates rely on; the constructor keeps them intact.
  const materialArgs = useMemo(
    () => ({
      halo: [
        {
          vertexShader: coreVertex,
          fragmentShader: haloFragment,
          uniforms: shared,
          transparent: true,
          depthWrite: false,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
        },
      ] as [THREE.ShaderMaterialParameters],
      core: [
        {
          vertexShader: coreVertex,
          fragmentShader: coreFragment,
          uniforms: shared,
          transparent: true,
          depthWrite: false,
        },
      ] as [THREE.ShaderMaterialParameters],
    }),
    [shared],
  );

  // Particle budget scales with the viewport (and therefore, roughly, the GPU).
  const low = width < 768;
  const buffers = useMemo(
    () => ({
      surface: createSurfaceBuffers(low ? 7500 : 18000, 0x4e455831),
      inner: createInnerBuffers(low ? 2000 : 5200, 0x4e455832),
      ringA: createOrbitBuffers({
        count: low ? 900 : 2400,
        radius: [1.36, 1.62],
        thickness: 0.022,
        speed: 0.16,
        seed: 0x4e455833,
      }),
      ringB: createOrbitBuffers({
        count: low ? 700 : 1700,
        radius: [1.62, 1.9],
        thickness: 0.03,
        speed: -0.11,
        seed: 0x4e455834,
      }),
      dust: createOrbitBuffers({
        count: low ? 600 : 1700,
        radius: [1.5, 3.1],
        thickness: 0,
        volume: true,
        speed: 0.035,
        seed: 0x4e455835,
      }),
    }),
    [low],
  );

  // Scratch objects reused every frame (no per-frame allocation).
  const scratch = useMemo(
    () => ({
      raycaster: new THREE.Raycaster(),
      sphere: new THREE.Sphere(),
      centre: new THREE.Vector3(),
      hit: new THREE.Vector3(),
      ndc: new THREE.Vector2(),
      prev: new THREE.Vector2(),
    }),
    [],
  );
  const lastMove = useRef(-100);

  useFrame(({ clock, camera, gl, size, viewport }, delta) => {
    const group = pivot.current;
    const spinGroup = spin.current;
    const innerGroup = inner.current;
    const page = stateRef.current;
    if (!group || !spinGroup || !innerGroup) return;

    const dt = Math.min(delta, 0.05);
    const entrance = reducedMotion ? 1 : page.entrance;
    const scroll = reducedMotion ? 0 : page.scroll;
    const t = reducedMotion ? 9 : clock.elapsedTime;
    const { raycaster, sphere, centre, hit, ndc, prev } = scratch;

    // --- Shared uniforms ---------------------------------------------------
    setFrameUniforms(shared, {
      time: t,
      entrance,
      scroll,
      pixelRatio: gl.getPixelRatio(),
      sizeScale: camera.position.z * clamp(size.height / 900, 0.75, 1.5),
    });

    // --- Pointer (with an ambient drift when idle / on touch devices) -------
    const p = pointer.current;
    if (Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y) > 0.0005) {
      prev.set(p.x, p.y);
      lastMove.current = t;
    }
    const idle = reducedMotion || !finePointer || t - lastMove.current > 3.5;
    const targetX = reducedMotion ? 0 : idle ? Math.sin(t * 0.23) * 0.35 : p.x;
    const targetY = reducedMotion ? 0 : idle ? Math.cos(t * 0.17) * 0.22 : p.y;
    ndc.set(damp(ndc.x, targetX, 2.6, dt), damp(ndc.y, targetY, 2.6, dt));
    const strength = damp(shared.uMouseStrength.value, idle ? 0 : 1, 3, dt);

    // --- Layout: sphere radius adapts to the viewport -----------------------
    const portrait = viewport.width < viewport.height;
    const radius = portrait
      ? viewport.width * 0.33
      : Math.min(viewport.height * 0.3, viewport.width * 0.27);
    const scale = radius * (0.7 + 0.3 * entrance) * (1 + scroll * 0.28);
    group.position.y = viewport.height * (portrait ? 0.14 : 0.1) + scroll * viewport.height * 0.05;
    group.scale.setScalar(scale);

    // --- Motion --------------------------------------------------------------
    group.rotation.x = damp(group.rotation.x, 0.1 - ndc.y * 0.3, 3, dt);
    group.rotation.y = damp(group.rotation.y, ndc.x * 0.5, 3, dt);
    if (!reducedMotion) {
      spinGroup.rotation.y += dt * 0.055;
      innerGroup.rotation.y -= dt * 0.03;
    }

    // --- Pointer -> point on the sphere surface (in unit-sphere space) ------
    group.updateWorldMatrix(true, true);
    raycaster.setFromCamera(ndc, camera);
    group.getWorldPosition(centre);
    sphere.set(centre, scale);
    if (raycaster.ray.intersectSphere(sphere, hit) === null) {
      // Pointer is off the sphere: use the nearest silhouette point instead.
      raycaster.ray.closestPointToPoint(centre, hit);
      hit.sub(centre).setLength(scale).add(centre);
    }
    spinGroup.worldToLocal(hit);
    // The key light also follows the pointer, so the sphere reads as lit and 3D.
    setPointerUniforms(shared, ndc, hit, strength);
  });

  return (
    <group ref={pivot}>
      {/* 1. Atmosphere halo */}
      <mesh renderOrder={0}>
        <sphereGeometry args={[1.2, 48, 32]} />
        <shaderMaterial args={materialArgs.halo} />
      </mesh>

      {/* 2. Dark glass core */}
      <mesh renderOrder={1}>
        <sphereGeometry args={[0.985, 64, 48]} />
        <shaderMaterial args={materialArgs.core} />
      </mesh>

      <group ref={spin}>
        <group ref={inner}>
          {/* 3. Inner volume */}
          <ShaderPoints
            vertexShader={surfaceVertex}
            shared={shared}
            size={1.5}
            alpha={0.55}
            inner
            renderOrder={2}
            {...buffers.inner}
          />
        </group>

        {/* 4. Surface shell */}
        <ShaderPoints
          vertexShader={surfaceVertex}
          shared={shared}
          size={2.1}
          alpha={1}
          renderOrder={3}
          {...buffers.surface}
        />
      </group>

      {/* 5. Orbit rings */}
      <ShaderPoints
        vertexShader={orbitVertex}
        shared={shared}
        size={2.4}
        alpha={1}
        renderOrder={4}
        rotation={[0.42, 0, 0.28]}
        {...buffers.ringA}
      />
      <ShaderPoints
        vertexShader={orbitVertex}
        shared={shared}
        size={2.0}
        alpha={0.8}
        renderOrder={4}
        rotation={[-0.95, 0.2, -0.42]}
        {...buffers.ringB}
      />

      {/* 6. Ambient dust */}
      <ShaderPoints
        vertexShader={orbitVertex}
        shared={shared}
        size={1.5}
        alpha={0.55}
        renderOrder={4}
        {...buffers.dust}
      />
    </group>
  );
}
