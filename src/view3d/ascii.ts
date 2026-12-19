import { atmosphere, sampleInk } from "./veil";
import * as T from "three";
import {
  Pass,
  FullScreenQuad,
} from "three/examples/jsm/postprocessing/Pass.js";

/**
 * The opaque pass combines surface lettering on animated meshes with a
 * depth-reconstructed world grid for static scenery. A second, depth-tested
 * draw carries materials with their own atlas coordinates (wind, spray,
 * water, rain), particles and translucent light.
 */
export const OVERLAY = 1;

/**
 * Material kinds, kept as alpha in the scene image (kind / 5) so the
 * lettering pass can give each its own letters, and find figures for their
 * outline (A-5). Unmarked surfaces are "other" (alpha 1). The alpha never
 * leaves the HDR target: later passes and the canvas ignore it.
 */
export const KIND = {
  figure: 0,
  plant: 1,
  wood: 2,
  stone: 3,
  ground: 4,
  other: 5,
} as const;
export type Kind = keyof typeof KIND;
const KINDS = 6;

const marked = new WeakSet<T.Material>();
/** Makes an opaque material write its kind as alpha (once per material). */
export function markKind(m: T.Material, kind: Kind) {
  if (m.transparent || marked.has(m)) return;
  marked.add(m);
  const hook = m.onBeforeCompile.bind(m),
    key = m.customProgramCacheKey(),
    a = (KIND[kind] / (KINDS - 1)).toFixed(3);
  m.onBeforeCompile = (sh, r) => {
    hook(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(
      /}\s*$/,
      `\tgl_FragColor.a = ${a};\n}`,
    );
  };
  m.customProgramCacheKey = () => `${key}|kind${a}`;
}

/** Marks every opaque material of a figure (outline and lifted letters). */
export function markFigure(root: T.Object3D) {
  root.traverse((o) => {
    const mesh = o as T.Mesh;
    if (mesh.isMesh)
      for (const m of [mesh.material].flat()) markKind(m, "figure");
  });
}

/**
 * Letters each kind may use, so materials read apart: grain strokes on
 * wood, round and blocky shapes on stone, leafy marks on plants, soft
 * chevrons on the path and denser vertical strokes on woven garments.
 */
const KIND_GLYPHS: Record<Kind, string | null> = {
  figure: "+znsZmwN",
  plant: ".'`,\"^vVyYwW*%&xX",
  wood: ".'`:!|lI1ijJ/\\()[]{}H#",
  stone: ".:;=<>csoO0Q[]{}8B$&%#@",
  ground: ".,'`-_~:;=<>+csr*#%",
  other: ".:`-=+|/<>*xo%#@",
};

// Glyph choices per brightness step: more variants, less visible repetition.
const VARIANTS = 8;
// Brightness steps: few and wide, so a letter changes only when its light
// really does, not when the camera moves a fraction of a pixel (A-1).
const STEPS = 10;
const CHARS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i));
const COLS = 16,
  ROWS = 6,
  CELL_W = 40,
  CELL_H = 64;

/**
 * Brightness steps by variants table of glyph indices. A step's ink is the
 * full set's glyph at that share of the coverage order; each variant is a
 * neighbour of it, so a cell's letter varies without its density changing.
 * Below `blank` every variant is the emptiest glyph. With `allowed` (a
 * material's letters, which must include the blank), each step takes the
 * allowed glyph nearest that same ink: materials differ in letter shapes,
 * not in how dark they read.
 */
export function buildRamp(
  coverage: number[],
  steps = 64,
  variants = 4,
  blank = 0.08,
  allowed?: number[],
) {
  const byInk = (ids: number[]) =>
    ids
      .map((i) => [coverage[i], i] as const)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .map(([, i]) => i);
  const full = byInk(coverage.map((_, i) => i)),
    pool = allowed ? byInk(allowed) : full;
  // A small set spreads its variants less, so density still follows light.
  const N = full.length,
    n = pool.length,
    spread = Math.max(0.34, n / N),
    out = new Uint8Array(steps * variants);
  for (let s = 0; s < steps; s++) {
    const v = s / (steps - 1),
      ink =
        coverage[
          full[
            Math.min(
              N - 1,
              Math.max(1, Math.round(((v - blank) / (1 - blank)) * (N - 1))),
            )
          ]
        ];
    let p = 1;
    for (let j = 2; j < n; j++)
      if (Math.abs(coverage[pool[j]] - ink) < Math.abs(coverage[pool[p]] - ink))
        p = j;
    for (let k = 0; k < variants; k++)
      out[k * steps + s] =
        v < blank
          ? pool[0]
          : pool[
              Math.min(
                n - 1,
                Math.max(1, p + Math.round((k - (variants >> 1)) * spread)),
              )
            ];
  }
  return out;
}

export interface Atlas {
  texture: T.CanvasTexture;
  ramp: T.DataTexture;
  grid: T.Vector2;
  /** Atlas index of a character (space is the last, empty cell). */
  index: (ch: string) => number;
}

/** Glyph atlas from the project's IBM Plex Mono, plus its density ramp. */
export async function glyphAtlas(fontUrl = "ibm-plex-mono.woff2") {
  let family = "monospace";
  try {
    const face = new FontFace("PlexAtlas", `url(${fontUrl})`);
    await face.load();
    document.fonts.add(face);
    family = "PlexAtlas";
  } catch {
    // shortcut: falls back to the system monospace if the font file is missing
  }
  const c = document.createElement("canvas");
  c.width = COLS * CELL_W;
  c.height = ROWS * CELL_H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = g.strokeStyle = "#fff";
  g.font = `46px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineWidth = 1.6;
  const all = [...CHARS, " "],
    coverage: number[] = [];
  all.forEach((ch, i) => {
    const x = (i % COLS) * CELL_W,
      y = Math.floor(i / COLS) * CELL_H;
    g.fillText(ch, x + CELL_W / 2, y + 46);
    g.strokeText(ch, x + CELL_W / 2, y + 46);
    const px = g.getImageData(x, y, CELL_W, CELL_H).data;
    let sum = 0;
    for (let k = 3; k < px.length; k += 4) sum += px[k];
    coverage.push(sum / 255 / (CELL_W * CELL_H));
  });
  const texture = new T.CanvasTexture(c);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  // One block of variant rows per material kind, in KIND order.
  const rows = new Uint8Array(STEPS * VARIANTS * KINDS);
  (Object.keys(KIND) as Kind[]).forEach((kind) => {
    const set = KIND_GLYPHS[kind],
      allowed = set ? [" ", ...set].map((ch) => all.indexOf(ch)) : undefined;
    rows.set(
      buildRamp(coverage, STEPS, VARIANTS, 0.08, allowed),
      KIND[kind] * STEPS * VARIANTS,
    );
  });
  const ramp = new T.DataTexture(rows, STEPS, VARIANTS * KINDS, T.RedFormat);
  ramp.magFilter = ramp.minFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  return {
    texture,
    ramp,
    grid: new T.Vector2(COLS, ROWS),
    index: (ch: string) => Math.max(0, all.indexOf(ch)),
  } satisfies Atlas;
}

const LETTERS = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tAtlas;
uniform sampler2D tRamp;
uniform vec2 uRes;
uniform mat4 uProjInv;
uniform mat4 uViewInv;
uniform mat4 uView;
uniform mat4 uViewProj;
uniform vec3 uCam;
uniform float uFocal;
uniform float uCell;
uniform float uLod0;
uniform float uAspect;
uniform vec2 uGrid;
uniform float uExposure;
uniform float uSat;
uniform vec3 uRim;
uniform float uFog;
uniform vec3 uHaze;
// Last frame's letters: per pixel its level and cell, and that frame's
// view-projection to find where this surface point was on screen.
uniform sampler2D tState;
uniform mat4 uPrevViewProj;
uniform float uHasState;
layout(location = 0) out highp vec4 outColor;
layout(location = 1) out highp vec4 outState;
uniform float uSeed;
uniform float uProbe;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aces(float x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 viewAt(vec2 uv){
  float d = min(texture(tDepth, uv).r, 0.99995);
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return v.xyz / v.w;
}

${atmosphere}
struct Cell { vec2 g; vec3 c; };
// A world point in metres on the plane its surface mostly faces (axis 0:
// x, 1: y, 2: z), written so letters read upright and unmirrored.
vec2 planeOf(vec3 P, vec3 N, float axis){
  return axis < 0.5 ? vec2(-P.z * sign(N.x), P.y)
       : axis < 1.5 ? vec2(P.x, -P.z)
       : vec2(P.x * sign(N.z), P.y);
}
// The letter cell that plane point falls in, and the cell's centre back on
// the surface (on this pixel's tangent plane).
Cell cellAt(vec3 P, vec3 N, float axis, vec2 w, vec2 size){
  vec2 g = w / size, cc = (floor(g) + 0.5) * size;
  vec3 C;
  if (axis < 0.5) { C.z = -cc.x * sign(N.x); C.y = cc.y; C.x = P.x - (N.y * (C.y - P.y) + N.z * (C.z - P.z)) / N.x; }
  else if (axis < 1.5) { C.x = cc.x; C.z = -cc.y; C.y = P.y - (N.x * (C.x - P.x) + N.z * (C.z - P.z)) / N.y; }
  else { C.x = cc.x * sign(N.z); C.y = cc.y; C.z = P.z - (N.x * (C.x - P.x) + N.y * (C.y - P.y)) / N.z; }
  Cell k; k.g = g; k.c = C; return k;
}

// Lit colour at a cell centre: the scene image averaged over about a whole
// cell (the mip level of its size) where the centre lands on screen, so the
// value holds still as the camera moves; or the pixel's own colour, also
// averaged, when the centre is hidden or off screen.
vec3 litAt(vec3 C, float cellH, vec3 own){
  vec4 clip = uViewProj * vec4(C, 1.0);
  if (clip.w <= 0.0) return own;
  vec2 s = clip.xy / clip.w * 0.5 + 0.5;
  float cz = (uView * vec4(C, 1.0)).z;
  if (any(lessThan(s, vec2(0.002))) || any(greaterThan(s, vec2(0.998)))) return own;
  if (abs(viewAt(s).z - cz) > 0.05 * abs(cz) + 0.03) return own;
  float px = cellH * uFocal / max(-cz, 0.05);
  return textureLod(tColor, s, log2(max(px*.46, 1.0))).rgb;
}

// One letter: colour from the cell's light, coverage from the atlas.
vec4 ink(Cell k, vec3 own, float cellH, vec2 gdx, vec2 gdy, float axis, float fig, float kind, float haze, float prev, out float glyph, out float level){
  vec3 col = litAt(k.c, cellH, own);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float v = smoothstep(0.12, 0.86, pow(aces(lum * uExposure), 0.4545));
  // Crosses in deep shadow, then narrow lowercase letters and solid
  // capitals where the light catches a fold of the robe.
  float shadow = axis == 1. ? .21 : .40;
  v = mix(v, mix(shadow, 1., smoothstep(.30, .80, v)), fig);
  vec2 id = floor(k.g);
  // Fog turns far surfaces into a scatter of faint letters: the far layer
  // reads as fogged text (A-8) instead of sinking into black, and as
  // speckle rather than rows of print.
  // On distant silhouettes, vary groups of vertical cells as linked
  // columns. The column phase depends on the surface, never on time.
  float column = hash(vec2(id.x, axis + 3.0));
  float run = hash(vec2(id.x, floor((id.y + 8.0 * column) / 6.0)));
  float mistInk = 0.12 + 0.28 * smoothstep(.24,.92,run) * (.32 + .68*column);
  v = mix(v, mistInk, haze);
  // Repeat the thread for a few stitches. Lighting still selects the
  // density of each individual letter, including across a crease.
  vec2 weave = fig > 0.5 ? floor(id / vec2(6., 2.)) : id;
  float variant = floor(hash(weave + axis * 37.0 + uSeed) * ${VARIANTS}.0);
  if(kind==2.)v=clamp(v+.24*(variant/7.-.5),.12,1.);
  float row = kind * ${VARIANTS}.0 + variant;
  // Hysteresis: a cell keeps last frame's level until its light moves most
  // of a step away, so tiny changes in what the screen shows do not flip
  // its letter (A-1).
  float stepF = v * ${STEPS - 1}.0;
  level = floor(stepF + 0.5);
  if (prev >= 0.0 && abs(stepF - prev) < 0.85) level = prev;
  float gi = floor(texture(tRamp, vec2((level + 0.5) / ${STEPS}.0, (row + 0.5) / ${VARIANTS * KINDS}.0)).r * 255.0 + 0.5);
  vec2 cell = vec2(mod(gi, uGrid.x), floor(gi / uGrid.x)), f = fract(k.g);
  // Remove most of the atlas padding on the figure only. Apply the same
  // scale to the gradients so small letters keep their strokes in motion.
  vec2 pad = vec2(.81,.79);
  f = (f - 0.5) * pad + vec2(.5, .5 + .035 * fig);
  vec2 auv = vec2((cell.x + f.x) / uGrid.x, (uGrid.y - 1.0 - cell.y + f.y) / uGrid.y);
  float cov = textureGrad(tAtlas, auv, gdx * pad * .76 / uGrid, gdy * pad * .76 / uGrid).a;
  float m = max(max(col.r, col.g), max(col.b, 1e-4));
  vec3 tint=mix(vec3(.63,.8,1.),col/m,uSat);
  tint=mix(tint,uHaze,haze*.68);
  float light=.035+.40*sqrt(m)+.21*v;
  light*=kind==2.?.95:kind==3.?.54:kind==4.?.64:kind==5.?.67:1.;
  cov=smoothstep(.045,.74,cov);
  glyph = gi;
  return vec4(tint * light, cov);
}

void main(){
  vec2 px = 1.0 / uRes;
  vec4 here = texture(tColor, vUv);
  vec3 own = here.rgb;
  // Material kind from alpha (kind / 5); figures are 0.
  float kind = clamp(floor(here.a * ${KINDS - 1}.0 + 0.5), 0.0, ${KINDS - 1}.0);
  float fig = clamp(1.0 - here.a * ${KINDS - 1}.0, 0.0, 1.0);
  float sky = step(0.99999, texture(tDepth, vUv).r);
  vec3 c = viewAt(vUv);
  vec3 l = viewAt(vUv - vec2(px.x, 0.0)), r = viewAt(vUv + vec2(px.x, 0.0));
  vec3 b = viewAt(vUv - vec2(0.0, px.y)), t = viewAt(vUv + vec2(0.0, px.y));
  vec3 dx = abs(r.z - c.z) < abs(c.z - l.z) ? r - c : c - l;
  vec3 dy = abs(t.z - c.z) < abs(c.z - b.z) ? t - c : c - b;
  vec3 nv = normalize(cross(dx, dy) + vec3(1e-6));
  nv *= dot(nv, c) > 0.0 ? -1.0 : 1.0;
  vec3 N = normalize(mat3(uViewInv) * nv + vec3(1e-6));
  vec3 P = (uViewInv * vec4(c, 1.0)).xyz;
  vec3 an = abs(N);
  float axis = an.y >= max(an.x, an.z) ? 1.0 : an.x >= an.z ? 0.0 : 2.0;
  float dist = length(P - uCam);
  float L = clamp(log2(max(-c.z,.01)/uLod0),-4.,7.);
  if (sky>.5) {
    outState=vec4(1.);
    outColor=uProbe>.5?vec4(-1.):vec4(veil(own*.54,P),1.);
    return;
  }
  float ao=occlusion(c,nv);
  float farZ=min(min(l.z,r.z),min(b.z,t.z));
  float edge=smoothstep(.014,.15,(c.z-farZ)/max(.5,-c.z));
  // These meshes are already lettered by their bind-space shader.
  if(fig>.98){
    outState=vec4(1.);
    outColor=uProbe>.5?vec4(-1.):vec4(veil(own*ao+uRim*edge*.52,P),1.);
    return;
  }
  // Fog in front of this surface: none over the play area, most on the
  // ridges, eased in with the scene's exp2 fog.
  float haze = smoothstep(13., 28., dist) * (1.0 - exp(-pow(1.65*uFog*dist, 2.0)));
  // A finer weave on the figure. Spacing rows further apart on horizontal
  // stone and ground offsets foreshortening at the chase camera's low angle.
  bool path = axis == 1. && (kind == 3. || kind == 4.);
  float h0 = uCell * exp2(floor(L)) * (kind == 0. ? .61 : 1.), h1 = h0 * 2.0;
  vec2 size = vec2(h0 * uAspect, h0) * (path ? vec2(.94, 1.92) : vec2(1.));
  vec2 wp = planeOf(P, N, axis);
  if(path)wp+=.013*vec2(sin(3.*wp.y+wp.x),cos(5.*wp.x+wp.y));
  Cell k0 = cellAt(P, N, axis, wp, size);
  Cell k1 = cellAt(P, N, axis, wp, size * 2.);
  // Project the two nearest depth neighbours onto this pixel's plane.
  // Differencing across two planes would blur the ink on narrow folds.
  vec2 gdx = clamp(planeOf(mat3(uViewInv) * dx, N, axis) / size, -1.0, 1.0);
  vec2 gdy = clamp(planeOf(mat3(uViewInv) * dy, N, axis) / size, -1.0, 1.0);
  float w = smoothstep(.40, .93, fract(L));
  vec3 soft = textureLod(tColor, vUv, log2(max(.44*h0 * uFocal / max(-c.z, 0.05), 1.0))).rgb;
  // The cell that shows most here, and what it showed last frame (only if
  // the pixel there belonged to the same cell: same grid index, plane and
  // size; a cell index is kept modulo 256, enough for a frame's motion).
  bool up = w > 0.5;
  vec2 domId = floor(up ? k1.g : k0.g);
  // Reserve separate keys for horizontal paving and vertical scenery.
  float gridKey = path ? 48. : 0.;
  float domKey = gridKey + axis + 3.0 * (floor(L) + (up ? 5.0 : 4.0));
  vec3 key = vec3(mod(domId, 256.0), domKey) / 255.0;
  // Look it up at the cell's centre, so every pixel of the cell reads the
  // same memory, well inside the cell.
  float prev = -1.0;
  vec4 pc = uPrevViewProj * vec4(up ? k1.c : k0.c, 1.0);
  vec2 puv = pc.xy / max(pc.w, 1e-4) * 0.5 + 0.5;
  if (uHasState > 0.5 && pc.w > 0.0 && all(greaterThan(puv, vec2(0.0))) && all(lessThan(puv, vec2(1.0)))) {
    vec4 st = texture(tState, puv);
    if (all(lessThan(abs(st.gba - key), vec3(0.5 / 255.0)))) prev = floor(st.r * 255.0 + 0.5);
  }
  float g0 = 0.0, g1 = -1.0, l0 = 0.0, l1 = 0.0;
  vec4 i0 = ink(k0, soft, h0, gdx, gdy, axis, fig, kind, haze, up ? -1.0 : prev, g0, l0);
  vec4 i1 = vec4(0.0);
  if (w > 0.0) i1 = ink(k1, soft, h1, gdx * 0.5, gdy * 0.5, axis, fig, kind, haze, up ? prev : -1.0, g1, l1);
  outState = sky > 0.5 ? vec4(1.0) : vec4((up ? l1 : l0) / 255.0, key);
  if (uProbe > 0.5) {
    // Evidence only (A-1): the cell this pixel shows and its glyph.
    outColor = sky > 0.5 ? vec4(-1.0) : vec4(domId, domKey, up ? g1 : g0);
    return;
  }
  vec3 strokes=mix(i0.rgb*i0.a,i1.rgb*i1.a,w);
  // Keep the original material response under the strokes. The smooth
  // component carries contact shading and the wet flagstones' reflections.
  vec3 o=own*(.39+.19*smoothstep(.15,1.,max(own.r,own.b)))+strokes;
  o*=ao*(1.-.44*haze);
  o+=edge*mix(vec3(.014,.024,.037),own*.25,.43)*(1.-haze);
  outColor=vec4(veil(o,P),1.);
}`;

/** The lettering pass material: reads the scene colour and depth. */
export function lettersMaterial(atlas: Atlas) {
  return new T.ShaderMaterial({
    // GLSL 3 for the second output (each cell's level, for the next frame).
    glslVersion: T.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      tAtlas: { value: atlas.texture },
      tRamp: { value: atlas.ramp },
      uRes: { value: new T.Vector2(1, 1) },
      uProjInv: { value: new T.Matrix4() },
      uViewInv: { value: new T.Matrix4() },
      uView: { value: new T.Matrix4() },
      uViewProj: { value: new T.Matrix4() },
      uCam: { value: new T.Vector3() },
      uFocal: { value: 1 },
      // Base spacing in metres, adjusted to the current viewport by fitLetters.
      uCell: { value: 0.055 },
      uLod0: { value: 4.9 },
      uAspect: { value: CELL_W / CELL_H },
      uGrid: { value: atlas.grid },
      uExposure: { value: 1.45 },
      uSat: { value: 0.83 },
      uMistTime: { value: 0 },
      uLamp: { value: new T.Vector3() },
      uLake: { value: false },
      uFast: { value: false },
      uRim: { value: new T.Color(0.42, 0.47, 0.56) },
      // Scene fog density (set by the showcase) and the far letters' tint.
      uFog: { value: 0.04 },
      uHaze: { value: new T.Color(0.37, 0.56, 0.91) },
      // Picks another glyph per cell; only the A-1 control capture uses it.
      uSeed: { value: 0 },
      uProbe: { value: 0 },
      tState: { value: null },
      uPrevViewProj: { value: new T.Matrix4() },
      uHasState: { value: 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: LETTERS,
  });
}

/**
 * Draws the scene into the composer: as it is (Mode 3D), or lettered with
 * the OVERLAY layer drawn on top (Mode ASCII). The shadow map updates once a
 * frame, in the first draw (layer 0 casters; the overlay casts none in
 * ASCII, which is why leaf cards keep a shadow-only twin on layer 0).
 */
export class ViewPass extends Pass {
  ascii = false;
  /** Evidence only: also write each pixel's cell and glyph (A-1 probe). */
  probe = false;
  private probeTarget?: T.WebGLRenderTarget;
  // Two lettered frames, used in turn: the one drawn now reads the other's
  // per-cell levels. Attachment 0 is the letters, 1 the cell state.
  private frames: T.WebGLRenderTarget[] = [];
  private turn = 0;
  private hasState = false;
  private prevViewProj = new T.Matrix4();
  private quad: FullScreenQuad;
  private backdrop: T.Mesh;
  constructor(
    private scene: T.Scene,
    private camera: T.PerspectiveCamera,
    readonly letters: T.ShaderMaterial,
  ) {
    super();
    this.needsSwap = false;
    this.quad = new FullScreenQuad(letters);
    // The lettered image goes in under the overlay within the overlay's own
    // draw, so the multisampled depth of the scene is still there to test.
    this.backdrop = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { tDiffuse: { value: null } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv); }`,
      }),
    );
    this.backdrop.frustumCulled = false;
    this.backdrop.renderOrder = -1e9;
    this.backdrop.layers.set(OVERLAY);
  }
  render(
    renderer: T.WebGLRenderer,
    _writeBuffer: T.WebGLRenderTarget,
    readBuffer: T.WebGLRenderTarget,
  ) {
    const cam = this.camera,
      auto = renderer.autoClear;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(readBuffer);
    if (!this.ascii) {
      this.hasState = false;
      cam.layers.enableAll();
      renderer.render(this.scene, cam);
      return;
    }
    cam.layers.set(0);
    renderer.render(this.scene, cam);
    const u = this.letters.uniforms;
    u.tColor.value = readBuffer.texture;
    u.tDepth.value = readBuffer.depthTexture;
    u.uRes.value.set(readBuffer.width, readBuffer.height);
    u.uProjInv.value.copy(cam.projectionMatrixInverse);
    u.uViewInv.value.copy(cam.matrixWorld);
    u.uView.value.copy(cam.matrixWorldInverse);
    u.uViewProj.value.multiplyMatrices(
      cam.projectionMatrix,
      cam.matrixWorldInverse,
    );
    u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    u.uFocal.value = cam.projectionMatrix.elements[5] * 0.5 * readBuffer.height;
    if (this.probe) {
      const { width: w, height: h } = readBuffer;
      // Probe with the same memory as the frame it stands for.
      u.tState.value = this.frames[1 - this.turn]?.textures[1] ?? null;
      u.uHasState.value = this.hasState && this.frames.length ? 1 : 0;
      u.uPrevViewProj.value.copy(this.prevViewProj);
      if (this.probeTarget?.width !== w || this.probeTarget?.height !== h) {
        this.probeTarget?.dispose();
        this.probeTarget = new T.WebGLRenderTarget(w, h, {
          type: T.FloatType,
          depthBuffer: false,
        });
      }
      u.uProbe.value = 1;
      renderer.setRenderTarget(this.probeTarget);
      this.quad.render(renderer);
      u.uProbe.value = 0;
    }
    const { width: w, height: h } = readBuffer;
    if (this.frames[0]?.width !== w || this.frames[0]?.height !== h) {
      for (const f of this.frames) f.dispose();
      this.frames = [0, 1].map(() => {
        const f = new T.WebGLRenderTarget(w, h, {
          count: 2,
          type: T.HalfFloatType,
          depthBuffer: false,
        });
        const st = f.textures[1];
        st.type = T.UnsignedByteType;
        st.minFilter = st.magFilter = T.NearestFilter;
        return f;
      });
      this.hasState = false;
    }
    const now = this.frames[this.turn],
      before = this.frames[1 - this.turn];
    u.tState.value = before.textures[1];
    u.uHasState.value = this.hasState ? 1 : 0;
    u.uPrevViewProj.value.copy(this.prevViewProj);
    renderer.setRenderTarget(now);
    this.quad.render(renderer);
    this.prevViewProj.copy(u.uViewProj.value);
    this.hasState = true;
    this.turn = 1 - this.turn;
    (this.backdrop.material as T.ShaderMaterial).uniforms.tDiffuse.value =
      now.textures[0];
    this.scene.add(this.backdrop);
    cam.layers.set(OVERLAY);
    renderer.autoClear = false;
    renderer.setRenderTarget(readBuffer);
    renderer.render(this.scene, cam);
    renderer.autoClear = auto;
    this.scene.remove(this.backdrop);
    cam.layers.enableAll();
  }
  /** Probe: x, y, grid offset + axis + 3 x level, glyph per pixel (-1 for sky). */
  readProbe(renderer: T.WebGLRenderer) {
    const t = this.probeTarget!,
      px = new Float32Array(t.width * t.height * 4);
    renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, px);
    return px;
  }
  dispose() {
    this.quad.dispose();
    this.probeTarget?.dispose();
    for (const f of this.frames) f.dispose();
  }
}

export const WIND = /* glsl */ `
uniform float uTime;
vec4 windy(vec4 wp, float lift, float seed){
  float s = lift * lift;
  wp.x += s * (0.05 + 0.04 * seed) * sin(uTime * 1.7 + wp.z * 0.6 + seed * 6.28);
  wp.z += s * 0.03 * cos(uTime * 1.3 + wp.x * 0.5 + seed * 6.28);
  return wp;
}`;

/**
 * Grass in Mode ASCII (A-4): each blade a run of long strokes along its own
 * length, swaying in the wind; night blue. The kit's grass UV v runs from
 * the tip (0) to the root (1).
 */
export function grassStrokes(uTime: { value: number }, atlas: Atlas) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    // Soft edges through the multisampled target instead of a hard cut-off,
    // so thin strokes do not shimmer as the camera moves.
    alphaToCoverage: true,
    uniforms: {
      tAtlas: { value: atlas.texture },
      uGrid: { value: atlas.grid },
      uTime,
      uColour: { value: new T.Color(0.19, 0.34, 0.5) },
    },
    vertexShader: `${WIND}
varying vec2 vBlade;varying vec3 vBank;varying float vT; varying float vSeed; varying float vDist;
void main(){
  vBlade=uv;vT = 1.0 - uv.y;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vSeed = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453);
  vBank=wp.xyz;wp = windy(wp, vT, vSeed);
  vec4 mv = viewMatrix * wp;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform sampler2D tAtlas;uniform vec2 uGrid;
 ${sampleInk}
uniform vec3 uColour; varying vec2 vBlade;varying vec3 vBank;varying float vT; varying float vSeed; varying float vDist;
void main(){
  float dash = 1.0 - smoothstep(0.64, 0.76, fract(vT * (4.0 + vSeed * 2.0) + vSeed));
  vec2 g=vec2(vBlade.x, vT*6.+vSeed);
  float mark=inkMark(tAtlas,uGrid,vSeed<.5?91.:14.,g,dFdx(g),dFdy(g));
  dash=max(mark,dash*.68);
  if(dash<.02)discard;
  float b = (0.3 + 0.7 * vT) * (1.0 - 0.75 * smoothstep(8.0, 26.0, vDist));
  vec2 q=vBank.xz;
  float warm=exp(-length(vec2(abs(q.x)-3.4,q.y+3.4)))+exp(-1.48*length(q-vec2(-1.94,-2.31)));
  float cool=exp(-1.4*length(q-vec2(1.44,1.12)));
  vec3 tone=uColour*vec3(.76,1.1,.92)*(.16+.24*vSeed)+vec3(.13,.34,.49)*cool+vec3(.21,.112,.036)*warm;
  gl_FragColor=vec4(tone*b*(.50+1.38*mark),dash);
}`,
  });
}

/**
 * Maple and bush leaf cards in Mode ASCII (A-4): the leaf mask filled with
 * letters, red as an accent; the cards sway. Letters sit on world-space
 * cells of the card's plane (as on the ground), not on the card's UV, so
 * they keep one size across cards and hold still as the camera moves.
 */
export function leafLetters(
  leaves: T.Texture,
  atlas: Atlas,
  uTime: { value: number },
) {
  const glyphs = [..."*%&#@x+=$"].map((ch) => atlas.index(ch));
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    alphaToCoverage: true,
    uniforms: {
      uTime,
      tLeaf: { value: leaves },
      tAtlas: { value: atlas.texture },
      uGrid: { value: atlas.grid },
      uGlyphs: { value: glyphs },
      uCell: { value: 0.14 },
      uAspect: { value: CELL_W / CELL_H },
    },
    vertexShader: `${WIND}
varying vec2 vUv; varying vec3 vTint; varying float vDist; varying vec3 vW; varying vec3 vN;
void main(){
  vUv = uv;
#ifdef USE_INSTANCING_COLOR
  vTint = instanceColor;
#else
  vTint = vec3(1.0);
#endif
  mat4 m = modelMatrix * instanceMatrix;
  vec4 wp = m * vec4(position, 1.0);
  // Cells from the resting card, so letters ride along as it sways.
  vW = wp.xyz;
  vN = mat3(m) * normal;
  wp = windy(wp, 0.7, fract(wp.y * 3.1));
  vec4 mv = viewMatrix * wp;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform sampler2D tLeaf; uniform sampler2D tAtlas; uniform vec2 uGrid; uniform float uGlyphs[9];
uniform float uCell; uniform float uAspect;
varying vec2 vUv; varying vec3 vTint; varying float vDist; varying vec3 vW; varying vec3 vN;
void main(){
  vec3 an = abs(vN);
  float axis = an.y >= max(an.x, an.z) ? 1.0 : an.x >= an.z ? 0.0 : 2.0;
  vec2 w = axis < 0.5 ? vW.zy : axis < 1.5 ? vW.xz : vW.xy;
  float tier=clamp(log2(max(vDist,.1)/4.5),-2.,5.);
  vec2 pitch=vec2(uCell*uAspect,uCell)*exp2(floor(tier));
  vec2 g=w/pitch;
  vec2 gdx = dFdx(w)/pitch, gdy = dFdy(w)/pitch;
  vec4 leaf = texture(tLeaf, vUv);
  vec2 id = floor(g) + axis * 37.0, f = fract(g);
  float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  float gi = uGlyphs[int(h * 8.99)];
  vec2 cell = vec2(mod(gi, uGrid.x), floor(gi / uGrid.x));
  vec2 auv = vec2((cell.x + f.x) / uGrid.x, (uGrid.y - 1.0 - cell.y + f.y) / uGrid.y);
  float cov = textureGrad(tAtlas, auv, gdx / uGrid, gdy / uGrid).a;
  vec2 bigId=floor(g*.5)+axis*37.;
  float h2=fract(sin(dot(bigId,vec2(12.9898,78.233)))*43758.5453);
  float g2=uGlyphs[int(h2*8.99)];
  vec2 tile=vec2(mod(g2,uGrid.x),uGrid.y-1.-floor(g2/uGrid.x));
  float coarse=textureGrad(tAtlas,(tile+fract(g*.5))/uGrid,gdx*.5/uGrid,gdy*.5/uGrid).a;
  float fade=smoothstep(.43,.94,fract(tier));
  cov=mix(cov,coarse,fade);h=mix(h,h2,fade);
  float a = (.07+.93*smoothstep(.065,.48,cov)) * smoothstep(.3,.5,leaf.a);
  if (a < 0.02) discard;
  vec3 red = leaf.rgb * vTint;
  float lum = dot(red, vec3(0.2126, 0.7152, 0.0722));
  vec3 col = mix(vec3(lum) * 1.8, red * 1.3, h > 0.55 ? 1.0 : 0.45);
  gl_FragColor = vec4(col * 0.26 * (1.0 - 0.7 * smoothstep(12.0, 30.0, vDist)), a);
}`,
  });
}
