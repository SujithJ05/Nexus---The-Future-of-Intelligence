"use client";

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useRef, type RefObject } from "react";

import { palette } from "@/config/theme";

import { EnergySphere } from "./energy-sphere/EnergySphere";
import type { SphereState } from "./energy-sphere/uniforms";
import { SceneCanvas } from "./SceneCanvas";
import { Starfield } from "./Starfield";

type HeroCanvasProps = {
  stateRef: RefObject<SphereState>;
  /** Called once, after the scene has rendered a few frames (shaders compiled). */
  onReady?: () => void;
};

const CAMERA = { position: [0, 0, 10] as [number, number, number], fov: 38, near: 0.1, far: 100 };
const STAR_RADIUS: [number, number] = [18, 55];

/** Fires `onReady` after a few frames so GSAP starts the entrance on a warm GPU. */
function ReadySignal({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0);
  const fired = useRef(false);

  useFrame(() => {
    if (fired.current) return;
    frames.current += 1;
    if (frames.current >= 3) {
      fired.current = true;
      onReady?.();
    }
  });

  return null;
}

/**
 * Hero 3D scene: energy sphere over a distant starfield, with restrained
 * postprocessing (soft bloom on only the brightest particles + a vignette).
 * Default export so it can be code-split with `next/dynamic`.
 */
export default function HeroCanvas({ stateRef, onReady }: HeroCanvasProps) {
  return (
    // Opaque canvas: additive particles + postprocessing need a real colour
    // buffer (a transparent one collapses alpha and dims everything).
    <SceneCanvas flat camera={CAMERA} maxDpr={1.5} gl={{ alpha: false }}>
      <color attach="background" args={[palette.night]} />
      <EnergySphere stateRef={stateRef} />
      <Starfield count={1800} radius={STAR_RADIUS} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom
          mipmapBlur
          intensity={0.7}
          luminanceThreshold={0.62}
          luminanceSmoothing={0.3}
          radius={0.72}
        />
        <Vignette offset={0.28} darkness={0.65} eskil={false} />
      </EffectComposer>
      <ReadySignal onReady={onReady} />
    </SceneCanvas>
  );
}
