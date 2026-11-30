import * as THREE from "three";

import { cameraStops, chapters } from "@/sections/explore/chapters";

/**
 * Spatial layout of the digital universe and the camera journey through it.
 *
 * Worlds are authored at unit radius and scaled by `WorldLayout.scale`. Two
 * layouts exist because the same composition cannot fit both orientations:
 * landscape spreads the worlds out sideways; portrait stacks them vertically.
 */

export const UNIVERSE_FOV = 40;

/** Where the threshold portal sits (the camera flies through it). */
export const PORTAL_Z = 6;

type Vec3 = readonly [number, number, number];

export type WorldLayout = {
  worlds: readonly [Vec3, Vec3, Vec3];
  /** World units per unit of structure radius. */
  scale: number;
  /** Per-world multiplier on `scale` (Creation is drawn a little larger). */
  scales: readonly [number, number, number];
  portrait: boolean;
};

export const LANDSCAPE: WorldLayout = {
  worlds: [
    [-6.0, 0.6, -25],
    [6.0, -1.0, -27],
    [0, 2.6, -34],
  ],
  scale: 2.2,
  scales: [1, 1, 1.15],
  portrait: false,
};

export const PORTRAIT: WorldLayout = {
  worlds: [
    [-1.4, 4.6, -24],
    [1.6, -0.4, -27],
    [-0.6, -5.4, -34],
  ],
  scale: 1.8,
  scales: [1, 1, 1.15],
  portrait: true,
};

export type CameraRig = {
  /** Writes the camera position and look-at target for a scroll progress. */
  sample: (progress: number, position: THREE.Vector3, look: THREE.Vector3) => void;
};

type Key = { p: number; pos: THREE.Vector3; look: THREE.Vector3 };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const smooth01 = (f: number) => f * f * (3 - 2 * f);

/* -------------------------------------------------------------------------- */
/* Framing solver                                                              */
/* -------------------------------------------------------------------------- */

/** A world's bounding sphere (radius includes rings, helices and glow). */
type Sphere = { c: Vec3; r: number };

/**
 * Screen-space limits in NDC (-1..1). `x` is the half-width the structures may
 * occupy, so `x = 0.82` leaves a 9% margin each side; `top` / `bottom` bound
 * the vertical extent; `bias` is where the cluster's vertical centre should sit.
 */
type FitLimits = { x: number; top: number; bottom: number; bias: number };

/** Convergence: ~9% side margin keeps the rail, the sway and the rings clear. */
const CONVERGENCE_LANDSCAPE: FitLimits = { x: 0.82, top: 0.8, bottom: 0.62, bias: 0.1 };
const CONVERGENCE_PORTRAIT: FitLimits = { x: 0.84, top: 0.78, bottom: 0.46, bias: 0.16 };
/** The wide beat between worlds: both fully in frame, nothing cropped. */
const BRIDGE_LANDSCAPE: FitLimits = { x: 0.8, top: 0.8, bottom: 0.8, bias: 0 };
const BRIDGE_PORTRAIT: FitLimits = { x: 0.84, top: 0.8, bottom: 0.8, bias: 0 };

/**
 * NDC extent [lo, hi] of a sphere seen from the origin. Exact for the
 * silhouette in the plane of `offset` and depth: the tangent rays to the sphere
 * leave at angle asin(r / distance), so near, off-axis spheres (which project
 * wider than a flat r / depth estimate) are accounted for.
 */
function ndcSpan(offset: number, depth: number, radius: number, tanHalf: number): [number, number] {
  const rho = Math.hypot(offset, depth);
  if (depth <= radius || rho <= radius) return [-Infinity, Infinity];
  const centre = Math.atan2(offset, depth);
  const half = Math.asin(radius / rho);
  return [Math.tan(centre - half) / tanHalf, Math.tan(centre + half) / tanHalf];
}

/**
 * Finds the nearest straight-ahead camera pose from which every sphere sits
 * inside `limits`, balanced left/right and biased vertically. The first
 * distance that fits wins, so structures stay as large as the margins allow.
 */
function fitView(spheres: readonly Sphere[], aspect: number, limits: FitLimits) {
  const tanH = Math.tan(THREE.MathUtils.degToRad(UNIVERSE_FOV) / 2);
  const tanW = tanH * aspect;
  const n = spheres.length;
  const mean = spheres.reduce(
    (acc, s) => [acc[0] + s.c[0] / n, acc[1] + s.c[1] / n, acc[2] + s.c[2] / n],
    [0, 0, 0],
  );

  for (let dz = 6; dz <= 90; dz += 0.25) {
    const camZ = mean[2] + dz;

    let cx = NaN;
    let bestX = Infinity;
    for (let x = mean[0] - 5; x <= mean[0] + 5; x += 0.05) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const s of spheres) {
        const [a, b] = ndcSpan(s.c[0] - x, camZ - s.c[2], s.r, tanW);
        lo = Math.min(lo, a);
        hi = Math.max(hi, b);
      }
      if (lo >= -limits.x && hi <= limits.x && Math.abs(lo + hi) < bestX) {
        bestX = Math.abs(lo + hi);
        cx = x;
      }
    }
    if (Number.isNaN(cx)) continue;

    let cy = NaN;
    let bestY = Infinity;
    for (let y = mean[1] - 5; y <= mean[1] + 5; y += 0.05) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const s of spheres) {
        const [a, b] = ndcSpan(s.c[1] - y, camZ - s.c[2], s.r, tanH);
        lo = Math.min(lo, a);
        hi = Math.max(hi, b);
      }
      const score = Math.abs((lo + hi) / 2 - limits.bias);
      if (hi <= limits.top && lo >= -limits.bottom && score < bestY) {
        bestY = score;
        cy = y;
      }
    }
    if (Number.isNaN(cy)) continue;

    return { pos: v(cx, cy, camZ), look: v(cx, cy, camZ - 10) };
  }

  // Unreachable for the authored layouts; fail soft with a wide, centred view.
  return { pos: v(mean[0], mean[1], mean[2] + 60), look: v(mean[0], mean[1], mean[2]) };
}

/**
 * Builds the camera path: portal approach -> three "holds" (one per world,
 * framed off-centre so the copy has room) -> a pulled-back convergence view.
 * A "bridge" beat between the first two holds frames both worlds together so
 * the journey never passes through empty space. The path is a Catmull-Rom
 * spline through the keys, so there are no cuts.
 */
export function createCameraRig(layout: WorldLayout, aspect: number): CameraRig {
  const tanH = Math.tan(THREE.MathUtils.degToRad(UNIVERSE_FOV) / 2);
  const { worlds, scale, scales, portrait } = layout;
  const radius = scale * 1.1; // visual radius of a world incl. helices and rings

  // Distance at which a world fills a comfortable share of the viewport.
  const holdDistance = Math.max(
    radius / (0.55 * tanH),
    radius / (0.62 * tanH * Math.min(aspect, 1.6)),
  );

  const hold = (index: number): Pick<Key, "pos" | "look"> => {
    const world = worlds[index];
    const side = chapters[index].side === "right" ? 1 : -1;
    const dist = holdDistance;
    if (portrait) {
      return {
        pos: v(world[0] - side * dist * 0.04, world[1] + radius * 0.1, world[2] + dist),
        // Looking below the world lifts it into the upper half; copy sits beneath.
        look: v(world[0], world[1] - 0.34 * tanH * dist, world[2]),
      };
    }
    return {
      pos: v(world[0] - side * dist * 0.1, world[1] + radius * 0.12, world[2] + dist),
      // Looking away from the world's side pushes it toward that side.
      look: v(world[0] - side * 0.4 * tanH * aspect * dist, world[1], world[2]),
    };
  };

  const spheres: Sphere[] = worlds.map((c, i) => ({ c, r: scale * scales[i] * 1.1 }));
  const convergence = fitView(spheres, aspect, portrait ? CONVERGENCE_PORTRAIT : CONVERGENCE_LANDSCAPE);
  const bridge = fitView(
    [spheres[0], spheres[1]],
    aspect,
    portrait ? BRIDGE_PORTRAIT : BRIDGE_LANDSCAPE,
  );

  const keys: Key[] = [
    { p: cameraStops.start, pos: v(0, 0.3, 24), look: v(0, 0.2, 0) },
    { p: cameraStops.portal, pos: v(0, 0, 1.5), look: v(-1.5, 0.3, -22) },
    { p: cameraStops.cognition, ...hold(0) },
    { p: cameraStops.bridge, ...bridge },
    { p: cameraStops.perception, ...hold(1) },
    { p: cameraStops.creation, ...hold(2) },
    { p: cameraStops.convergence, ...convergence },
    // A last, barely-there drift outward so the camera is still moving at the end.
    {
      p: cameraStops.end,
      pos: convergence.pos.clone().add(v(0, 0.2, 0.8)),
      look: convergence.look,
    },
  ];

  const positions = new THREE.CatmullRomCurve3(
    keys.map((k) => k.pos),
    false,
    "centripetal",
  );
  const looks = new THREE.CatmullRomCurve3(
    keys.map((k) => k.look),
    false,
    "centripetal",
  );

  /** Piecewise progress -> curve parameter, with a gentle ease around each key. */
  const toCurve = (progress: number) => {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    let s = 0;
    while (s < keys.length - 2 && p >= keys[s + 1].p) s++;
    const f = (p - keys[s].p) / (keys[s + 1].p - keys[s].p);
    const eased = f + (smooth01(f) - f) * 0.5;
    return (s + eased) / (keys.length - 1);
  };

  return {
    sample(progress, position, look) {
      const u = toCurve(progress);
      positions.getPoint(u, position);
      looks.getPoint(u, look);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Reveal timing                                                               */
/* -------------------------------------------------------------------------- */

const smoothstep = THREE.MathUtils.smoothstep;

/** A world that has been visited recedes to a faint, dispersed "ghost". */
const GHOST = 0.12;

/**
 * [riseStart, riseEnd, fallStart, fallEnd, goneStart, goneEnd] per world, in
 * scroll progress. After `gone` a visited world is fully hidden, so its
 * dispersed particles never drift past the camera near later chapters' copy.
 */
const WINDOWS = [
  [0.05, 0.19, 0.43, 0.55, 0.55, 0.68],
  [0.27, 0.4, 0.62, 0.72, 0.72, 0.78],
  [0.53, 0.65, 2, 3, 4, 5], // the last world never falls: convergence follows
] as const;

/**
 * Visited worlds re-form only once the Creation copy has gone and the camera
 * has begun to pull back, so their assembling particles never scatter past
 * the lens over the text.
 */
const CONVERGE: readonly [number, number] = [0.83, 0.94];

/**
 * 0 -> 1: how assembled a world is. It assembles as the camera approaches,
 * recedes to a ghost after the camera leaves, is hidden once well behind, and
 * re-forms at convergence.
 */
export function worldReveal(index: number, progress: number) {
  const [riseA, riseB, fallA, fallB, goneA, goneB] = WINDOWS[index];
  const rise = smoothstep(progress, riseA, riseB);
  const fall = smoothstep(progress, fallA, fallB);
  const gone = smoothstep(progress, goneA, goneB);
  const own = rise * (1 - fall * (1 - GHOST)) * (1 - gone);
  const converge = smoothstep(progress, CONVERGE[0], CONVERGE[1]);
  return Math.max(own, converge);
}

/**
 * [drawStart, drawEnd, retractStart, retractEnd] for each pair's connection
 * ahead of convergence. A world is linked to the next as the camera travels
 * between them, and the link withdraws once those worlds have receded, so no
 * orphaned trails are left behind. The third connection (Creation back to
 * Cognition) only exists at convergence.
 */
const BRIDGE_DRAW: readonly (readonly [number, number, number, number] | null)[] = [
  [0.3, 0.41, 0.6, 0.72], // Cognition -> Perception
  [0.55, 0.66, 0.76, 0.82], // Perception -> Creation
  null,
];

/** 0 -> 1: how far one pair's connecting filaments have grown. */
export function filamentReveal(pair: number, progress: number) {
  const converge = smoothstep(progress, 0.84, 0.97);
  const bridge = BRIDGE_DRAW[pair];
  if (!bridge) return converge;
  const link = smoothstep(progress, bridge[0], bridge[1]) * (1 - smoothstep(progress, bridge[2], bridge[3]));
  return Math.max(converge, link);
}
