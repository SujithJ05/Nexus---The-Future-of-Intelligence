/**
 * GLSL for the NEXUS energy sphere. All geometry lives in unit-sphere space;
 * the parent group's scale supplies the world radius.
 *
 * Shared uniforms (same object reference across every material, updated once
 * per frame): uTime, uPixelRatio, uSizeScale, uEntrance, uScroll, uFade,
 * uMouse, uMouseStrength, uLight, uColA (cyan), uColB (blue), uColC (violet).
 */

/** Ashima Arts 3D simplex noise (MIT). */
const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
    i.z+vec4(0.0,i1.z,i2.z,1.0))
    +i.y+vec4(0.0,i1.y,i2.y,1.0))
    +i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

/* -------------------------------------------------------------------------- */
/* Surface + inner-volume particles                                            */
/* -------------------------------------------------------------------------- */

export const surfaceVertex = /* glsl */ `
${noise}
uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeScale;
uniform float uEntrance;
uniform float uScroll;
uniform float uFade;
uniform float uMouseStrength;
uniform vec3 uMouse;
uniform vec3 uLight;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uSize;
uniform float uAlpha;
uniform float uInner;

attribute vec4 aRand;

varying vec3 vColor;
varying float vAlpha;

void main(){
  vec3 dir = normalize(position);
  float len = length(position);
  float t = uTime;

  // Slow, layered noise: the surface undulates like contained plasma.
  float n1 = snoise(dir * 1.5 + vec3(0.0, t * 0.10, t * 0.07));
  float n2 = snoise(dir * 3.6 - vec3(t * 0.12, 0.0, t * 0.05));
  float undulate = (n1 * 0.055 + n2 * 0.018) * mix(1.0, 0.45, uInner);

  // A band of energy that travels across the sphere.
  float band = pow(sin(dir.y * 5.0 + n1 * 2.5 - t * 0.7) * 0.5 + 0.5, 4.0);

  // Per-particle staggered entrance: gathers from a tight cluster outward.
  float e = clamp(uEntrance * 1.5 - aRand.y * 0.5, 0.0, 1.0);
  e = 1.0 - pow(1.0 - e, 3.0);

  // Pointer interaction: the surface swells toward the cursor.
  float m = smoothstep(0.95, 0.0, distance(dir, uMouse)) * uMouseStrength;

  vec3 pos = dir * (len + undulate + band * 0.018 + m * 0.11);
  pos += dir * uScroll * (0.12 + aRand.z * 0.55);          // disperse on scroll
  pos = mix(dir * 0.04 + (aRand.zwx - 0.5) * 0.5, pos, e);  // entrance

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);

  // Lighting on the (unperturbed) surface normal.
  vec3 nView = normalize(normalMatrix * dir);
  vec3 viewDir = normalize(-mv.xyz);
  float ndv = dot(nView, viewDir);
  float facing = smoothstep(-0.4, 0.5, ndv);                // far side recedes
  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.4);
  float diff = clamp(dot(nView, normalize(uLight)) * 0.5 + 0.5, 0.0, 1.0);

  // Large-scale colour regions: violet -> blue -> cyan drifting over the shell.
  float c = snoise(dir * 0.9 + vec3(0.0, 0.0, t * 0.03)) * 0.5 + 0.5;
  vec3 col = c < 0.5 ? mix(uColC, uColB, c * 2.0) : mix(uColB, uColA, (c - 0.5) * 2.0);

  // Light side + rim carry the form; the energy band adds a bright travelling arc.
  float lum = 0.42 + diff * diff * 1.15 + fres * 1.4 + band * 1.5 + m * 1.4;
  col *= lum;
  col = mix(col, vec3(1.0), clamp(fres * 0.18 + m * 0.3 + band * 0.22, 0.0, 0.6));

  vColor = col;
  vAlpha = (0.2 + 0.8 * facing) * (0.55 + aRand.x * 0.45)
         * smoothstep(0.0, 0.12, e) * uAlpha * uFade;

  float size = uSize * (0.7 + aRand.x * 1.7) * (1.0 + band * 0.7 + m * 1.2 + fres * 0.5);
  gl_PointSize = size * uPixelRatio * (uSizeScale / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const pointFragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = smoothstep(1.0, 0.0, d);
  float a = pow(core, 2.2);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * (0.65 + 0.9 * pow(core, 6.0)), a * vAlpha);
}
`;

/* -------------------------------------------------------------------------- */
/* Orbiting rings + ambient dust                                               */
/* -------------------------------------------------------------------------- */

export const orbitVertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uSizeScale;
uniform float uEntrance;
uniform float uScroll;
uniform float uFade;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform float uSize;
uniform float uAlpha;

attribute vec4 aOrbit; // angle, radius, height, angular speed
attribute vec4 aRand;  // size, entrance delay, colour mix, twinkle phase

varying vec3 vColor;
varying float vAlpha;

void main(){
  float e = clamp(uEntrance * 1.5 - aRand.y * 0.5, 0.0, 1.0);
  e = 1.0 - pow(1.0 - e, 3.0);

  float ang = aOrbit.x + uTime * aOrbit.w;
  float r = aOrbit.y * mix(0.35, 1.0, e) * (1.0 + uScroll * 0.45);
  vec3 pos = vec3(cos(ang) * r, aOrbit.z, sin(ang) * r);

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vec4 mv = viewMatrix * world;

  // Hide the part of each orbit that passes behind the sphere: analytic
  // ray/sphere test between the camera and this particle.
  vec3 centre = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float radius = length(modelMatrix[0].xyz) * 0.97;
  vec3 oc = cameraPosition - centre;
  vec3 rd = world.xyz - cameraPosition;
  float qa = dot(rd, rd);
  float qb = dot(oc, rd);
  float qc = dot(oc, oc) - radius * radius;
  float disc = qb * qb - qa * qc;
  float occluded = 0.0;
  if (disc > 0.0) {
    float t1 = (-qb - sqrt(disc)) / qa;
    occluded = (t1 > 0.0 && t1 < 1.0) ? 1.0 : 0.0;
  }

  float twinkle = 0.7 + 0.3 * sin(uTime * 1.4 + aRand.w * 6.2831);
  vAlpha = uAlpha * uFade * twinkle * (1.0 - 0.88 * occluded)
         * smoothstep(0.0, 0.2, e) * (0.35 + 0.65 * aRand.x);

  vec3 base = aRand.z < 0.5 ? mix(uColA, uColB, aRand.z * 2.0) : mix(uColB, uColC, (aRand.z - 0.5) * 2.0);
  vColor = base * (0.75 + 0.7 * aRand.x);

  gl_PointSize = uSize * (0.6 + aRand.x * 1.3) * uPixelRatio * (uSizeScale / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

/* -------------------------------------------------------------------------- */
/* Dark glass core                                                             */
/* -------------------------------------------------------------------------- */

export const coreVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main(){
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const coreFragment = /* glsl */ `
${noise}
uniform float uTime;
uniform float uFade;
uniform float uEntrance;
uniform vec3 uLight;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;

void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 3.0);
  float light = clamp(dot(N, normalize(uLight)) * 0.5 + 0.5, 0.0, 1.0);

  // Faint internal currents so the core reads as a volume, not a flat disc.
  float n = snoise(vPos * 2.1 + vec3(0.0, uTime * 0.08, uTime * 0.05)) * 0.5 + 0.5;
  vec3 deep = vec3(0.012, 0.02, 0.06);
  vec3 body = mix(deep, vec3(0.03, 0.05, 0.16), n * 0.7);

  vec3 rim = mix(uColB, uColA, light) * fres * 0.7 + uColC * pow(1.0 - ndv, 6.0) * 0.7;
  vec3 col = body * (0.55 + light * 0.9) + rim;

  float alpha = mix(0.72, 0.95, fres) * smoothstep(0.0, 0.3, uEntrance) * uFade;
  gl_FragColor = vec4(col, alpha);
}
`;

/* -------------------------------------------------------------------------- */
/* Atmosphere halo                                                             */
/* -------------------------------------------------------------------------- */

export const haloFragment = /* glsl */ `
uniform float uFade;
uniform float uEntrance;
uniform vec3 uLight;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;

void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  // Back faces only (BackSide): ndv runs 0 at the limb to -1 at the centre.
  float k = -dot(N, V);
  // Thin, tight atmosphere hugging the limb - brightest just outside the core.
  float glow = smoothstep(0.18, 0.5, k) * (1.0 - smoothstep(0.5, 0.64, k));
  float side = clamp(dot(normalize(vPos), normalize(uLight)) * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uColC, uColA, side * 0.85) * 0.5 + uColB * 0.2;
  float a = glow * glow * (0.07 + side * 0.2) * smoothstep(0.0, 0.5, uEntrance) * uFade;
  gl_FragColor = vec4(col, a);
}
`;
