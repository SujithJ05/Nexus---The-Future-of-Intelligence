"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";

import { palette } from "@/config/theme";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { usePointerParallax } from "@/hooks/usePointerParallax";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { REDUCED_PROGRESS } from "@/sections/explore/chapters";

import { Starfield } from "../Starfield";
import { DustField } from "./DustField";
import { Filaments } from "./Filaments";
import {
  createCameraRig,
  filamentReveal,
  LANDSCAPE,
  PORTAL_Z,
  PORTRAIT,
  worldReveal,
} from "./layout";
import { Portal } from "./Portal";
import {
  createAccent,
  createUniverseUniforms,
  setReveal,
  setUniverseUniforms,
  UniformsContext,
  WorldContext,
  type UniverseState,
  type WorldValue,
} from "./state";
import { World } from "./World";
import { Cognition } from "./worlds/Cognition";
import { Creation } from "./worlds/Creation";
import { Perception } from "./worlds/Perception";

const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

// Stars sit far outside the action and follow the camera (a sky, not a room).
const STAR_RADIUS: [number, number] = [40, 90];

/** Accent colours derive from the shared palette, never from loose hex values. */
const blend = (a: string, b: string, t: number, white = 0) =>
  new THREE.Color(a).lerp(new THREE.Color(b), t).lerp(new THREE.Color(palette.white), white);

function createWorldValue(primary: THREE.Color, secondary: THREE.Color, reveal = 0): WorldValue {
  return { reveal: { value: reveal }, accent: createAccent(primary, secondary) };
}

type UniverseSceneProps = {
  /** Page-driven values (progress / intro), written by GSAP, read per frame. */
  stateRef: RefObject<UniverseState>;
};

/**
 * The digital universe: three worlds, a threshold portal, drifting dust and the
 * filaments that tie everything together at convergence, all in one scene.
 *
 * Everything is driven by one number, `progress`. The camera follows a
 * spline keyed to it; each world's assembly (`worldReveal`) and the filaments'
 * growth are pure functions of it. React never re-renders per frame.
 */
export function UniverseScene({ stateRef }: UniverseSceneProps) {
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const reducedMotion = useReducedMotion();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const pointer = usePointerParallax(!reducedMotion);

  const aspect = width / height;
  const aspectKey = Math.round(aspect * 50) / 50;
  const layout = aspect < 1 ? PORTRAIT : LANDSCAPE;
  const density = width < 768 ? 0.6 : 1;

  const rig = useMemo(() => createCameraRig(layout, aspectKey), [layout, aspectKey]);
  const globals = useMemo(() => createUniverseUniforms(), []);

  const values = useMemo(
    () => ({
      worlds: [
        createWorldValue(
          new THREE.Color(palette.cyan),
          blend(palette.cyan, palette.blue, 0.55),
        ),
        createWorldValue(
          blend(palette.blue, palette.white, 0, 0.12),
          blend(palette.blue, palette.cyan, 0.4, 0.1),
        ),
        createWorldValue(
          new THREE.Color(palette.violet),
          blend(palette.violet, palette.blue, 0.5, 0.1),
        ),
      ],
      // One per pair of worlds, so each connection can draw on independently.
      filaments: [0, 1, 2].map(() =>
        createWorldValue(
          new THREE.Color(palette.cyan),
          blend(palette.violet, palette.white, 0, 0.15),
        ),
      ),
      portal: createWorldValue(
        blend(palette.blue, palette.white, 0, 0.15),
        new THREE.Color(palette.violet),
      ),
      ambient: createWorldValue(blend(palette.blue, palette.white, 0, 0.45), blend(palette.violet, palette.blue, 0.4), 1),
    }),
    [],
  );

  const sky = useRef<THREE.Group>(null);
  const portal = useRef<THREE.Group>(null);
  const groups = useRef<(THREE.Group | null)[]>([null, null, null]);
  const smooth = useRef(0);
  const started = useRef(false);
  const scratch = useMemo(
    () => ({
      position: new THREE.Vector3(),
      look: new THREE.Vector3(),
      sway: new THREE.Vector2(),
    }),
    [],
  );

  useFrame(({ clock, camera, gl, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const page = stateRef.current;
    const t = reducedMotion ? 7 : clock.elapsedTime;

    // Progress: damped so the camera glides on top of Lenis' own smoothing.
    const target = reducedMotion ? REDUCED_PROGRESS : page.progress;
    if (!started.current) {
      smooth.current = target; // never fly in from zero when loading mid-page
      started.current = true;
    }
    smooth.current = reducedMotion ? target : damp(smooth.current, target, 4.2, dt);
    const p = smooth.current;

    // Pointer (a slow ambient drift on touch devices, nothing under reduced motion).
    const { position, look, sway } = scratch;
    const pt = pointer.current;
    const tx = reducedMotion ? 0 : finePointer ? pt.x : Math.sin(t * 0.21) * 0.35;
    const ty = reducedMotion ? 0 : finePointer ? pt.y : Math.cos(t * 0.17) * 0.22;
    sway.set(damp(sway.x, tx, 2.4, dt), damp(sway.y, ty, 2.4, dt));

    // Camera: spline position + look-at, with a touch of pointer parallax.
    rig.sample(p, position, look);
    camera.position.set(position.x + sway.x * 0.5, position.y + sway.y * 0.3, position.z);
    camera.lookAt(look);

    setUniverseUniforms(globals, {
      time: t,
      pixelRatio: gl.getPixelRatio(),
      sizeScale: 12 * clamp(size.height / 900, 0.75, 1.5),
      aspect: size.width / size.height,
      pointerX: sway.x,
      pointerY: sway.y,
      pointerStrength: reducedMotion || !finePointer ? 0 : 1,
    });

    // Worlds assemble / recede as pure functions of progress.
    for (let i = 0; i < 3; i++) {
      const reveal = worldReveal(i, p);
      setReveal(values.worlds[i].reveal, reveal);
      const group = groups.current[i];
      if (group) {
        group.visible = reveal > 0.002;
        group.rotation.x = damp(group.rotation.x, -sway.y * 0.16, 3, dt);
        group.rotation.y = damp(group.rotation.y, sway.x * 0.28, 3, dt);
      }
    }
    for (let i = 0; i < 3; i++) setReveal(values.filaments[i].reveal, filamentReveal(i, p));

    // The portal assembles once on arrival and is skipped once it is behind us.
    setReveal(values.portal.reveal, reducedMotion ? 0 : page.intro);
    if (portal.current) portal.current.visible = !reducedMotion && p < 0.2;

    sky.current?.position.copy(camera.position);
  });

  return (
    <UniformsContext.Provider value={globals}>
      <group ref={sky}>
        <Starfield count={1800} radius={STAR_RADIUS} />
      </group>

      <WorldContext.Provider value={values.ambient}>
        <DustField density={density} />
      </WorldContext.Provider>

      <WorldContext.Provider value={values.portal}>
        <group ref={portal} position={[0, 0, PORTAL_Z]}>
          <Portal density={density} />
        </group>
      </WorldContext.Provider>

      <World
        value={values.worlds[0]}
        position={layout.worlds[0]}
        scale={layout.scale * layout.scales[0]}
        groupRef={(group) => void (groups.current[0] = group)}
      >
        <Cognition density={density} />
      </World>
      <World
        value={values.worlds[1]}
        position={layout.worlds[1]}
        scale={layout.scale * layout.scales[1]}
        groupRef={(group) => void (groups.current[1] = group)}
      >
        <Perception density={density} />
      </World>
      <World
        value={values.worlds[2]}
        position={layout.worlds[2]}
        scale={layout.scale * layout.scales[2]}
        groupRef={(group) => void (groups.current[2] = group)}
      >
        <Creation density={density} />
      </World>

      <Filaments layout={layout} density={density} pairs={values.filaments} />
    </UniformsContext.Provider>
  );
}
