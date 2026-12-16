import * as T from "three";
import {
  Pass,
  FullScreenQuad,
} from "three/examples/jsm/postprocessing/Pass.js";

/**
 * Mode ASCII (PRD v3, A-1 to A-6): the same 3D scene drawn as letters that
 * stick to surfaces in world space, in the manner of ztryfu. Not three's
 * AsciiEffect, which lays DOM text on a flat screen grid.
 *
 * The scene draws in two layers. Layer 0 is lettered: a full-screen pass
 * rebuilds each pixel's world position from depth, finds the letter cell it
 * falls in on the surface (triplanar, fixed size in metres), takes the lit
 * colour at that cell's centre and picks a glyph by its brightness. Layer 1
 * (OVERLAY) is never lettered: glowing things, grass and leaf strokes, and
 * ground marks draw over the letters afterwards, depth-tested against the
 * lettered scene.
 */
export const OVERLAY = 1;

/**
 * Marks a figure's opaque pixels with alpha 0 in the scene image, so the
 * lettering pass can find its silhouette (A-5) and lift its letters. The
 * alpha never leaves the HDR target: later passes and the canvas ignore it.
 */
export function markFigure(root: T.Object3D) {
  const done = new Set<T.Material>();
  root.traverse((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh) return;
    for (const m of [mesh.material].flat()) {
      if (done.has(m) || m.transparent) continue;
      done.add(m);
      const hook = m.onBeforeCompile.bind(m),
        key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r) => {
        hook(sh, r);
        sh.fragmentShader = sh.fragmentShader.replace(
          /}\s*$/,
          "\tgl_FragColor.a = 0.0;\n}",
        );
      };
      m.customProgramCacheKey = () => `${key}|figure`;
    }
  });
}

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
 * Brightness steps by variants table of glyph indices. Glyphs sort by ink
 * coverage; a step takes the glyph at its share of that order, and each
 * variant a neighbour of it, so a cell's letter varies without its density
 * changing. Below `blank` every variant is the emptiest glyph.
 */
export function buildRamp(
  coverage: number[],
  steps = 64,
  variants = 4,
  blank = 0.08,
) {
  const order = coverage
    .map((c, i) => [c, i] as const)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([, i]) => i);
  const n = order.length,
    out = new Uint8Array(steps * variants);
  for (let s = 0; s < steps; s++) {
    const v = s / (steps - 1),
      p = Math.round(((v - blank) / (1 - blank)) * (n - 1));
    for (let k = 0; k < variants; k++)
      out[k * steps + s] =
        v < blank
          ? order[0]
          : order[Math.min(n - 1, Math.max(1, p + k - (variants >> 1)))];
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
  const ramp = new T.DataTexture(
    buildRamp(coverage, STEPS, VARIANTS),
    STEPS,
    VARIANTS,
    T.RedFormat,
  );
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
  return textureLod(tColor, s, log2(max(px, 1.0))).rgb;
}

// One letter: colour from the cell's light, coverage from the atlas.
vec4 ink(Cell k, vec3 own, float cellH, vec2 gdx, vec2 gdy, float axis, float fig, out float glyph){
  vec3 col = litAt(k.c, cellH, own);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float v = smoothstep(0.12, 0.86, pow(aces(lum * uExposure), 0.4545));
  // Figures never sink into the floor: lifted to mid grey, shading kept.
  v = mix(v, 0.3 + 0.7 * v, fig);
  vec2 id = floor(k.g);
  float variant = floor(hash(id + axis * 37.0 + uSeed) * ${VARIANTS}.0);
  float gi = floor(texture(tRamp, vec2((v * ${STEPS - 1}.0 + 0.5) / ${STEPS}.0, (variant + 0.5) / ${VARIANTS}.0)).r * 255.0 + 0.5);
  vec2 cell = vec2(mod(gi, uGrid.x), floor(gi / uGrid.x)), f = fract(k.g);
  vec2 auv = vec2((cell.x + f.x) / uGrid.x, (uGrid.y - 1.0 - cell.y + f.y) / uGrid.y);
  float cov = textureGrad(tAtlas, auv, gdx / uGrid, gdy / uGrid).a;
  float m = max(max(col.r, col.g), max(col.b, 1e-4));
  vec3 tint = mix(vec3(1.0), col / m, uSat);
  glyph = gi;
  return vec4(tint * mix(0.14, 0.6, v), cov);
}

void main(){
  vec2 px = 1.0 / uRes;
  vec4 here = texture(tColor, vUv);
  vec3 own = here.rgb;
  float fig = 1.0 - here.a;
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
  float L = max(-1.0, log2(length(P - uCam) / uLod0));
  float h0 = uCell * exp2(floor(L)), h1 = h0 * 2.0;
  vec2 wp = planeOf(P, N, axis);
  Cell k0 = cellAt(P, N, axis, wp, vec2(h0 * uAspect, h0));
  Cell k1 = cellAt(P, N, axis, wp, vec2(h1 * uAspect, h1));
  // Glyph mip from the plane's own rate of change, which stays smooth where
  // the cell size steps up an octave; capped at one cell a pixel so a
  // triplanar seam does not smear its letters.
  vec2 gdx = clamp(dFdx(wp) / vec2(h0 * uAspect, h0), -1.0, 1.0);
  vec2 gdy = clamp(dFdy(wp) / vec2(h0 * uAspect, h0), -1.0, 1.0);
  float w = smoothstep(0.7, 1.0, fract(L));
  vec3 soft = textureLod(tColor, vUv, log2(max(h0 * uFocal / max(-c.z, 0.05), 1.0))).rgb;
  float g0 = 0.0, g1 = -1.0;
  vec4 i0 = ink(k0, soft, h0, gdx, gdy, axis, fig, g0);
  vec4 i1 = vec4(0.0);
  if (w > 0.0) i1 = ink(k1, soft, h1, gdx * 0.5, gdy * 0.5, axis, fig, g1);
  if (uProbe > 0.5) {
    // Evidence only (A-1): the cell this pixel shows and its glyph.
    bool up = w > 0.5;
    gl_FragColor = sky > 0.5 ? vec4(-1.0) : vec4(floor(up ? k1.g : k0.g), axis + 3.0 * (floor(L) + (up ? 2.0 : 1.0)), up ? g1 : g0);
    return;
  }
  // Far letters fade toward the near-black ground of the page.
  float dist = length(P - uCam), keep = 1.0 - 0.72 * smoothstep(12.0, 38.0, dist);
  vec3 o = own * 0.045 + mix(i0.rgb * i0.a, i1.rgb * i1.a, w) * keep;
  // A figure's silhouette: its edge pixels, beside something much farther,
  // get a rim line. Scenery keeps no outline; its letters draw its shape.
  float e = 0.0;
  if (fig > 0.01) for (int i = 0; i < 4; i++) {
    vec2 off = (i == 0 ? vec2(2.0, 0.0) : i == 1 ? vec2(-2.0, 0.0) : i == 2 ? vec2(0.0, 2.0) : vec2(0.0, -2.0)) * px;
    e = max(e, smoothstep(0.08, 0.2, (c.z - viewAt(vUv + off).z) / max(-c.z, 0.5)));
  }
  o = mix(o, uRim, e * 0.85 * fig);
  gl_FragColor = vec4(mix(o, own * 0.3, sky), 1.0);
}`;

/** The lettering pass material: reads the scene colour and depth. */
export function lettersMaterial(atlas: Atlas) {
  return new T.ShaderMaterial({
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
      // 15 cm letters 4.5..9 m away; halved closer, doubled per octave past.
      uCell: { value: 0.15 },
      uLod0: { value: 9 },
      uAspect: { value: CELL_W / CELL_H },
      uGrid: { value: atlas.grid },
      uExposure: { value: 1.45 },
      uSat: { value: 0.32 },
      uRim: { value: new T.Color(0.42, 0.47, 0.56) },
      // Picks another glyph per cell; only the A-1 control capture uses it.
      uSeed: { value: 0 },
      uProbe: { value: 0 },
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
    writeBuffer: T.WebGLRenderTarget,
    readBuffer: T.WebGLRenderTarget,
  ) {
    const cam = this.camera,
      auto = renderer.autoClear;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(readBuffer);
    if (!this.ascii) {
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
    renderer.setRenderTarget(writeBuffer);
    this.quad.render(renderer);
    (this.backdrop.material as T.ShaderMaterial).uniforms.tDiffuse.value =
      writeBuffer.texture;
    this.scene.add(this.backdrop);
    cam.layers.set(OVERLAY);
    renderer.autoClear = false;
    renderer.setRenderTarget(readBuffer);
    renderer.render(this.scene, cam);
    renderer.autoClear = auto;
    this.scene.remove(this.backdrop);
    cam.layers.enableAll();
  }
  /** The last probe: x, y, axis + 3 x level, glyph per pixel (-1: sky). */
  readProbe(renderer: T.WebGLRenderer) {
    const t = this.probeTarget!,
      px = new Float32Array(t.width * t.height * 4);
    renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, px);
    return px;
  }
  dispose() {
    this.quad.dispose();
    this.probeTarget?.dispose();
  }
}

const WIND = /* glsl */ `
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
export function grassStrokes(uTime: { value: number }) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    // Soft edges through the multisampled target instead of a hard cut-off,
    // so thin strokes do not shimmer as the camera moves.
    alphaToCoverage: true,
    uniforms: { uTime, uColour: { value: new T.Color(0.3, 0.44, 0.95) } },
    vertexShader: `${WIND}
varying float vT; varying float vSeed; varying float vDist;
void main(){
  vT = 1.0 - uv.y;
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vSeed = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453);
  wp = windy(wp, vT, vSeed);
  vec4 mv = viewMatrix * wp;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `uniform vec3 uColour; varying float vT; varying float vSeed; varying float vDist;
void main(){
  float dash = 1.0 - smoothstep(0.64, 0.76, fract(vT * (4.0 + vSeed * 2.0) + vSeed));
  if (dash < 0.02) discard;
  float b = (0.3 + 0.7 * vT) * (1.0 - 0.75 * smoothstep(8.0, 26.0, vDist));
  gl_FragColor = vec4(uColour * b * 0.55, dash);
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
  vec2 g = w / vec2(uCell * uAspect, uCell);
  vec2 gdx = dFdx(g), gdy = dFdy(g);
  vec4 leaf = texture(tLeaf, vUv);
  vec2 id = floor(g) + axis * 37.0, f = fract(g);
  float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  float gi = uGlyphs[int(h * 8.99)];
  vec2 cell = vec2(mod(gi, uGrid.x), floor(gi / uGrid.x));
  vec2 auv = vec2((cell.x + f.x) / uGrid.x, (uGrid.y - 1.0 - cell.y + f.y) / uGrid.y);
  float cov = textureGrad(tAtlas, auv, gdx / uGrid, gdy / uGrid).a;
  float a = smoothstep(0.2, 0.5, cov) * smoothstep(0.3, 0.5, leaf.a);
  if (a < 0.02) discard;
  vec3 red = leaf.rgb * vTint;
  float lum = dot(red, vec3(0.2126, 0.7152, 0.0722));
  vec3 col = mix(vec3(lum) * 1.8, red * 1.3, h > 0.55 ? 1.0 : 0.45);
  gl_FragColor = vec4(col * (1.0 - 0.7 * smoothstep(12.0, 30.0, vDist)), a);
}`,
  });
}
