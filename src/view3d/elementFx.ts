import * as T from "three";
import { type Element, elementNames } from "../balance";
import { OVERLAY } from "./ascii";

export const elements: Element[] = ["api", "petir", "es", "cahaya"];
export { elementNames };
export function elementOf(value: string | null): Element | null {
  return elements.find((e) => e === value) ?? null;
}
export const hues = {
  api: "#ff8851",
  petir: "#cdff73",
  es: "#75dcff",
  cahaya: "#ffe698",
};
// Linear HDR colour at the rim of the sword and the core of its filaments.
const colours: Record<Element, number[]> = {
  api: [1.6, 0.085, 0.004, 3.6, 1.1, 0.09],
  petir: [0.39, 0.95, 0.035, 2.1, 3.1, 0.62],
  es: [0.02, 0.49, 1.2, 0.5, 2.0, 3.6],
  cahaya: [1.08, 0.59, 0.1, 3.6, 2.72, 1.21],
};
const capacity = 256;
const tau = Math.PI * 2;
const frac = (x: number) => x - Math.floor(x);
const seed = (n: number) => frac(Math.sin(n * 71.9 + 13.4) * 13571.4);

/** A single dynamic batch of low-overdraw tapered strokes in world space.
 * Each instance spans two 3D points, expanded perpendicular to the view.
 * Keep the blade's own history in the trail, independently of these strokes. */
export function elementFx(low: boolean) {
  const g = new T.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], 3),
  );
  g.setIndex([0, 2, 1, 1, 2, 3]);
  const start = new T.InstancedBufferAttribute(
      new Float32Array(capacity * 4),
      4,
    ).setUsage(T.DynamicDrawUsage),
    end = new T.InstancedBufferAttribute(
      new Float32Array(capacity * 4),
      4,
    ).setUsage(T.DynamicDrawUsage);
  g.setAttribute("aStart", start);
  g.setAttribute("aEnd", end);
  const edge = { value: new T.Vector3() },
    core = { value: new T.Vector3() };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { uEdge: edge, uCore: core },
    vertexShader: `
   attribute vec4 aStart, aEnd;
   varying vec2 vLocal;
   varying float vStrength;
   void main(){
     vec3 a=(modelViewMatrix*vec4(aStart.xyz,1.)).xyz;
     vec3 b=(modelViewMatrix*vec4(aEnd.xyz,1.)).xyz;
     vec2 d=b.xy*abs(a.z)-a.xy*abs(b.z);
     vec2 n=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),.0000001));
     vec3 p=mix(a,b,position.x);
     p.xy+=n*position.y*aStart.w*(1.-.62*position.x);
     vLocal=position.xy;
     vStrength=aEnd.w;
     gl_Position=projectionMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   uniform vec3 uEdge, uCore;
   varying vec2 vLocal;
   varying float vStrength;
   void main(){
     float r=abs(vLocal.y);
     float aa=min(.75,fwidth(r));
     float spine=1.-smoothstep(.03,.19+aa,r);
     float glow=1.-smoothstep(0.,1.,r);
     float taper=1.-smoothstep(.86,1.,vLocal.x);
     gl_FragColor=vec4((uEdge*glow*glow*.88+uCore*spine*.72)*taper*vStrength,1.);
   }`,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(g, mat);
  mesh.layers.set(OVERLAY);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    o = new T.Vector3(),
    step = new T.Vector3();
  let count = 0;
  function line(from: T.Vector3, to: T.Vector3, width: number, power: number) {
    if (power <= 0.002) return;
    start.setXYZW(count, from.x, from.y, from.z, width);
    end.setXYZW(count, to.x, to.y, to.z, power);
    count++;
  }
  function glint(p: T.Vector3, size: number, gain: number) {
    for (let j = 0; j < 4; j++) {
      const d = j % 2 === 0 ? size : -size;
      b.copy(p);
      if (j < 2) b.y += d;
      else {
        b.x += 0.5 * d;
        b.z += 0.42 * d;
      }
      line(p, b, 0.016, gain);
    }
  }
  let selected: Element | null = null;
  function choose(e: Element | null) {
    selected = e;
    if (e) {
      edge.value.fromArray(colours[e]);
      core.value.fromArray(colours[e], 3);
    } else {
      edge.value.set(0.09, 0.47, 0.92);
      core.value.set(0.84, 1.65, 2);
    }
  }
  choose(null);
  function draw(
    t: number,
    age: number,
    contact: T.Vector3,
    actor: T.Vector3,
    guard: T.Vector3,
    tip: T.Vector3,
    drawn: boolean,
    quiet: boolean,
  ) {
    count = 0;
    const e = selected;
    const hit = age >= 0 && age < 0.89;
    const strength = hit ? 1 - T.MathUtils.smoothstep(age, 0.12, 0.89) : 0;
    const time = quiet ? 0 : t;
    if (e && drawn) {
      // A steady blade core also provides the reduced-motion cue.
      line(guard, tip, 0.034, quiet ? 0.55 : 0.72 + 0.13 * Math.sin(time * 8));
      const n = low ? 6 : 12;
      for (let i = 0; i < n && !quiet; i++) {
        const t0 = (i + 0.45) / n;
        o.copy(guard).lerp(tip, t0);
        const f = frac(time * 0.94 + seed(i + 2)),
          w = Math.sin(f * Math.PI);
        if (e === "api") {
          a.copy(o);
          b.copy(o);
          b.y += 0.04 + 0.12 * w;
          b.x += Math.sin(time * 12 + i) * 0.035;
          line(a, b, 0.032, w * 0.7);
          a.copy(b);
          b.z += 0.034 * Math.cos(i + time * 8);
          b.y += 0.085 * w;
          line(a, b, 0.017, w * 0.57);
        } else if (e === "petir") {
          a.copy(guard).lerp(tip, i / n);
          b.copy(o);
          b.x += 0.041 * Math.sin(i * 27 + 14 * time);
          b.y += 0.062 * Math.cos(i * 7 - 18 * time);
          line(a, b, 0.015, 0.85);
          a.copy(guard).lerp(tip, (i + 1) / n);
          line(b, a, 0.015, 0.94);
        } else if (e === "es") {
          o.y += 0.07 * Math.sin(time * 2 + i);
          o.z += 0.09 * Math.cos(time * 2 + i);
          glint(o, 0.025 + 0.04 * w, w * 0.7);
        } else {
          o.y += 0.24 * f;
          b.copy(o);
          b.y += 0.055 + w * 0.14;
          line(o, b, 0.018, 0.81 * w);
        }
      }
    }
    if (e && !quiet && strength > 0.002) {
      const n = low ? 7 : 13;
      const reach = 1 - Math.exp(-age * 14);
      for (let i = 0; i < n; i++) {
        const yaw = i * 2.4,
          x = Math.sin(yaw),
          z = Math.cos(yaw),
          h = seed(i + 11);
        const power = strength * (0.55 + 0.45 * h);
        if (e === "api") {
          // Outward hot jets bend upward, then separate into drifting tips.
          a.copy(contact);
          for (let j = 0; j < 5; j++) {
            const s = (j + 1) / 5;
            const r = (0.28 + 0.86 * reach) * (0.4 + h) * s;
            b.set(
              contact.x + x * r + 0.06 * Math.sin(s * 7 + t * 11 + i),
              contact.y + ((h - 0.6) * 1.7 + 0.7 * s + age * 0.85) * s,
              contact.z + z * r,
            );
            line(a, b, 0.075 * (1.14 - s * 0.82), power * (1.18 - s * 0.65));
            a.copy(b);
          }
        } else if (e === "petir") {
          // Short discharge with secondary forks. No per-frame random reshuffle.
          a.copy(contact);
          step
            .set(x, 0.97 * Math.sin(4.7 * i), z)
            .multiplyScalar((0.32 + reach) * (0.62 + h * 0.65));
          for (let j = 1; j <= 7; j++) {
            b.copy(contact).addScaledVector(step, j / 7);
            b.y += 0.11 * Math.sin(15 * j + 27 * i + 17 * t);
            b.x += 0.105 * Math.sin(4 * j + i * 17 + t * 25);
            line(a, b, 0.028, power);
            a.copy(b);
            if (j === 4) {
              o.copy(a);
              o.y += 0.18;
              o.z += 0.17 * x;
              o.x -= 0.23 * z;
              line(a, o, 0.016, power * 0.76);
            }
          }
        } else if (e === "es") {
          // Faceted six-arm frost stars spread from the impact and descend.
          const r = (0.17 + 1.04 * reach) * (0.68 + h * 0.52);
          o.set(
            contact.x + x * r,
            contact.y + Math.sin(i * 7) * r - 0.83 * age * age,
            contact.z + z * r,
          );
          const sz = (0.046 + 0.17 * h) * (0.75 + 0.25 * reach);
          for (let j = 0; j < 6; j++) {
            const u = (j * tau) / 6 + i + age * 1.4;
            b.set(
              o.x + sz * Math.cos(u) * 0.77,
              o.y + sz * Math.sin(u),
              o.z + sz * Math.cos(u) * 0.76,
            );
            line(o, b, 0.018 + 0.015 * h, power);
          }
        } else {
          // Light returns to the wielder in rising vertical shafts.
          const r = 0.39 + 0.48 * h;
          a.set(
            actor.x + x * r,
            actor.y + 0.08 + age * (0.6 + h),
            actor.z + z * r,
          );
          o.copy(a);
          o.y += (0.56 + 1.56 * h) * (0.56 + 0.44 * reach);
          line(a, o, 0.038 + 0.035 * h, power * 0.75);
          glint(o, 0.08 + 0.12 * h, power);
        }
      }
    }
    mesh.visible = count > 0;
    g.instanceCount = count;
    if (count) {
      start.needsUpdate = true;
      end.needsUpdate = true;
    }
  }
  return { mesh, draw, choose, edge, core };
}
