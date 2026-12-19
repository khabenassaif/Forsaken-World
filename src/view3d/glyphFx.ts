import * as T from "three";
import type { Atlas } from "./ascii";

/** Bigger world-space lettering for small screens and low quality. */
export function letterSize(width: number, height: number, low: boolean) {
  const compact = Math.min(width, height) <= 540;
  return low ? (compact ? 0.225 : 0.2) : compact ? 0.19 : 0.15;
}

/** Radius of the spirit motes after a real blade contact, back to rest
 * before the next approach. A negative age means the strike is ahead. */
export function pulse(age: number) {
  return age <= 0 || age >= 1.25
    ? 0
    : (1 - Math.exp(-age * 12)) * (1 - T.MathUtils.smoothstep(age, 0.24, 1.25));
}

export const FIREFLIES = 45,
  SPIRITS = 50,
  EMBERS = 25,
  AMBIENT = FIREFLIES + SPIRITS + EMBERS;
const SHARDS = 32;

/** One depth-tested batch for motes, contact sparks and ASCII maple leaves.
 * The atlas is the same one used by the lettering pass. Glyphs are assigned
 * once, so each stays with its particle across the entire trajectory. */
export function particles(atlas: Atlas, fallCount: number) {
  const count = AMBIENT + SHARDS + fallCount;
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const colour = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const glyph = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geometry.setAttribute("position", pos.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("color", colour.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("aGlyph", glyph);
  let cursor = 0;
  function group(n: number, symbols: string, size: number, kind: number) {
    for (let k = 0; k < n; k++) {
      const scale = size * (0.84 + ((k * 0.618) % 1) * 0.32);
      glyph.setXYZ(
        cursor++,
        atlas.index(symbols[k % symbols.length]),
        scale,
        kind,
      );
    }
  }
  group(FIREFLIES, "+.*", 0.16, 0);
  group(SPIRITS, "+x*:o", 0.165, 1);
  group(EMBERS, ":'*/", 0.14, 2);
  group(SHARDS, "*+X/<>x", 0.24, 3);
  group(fallCount, "vY*+V", 0.25, 4);

  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    uniforms: {
      tAtlas: { value: atlas.texture },
      uGrid: { value: atlas.grid },
      uAscii: { value: false },
      uHeight: { value: 720 },
      uTime: { value: 0 },
    },
    vertexShader: `
      attribute vec3 aGlyph;
      uniform float uHeight;
      uniform float uTime;
      uniform bool uAscii;
      varying vec3 vC;
      varying vec3 vGlyph;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        float k = aGlyph.z, z = max(0.1, -mv.z);
        float size = uHeight * 0.5 * projectionMatrix[1][1] / z;
        float angle = float(gl_VertexID) * 2.4;
        if (k > 3.5) angle += uTime * 1.3;
        else if (k < 2.5) angle = 0.0;
        vGlyph = vec3(aGlyph.x, angle, k);
        vC = color;
        if (uAscii) {
          gl_PointSize = clamp(aGlyph.y * size*.56, 4., 13.);
          if (k < 0.5) vC *= vec3(0.19,0.19,0.50);
          else if (k < 1.5) vC *= vec3(0.19,0.40,0.72);
          else if (k < 2.5) vC *= 0.46;
        } else gl_PointSize = k > 2.5 ? clamp(size * .12, 3., 19.) : clamp(uHeight*.025/z, 1.5, 14.);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D tAtlas;
      uniform vec2 uGrid;
      uniform bool uAscii;
      varying vec3 vC;
      varying vec3 vGlyph;
      void main(){
        vec2 p = vec2(gl_PointCoord.x, 1. - gl_PointCoord.y) - .5;
        float c = cos(vGlyph.y), s = sin(vGlyph.y);
        vec2 q = mat2(c, s, -s, c) * p;
        float glow = 1. - smoothstep(0., .5, length(p));
        float ink = glow * glow;
        if (uAscii) {
          vec2 id = vec2(mod(vGlyph.x,uGrid.x),uGrid.y-1.-floor(vGlyph.x/uGrid.x));
          vec2 uv = q * vec2(1.42,1.02) + .5;
          vec2 at = (id + clamp(uv, .035, .965))/uGrid;
          float a = textureLod(tAtlas, at, 0.).a;
          if (any(greaterThan(abs(uv - .5), vec2(.5)))) a = 0.;
          ink = ink * .14 + smoothstep(.08, .82, a);
        } else if (vGlyph.z > 2.5) {
          ink = 1. - smoothstep(.02, .45, length(q*vec2(4.5,1.0)));
        }
        gl_FragColor = vec4(vC * ink, 1.);
      }`,
  });
  const points = new T.Points(geometry, mat);
  points.frustumCulled = false;

  function leaf(i: number, x: number, y: number, z: number, life: number) {
    const at = AMBIENT + SHARDS + i;
    pos.setXYZ(at, x, y, z);
    const intensity =
      T.MathUtils.smoothstep(life, 0, 0.12) *
      (1 - T.MathUtils.smoothstep(life, 0.8, 0.98));
    colour.setXYZ(at, 1.2 * intensity, 0.085 * intensity, 0.025 * intensity);
  }

  let quiet = false;
  function range() {
    geometry.setDrawRange(
      0,
      quiet ? AMBIENT : mat.uniforms.uAscii.value ? count : AMBIENT + SHARDS,
    );
  }
  function update(
    time: number,
    age: number,
    origin: T.Vector3,
    reduced: boolean,
  ) {
    const sparks = !reduced && age >= 0 && age < 0.58;
    for (let i = 0; i < SHARDS; i++) {
      const at = AMBIENT + i;
      if (!sparks) {
        colour.setXYZ(at, 0, 0, 0);
        continue;
      }
      // Short ballistic fan, fixed to the contact point as the foe recoils.
      const a = i * 2.4,
        seed = (i * 0.75487766) % 1;
      const reach = (0.07 + age) * (1.2 + 2.8 * seed);
      pos.setXYZ(
        at,
        origin.x + Math.sin(a) * reach,
        origin.y + age * (1 + 3 * Math.sin(i * 4.1)) - 4.9 * age * age,
        origin.z + Math.cos(a) * reach,
      );
      const gain = 1 - T.MathUtils.smoothstep(age, 0.04, 0.32 + 0.26 * seed);
      if (i % 4 === 0) colour.setXYZ(at, 2.8 * gain, 1.35 * gain, 0.42 * gain);
      else colour.setXYZ(at, 0.43 * gain, 1.6 * gain, 2.9 * gain);
    }
    mat.uniforms.uTime.value = reduced ? 0 : time;
    quiet = reduced;
    range();
    pos.needsUpdate = colour.needsUpdate = true;
  }
  function mode(ascii: boolean) {
    mat.uniforms.uAscii.value = ascii;
    // In 3D, retain the original tumbling leaf meshes.
    range();
  }
  return { points, pos, colour, leaf, update, mode };
}
