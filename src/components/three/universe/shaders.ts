/**
 * GLSL for the digital universe. Particles use the hero's soft-sprite fragment
 * shader (`pointFragment`, imported by the material) so both scenes share one
 * look; only the vertex stage differs.
 *
 * Shared uniforms (one object, updated once per frame): uTime, uPixelRatio,
 * uSizeScale, uAspect, uPointer, uPointerStrength.
 * Per-world uniforms: uReveal, uColA, uColB.
 * Per-layer uniforms: uSize, uAlpha, uDepthCue, uPulse*, uNode, uGrow, uSpread, uDrift.
 */

export const structureVertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeScale;
uniform float uAspect;
uniform vec2 uPointer;
uniform float uPointerStrength;

uniform float uReveal;
uniform vec3 uColA;
uniform vec3 uColB;

uniform float uSize;
uniform float uAlpha;
uniform float uDepthCue;
uniform float uPulse;
uniform float uPulseFreq;
uniform float uPulseSpeed;
uniform float uNode;
uniform float uGrow;
uniform float uSpread;
uniform float uDrift;

attribute vec4 aRand; // size, reveal delay, colour mix, twinkle phase
attribute vec4 aData; // param along structure, brightness weight, pulse phase

varying vec3 vColor;
varying float vAlpha;

void main(){
  // Staggered assemble: points drift in from a random direction as uReveal rises.
  float r = clamp(uReveal * 1.7 - aRand.y * 0.7, 0.0, 1.0);
  r = 1.0 - pow(1.0 - r, 3.0);

  vec3 scatter = vec3(
    sin(aRand.x * 91.7 + aRand.y * 13.1),
    cos(aRand.z * 57.3 + aRand.w * 7.7),
    sin(aRand.w * 33.3 + aRand.y * 5.9));
  scatter = normalize(scatter + 1e-4) * (0.6 + aRand.z);

  vec3 pos = position + scatter * (1.0 - r) * uSpread;
  pos += scatter * sin(uTime * 0.5 + aRand.w * 6.2831) * uDrift;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);

  // The far side of a structure recedes, which is what makes rings read as 3D.
  vec3 centre = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 fromCentre = mv.xyz - centre;
  float facing = smoothstep(-0.6, 0.5, fromCentre.z / max(length(fromCentre), 1e-4));
  facing = mix(1.0, 0.25 + 0.75 * facing, uDepthCue);

  // Energy pulses travelling along each structure.
  float pulse = pow(0.5 + 0.5 * sin(6.2831 * (aData.x * uPulseFreq - uTime * uPulseSpeed) + aData.z), 6.0) * uPulse;

  // Pointer proximity (screen space): points brighten near the cursor.
  vec4 clip = projectionMatrix * mv;
  vec2 ndc = clip.xy / clip.w;
  vec2 dp = ndc - uPointer;
  dp.x *= uAspect;
  float ptr = exp(-dot(dp, dp) * 14.0) * uPointerStrength;

  // Visibility: either "assembled" or, for filaments, drawn on along their length.
  float vis = smoothstep(0.02, 0.3, r);
  if (uGrow > 0.5) {
    float head = uReveal * 1.3;
    vis = 1.0 - smoothstep(head - 0.3, head, aData.x);
  }

  vec3 base = mix(uColA, uColB, aRand.z);
  float lum = 0.5 + aData.y * 0.75 + pulse * 1.7 + ptr * 1.3;
  vec3 col = base * lum;
  col = mix(col, vec3(1.0), clamp(pulse * 0.28 + ptr * 0.25 + max(aData.y - 0.85, 0.0) * 0.6, 0.0, 0.7));
  vColor = col;

  float twinkle = 0.75 + 0.25 * sin(uTime * 1.3 + aRand.w * 6.2831);
  float nearFade = smoothstep(0.8, 3.5, -mv.z);
  float farFade = 1.0 - smoothstep(35.0, 80.0, -mv.z) * 0.7;
  vAlpha = uAlpha * vis * facing * twinkle * nearFade * farFade * (0.55 + 0.45 * min(aRand.x, 1.0));

  float size = uSize * (0.6 + aRand.x * 1.3) * (1.0 + pulse * 0.5 + ptr * 0.7);
  if (uNode > 0.5) size *= 1.0 + 0.3 * sin(uTime * 1.5 + aRand.w * 6.2831 + aData.z);
  gl_PointSize = min(size * uPixelRatio * (uSizeScale / -mv.z), 80.0);
  gl_Position = clip;
}
`;

/**
 * Camera-facing soft glow (a billboard quad, so it is not subject to GPU
 * point-size limits). `uSize` is a radius in world units.
 */
export const glowVertex = /* glsl */ `
uniform float uSize;
uniform float uReveal;
varying vec2 vUv;

void main(){
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += position.xy * uSize * (0.55 + 0.45 * uReveal);
  gl_Position = projectionMatrix * mv;
}
`;

export const glowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uReveal;
uniform float uTime;
uniform float uHot;
varying vec2 vUv;

void main(){
  float d = length(vUv - 0.5) * 2.0;
  float body = pow(clamp(1.0 - d, 0.0, 1.0), 2.8);
  float core = pow(clamp(1.0 - d, 0.0, 1.0), 10.0);
  float breathe = 0.93 + 0.07 * sin(uTime * 1.2);
  float a = (body * 0.55 + core * 0.6) * uAlpha * uReveal * breathe;
  if (a < 0.002) discard;
  vec3 col = uColor * (0.9 + body * 0.6) + vec3(1.0) * core * uHot;
  gl_FragColor = vec4(col, a);
}
`;
