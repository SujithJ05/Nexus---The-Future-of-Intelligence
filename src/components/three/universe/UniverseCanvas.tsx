"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import type { RefObject } from "react";

import { palette } from "@/config/theme";

import { SceneCanvas } from "../SceneCanvas";
import { UNIVERSE_FOV } from "./layout";
import type { UniverseState } from "./state";
import { UniverseScene } from "./UniverseScene";

type UniverseCanvasProps = {
  stateRef: RefObject<UniverseState>;
};

const CAMERA = {
  position: [0, 0.3, 24] as [number, number, number],
  fov: UNIVERSE_FOV,
  near: 0.1,
  far: 140,
};

/**
 * Explore's 3D canvas. It reuses the hero's `SceneCanvas` conventions (opaque
 * canvas, adaptive DPR, off-screen pause) and the exact same Bloom / Vignette
 * values, so the two scenes grade identically and the seam between them is
 * invisible. Default export so it can be code-split with `next/dynamic`.
 */
export default function UniverseCanvas({ stateRef }: UniverseCanvasProps) {
  return (
    <SceneCanvas flat camera={CAMERA} maxDpr={1.5} gl={{ alpha: false }}>
      <color attach="background" args={[palette.night]} />
      <UniverseScene stateRef={stateRef} />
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
    </SceneCanvas>
  );
}
