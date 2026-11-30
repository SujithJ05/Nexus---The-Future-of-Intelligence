import * as THREE from "three";

import { palette } from "@/config/theme";

/**
 * Values the page feeds into the scene. Plain mutable numbers, written by GSAP
 * (entrance tween, scroll-scrubbed timeline) and read every frame by the
 * sphere - no React re-renders involved.
 */
export type SphereState = {
  /** 0 -> 1: particles gather from a tight cluster into the sphere. */
  entrance: number;
  /** 0 -> 1: page scroll progress through the hero. */
  scroll: number;
};

export type SphereUniforms = ReturnType<typeof createSharedUniforms>;

type FrameValues = {
  time: number;
  entrance: number;
  scroll: number;
  pixelRatio: number;
  sizeScale: number;
};

/** Per-frame write of time / page-driven values into the shared uniforms. */
export function setFrameUniforms(u: SphereUniforms, f: FrameValues) {
  u.uTime.value = f.time;
  u.uEntrance.value = f.entrance;
  u.uScroll.value = f.scroll;
  u.uFade.value = 1 - f.scroll * 0.7;
  u.uPixelRatio.value = f.pixelRatio;
  u.uSizeScale.value = f.sizeScale;
}

/** Per-frame write of pointer-derived values (surface hit point, swell, key light). */
export function setPointerUniforms(
  u: SphereUniforms,
  pointer: { x: number; y: number },
  surfacePoint: THREE.Vector3,
  strength: number,
) {
  u.uMouse.value.copy(surfacePoint).normalize();
  u.uMouseStrength.value = strength;
  u.uLight.value.set(-0.45 + pointer.x * 0.9, 0.5 + pointer.y * 0.6, 0.8).normalize();
}

/**
 * One uniform object shared by reference across every sphere material, so a
 * single per-frame update drives the whole effect.
 */
export function createSharedUniforms() {
  return {
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
    uSizeScale: { value: 10 },
    uEntrance: { value: 0 },
    uScroll: { value: 0 },
    uFade: { value: 1 },
    uMouse: { value: new THREE.Vector3(0, 0, 1) },
    uMouseStrength: { value: 0 },
    uLight: { value: new THREE.Vector3(-0.4, 0.5, 0.75).normalize() },
    uColA: { value: new THREE.Color(palette.cyan) },
    uColB: { value: new THREE.Color(palette.blue) },
    uColC: { value: new THREE.Color(palette.violet) },
  };
}
