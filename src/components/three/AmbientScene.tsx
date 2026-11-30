"use client";

import { SceneCanvas } from "./SceneCanvas";
import { Starfield } from "./Starfield";

/** Full-bleed ambient background scene. Loaded lazily via AmbientBackground. */
export default function AmbientScene() {
  return (
    <SceneCanvas camera={{ position: [0, 0, 6], fov: 65, near: 0.1, far: 60 }}>
      <Starfield />
    </SceneCanvas>
  );
}
