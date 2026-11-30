import { createContext, useContext } from "react";
import * as THREE from "three";

/**
 * Values the page feeds into the universe scene. Plain mutable numbers written
 * by GSAP (scrubbed timeline / one-shot intro) and read every frame by the
 * scene: no React re-renders. Same contract as the hero's `SphereState`.
 */
export type UniverseState = {
  /** 0 -> 1 across the whole Explore scroll runway. Drives the camera. */
  progress: number;
  /** 0 -> 1 once, as the section arrives: the portal assembles. */
  intro: number;
};

export type RevealUniform = { value: number };

export type AccentUniforms = ReturnType<typeof createAccent>;

export type UniverseUniforms = ReturnType<typeof createUniverseUniforms>;

/** Uniforms shared (by reference) by every particle material in the scene. */
export function createUniverseUniforms() {
  return {
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uSizeScale: { value: 12 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uAspect: { value: 1.6 },
    uPointerStrength: { value: 0 },
  };
}

type FrameValues = {
  time: number;
  pixelRatio: number;
  sizeScale: number;
  aspect: number;
  pointerX: number;
  pointerY: number;
  pointerStrength: number;
};

export function setUniverseUniforms(u: UniverseUniforms, f: FrameValues) {
  u.uTime.value = f.time;
  u.uPixelRatio.value = f.pixelRatio;
  u.uSizeScale.value = f.sizeScale;
  u.uAspect.value = f.aspect;
  u.uPointer.value.set(f.pointerX, f.pointerY);
  u.uPointerStrength.value = f.pointerStrength;
}

export function setReveal(reveal: RevealUniform, value: number) {
  reveal.value = value;
}

/** Primary + secondary colour of a world (shared by all of its layers). */
export function createAccent(
  primary: THREE.ColorRepresentation,
  secondary: THREE.ColorRepresentation,
) {
  return {
    uColA: { value: new THREE.Color(primary) },
    uColB: { value: new THREE.Color(secondary) },
  };
}

/* -------------------------------------------------------------------------- */
/* Context: spares every layer from prop-drilling the shared uniform objects.  */
/* -------------------------------------------------------------------------- */

export const UniformsContext = createContext<UniverseUniforms | null>(null);

export type WorldValue = {
  reveal: RevealUniform;
  accent: AccentUniforms;
};

export const WorldContext = createContext<WorldValue | null>(null);

export function useUniverseUniforms() {
  const value = useContext(UniformsContext);
  if (!value) throw new Error("Universe layers must render inside <UniverseScene>.");
  return value;
}

export function useWorld() {
  const value = useContext(WorldContext);
  if (!value) throw new Error("Universe layers must render inside a <WorldContext>.");
  return value;
}
