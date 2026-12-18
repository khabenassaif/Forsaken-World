import * as T from "three";
import { type Atlas, OVERLAY } from "./ascii";
import { elements } from "./elementFx";

const smooth = T.MathUtils.smoothstep;
export const TOUR = 14;
/** Seconds on a common timeline for manual capture and real-time playback. */
export function tourCue(elapsed: number) {
  const t = elapsed % TOUR;
  const element =
    t >= 4.6 && t < 11
      ? elements[Math.min(3, Math.floor((t - 4.6 + 1e-7) / 1.6))]
      : null;
  return {
    element,
    echo: t < 4.6 ? t : -1,
    flight: t >= 11 ? t - 11 : -1,
    orbit:
      t >= 4.6 && t < 11
        ? 0.48 *
          Math.sin(((t - 4.6) * Math.PI) / 3.2) *
          Math.sin(((t - 4.6) * Math.PI) / 6.4)
        : 0,
  };
}
export function releasePose(age: number, quiet: boolean) {
  const active = age > 0 && age < 2.6 && !quiet;
  const follow = active
    ? smooth(age, 0.06, 0.9) * (1 - smooth(age, 1.43, 2.48))
    : 0;
  return {
    rotation: 0.16 + follow * 2.62,
    weight: active ? smooth(age, 0, 0.29) * (1 - smooth(age, 1.2, 1.98)) : 0,
    clip: active ? Math.min(1.525, age * 0.76) : 0,
    pull: follow,
    glow: age > 0 ? smooth(age, 0, 0.3) * (1 - smooth(age, 1.39, 2.28)) : 0,
  };
}
const vertex = `
attribute vec4 aCenter;
attribute vec3 aInfo;
varying vec2 vUv;
varying vec3 vInfo;
void main(){
 vec4 eye = modelViewMatrix*vec4(aCenter.xyz,1.);
 eye.xy += position.xy*aCenter.w;
 gl_Position=projectionMatrix*eye;
 vUv=uv;
 vInfo=aInfo;
}`;
const fragment = `
uniform bool uInk;
uniform sampler2D tAtlas;
uniform vec2 uGrid;
varying vec2 vUv;
varying vec3 vInfo;
void main(){
 vec2 q=vUv-.5;
 float r=length(q);
 float soft=1.-smoothstep(.02,.49,r);
 float a=soft*soft;
 if (vInfo.z >= 0.) {
   if(uInk){
     vec2 tile=vec2(mod(vInfo.z,uGrid.x),uGrid.y-1.-floor(vInfo.z/uGrid.x));
     vec2 uv=q*vec2(1.38,1.)+.5;
     float stroke=textureLod(tAtlas,(tile+clamp(uv,.035,.965))/uGrid,0.).a;
     a=stroke*step(abs(uv.x-.5),.5)+a*.08;
   } else {
     vec2 p=abs(q);
     float d=min(p.x,p.y)*3.+max(p.x,p.y);
     a+=.97*(1.-smoothstep(.0,.47,d));
   }
 }
 vec3 color=mix(vec3(.014,.084,.61),vec3(.21,1.8,3.2),vInfo.y);
 color+=vec3(.93,1.4,1.5)*smoothstep(.81,1.,vInfo.y);
 gl_FragColor=vec4(color*vInfo.x*a,1.);
}`;
/** All particles are evaluated in world space from a common age. Their
 * trajectories stay the same in the mirror camera and after a mode switch. */
export function spiritFlight(low: boolean, atlas?: Atlas) {
  const count = low ? 330 : 780;
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("uv", quad.attributes.uv);
  const centers = new T.InstancedBufferAttribute(
    new Float32Array(count * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const info = new T.InstancedBufferAttribute(
    new Float32Array(count * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("aCenter", centers);
  geometry.setAttribute("aInfo", info);
  const ink = { value: false };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uInk: ink,
      tAtlas: { value: atlas?.texture ?? null },
      uGrid: { value: atlas?.grid ?? new T.Vector2(16, 6) },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.layers.set(OVERLAY);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const head = new T.Vector3(),
    sample = new T.Vector3();
  const symbols = "*+x:.o~s";
  const seeds = Array.from({ length: count }, (_, i) => ({
    u: (i * 0.6180339887) % 1,
    v: (i * 0.414213562) % 1,
    a: Math.sin(i * 9.731) * 751.028,
    symbol: atlas?.index(symbols[i % symbols.length]) ?? 1,
  }));
  const path = (p: T.Vector3, t: number, start: T.Vector3) => {
    const s = smooth(t, 0.5, 1.58);
    const w = 1 - s,
      turn = Math.PI * s;
    return p.set(
      start.x * w + 0.32 * s + Math.sin(2 * turn) * 0.56,
      start.y * w + 1.42 * s + Math.sin(turn) * 0.54,
      start.z * w - 4.65 * s,
    );
  };
  function draw(age: number, hand: T.Vector3, ascii: boolean, quiet: boolean) {
    mesh.visible = !quiet && age > 0 && age < 2.68;
    if (!mesh.visible) {
      geometry.instanceCount = 0;
      return;
    }
    ink.value = ascii;
    path(head, age, hand);
    const life = smooth(age, 0, 0.27) * (1 - smooth(age, 1.67, 2.68));
    const impact = smooth(age, 1.49, 1.66);
    for (let i = 0; i < count; i++) {
      const { u, v, a, symbol } = seeds[i];
      const orbit = i < count * 0.37,
        halo = i % 13 === 0;
      let gain = life,
        temperature = 0;
      if (orbit) {
        // Two separate arcing currents climb from the water to the casting arm.
        const h = (u + age * 0.67) % 1,
          theta = h * 4.1 + age * 4.9 + Math.PI * (i % 2) + v * 0.54;
        const r = 0.94 - h * 0.23 + 0.19 * v;
        sample.set(
          Math.cos(theta) * r,
          0.08 + h * 1.48 + 0.08 * Math.cos(5 * theta),
          r * Math.sin(theta),
        );
        temperature = 0.18 + 0.62 * v;
        gain *= Math.sin(Math.PI * h) * (1 - smooth(age, 0.69, 1.53)) * 0.7;
      } else {
        const delay = 0.67 * u * u;
        path(sample, age - delay, hand);
        const spread =
          (0.053 + 0.35 * u * u + 0.8 * impact * (0.4 + age - 1.49)) *
          (0.1 + v);
        const phase = a + 5 * age;
        sample.x += Math.sin(phase) * spread;
        sample.y += Math.cos(phase) * spread - 0.55 * impact * (age - 1.5) ** 2;
        sample.z += Math.sin(a * 4) * spread;
        temperature = (1 - 0.96 * u) * (0.58 + 0.42 * v);
        gain *= (0.18 + 0.66 * v) * (0.24 + 0.76 * smooth(age, 0.49, 0.84));
      }
      const size = (halo ? 0.42 : ascii ? 0.128 : 0.081) * (0.46 + 0.84 * v);
      centers.setXYZW(i, sample.x, sample.y, sample.z, size);
      info.setXYZ(
        i,
        gain * (halo ? 0.067 : 0.85),
        temperature,
        halo ? -1 : symbol,
      );
    }
    geometry.instanceCount = count;
    centers.needsUpdate = info.needsUpdate = true;
  }
  return { mesh, head, draw };
}
