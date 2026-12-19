import * as T from "three";
import type { Element } from "../balance";
import { OVERLAY, type Atlas } from "./ascii";

// Linear HDR. Heat runs from a fading tip to the bright root of a plume.
const palette = {
  spirit: [0.025, 0.15, 0.94, 0.68, 2.35, 3.75],
  api: [1.18, 0.078, 0.002, 3.6, 2.05, 0.18],
  petir: [1.21, 1.7, 0.009, 3.16, 3.6, 0.96],
  es: [0.035, 0.29, 0.95, 0.97, 2.85, 3.78],
  cahaya: [1.35, 0.72, 0.15, 3.45, 2.85, 1.54],
} satisfies Record<Element | "spirit", number[]>;

// Nonnegative shape IDs address the same Plex Mono atlas as the environment.
const HAZE = -1,
  STAR = -2,
  FLAKE = -3,
  FLAME = -4,
  BOLT = -5,
  RAY = -6;
const columns = { spirit: 3, api: 10, petir: 6, es: 12, cahaya: 21 };
const vertex = /* glsl */ `
  attribute vec4 aPose, aQuad;
  attribute vec2 aHeat;
  uniform vec3 uOrigin[3], uEdge, uCore;
  varying vec3 vInk, vShape;
  void main() {
    int anchor = int(aPose.w);
    vec3 p = (modelViewMatrix * vec4(uOrigin[anchor], 1.)).xyz;
    if (anchor > 0) {
      float mid = (modelViewMatrix * vec4(uOrigin[0],1.)).x;
      p.x += .117 * clamp((p.x - mid) * 4., -1., 1.);
    }
    // Rise along world up, even in the inverted camera below the water.
    // Orient the back half of the brim away from the eye, leaving the
    // crown and the face unobscured when the Ronin turns.
    vec3 up = viewMatrix[1].xyz;
    float flip = sign(up.y);
    p.x += aPose.x;
    p += aPose.y * up + aPose.z * vec3(0., up.z * flip, -abs(up.y));
    float c = cos(aQuad.z), s = sin(aQuad.z);
    vec2 corner = mat2(c,s,-s,c) * (position.xy * aQuad.xy * (aQuad.w>=0.?.62:1.));
    // Keep stroke endpoints connected through camera pitch changes.
    p.x += corner.x;
    if (aQuad.w == ${BOLT}.) p += up * corner.y;
    else p.y += corner.y * flip;
    gl_Position = projectionMatrix * vec4(p, 1.);
    vInk = mix(uEdge,uCore,aHeat.x) * aHeat.y;
    vShape = vec3(position.xy, aQuad.w);
  }`;

const fragment = /* glsl */ `
  uniform sampler2D tAtlas;
  uniform vec2 uGrid;
  uniform float uTime;
  varying vec3 vInk, vShape;
  void main() {
    vec2 p = vShape.xy;
    float k = floor(vShape.z+.5);
    float r2 = dot(p,p);
    float haze = max(0., 1.-r2);
    haze *= haze;
    float ink;
    if (k >= 0.) {
      vec2 id = vec2(mod(k,uGrid.x), uGrid.y-1.-floor(k/uGrid.x));
      vec2 uv = (id + .5 + .465*p)/uGrid;
      ink = smoothstep(.06,.76,texture2D(tAtlas,uv).a) + .042*haze;
    } else if (k == ${HAZE}.) {
      ink = haze*haze;
    } else if (k == ${STAR}.) {
      vec2 a = abs(p);
      float d = min(a.x,a.y) + .13 * max(a.x,a.y);
      ink = (1. - smoothstep(.025,.14 + .3*fwidth(d),d)) + .32*haze*haze;
    } else if (k == ${FLAKE}.) {
      // Fold six sectors onto one crystal arm and cut two barbs.
      vec2 a = abs(p);
      if (a.x > .57735*a.y) a = vec2(abs(.5*a.x-.866*a.y),.866*a.x+.5*a.y);
      float barb = abs(a.y-.46-a.x*.82);
      float d = min(a.x,max(a.x-.18,barb));
      ink = (1.-smoothstep(.035,.09+.42*fwidth(d),d)) * (1.-smoothstep(.74,1.,a.y)) + .18*haze;
    } else if (k == ${FLAME}.) {
      float h = .5 + .5*p.y;
      float curl = sin(8.*h-uTime*8.+vInk.x*4.) * .44*h;
      float d = abs(p.x + curl)/max(.03,1.-h);
      ink = (1.-smoothstep(.14,.97,d)) * smoothstep(0.,.27,h) * (1.-h*h);
    } else {
      float x = abs(p.x), y = .5 + .5*p.y;
      float aa = min(.74, .5*fwidth(p.x));
      ink = (1.-smoothstep(.14,.39+aa,x)) + .19*(1.-smoothstep(.1,1.,x));
      if (k == ${RAY}.) {
        // The tops of the shafts break up into little beads.
        float cap = smoothstep(.58,.89,y);
        ink *= smoothstep(0.,.24,y) * (1.-smoothstep(.82,1.,y));
        ink *= 1.-cap*smoothstep(.18,.29,abs(fract(y*23.)-.5));
      }
    }
    gl_FragColor = vec4(vInk*ink,1.);
  }`;

const frac = (x: number) => x - Math.floor(x);
const tau = 2 * Math.PI;
const boltY = [0, 0.22, 0.36, 0.36, 0.55, 0.67, 0.69, 0.83, 1];
const boltX = [0, 0.063, -0.009, 0.044, -0.032, 0.018, -0.034, 0.04, -0.012];

/** One depth-tested batch for the brim and both hands, independent of the
 * blade. All phases derive from the scene clock so seeks need no warmup. */
export function aura(low: boolean, atlas?: Atlas) {
  const root = new T.Group(),
    g = new T.InstancedBufferGeometry();
  root.name = "Aura";
  root.layers.set(OVERLAY);
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 2, 1, 3]);
  const attribute = (name: string, size: number) => {
    const a = new T.InstancedBufferAttribute(
      new Float32Array(192 * size),
      size,
    ).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  const pose = attribute("aPose", 4),
    quad = attribute("aQuad", 4),
    heat = attribute("aHeat", 2);
  const origin = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const edge = new T.Vector3(),
    core = new T.Vector3();
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uOrigin: { value: origin },
      uEdge: { value: edge },
      uCore: { value: core },
      tAtlas: { value: atlas?.texture ?? null },
      uGrid: { value: atlas?.grid ?? new T.Vector2(1, 1) },
      uTime: { value: 0 },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
  const mesh = new T.Mesh(g, material);
  mesh.layers.set(OVERLAY);
  mesh.frustumCulled = false;
  g.instanceCount = 0;
  root.add(mesh);

  const hash = atlas?.index("#") ?? STAR,
    star = atlas?.index("*") ?? STAR,
    plus = atlas?.index("+") ?? STAR,
    ember = atlas?.index("^") ?? STAR,
    open = atlas?.index("(") ?? STAR,
    close = atlas?.index(")") ?? STAR,
    dot = atlas?.index(".") ?? STAR;
  let count = 0,
    anchor = 0,
    depth = 0,
    letters = false,
    time = 0;
  function emit(
    shape: number,
    x: number,
    y: number,
    rx: number,
    ry: number,
    warmth: number,
    power: number,
    angle = 0,
  ) {
    if (power < 0.006) return;

    pose.setXYZW(count, x, y, depth, anchor);
    quad.setXYZW(count, rx, ry, angle, shape);
    heat.setXY(count++, warmth, power);
  }
  function glint(
    x: number,
    y: number,
    size: number,
    power: number,
    warmth = 0.8,
  ) {
    emit(letters ? plus : STAR, x, y, size * 0.78, size, warmth, power);
  }

  function flames(
    x: number,
    y: number,
    s: number,
    seed: number,
    spirit: boolean,
  ) {
    const f = time * (spirit ? 0.56 : 1.21) + seed * 7;
    const h = s * (spirit ? 0.24 : 0.34 + 0.21 * seed);
    const n = low ? 4 : 7;
    const sway = Math.sin(time * 3.3 + seed * tau);
    if (!letters) {
      const len = h * (0.39 + 0.105 * Math.sin(tau * f));
      emit(
        FLAME,
        x,
        y + len * 0.36,
        0.076 * s,
        len * 0.65,
        0.29,
        0.94,
        sway * 0.2,
      );
    }
    for (let j = 0; j < n; j++) {
      const u = frac(j / n + f),
        a = 1 - u;
      const drift = 0.046 * Math.sin(10 * u - f * 4) + 0.063 * sway * u;
      const size = (0.031 + 0.038 * a) * s;
      const bloom = (0.58 + seed * 0.5) * a * a * Math.min(1, u * 12);
      let glyph = drift > 0 ? close : open;
      if (u < 0.26) glyph = hash;
      else if (u < 0.51) glyph = star;
      else if (j % 2) glyph = ember;
      const px = x + drift * s * (0.4 + u),
        py = y + h * u;
      if (letters) emit(glyph, px, py, size * 0.73, size, a ** 4, bloom * 1.35);
      else
        emit(
          FLAME,
          px,
          py,
          size * 0.56,
          size * 1.38,
          a ** 4,
          bloom,
          -drift * 5,
        );
    }
  }

  function lightning(x: number, y: number, s: number, seed: number) {
    const tick = time * (2.57 + 0.67 * seed) + seed * 8;
    const u = frac(tick),
      sign = Math.sin(Math.floor(tick) * 7 + seed * 76) > 0 ? 1 : -1;
    const strength = Math.min(1, 9 * u, 4 * (1 - u));
    const h = (0.38 + 0.32 * seed) * s;
    const bend = Math.sin(seed * 48 + tick * 0.81) * 0.102;
    let px = x,
      py = y + h * u * 0.21;
    for (let j = 1; j < boltX.length; j++) {
      const v = boltY[j],
        next =
          x +
          s * sign * (boltX[j] + bend * v + 0.019 * Math.sin(j * 8 + tick * 5));
      const top = y + h * (v + u * 0.21);
      const dx = next - px,
        dy = top - py;
      const power = strength * (1 - 0.55 * v);
      emit(
        BOLT,
        (next + px) * 0.5,
        (py + top) * 0.5,
        0.0115,
        Math.hypot(dx, dy) * 0.5 + 0.004,
        (1 - v) ** 3,
        power,
        Math.atan2(-dx, dy),
      );
      if (j === 3 || j === 6) glint(next, top, 0.036 * s, power * 0.59, 0.16);
      px = next;
      py = top;
    }
  }

  function frost(x: number, y: number, s: number, seed: number) {
    const n = low ? 3 : 4;
    for (let j = 0; j < n; j++) {
      const u = frac(j / n + seed * 9 + time * (0.52 + 0.3 * seed));
      const px = x + s * 0.052 * Math.sin(7 * u + seed * 35 + time * 1.8);
      const py = y + s * u * (0.29 + 0.21 * seed);
      const size = (0.033 + 0.036 * (1 - u)) * s * (letters ? 1 : 0.77);
      const power = Math.min(1, 10 * u) * (1 - u) ** 2;
      const glyph = u < 0.39 ? (j % 2 ? hash : plus) : j % 2 ? star : dot;
      emit(
        letters ? glyph : FLAKE,
        px,
        py,
        size * (letters ? 0.74 : 1),
        size,
        1 - u,
        power * (letters ? 1.1 : 0.83),
        letters ? 0 : seed * tau + time * 0.59,
      );
    }
  }

  function light(x: number, y: number, s: number, seed: number) {
    const u = frac(seed * 8 + time * (0.73 + 0.36 * seed));
    const h = s * (0.27 + 0.43 * seed);
    const power = Math.sin(Math.PI * u);
    emit(
      RAY,
      x,
      y + h * (0.14 + 0.62 * u),
      0.011,
      h * (0.26 + 0.12 * power),
      0.72,
      power * 0.86,
    );
    const v = frac(seed * 17 + time * 0.59);
    glint(
      x + s * 0.064 * Math.sin(46 * seed),
      y + h * v,
      0.055 * s,
      Math.sin(Math.PI * v) ** 2,
    );
  }

  function draw(
    t: number,
    element: Element | null,
    head: T.Vector3,
    left: T.Vector3,
    right: T.Vector3,
    ascii: boolean,
    quiet: boolean,
  ) {
    count = 0;
    letters = ascii && !!atlas;
    time = quiet ? 0 : t;
    material.uniforms.uTime.value = time;
    origin[0].copy(head);
    origin[1].copy(left);
    origin[2].copy(right);
    const style = element ?? "spirit";
    const rgb = palette[style];
    edge.fromArray(rgb);
    core.fromArray(rgb, 3);
    for (anchor = 0; anchor < 3; anchor++) {
      const hand = anchor !== 0;
      const y = hand ? 0.073 : 0.01;
      const radius = hand ? 0.16 : 0.38;
      const glow = quiet || !element || element === "petir" ? 0.055 : 0.103;
      const leftEdge = hand ? 0 : -0.18;
      depth = hand ? 0.012 : 0.285;
      emit(HAZE, leftEdge, y + 0.047, radius, radius * 0.84, 0.04, glow);
      if (!hand)
        emit(HAZE, -leftEdge, y + 0.047, radius, radius * 0.84, 0.04, glow);
      if (quiet) {
        glint(hand ? 0 : -0.31, y + 0.075, 0.061, 0.62);
        if (!hand) glint(0.31, y + 0.075, 0.061, 0.62);
        continue;
      }
      const n = Math.max(
        1,
        Math.round(columns[style] * (low ? 0.68 : 1) * (hand ? 0.26 : 1)),
      );
      for (let i = 0; i < n; i++) {
        const seed = frac(0.369 + i * 0.618034 + anchor * 0.372);
        const u = n === 1 ? 0 : (2 * i) / (n - 1) - 1;
        const spread = hand ? 0.063 : element ? 0.331 : 0.056;
        const x = u * spread + (seed - 0.5) * spread * 0.12;
        // A column shares its depth, including every segment of each bolt.
        if (!hand) depth = 0.04 + Math.sqrt(Math.max(0, 0.096 - x * x));
        const base =
          y + (hand ? 0 : element ? 0.053 * (1 - u * u) : 0.033 + 0.062 * u);
        const s = hand ? 0.69 : 1;
        if (element === "petir") lightning(x, base, s, seed);
        else if (element === "es") frost(x, base, s, seed);
        else if (element === "cahaya") light(x, base, s, seed);
        else flames(x, base, s, seed, !element);
      }
    }
    g.instanceCount = count;
    pose.needsUpdate = quad.needsUpdate = heat.needsUpdate = true;
  }
  return { root, draw };
}
