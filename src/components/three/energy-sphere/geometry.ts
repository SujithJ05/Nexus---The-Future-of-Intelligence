import { mulberry32 } from "@/lib/random";

/** Procedural attribute buffers for the sphere's particle layers. Pure + seeded. */

export type SurfaceBuffers = { position: Float32Array; rand: Float32Array };
export type OrbitBuffers = { position: Float32Array; orbit: Float32Array; rand: Float32Array };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Particles on a unit-sphere shell. A Fibonacci lattice gives even coverage
 * (no clumps/poles); jitter breaks up the visible spiral; a few sparks sit
 * proud of the surface for depth.
 */
export function createSurfaceBuffers(count: number, seed: number): SurfaceBuffers {
  const random = mulberry32(seed);
  const position = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);
  const jitter = 1.15 / Math.sqrt(count);

  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const theta = GOLDEN_ANGLE * i;
    let x = Math.cos(theta) * ring + (random() - 0.5) * jitter * 2;
    let yy = y + (random() - 0.5) * jitter * 2;
    let z = Math.sin(theta) * ring + (random() - 0.5) * jitter * 2;
    const inv = 1 / Math.hypot(x, yy, z);
    x *= inv;
    yy *= inv;
    z *= inv;

    const spark = random() < 0.03 ? 0.03 + random() * 0.11 : 0;
    const radius = 1 + (random() - 0.5) * 0.02 + spark;
    position.set([x * radius, yy * radius, z * radius], i * 3);
    rand.set([random(), random(), random(), random()], i * 4);
  }
  return { position, rand };
}

/** Particles filling the sphere's interior volume, denser toward the middle. */
export function createInnerBuffers(count: number, seed: number): SurfaceBuffers {
  const random = mulberry32(seed);
  const position = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const u = random() * 2 - 1;
    const theta = random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const radius = 0.14 + 0.8 * Math.cbrt(random());
    position.set(
      [radius * s * Math.cos(theta), radius * u, radius * s * Math.sin(theta)],
      i * 3,
    );
    rand.set([random(), random(), random(), random()], i * 4);
  }
  return { position, rand };
}

export type OrbitConfig = {
  count: number;
  /** Inner / outer orbit radius (unit-sphere space). */
  radius: [number, number];
  /** Ring half-thickness; ignored when `volume` is true. */
  thickness: number;
  /** Fill a volume (height spread proportional to radius) instead of a flat ring. */
  volume?: boolean;
  /** Angular speed at the mid radius (rad/s); signed for direction. */
  speed: number;
  seed: number;
};

/**
 * Orbiting particles. Angular speed falls off with radius (Keplerian-ish) so
 * the band shears naturally instead of rotating as a rigid disc.
 */
export function createOrbitBuffers(config: OrbitConfig): OrbitBuffers {
  const { count, radius, thickness, volume = false, speed, seed } = config;
  const random = mulberry32(seed);
  const position = new Float32Array(count * 3); // unused by the shader, required by Points
  const orbit = new Float32Array(count * 4);
  const rand = new Float32Array(count * 4);
  const mid = (radius[0] + radius[1]) / 2;

  for (let i = 0; i < count; i++) {
    const r = radius[0] + (radius[1] - radius[0]) * Math.pow(random(), 0.8);
    const spread = (random() + random() + random() - 1.5) / 1.5; // ~gaussian, -1..1
    const height = volume ? (random() * 2 - 1) * r * 0.85 : spread * thickness;
    const angularSpeed = speed * Math.pow(mid / r, 1.5) * (0.85 + random() * 0.3);
    orbit.set([random() * Math.PI * 2, r, height, angularSpeed], i * 4);
    rand.set([random(), random(), random(), random()], i * 4);
  }
  return { position, orbit, rand };
}
