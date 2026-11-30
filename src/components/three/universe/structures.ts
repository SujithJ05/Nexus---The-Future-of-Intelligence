import * as THREE from "three";

import { mulberry32 } from "@/lib/random";

/**
 * Procedural point-cloud generators for the universe. Everything is seeded
 * (deterministic), allocation happens once (memoised by the caller), and every
 * structure is authored at roughly unit radius; the parent group scales it.
 *
 * Per-point attributes, shared by every structure:
 *   aRand = (size, reveal delay, colour mix, twinkle phase)   all 0..1
 *   aData = (param along structure, brightness weight, pulse phase, -)
 */

export type PointBuffers = {
  position: Float32Array;
  rand: Float32Array;
  data: Float32Array;
};

type PointOptions = {
  /** Overrides the random size factor (the shader maps it to 0.6 + 1.3 * size). */
  size?: number;
  mix?: number;
  /** 0..1 position along the structure; drives travelling pulses and "grow". */
  param?: number;
  /** Base brightness, ~0.3 (dim) to 1 (hot). */
  weight?: number;
  /** Pulse phase offset in radians. */
  phase?: number;
};

class Builder {
  private position: number[] = [];
  private rand: number[] = [];
  private data: number[] = [];
  readonly rng: () => number;

  constructor(seed: number) {
    this.rng = mulberry32(seed);
  }

  /** Cheap bell-shaped random in -1..1. */
  gauss() {
    return (this.rng() + this.rng() + this.rng() - 1.5) / 1.5;
  }

  add(x: number, y: number, z: number, o: PointOptions = {}) {
    const r = this.rng;
    this.position.push(x, y, z);
    this.rand.push(o.size ?? r(), r(), o.mix ?? r(), r());
    this.data.push(o.param ?? 0, o.weight ?? 0.5, o.phase ?? 0, 0);
  }

  build(): PointBuffers {
    return {
      position: new Float32Array(this.position),
      rand: new Float32Array(this.rand),
      data: new Float32Array(this.data),
    };
  }
}

const TAU = Math.PI * 2;
const n = (count: number, density: number) => Math.max(8, Math.round(count * density));

/* -------------------------------------------------------------------------- */
/* Cognition: gyroscope                                                        */
/* -------------------------------------------------------------------------- */

function ring(count: number, radius: number, thickness: number, ticks: number, seed: number) {
  const b = new Builder(seed);
  for (let i = 0; i < count; i++) {
    const a = b.rng() * TAU;
    const r = radius + b.gauss() * thickness;
    b.add(Math.cos(a) * r, b.gauss() * thickness * 0.6, Math.sin(a) * r, {
      param: a / TAU,
      weight: 0.42 + b.rng() * 0.25,
      mix: b.rng() * 0.7,
    });
  }
  // Fine graduations, like an armillary sphere: bright, evenly spaced.
  for (let k = 0; k < ticks; k++) {
    const a = (k / ticks) * TAU;
    const major = k % 4 === 0;
    b.add(Math.cos(a) * radius, 0, Math.sin(a) * radius, {
      size: major ? 1.5 : 0.9,
      weight: major ? 1 : 0.8,
      param: a / TAU,
      mix: 0.05,
    });
  }
  return b.build();
}

export function createGyroscope(density: number) {
  const core = new Builder(0x4e435f31);
  for (let i = 0, count = n(520, density); i < count; i++) {
    // Dense luminous ball.
    const u = core.rng() * 2 - 1;
    const a = core.rng() * TAU;
    const s = Math.sqrt(1 - u * u);
    const r = 0.17 * Math.cbrt(core.rng());
    core.add(Math.cos(a) * s * r, u * r, Math.sin(a) * s * r, {
      weight: 0.9,
      mix: core.rng() * 0.4,
      size: core.rng() * 0.7,
    });
  }
  return {
    outer: ring(n(1500, density), 1.0, 0.016, 48, 0x4e435f32),
    middle: ring(n(1250, density), 0.74, 0.014, 36, 0x4e435f33),
    inner: ring(n(1000, density), 0.5, 0.012, 24, 0x4e435f34),
    core: core.build(),
  };
}

/* -------------------------------------------------------------------------- */
/* Perception: geodesic lattice                                                */
/* -------------------------------------------------------------------------- */

function icosahedron() {
  const t = (1 + Math.sqrt(5)) / 2;
  const verts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  return { verts, faces };
}

/** One level of midpoint subdivision (12 -> 42 vertices, 80 faces, 120 edges). */
function subdivide(verts: THREE.Vector3[], faces: number[][]) {
  const out = verts.map((p) => p.clone());
  const cache = new Map<string, number>();
  const midpoint = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    out.push(out[a].clone().add(out[b]).normalize());
    cache.set(key, out.length - 1);
    return out.length - 1;
  };
  const next: number[][] = [];
  for (const [a, b, c] of faces) {
    const ab = midpoint(a, b);
    const bc = midpoint(b, c);
    const ca = midpoint(c, a);
    next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return { verts: out, faces: next };
}

function uniqueEdges(faces: number[][]) {
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const [a, b, c] of faces) {
    for (const [i, j] of [[a, b], [b, c], [c, a]]) {
      const key = i < j ? `${i}_${j}` : `${j}_${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

/** Particles streaming along arcs (edges projected onto a sphere). */
function edgeStream(
  b: Builder,
  edges: [number, number][],
  verts: THREE.Vector3[],
  radius: number,
  perEdge: number,
  weight: number,
) {
  const p = new THREE.Vector3();
  for (const [i, j] of edges) {
    const phase = b.rng() * TAU;
    for (let k = 0; k < perEdge; k++) {
      const t = (k + b.rng()) / perEdge;
      p.copy(verts[i]).lerp(verts[j], t).normalize().multiplyScalar(radius + b.gauss() * 0.006);
      b.add(p.x, p.y, p.z, {
        param: t,
        phase,
        weight: weight + b.rng() * 0.18,
        mix: b.rng() * 0.8,
      });
    }
  }
}

export function createLattice(density: number) {
  const base = icosahedron();
  const fine = subdivide(base.verts, base.faces);
  const shellEdges = uniqueEdges(fine.faces);
  const coreEdges = uniqueEdges(base.faces);

  const shell = new Builder(0x4e4c5f31);
  edgeStream(shell, shellEdges, fine.verts, 1.0, n(24, density), 0.34);

  const inner = new Builder(0x4e4c5f32);
  edgeStream(inner, coreEdges, base.verts, 0.52, n(28, density), 0.4);

  // Radial spokes tie the inner polyhedron to the 12 hub vertices of the shell.
  const spokes = new Builder(0x4e4c5f33);
  for (let i = 0; i < base.verts.length; i++) {
    const phase = spokes.rng() * TAU;
    const count = n(22, density);
    for (let k = 0; k < count; k++) {
      const t = (k + spokes.rng()) / count;
      const r = 0.52 + (1.0 - 0.52) * t;
      const d = base.verts[i];
      spokes.add(d.x * r, d.y * r, d.z * r, {
        param: t,
        phase,
        weight: 0.3 + spokes.rng() * 0.15,
        mix: 0.2,
      });
    }
  }

  // Glowing nodes: hubs (the original 12 vertices) are larger than the rest.
  const nodes = new Builder(0x4e4c5f34);
  fine.verts.forEach((d, i) => {
    const hub = i < base.verts.length;
    nodes.add(d.x, d.y, d.z, {
      size: hub ? 1.0 : 0.42,
      weight: hub ? 1 : 0.78,
      mix: nodes.rng() * 0.5,
    });
  });
  for (const d of base.verts) {
    nodes.add(d.x * 0.52, d.y * 0.52, d.z * 0.52, { size: 0.5, weight: 0.85, mix: 0.1 });
  }

  return {
    shell: shell.build(),
    inner: inner.build(),
    spokes: spokes.build(),
    nodes: nodes.build(),
  };
}

/* -------------------------------------------------------------------------- */
/* Creation: torus knot + complementary helices                                */
/* -------------------------------------------------------------------------- */

const KNOT_P = 2;
const KNOT_Q = 3;
const KNOT_SCALE = 0.6;
/** Radius of the helix strands around the knot centreline. */
const HELIX_R = 0.1;
const KNOT_SPAN = TAU * KNOT_P;

/** (2,3) torus knot centreline, ~0.78 units across at its widest. */
function knotPoint(u: number, out: THREE.Vector3) {
  const phase = (KNOT_Q / KNOT_P) * u;
  const radial = KNOT_SCALE * (2 + Math.cos(phase)) * 0.5;
  return out.set(radial * Math.cos(u), radial * Math.sin(u), KNOT_SCALE * 0.8 * Math.sin(phase));
}

/** Frenet frame of the knot at `u` (the knot has no inflection points). */
function knotFrame(u: number, centre: THREE.Vector3, normal: THREE.Vector3, binormal: THREE.Vector3) {
  const e = 1e-3;
  const a = knotPoint(u - e, new THREE.Vector3());
  const c = knotPoint(u + e, new THREE.Vector3());
  knotPoint(u, centre);
  const tangent = c.clone().sub(a).normalize();
  const accel = c.add(a).sub(centre.clone().multiplyScalar(2)); // second difference
  normal.copy(accel).addScaledVector(tangent, -accel.dot(tangent)).normalize();
  binormal.crossVectors(tangent, normal);
}

export function createKnot(density: number) {
  const centre = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const bin = new THREE.Vector3();

  const tube = new Builder(0x4e4b5f31);
  for (let i = 0, count = n(3000, density); i < count; i++) {
    const u = tube.rng() * KNOT_SPAN;
    knotFrame(u, centre, nrm, bin);
    const phi = tube.rng() * TAU;
    const r = 0.034 * (0.85 + tube.rng() * 0.3);
    const x = centre.x + (nrm.x * Math.cos(phi) + bin.x * Math.sin(phi)) * r;
    const y = centre.y + (nrm.y * Math.cos(phi) + bin.y * Math.sin(phi)) * r;
    const z = centre.z + (nrm.z * Math.cos(phi) + bin.z * Math.sin(phi)) * r;
    tube.add(x, y, z, { param: u / KNOT_SPAN, weight: 0.38 + tube.rng() * 0.3, mix: tube.rng() * 0.6 });
  }

  // A thin hot filament along the centreline carries the travelling pulses.
  const spine = new Builder(0x4e4b5f32);
  for (let i = 0, count = n(700, density); i < count; i++) {
    const u = spine.rng() * KNOT_SPAN;
    knotFrame(u, centre, nrm, bin);
    spine.add(centre.x, centre.y, centre.z, {
      param: u / KNOT_SPAN,
      weight: 0.85,
      size: spine.rng() * 0.6,
      mix: 0.1,
    });
  }

  // Two complementary strands coil around the knot, half a turn apart.
  const COILS = 34;
  const helix = (seed: number, offset: number, mix: number) => {
    const b = new Builder(seed);
    const radius = HELIX_R;
    for (let i = 0, count = n(1700, density); i < count; i++) {
      const u = ((i + b.rng()) / count) * KNOT_SPAN;
      knotFrame(u, centre, nrm, bin);
      const a = (u / KNOT_SPAN) * COILS * TAU + offset;
      const r = radius + b.gauss() * 0.004;
      const cos = Math.cos(a) * r;
      const sin = Math.sin(a) * r;
      const bead = i % 36 === 0;
      b.add(
        centre.x + nrm.x * cos + bin.x * sin,
        centre.y + nrm.y * cos + bin.y * sin,
        centre.z + nrm.z * cos + bin.z * sin,
        {
          param: u / KNOT_SPAN,
          weight: bead ? 1 : 0.5 + b.rng() * 0.2,
          size: bead ? 1.3 : undefined,
          mix: mix + b.rng() * 0.15,
          phase: 0,
        },
      );
    }
    return b.build();
  };

  // Rungs between the strands, like the steps of a ladder.
  const rungs = new Builder(0x4e4b5f33);
  const RUNGS = 70;
  for (let r = 0; r < RUNGS; r++) {
    const u = (r / RUNGS) * KNOT_SPAN;
    knotFrame(u, centre, nrm, bin);
    const a = (u / KNOT_SPAN) * COILS * TAU;
    const pA = new THREE.Vector3()
      .copy(centre)
      .addScaledVector(nrm, Math.cos(a) * HELIX_R)
      .addScaledVector(bin, Math.sin(a) * HELIX_R);
    const pB = new THREE.Vector3()
      .copy(centre)
      .addScaledVector(nrm, Math.cos(a + Math.PI) * HELIX_R)
      .addScaledVector(bin, Math.sin(a + Math.PI) * HELIX_R);
    const steps = Math.max(3, Math.round(6 * density));
    for (let s = 1; s < steps; s++) {
      const q = pA.clone().lerp(pB, s / steps);
      rungs.add(q.x, q.y, q.z, { param: u / KNOT_SPAN, weight: 0.3, size: 0.2, mix: 0.5 });
    }
  }

  return {
    tube: tube.build(),
    spine: spine.build(),
    strandA: helix(0x4e4b5f34, 0, 0.0),
    strandB: helix(0x4e4b5f35, Math.PI, 0.7),
    rungs: rungs.build(),
  };
}

/* -------------------------------------------------------------------------- */
/* Filaments, portal, dust                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A curved stream of particles between two points (quadratic Bezier). `param`
 * runs 0 -> 1 from `from` to `to`, which is what lets it "grow" between worlds.
 */
export function createFilament(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  bend: readonly [number, number, number],
  count: number,
  seed: number,
) {
  const b = new Builder(seed);
  const a = new THREE.Vector3(...from);
  const c = new THREE.Vector3(...to);
  const control = a.clone().add(c).multiplyScalar(0.5).add(new THREE.Vector3(...bend));
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = (i + b.rng()) / count;
    const q = 1 - t;
    p.set(
      q * q * a.x + 2 * q * t * control.x + t * t * c.x,
      q * q * a.y + 2 * q * t * control.y + t * t * c.y,
      q * q * a.z + 2 * q * t * control.z + t * t * c.z,
    );
    // Thin, slightly fuzzy stream.
    b.add(p.x + b.gauss() * 0.05, p.y + b.gauss() * 0.05, p.z + b.gauss() * 0.05, {
      param: t,
      weight: 0.35 + b.rng() * 0.3,
      mix: b.rng(),
      size: b.rng() * 0.8,
    });
  }
  return b.build();
}

/** Concatenates point buffers so several structures render as one draw call. */
export function mergeBuffers(list: PointBuffers[]): PointBuffers {
  const join = (pick: (b: PointBuffers) => Float32Array) => {
    const out = new Float32Array(list.reduce((sum, b) => sum + pick(b).length, 0));
    let offset = 0;
    for (const b of list) {
      out.set(pick(b), offset);
      offset += pick(b).length;
    }
    return out;
  };
  return {
    position: join((b) => b.position),
    rand: join((b) => b.rand),
    data: join((b) => b.data),
  };
}

/**
 * The connections between the three worlds: each pair is joined by two
 * gently curved streams bowing in opposite directions. Returns one merged
 * buffer per pair: [Cognition-Perception, Perception-Creation, Creation-Cognition].
 */
export function createFilamentNetwork(
  worlds: readonly (readonly [number, number, number])[],
  density: number,
) {
  const up = new THREE.Vector3(0, 1, 0);
  const sideways = new THREE.Vector3(1, 0, 0);
  const pairs: [number, number][] = [[0, 1], [1, 2], [2, 0]];
  const network: PointBuffers[] = [];

  pairs.forEach(([i, j], pairIndex) => {
    const streams: PointBuffers[] = [];
    const a = new THREE.Vector3(...worlds[i]);
    const b = new THREE.Vector3(...worlds[j]);
    const d = b.clone().sub(a);
    const len = d.length();
    // Pick a reference axis that isn't parallel to the connection.
    const ref = Math.abs(d.y) / len > 0.75 ? sideways : up;
    const side = new THREE.Vector3().crossVectors(d, ref).normalize();

    for (const [k, sign] of [[0, 1], [1, -1]] as const) {
      const bend = side
        .clone()
        .multiplyScalar(len * 0.17 * sign)
        .addScaledVector(up, len * 0.08 * sign)
        .add(new THREE.Vector3(0, 0, len * 0.08));
      streams.push(
        createFilament(
          [a.x, a.y, a.z],
          [b.x, b.y, b.z],
          [bend.x, bend.y, bend.z],
          n(320, density),
          0x4e465f00 + pairIndex * 4 + k,
        ),
      );
    }
    network.push(mergeBuffers(streams));
  });

  // One buffer per pair, so each connection can be drawn on at its own time.
  return network;
}

/** A ring in the XY plane (the portal faces the camera's approach along -Z). */
export function createPortalRing(
  count: number,
  radius: number,
  thickness: number,
  ticks: number,
  seed: number,
) {
  const b = new Builder(seed);
  for (let i = 0; i < count; i++) {
    const a = b.rng() * TAU;
    const r = radius + b.gauss() * thickness;
    b.add(Math.cos(a) * r, Math.sin(a) * r, b.gauss() * thickness * 0.8, {
      param: a / TAU,
      weight: 0.4 + b.rng() * 0.25,
      mix: b.rng(),
    });
  }
  for (let k = 0; k < ticks; k++) {
    const a = (k / ticks) * TAU;
    b.add(Math.cos(a) * radius, Math.sin(a) * radius, 0, {
      size: k % 4 === 0 ? 1.4 : 0.8,
      weight: k % 4 === 0 ? 1 : 0.7,
      param: a / TAU,
      mix: 0.15,
    });
  }
  return b.build();
}

/** Near-field dust spread along the whole camera path (gives parallax). */
export function createDust(count: number, seed: number) {
  const b = new Builder(seed);
  for (let i = 0; i < count; i++) {
    b.add(
      (b.rng() - 0.5) * 38,
      (b.rng() - 0.5) * 20,
      -46 + b.rng() * 66, // z in [-46, 20]
      { weight: 0.25 + b.rng() * 0.35, size: b.rng() * 0.8, param: b.rng() },
    );
  }
  return b.build();
}
