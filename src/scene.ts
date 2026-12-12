import { B } from "./balance";
import { Sweep } from "./sweep";
import { Glow } from "./glow";
import { figure, type Look } from "./actors";
import { fallen, type Game } from "./game";
import {
  armed,
  pose,
  place,
  orient,
  scaleOf,
  stepWeight,
  toward,
  vec,
  ELBOW_R,
  HAND_R,
  type Motion,
  type P3,
  type Role,
} from "./skeleton";
/** What a figure remembers between frames so it can move smoothly. */
type Memory = {
  x: number;
  z: number;
  speed: number;
  gait: number;
  face: number;
  /** Smoothed ground velocity and turn rate, for cloth drag and lean. */
  vx: number;
  vz: number;
  spin: number;
  /** Smoothed head turn and tilt. */
  yaw?: number;
  pitch?: number;
  /** Recent exertion, 0..1, for heavier breathing after a fight. */
  effort?: number;
  /** Blade direction velocity, so a cut's blade follows through. */
  spinBlade?: P3;
  joints?: P3[];
  /** The streak a fast blade leaves. */
  sweep?: Sweep;
  /** Fading copies left along a dodge, newest last. */
  ghosts?: { joints: P3[]; blade: P3; age: number }[];
  ghostClock?: number;
  /** Joint velocities of the spring that carries the pose. */
  vel?: Float64Array;
  blade?: P3;
};
/**
 * Spring frequency and damping per joint, relative to B.spring. The core is
 * stiff, the extremities loose, so motion travels outward through the body.
 * Ankles are stiffest of all: planted feet must not slide.
 */
const springs: [number, number][] = [
  [1.3, 1], // pelvis
  [1.1, 1], // chest
  [1, 1], // neck
  [0.8, 0.95], // head
  [1, 1], // shoulder L
  [0.85, 0.9], // elbow L
  [0.7, 0.8], // hand L
  [1, 1], // shoulder R
  [0.85, 0.9], // elbow R
  [0.7, 0.8], // hand R
  [1.3, 1], // hip L
  [1.2, 1.05], // knee L
  [1.5, 1.15], // ankle L
  [1.3, 1], // hip R
  [1.2, 1.05], // knee R
  [1.5, 1.15], // ankle R
];
/** Where the nearest foe stands, in the hero's own frame: the blow came from there. */
function struck(
  enemies: { x: number; z: number; hp: number }[],
  at: V,
  dir: V,
) {
  const e = nearest(enemies, at, 4);
  return e ? toward(dir, e.x - at.x, e.z - at.z) : undefined;
}
/** The closest living foe within range, if any. */
function nearest(
  enemies: { x: number; z: number; hp: number }[],
  at: V,
  range: number,
) {
  let best: V | undefined,
    d = range;
  for (const e of enemies)
    if (e.hp > 0) {
      const h = Math.hypot(e.x - at.x, e.z - at.z);
      if (h < d) {
        d = h;
        best = e;
      }
    }
  return best;
}
// Full-stride speed for each figure, in world units per second.
const pace: Record<Role, number> = {
  hero: 5.2,
  echo: 4.6,
  wraith: 2.12,
  guardian: 2.7,
};
import * as T from "three";
import {
  V,
  pos,
  dist,
  clamp,
  ease,
  height,
  objects,
  gates,
  pond,
  pavilion,
  shore,
  path,
  rng,
} from "./world";
const letters =
  " .:;,\x27`-=+*#%&@/\\|~^v!><(){}[]?oxwWHAOMiIrltu$YV_T0123456789";
function atlas() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  let ctx = c.getContext("2d")!;
  ctx.font = "bold 28px Plex, monospace";
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 1; i < letters.length; i++)
    ctx.fillText(letters[i], (i % 16) * 32 + 16, Math.floor(i / 16) * 32 + 16);
  const tex = new T.CanvasTexture(c);
  tex.minFilter = T.LinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}
const vert = `
attribute vec4 loc;
attribute vec3 tint;
attribute vec3 style;
uniform float clock;
uniform vec2 player;
varying vec2 vUV;
varying vec3 col;
varying float opacity;
void main(){
vec3 p=loc.xyz;
float wind=style.y;
float nearP=length(p.xz-player);
float tilt=style.z;
float gust=0.;
if(wind>0.){
 gust=pow(.5+.5*sin(dot(p.xz,vec2(.42,.27))-clock*1.25),3.);
 float d=sin(clock*1.8+p.x*.9+p.z*.6)*.12+sin(clock*3.1+p.x*1.7-p.z)*.04+gust*.34
   +(1.-smoothstep(.1,1.35,nearP))*sign(p.x-player.x)*.85;
 p.x+=d*wind*.5; p.z+=gust*wind*.1; tilt-=d;
}
float cs=cos(tilt),sn=sin(tilt);
vec2 r=mat2(cs,sn,-sn,cs)*position.xy*loc.w;
vec4 mv=modelViewMatrix*vec4(p,1.);
mv.xy+=r;
gl_Position=projectionMatrix*mv;
float id=style.x;
vUV=vec2((mod(id,16.)+uv.x)/16.,1.-(floor(id/16.)+1.-uv.y)/8.);
float d=length(vec2(p.x-player.x,(p.z-player.y)*.78));
col=mix(tint,vec3(.028,.045,.069),smoothstep(6.,18.,d)*.81);
if(wind>0.)col*=(.5+.5*smoothstep(.5,1.4,nearP))*(1.+gust*.4);
opacity=(wind<0. && p.z>player.y && p.z<player.y+6. && abs(p.x-player.x)<1.65 && p.y>1.)?.18:1.;
}`;
// grade.x keeps that much colour, grade.y scales the light: the valley is
// graded down to a moonlit dark while the figures keep their full glow.
const frag = `uniform sampler2D sheet;uniform vec2 grade;
varying vec2 vUV;varying vec3 col;varying float opacity;
void main(){
float a=texture2D(sheet,vUV).a;if(a<.18)discard;
if(opacity<.5 && mod(gl_FragCoord.x+gl_FragCoord.y*2.,5.)>1.)discard;
vec3 c=col*(.54+.46*a);
gl_FragColor=vec4(mix(vec3(dot(c,vec3(.299,.587,.114))),c,grade.x)*grade.y,1.);
}`;
class Batch {
  data: Float32Array;
  mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  buf: T.InstancedInterleavedBuffer;
  count = 0;
  constructor(
    public cap: number,
    mat: T.ShaderMaterial,
  ) {
    let g = new T.InstancedBufferGeometry(),
      q = new T.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute("position", q.attributes.position);
    g.setAttribute("uv", q.attributes.uv);
    this.data = new Float32Array(10 * cap);
    this.buf = new T.InstancedInterleavedBuffer(this.data, 10);
    for (const [name, n, off] of [
      ["loc", 4, 0],
      ["tint", 3, 4],
      ["style", 3, 7],
    ] as const)
      g.setAttribute(name, new T.InterleavedBufferAttribute(this.buf, n, off));
    this.mesh = new T.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  add(
    x: number,
    y: number,
    z: number,
    size: number,
    ch: string,
    color: number,
    k = 1,
    wind = 0,
    rot = 0,
  ) {
    if (this.count >= this.cap) return;
    let a = this.data,
      i = this.count++ * 10;
    a[i++] = x;
    a[i++] = y;
    a[i++] = z;
    a[i++] = size;
    a[i++] = ((color >> 16) / 255) * k;
    a[i++] = (((color >> 8) & 255) / 255) * k;
    a[i++] = ((color & 255) / 255) * k;
    a[i++] = Math.max(1, letters.indexOf(ch));
    a[i++] = wind;
    a[i] = rot;
  }
  end() {
    this.mesh.geometry.instanceCount = this.count;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.count * 10);
    this.buf.needsUpdate = true;
  }
}
function chunk(i: number, j: number, mat: T.ShaderMaterial, low: boolean) {
  const hall =
    Math.floor(pavilion.x / 6) == i && Math.floor(pavilion.z / 6) == j;
  let b = new Batch(hall ? 30000 : 22000, mat),
    r = rng(5883 + i * 65 + j * 1201),
    pick = (s: string) => s[Math.floor(r() * s.length)];
  const step = low ? 0.19 : 0.112,
    N = Math.round(6 / step),
    pitch = 6 / N;
  for (let u = 0; u < N; u++)
    for (let v = 0; v < N; v++) {
      let x = i * 6 + u * pitch,
        z = j * 6 + v * pitch,
        y = height(x, z);
      const water = Math.max(Math.abs(x), Math.abs(z)) > 18;
      // The pond: black still water with faint ripples, ringed by stones.
      const wet = shore(x, z);
      if (wet < 1.14) {
        const level = height(pond.x, pond.z) - 0.16;
        if (wet < 1)
          b.add(
            x,
            level,
            z,
            pitch * 1.4,
            r() < 0.012 ? "'" : wet > 0.86 ? "-" : pick("~~-. "),
            r() < 0.012 ? 0x9ec0cf : 0x0b161d,
            0.45 + 0.3 * r() + 0.25 * (wet > 0.86 ? 1 : 0),
          );
        else
          b.add(
            x,
            y + 0.05,
            z,
            pitch * 1.9,
            pick("oO0@"),
            0x4f5c5e,
            0.55 + 0.4 * r(),
          );
        continue;
      }
      const trail = path(x, z),
        k =
          0.63 +
          0.16 * Math.sin(x * 1.7 + z) +
          0.19 * r() +
          0.12 * Math.cos(x * 3 - z * 2);
      const road =
        trail < 1.26 + 0.3 * Math.cos(x * 2.3 + z * 0.91) + r() * 0.27;
      b.add(
        x,
        y,
        z,
        pitch * 1.48,
        water ? "~" : pick(road ? "...:..o-=," : ".:;.!+"),
        water ? 0x2a6873 : road ? 0x646579 : 0x285254,
        k,
      );
      if (water || road) continue;
      const blade =
        (0.42 + r() * 0.58) *
        (0.72 +
          0.33 * Math.sin(x * 1.14 - z * 1.71) +
          0.13 * Math.cos(x * 2.4 + z));
      const light = blade > 0.49 ? 0x9fae78 : 0x477b70,
        angle = 0.22 + 0.19 * Math.sin(z * 1.7 + x) + r() * 0.37;
      let count = low ? 1 : 3;
      for (let k = 0; k < count; k++) {
        let f = (k + 0.45) / count;
        b.add(
          x + angle * f * blade * 0.59,
          y + f * blade,
          z + f * 0.04,
          blade * (low ? 1.12 : 0.47),
          k === count - 1 ? "|" : pick("|!|"),
          light,
          (0.33 + 0.78 * f) * (0.68 + 0.45 * r()),
          blade * f,
          -angle,
        );
      }
      if (r() < 0.009)
        b.add(x + angle * blade * 0.55, y + blade, z, 0.165, "*", 0xc5d59c);
    }
  for (let o of objects) {
    let { x, z, s, type } = o;
    if (type === "pond" || type === "pavilion") continue;
    if (Math.floor(x / 6) != i || Math.floor(z / 6) != j) continue;
    let y = height(x, z);
    const dot = (
      dx: number,
      dy: number,
      dz: number,
      ch: string,
      c: number,
      k = 1,
      size = 0.32,
    ) => b.add(x + dx * s, y + dy * s, z + dz * s, size * s, ch, c, k, -1);
    if (
      (x > 5.9 && x < 6.3 && z < 0 && z > -2.5) ||
      (x > 5 && x < 5.4 && z > 9 && z < 9.5)
    ) {
      // A lantern lodge, rotated in plan. The overhanging roof is made of sloping tile rows.
      const hut = (
        X: number,
        Y: number,
        Z: number,
        ch: string,
        c: number,
        k = 1,
        sz = 0.185,
      ) => dot(X * 0.88 - Z * 0.475, Y, Z * 0.88 + X * 0.475, ch, c, k, sz);
      for (let m = -14; m <= 14; m++)
        for (let l = 0; l < 19; l++) {
          let side = m * 0.1,
            yy = l * 0.102,
            lit = Math.abs(m) < 6 && l > 5 && l < 15 && m % 3 && l % 4;
          hut(
            side,
            yy,
            1.03,
            m % 6 ? "=" : "|",
            lit ? 0xef9a55 : 0x846657,
            m % 6 ? 0.69 : 1,
          );
          hut(-1.4, yy, side * 0.73, "|", 0x6e5047, 0.6);
          hut(1.4, yy, side * 0.73, "|", 0x6e5047, 0.6);
        }
      for (let a = -20; a <= 20; a++)
        for (let l = -17; l <= 17; l++) {
          let X = a * 0.1,
            Z = l * 0.1,
            yy = 3.11 - 0.84 * Math.abs(Z) + 0.036 * X * X + 0.112 * Z * Z;
          hut(
            X,
            yy,
            Z,
            Math.abs(l) === 17 ? "=" : a % 3 ? "/" : "#",
            Math.abs(l) === 17 ? 0x947771 : 0x646481,
            a % 3 ? 0.52 : 1.14,
            0.226,
          );
        }
      for (let a = -20; a <= 20; a++)
        hut(a * 0.1, 3.22 + 0.00036 * a * a, 0, "#", 0x928e97, 1, 0.24);
    } else if (type == "tree") {
      for (let h = 0; h < 4; h += 0.19)
        for (let t = -1; t < 2; t++)
          dot(
            0.12 * t + 0.08 * Math.sin(h),
            h,
            0,
            pick("||/%"),
            0x785d44,
            1 - t * 0.24,
            0.39,
          );
      for (let layer = 0; layer < 5; layer++) {
        let rad = 1.9 - layer * 0.315;
        for (let q = 0; q < (low ? 24 : 51) * rad; q++) {
          let a = r() * 6.28,
            d = Math.sqrt(r()) * rad;
          dot(
            d * Math.cos(a),
            2.85 + layer * 0.68 - d * 0.68 + r() * 0.33,
            d * Math.sin(a),
            pick("A/W%#&^"),
            layer % 2 ? 0x2a5557 : 0x396762,
            0.48 + r() * 0.39 + 0.12 * layer - 0.22 * Math.cos(a),
            0.34,
          );
        }
      }
    } else if (type == "rock") {
      for (let t = 0; t < 100; t++) {
        let a = r() * 6.28,
          h = r(),
          d = Math.sqrt(1 - h * h) * 0.82;
        dot(
          d * Math.cos(a),
          h * 0.9,
          d * Math.sin(a),
          pick("#%&/"),
          h > 0.82 ? 0x719263 : 0x596969,
          0.65 - 0.3 * Math.cos(a) + h * 0.45,
        );
      }
    } else if (type == "lamp") {
      for (let h = 0; h < 1.9; h += 0.16)
        for (let t = -1; t <= 1; t++)
          dot(
            t * 0.15,
            h,
            0,
            h > 1 && h < 1.65 ? "#" : "I",
            h > 1 && h < 1.65 ? 0xffc16b : 0x95a593,
          );
      for (let t = -4; t <= 4; t++)
        dot(t * 0.15, 2.2 - Math.abs(t) * 0.11, 0.06, "=", 0xb9bf9e, 1, 0.37);
    } else {
      for (let h = 0; h < 4.6; h += 0.16)
        for (let t = -2; t <= 2; t++)
          dot(
            t * 0.123,
            h,
            0,
            "|",
            h < 0.7 ? 0x665750 : 0x963f3d,
            1 - 0.17 * t,
            0.46,
          );
    }
  }
  for (let g of gates)
    if (Math.floor(g.x / 6) == i && Math.floor(g.z / 6) == j) {
      for (let t = -3.8; t <= 3.8; t += 0.125)
        for (let q = 0; q < 6; q++) {
          if (q < 2 && Math.abs(t) > 3) continue;
          b.add(
            g.x + t,
            height(g.x, g.z) + (q < 2 ? 3.52 : 4.05 + 0.023 * t * t) + q * 0.16,
            g.z,
            0.39,
            q == 5 ? "#" : "=",
            q == 5 ? 0x739281 : 0xb04f48,
            0.98,
            -1,
          );
        }
      for (let t = -2.4; t < 2.4; t += 0.15)
        b.add(
          g.x + t,
          height(g.x, g.z) + 2.94 + t * t * 0.074,
          g.z,
          0.24,
          "~",
          0xdcb66c,
          1,
          -1,
        );
      for (let t = -2; t <= 2; t++)
        for (let q = 0; q < 3; q++)
          b.add(
            g.x + t,
            height(g.x, g.z) + 2.83 + t * t * 0.074 - q * 0.13,
            g.z,
            0.28,
            "/",
            0xffe7b2,
            1,
            -1,
          );
    }
  if (hall) building(b, low);
  b.end();
  return b;
}
/**
 * The pavilion: a stone plinth, vermilion pillars and a wide hip-and-gable
 * roof of tile rows whose eaves lift at the corners, lanterns at the front.
 */
function building(b: Batch, low: boolean) {
  const { x: cx, z: cz, w, d, turn } = pavilion,
    c = Math.cos(turn),
    sn = Math.sin(turn),
    base = height(cx, cz);
  const at = (
    X: number,
    Y: number,
    Z: number,
    ch: string,
    color: number,
    k = 1,
    size = 0.24,
  ) =>
    b.add(
      cx + X * c - Z * sn,
      base + Y,
      cz + X * sn + Z * c,
      size,
      ch,
      color,
      k,
      -1,
    );
  const step = low ? 0.16 : 0.1;
  // Plinth and floor boards.
  for (let X = -w - 0.3; X <= w + 0.3; X += step)
    for (let Z = -d - 0.3; Z <= d + 0.3; Z += step) {
      const rim = Math.abs(X) > w + 0.15 || Math.abs(Z) > d + 0.15;
      at(
        X,
        rim ? 0.22 : 0.34,
        Z,
        rim ? "#" : Math.round(X * 10) % 4 ? "-" : "=",
        rim ? 0x5f6468 : 0x6e4c3d,
        rim ? 0.8 : 0.6 + 0.1 * Math.sin(Z * 9),
      );
    }
  for (let Y = 0; Y < 0.34; Y += step)
    for (let X = -w - 0.3; X <= w + 0.3; X += step * 1.5)
      for (const Z of [-d - 0.3, d + 0.3]) at(X, Y, Z, "#", 0x50575b, 0.7);
  // Pillars and the beams that tie them.
  for (const X of [-w, 0, w])
    for (const Z of [-d, d])
      for (let Y = 0.34; Y < 2.7; Y += 0.13)
        for (const t of [-1, 0, 1])
          at(
            X + t * 0.07,
            Y,
            Z,
            "|",
            Y < 0.6 ? 0x5b3a33 : 0xa5423a,
            1 - 0.15 * t,
            0.3,
          );
  for (const Z of [-d, d])
    for (let X = -w - 0.2; X <= w + 0.2; X += 0.12)
      for (const Y of [2.5, 2.66]) at(X, Y, Z, "=", 0x8c3832, 0.9, 0.28);
  for (const X of [-w, w])
    for (let Z = -d; Z <= d; Z += 0.12)
      at(X, 2.62, Z, "=", 0x8c3832, 0.85, 0.28);
  // Roof: two great slopes rising to a ridge, hipped at the ends.
  const ew = w + 0.95,
    ed = d + 0.95;
  for (let X = -ew; X <= ew + 1e-6; X += step)
    for (let Z = -ed; Z <= ed + 1e-6; Z += step) {
      const across = Math.abs(Z) / ed,
        along = Math.abs(X) / ew,
        hip = Math.max(0, (along - 0.72) / 0.28);
      const rise = Math.min(1 - across, 1 - hip) * 1.55;
      const lift =
        0.16 * across ** 4 + 0.16 * along ** 4 + 0.22 * (across * along) ** 3;
      const eave = across > 0.95 || along > 0.97,
        row = Math.round(Z / step) % 3 === 0,
        y = 2.78 + rise + lift;
      // Rounded tile rows over a solid underlay, so no grass shows through.
      at(X, y - 0.06, Z, "#", 0x262b38, 0.7, 0.3);
      at(
        X,
        y,
        Z,
        eave ? "=" : row ? "#" : "=",
        eave ? 0x8c909c : row ? 0x66708a : 0x404a5e,
        0.62 + 0.3 * (1 - across) + (Z < 0 ? 0.08 : -0.05),
        0.3,
      );
    }
  for (let X = -ew * 0.74; X <= ew * 0.74; X += 0.1)
    at(X, 2.78 + 1.6, 0, "#", 0x9ba1ab, 1, 0.3);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      at(
        s * (ew * 0.74 + i * 0.03),
        4.45 + i * 0.09,
        0,
        "^",
        0xb9b2a0,
        1.1,
        0.26,
      );
  // Two paper lanterns hang under the front eave and glow.
  for (const X of [-w * 0.55, w * 0.55])
    for (let i = 0; i < 9; i++)
      at(
        X + ((i % 3) - 1) * 0.07,
        2.05 + Math.floor(i / 3) * 0.1,
        d + 0.12,
        "#",
        0xffb35c,
        1.6,
        0.2,
      );
}
export class Scene {
  gl!: T.WebGLRenderer;
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 110);
  scene = new T.Scene();
  mat: T.ShaderMaterial;
  figureMat: T.ShaderMaterial;
  dynamic: Batch;
  chunks = new Map<string, Batch>();
  focus = pos(0, 11);
  center = pos(0, 11);
  trauma = 0;
  memory = new Map<string, Memory>();
  addTrauma(amount: number) {
    this.trauma = Math.min(1, this.trauma + amount);
  }
  width = 0;
  depth = 0;
  baseDepth = 0;
  bg = document.createElement("canvas");
  last = pos(1000, 1000);
  soft: CanvasRenderingContext2D | null = null;
  tiles = new Map<string, HTMLCanvasElement>();
  sprites = new Map<string, HTMLCanvasElement>();
  /** Bloom and vignette, on the high quality setting only. */
  glow: Glow | undefined;
  constructor(
    public canvas: HTMLCanvasElement,
    public low = false,
  ) {
    if (canvas.getContext("webgl2")) {
      this.gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false });
      this.gl.setClearColor(0x090b13);
    } else {
      this.soft = canvas.getContext("2d");
      canvas.before(this.bg);
      this.bg.style.cssText =
        "position:fixed;inset:0 auto auto 0;width:auto;height:auto;will-change:transform;pointer-events:none";
    }
    const sheet = atlas(),
      material = (saturation: number, gain: number) =>
        new T.ShaderMaterial({
          uniforms: {
            clock: { value: 0 },
            player: { value: new T.Vector2() },
            sheet: { value: sheet },
            grade: { value: new T.Vector2(saturation, gain) },
          },
          vertexShader: vert,
          fragmentShader: frag,
        });
    this.mat = material(B.grade.saturation, B.grade.gain);
    this.figureMat = material(1, 1);
    // Room for every figure plus a dodge's afterimages.
    this.dynamic = new Batch(36000, this.figureMat);
    this.scene.add(this.dynamic.mesh);
    this.resize();
  }
  paint() {
    const ctx = this.soft!,
      s = innerHeight / this.depth,
      c = this.center;
    let w = innerWidth,
      h = innerHeight;
    if (dist(this.last, c) > 2.8) {
      this.last = { ...c };
      let pad = Math.ceil(s * 3.2);
      this.bg.width = w + pad * 2;
      this.bg.height = h + pad * 2;
      let g = this.bg.getContext("2d", { willReadFrequently: true })!;
      g.fillStyle = "#090b13";
      g.fillRect(0, 0, this.bg.width, this.bg.height);
      let list: number[][] = [];
      for (let b of this.chunks.values())
        if (b.mesh.visible) {
          let a = b.data;
          for (let i = 0; i < b.count * 10; i += 10) {
            let x = (a[i] - c.x) * s + w / 2 + pad,
              y = (a[i + 2] - c.z - a[i + 1]) * 0.7071 * s + h / 2 + pad;
            if (
              x < -30 ||
              x > this.bg.width + 30 ||
              y < -30 ||
              y > this.bg.height + 30
            )
              continue;
            list.push([
              x,
              y,
              a[i + 2] + a[i + 1],
              a[i + 3],
              a[i + 7],
              a[i + 4],
              a[i + 5],
              a[i + 6],
              a[i + 9],
            ]);
          }
        }
      list.sort((a, b) => a[2] - b[2]);
      for (let [x, y, d, size, id, R, G, B, rot] of list) {
        let f = Math.max(5, Math.round(size * s * 0.86));
        let k =
          clamp(
            1.02 -
              Math.max(
                0,
                Math.hypot(x - w / 2 - pad, y - h / 2 - pad) / s - 4,
              ) *
                0.065,
            0.47,
            1,
          ) * 235;
        let color =
          "rgb(" +
          (Math.min(255, k * R + 8) & 240) +
          "," +
          (Math.min(255, k * G + 8) & 240) +
          "," +
          (Math.min(255, k * B + 8) & 240) +
          ")";
        let key = id + color + Math.round(rot * 5),
          tile = this.tiles.get(key);
        if (!tile) {
          tile = document.createElement("canvas");
          tile.width = tile.height = 36;
          let k = tile.getContext("2d")!;
          k.textAlign = "center";
          k.textBaseline = "middle";
          k.font = "bold 36px Plex, monospace";
          k.fillStyle = color;
          k.translate(18, 18);
          k.rotate(-Math.round(rot * 5) / 5);
          k.fillText(letters[id], 0, 0);
          if (this.tiles.size > 2800) this.tiles.clear();
          this.tiles.set(key, tile);
        }
        g.drawImage(tile, Math.round(x - f / 2), Math.round(y - f / 2), f, f);
      }
    }
    this.bg.style.transform =
      "translate3d(" +
      Math.round((this.last.x - c.x) * s + (w - this.bg.width) / 2) +
      "px," +
      Math.round((this.last.z - c.z) * s * 0.7071 + (h - this.bg.height) / 2) +
      "px,0)";
    ctx.clearRect(0, 0, w, h);
  }
  resize() {
    let a = innerWidth / innerHeight;
    this.depth = Math.min(18, Math.max(11.9, 11.8 / a));
    this.baseDepth = this.depth;
    this.width = this.depth * a;
    this.sprites.clear();
    this.last.x = 1000;
    if (this.soft) {
      this.canvas.width = innerWidth;
      this.canvas.height = innerHeight;
    } else {
      this.gl.setPixelRatio(Math.min(devicePixelRatio, this.low ? 1 : 1.6));
      this.gl.setSize(innerWidth, innerHeight, false);
      if (this.low) {
        this.glow?.dispose();
        this.glow = undefined;
      } else {
        this.glow ??= new Glow();
        const size = this.gl.getDrawingBufferSize(new T.Vector2());
        this.glow.size(size.x, size.y);
      }
    }
    Object.assign(this.camera, {
      left: -this.width / 2,
      right: this.width / 2,
      top: this.depth / 2,
      bottom: -this.depth / 2,
    });
    this.camera.updateProjectionMatrix();
  }
  quality(low: boolean) {
    this.low = low;
    for (let b of this.chunks.values()) {
      this.scene.remove(b.mesh);
      b.mesh.geometry.dispose();
    }
    this.chunks.clear();
    this.resize();
  }
  project(p: V, h = 0) {
    return {
      x: innerWidth * (0.5 + (p.x - this.center.x) / this.width),
      y:
        innerHeight *
        (0.5 +
          ((p.z - this.center.z - height(p.x, p.z) - h) * 0.7071) / this.depth),
    };
  }
  render(
    p: V,
    enemies: any[],
    time: number,
    action = "",
    clock = 0,
    dir = pos(0, 1),
    game?: Game,
    dt = 0,
    magnification = 1,
  ) {
    if (!this.soft) {
      this.depth = this.baseDepth / magnification;
      this.width = (this.depth * innerWidth) / innerHeight;
      Object.assign(this.camera, {
        left: -this.width / 2,
        right: this.width / 2,
        top: this.depth / 2,
        bottom: -this.depth / 2,
      });
      this.camera.updateProjectionMatrix();
    }
    const c = this.center;
    const velocity = game?.velocity ?? pos(0, 0);
    const aheadX = p.x + velocity.x * B.cameraAhead;
    const aheadZ = p.z - 1.04 + velocity.z * B.cameraAhead;
    // The close-up drifts from the vigil to the ronin as the lens closes in.
    const lens = game && game.lens > 0 ? Math.min(1, game.lens * 1.25) : 0,
      look = lens ? game!.lensPoint : undefined;
    const wantX = look ? aheadX + (look.x - aheadX) * lens : aheadX,
      wantZ = look ? aheadZ + (look.z - aheadZ) * lens : aheadZ;
    const smooth =
      dt > 0 && dist(p, c) < 5 ? 1 - Math.exp(-dt * B.cameraFollow) : 1;
    c.x += (wantX - c.x) * smooth;
    c.z += (wantZ - c.z) * smooth;
    this.trauma = Math.max(0, this.trauma - dt * B.traumaDecay);
    const shake = this.trauma * this.trauma * 0.12;
    c.x += Math.sin(time * 43) * shake;
    c.z += Math.sin(time * 37 + 1.7) * shake;
    this.focus = { ...p };
    this.camera.position.set(c.x, 32, c.z + 32);
    this.camera.lookAt(c.x, 0, c.z);
    for (const m of [this.mat, this.figureMat]) {
      m.uniforms.clock.value = time;
      m.uniforms.player.value.set(p.x, p.z);
    }
    let seen = new Set<string>();
    for (let i = -5; i <= 4; i++)
      for (let j = -5; j <= 4; j++) {
        let dx = Math.abs(i * 6 + 3 - c.x),
          dz = Math.abs(j * 6 + 3 - c.z);
        if (dx > this.width / 2 + 5.9 || dz > this.depth * 0.708 + 10) continue;
        let low = this.low || Math.hypot(dx, dz) > 14,
          key = i + "," + j + low;
        seen.add(key);
        let b = this.chunks.get(key);
        if (!b) {
          b = chunk(i, j, this.mat, low);
          this.chunks.set(key, b);
          this.scene.add(b.mesh);
        }
        b.mesh.visible = true;
      }
    for (let [key, b] of this.chunks)
      if (!seen.has(key)) {
        b.mesh.visible = false;
        if (this.chunks.size > 85) {
          this.scene.remove(b.mesh);
          b.mesh.geometry.dispose();
          this.chunks.delete(key);
        }
      }
    const b = this.dynamic;
    b.count = 0;
    if (this.soft) this.paint();
    const age = game?.age ?? -1,
      gone = B.corpse.linger + B.corpse.fade,
      alpha = game?.alpha ?? 1;
    for (let e of enemies) {
      // On low quality only nearby bodies are drawn; each costs a full figure.
      const reach = e.hp > 0 || !this.low ? 14 : 9;
      if ((e.hp <= 0 && e.deathAge >= gone) || dist(e, p) >= reach) continue;
      const role: Role = e.id === 5 ? "guardian" : "wraith",
        look: Look = {
          flash: e.hp > 0 ? e.flash > 0 : e.deathAge < 0.08,
          // A body lies dark where it fell, then crumbles back into the valley.
          dissolve:
            e.hp > 0
              ? 0
              : clamp((e.deathAge - B.corpse.linger) / B.corpse.fade, 0, 1),
          dim: e.hp > 0 ? 1 : 0.74,
          grip: true,
        };
      if (e.hp <= 0 && e.body) {
        const joints = e.body.joints(alpha);
        figure(
          b,
          joints,
          vec.norm(vec.sub(joints[HAND_R], joints[ELBOW_R])),
          role,
          time,
          look,
        );
        continue;
      }
      const pattern = e.pattern as "claw" | "sweep" | "pulse",
        act: Motion["act"] =
          e.phase === "wind"
            ? { kind: pattern, p: 1 - e.timer / B[pattern].wind }
            : e.phase === "recover"
              ? {
                  kind: `${pattern}Rest` as const,
                  p: 1 - e.timer / B[pattern].rest,
                }
              : undefined;
      const hit = Math.max(
        e.phase === "stagger" ? clamp(e.timer / B.spiritStagger, 0, 1) : 0,
        (e.flash / 0.13) * 0.6,
      );
      const recoil =
        Math.sin(Math.PI * Math.min(1, e.flash / B.recoilDuration)) * 0.13;
      this.animate(
        "e" + e.id,
        role,
        { x: e.x - e.dir.x * recoil, z: e.z - e.dir.z * recoil },
        e.dir,
        {
          t: time,
          walk: 1,
          gait: 0,
          act,
          hit,
          hitFrom: toward(e.dir, p.x - e.x, p.z - e.z),
          fall: e.hp > 0 ? fallen(e) : 1,
          side: e.id,
        },
        look,
        dt,
        false,
        p,
      );
    }
    if (game) {
      const form = game.form,
        fade = game.fade;
      for (let a of game.shades)
        this.animate(
          "s" + a.side,
          "echo",
          a,
          a.dir,
          {
            t: time,
            walk: 1,
            gait: 0,
            side: a.side,
            torch: a.side === -1,
            act:
              a.swing > 0
                ? {
                    kind: "cut",
                    p: 1 - a.swing / 0.38,
                    combo: a.side < 0 ? 0 : 1,
                  }
                : undefined,
          },
          {
            dissolve: Math.max(1 - form, fade),
            torch: a.side === -1,
            side: a.side,
          },
          dt,
          false,
          nearest(enemies, a, 6),
        );
      if (game.after >= 0) this.remnants(game, time);
    }
    // Fallen, the ronin is drawn from his ragdoll and nothing else.
    if (game?.body && game.mode === "dead") {
      const joints = game.body.joints(alpha);
      figure(
        b,
        joints,
        vec.norm(vec.sub(joints[HAND_R], joints[ELBOW_R])),
        "hero",
        time,
        { grip: false, dim: 0.85 },
      );
      b.end();
      this.present();
      return;
    }
    const busy =
      action === "light" ||
      action === "heavy" ||
      action === "dodge" ||
      action === "hit";
    this.animate(
      "hero",
      "hero",
      p,
      game?.visualDir ?? dir,
      {
        t: time,
        walk: busy ? 0 : 1,
        gait: 0,
        lean: game?.lean ?? 0,
        act:
          action === "light"
            ? { kind: "light", p: clock / B.light.end, combo: game?.combo ?? 0 }
            : action === "heavy"
              ? { kind: "heavy", p: clock / B.heavy.end }
              : age >= 0 && age < 1.2
                ? { kind: "cast", p: age / 1.2 }
                : undefined,
        roll: action === "dodge" ? clock / B.dodge.end : 0,
        hit: action === "hit" ? clamp(1 - clock / 0.22, 0, 1) : 0,
        hitFrom:
          action === "hit"
            ? struck(enemies, p, game?.visualDir ?? dir)
            : undefined,
        relaxed: !!game && !game.inCombat && game.age < 0,
      },
      { flash: action === "hit" },
      dt,
      true,
      // The hero glances at the closest threat; with none he looks into turns.
      nearest(enemies, p, 8),
    );
    b.end();
    this.present();
  }
  /** Put the frame on screen: WebGL, or the 2D fallback. */
  present() {
    if (this.soft) this.drawActors();
    else if (this.glow) this.glow.render(this.gl, this.scene, this.camera);
    else this.gl.render(this.scene, this.camera);
  }
  /**
   * Pose a figure and draw it. Stride phase comes from the ground it actually
   * covers, so feet do not skate; facing and pose are eased between frames
   * so a change of state blends instead of snapping.
   */
  animate(
    key: string,
    role: Role,
    at: V,
    dir: V,
    m: Motion,
    look: Look,
    dt: number,
    exactFacing: boolean,
    gaze?: V,
  ) {
    const scale = scaleOf(role),
      facing = Math.atan2(dir.z || 0, dir.x || 0) || Math.PI / 2;
    let mem = this.memory.get(key);
    if (!mem || Math.hypot(at.x - mem.x, at.z - mem.z) > 2.5) {
      mem = {
        x: at.x,
        z: at.z,
        speed: 0,
        gait: 0,
        face: facing,
        vx: 0,
        vz: 0,
        spin: 0,
        yaw: 0,
        pitch: 0,
      };
      this.memory.set(key, mem);
    }
    if (dt > 0) {
      const moved = Math.hypot(at.x - mem.x, at.z - mem.z) / dt,
        ease = 1 - Math.exp(-dt * 12);
      mem.speed += (moved - mem.speed) * ease;
      mem.vx += ((at.x - mem.x) / dt - mem.vx) * ease;
      mem.vz += ((at.z - mem.z) / dt - mem.vz) * ease;
      const turn = Math.atan2(
        Math.sin(facing - mem.face),
        Math.cos(facing - mem.face),
      );
      const before = mem.face;
      mem.face = exactFacing
        ? facing
        : mem.face + turn * (1 - Math.exp(-dt * 14));
      const rate =
        Math.atan2(Math.sin(mem.face - before), Math.cos(mem.face - before)) /
        dt;
      mem.spin += (rate - mem.spin) * (1 - Math.exp(-dt * 8));
    }
    mem.x = at.x;
    mem.z = at.z;
    // The head leads: it finds a target before the body turns, or looks
    // into a turn before the shoulders follow.
    {
      let yaw = clamp(mem.spin * 0.14, -0.7, 0.7),
        pitch = 0;
      if (gaze) {
        const gx = gaze.x - at.x,
          gz = gaze.z - at.z,
          d = Math.hypot(gx, gz);
        if (d > 0.3) {
          const off = Math.atan2(gz, gx) - mem.face;
          yaw = Math.atan2(Math.sin(off), Math.cos(off));
          // Beyond what the neck allows the head does not try.
          if (Math.abs(yaw) > 1.9) yaw = 0;
          pitch = clamp(0.5 / d, 0, 0.25);
        }
      }
      const k = dt > 0 ? 1 - Math.exp(-dt * 6) : 1;
      mem.yaw! += (yaw - mem.yaw!) * k;
      mem.pitch! += (pitch - mem.pitch!) * k;
    }
    // Cadence rises with speed; the stride covers exactly the ground moved.
    // Strikes, falls and dodges plant the feet; casting can still walk.
    const planted =
      m.walk <= 0 || !!m.roll || !!m.fall || (!!m.act && m.act.kind !== "cast");
    // A walk reaches full stride at a stroll; running only quickens it.
    const full = pace[role],
      run = clamp((mem.speed - B.walk) / Math.max(0.1, full - B.walk), 0, 1),
      weight = stepWeight(mem.speed, mem.spin, planted),
      cadence = 6.4 + 6.4 * run;
    if (weight > 0.02) mem.gait += cadence * dt;
    // Strikes and running tire the body; it recovers over a few seconds.
    if (dt > 0) {
      const work = (m.act || m.roll ? 0.45 : 0) + run * 0.12;
      mem.effort = clamp(
        (mem.effort ?? 0) + (work > 0 ? work : -0.14) * dt,
        0,
        1,
      );
    }
    const rig = pose(role, {
      ...m,
      run,
      // The body leans into a turn; the hero's lean comes from his own input.
      lean:
        m.lean ?? clamp(-mem.spin * 0.04 * Math.min(1, mem.speed), -0.18, 0.18),
      walk: m.fall ? 0 : weight,
      gait: mem.gait,
      stride: Math.min(0.46, mem.speed / cadence / scale),
      look: m.look ?? { yaw: mem.yaw!, pitch: mem.pitch! },
      effort: m.effort ?? mem.effort ?? 0,
    });
    // Each joint rides a lightly underdamped spring toward its pose, so a
    // cut follows through and a stop settles instead of snapping.
    if (!mem.joints || dt <= 0 || !mem.vel) {
      mem.joints = rig.joints.map((j) => ({ ...j }));
      mem.vel = new Float64Array(rig.joints.length * 3);
      mem.blade = { ...rig.blade };
    } else {
      const steps = Math.ceil(dt / 0.008),
        h = dt / steps,
        vel = mem.vel;
      // Joints lag in order from the core outward: the hips lead, the
      // chest follows, the head and hands arrive last and overshoot a little.
      for (let s = 0; s < steps; s++)
        mem.joints.forEach((j, i) => {
          const t = rig.joints[i],
            o = i * 3,
            w = B.spring.frequency * springs[i][0],
            k = w * w,
            damp = 2 * B.spring.damping * springs[i][1] * w;
          vel[o] += ((t.x - j.x) * k - vel[o] * damp) * h;
          vel[o + 1] += ((t.y - j.y) * k - vel[o + 1] * damp) * h;
          vel[o + 2] += ((t.z - j.z) * k - vel[o + 2] * damp) * h;
          j.x += vel[o] * h;
          j.y += vel[o + 1] * h;
          j.z += vel[o + 2] * h;
        });
      // Feet never sink below the ground they stand on.
      for (const j of mem.joints) j.y = Math.max(0.02, j.y);
      // The blade rides its own looser spring: it trails into a cut and
      // overshoots a touch at the end before settling.
      const bv = (mem.spinBlade ??= { x: 0, y: 0, z: 0 }),
        bw = B.spring.frequency * 1.25,
        bd = 2 * 0.55 * bw;
      for (let s = 0; s < steps; s++) {
        const bl = mem.blade!;
        bv.x += ((rig.blade.x - bl.x) * bw * bw - bv.x * bd) * h;
        bv.y += ((rig.blade.y - bl.y) * bw * bw - bv.y * bd) * h;
        bv.z += ((rig.blade.z - bl.z) * bw * bw - bv.z * bd) * h;
        mem.blade = vec.norm({
          x: bl.x + bv.x * h,
          y: bl.y + bv.y * h,
          z: bl.z + bv.z * h,
        });
      }
    }
    const way = { x: Math.cos(mem.face), z: Math.sin(mem.face) },
      world = place(mem.joints, at, way, scale, height(at.x, at.z)),
      edge = orient(mem.blade!, way);
    if (armed(role)) this.streak(mem, world, edge, scale, role, dt);
    if (role === "hero") this.afterimages(mem, world, edge, m, dt);
    figure(this.dynamic, world, edge, role, m.t, {
      face: orient(rig.face, way),
      grip: rig.grip,
      walk: weight,
      drift: { x: mem.vx, z: mem.vz },
      ...look,
    });
  }
  /** A fast blade leaves a pale streak along the arc it just cut. */
  streak(
    mem: Memory,
    world: P3[],
    edge: P3,
    scale: number,
    role: Role,
    dt: number,
  ) {
    const hand = world[HAND_R],
      at = (f: number) => vec.add(hand, vec.mul(edge, f * scale));
    (mem.sweep ??= new Sweep()).push(at(0.35), at(1.07), dt);
    const tint =
      role === "echo" ? 0xff7d92 : role === "guardian" ? 0xffd08a : 0xdff7ff;
    // Glyphs are opaque, so a fading streak thins out and shrinks rather
    // than darkening: a dark glyph would read as a hole in whatever is behind.
    let i = 0;
    for (const { p, k } of mem.sweep.points(this.low ? 3 : 5, this.low ? 2 : 3))
      if ((i++ * 0.618) % 1 < k)
        this.dynamic.add(
          p.x,
          p.y,
          p.z,
          0.06 + 0.07 * k,
          k > 0.5 ? "~" : "-",
          tint,
          0.7 + 0.3 * k,
        );
  }
  /** A dodge leaves two or three fading copies of the ronin along its path. */
  afterimages(mem: Memory, world: P3[], edge: P3, m: Motion, dt: number) {
    const life = 0.16,
      ghosts = (mem.ghosts ??= []);
    for (const g of ghosts) g.age += dt;
    while (ghosts.length && ghosts[0].age >= life) ghosts.shift();
    mem.ghostClock = (mem.ghostClock ?? 0) + dt;
    const rolling = (m.roll ?? 0) > 0 && (m.roll ?? 0) < 0.85;
    if (rolling && !this.low && mem.ghostClock >= 0.05 && dt > 0) {
      mem.ghostClock = 0;
      ghosts.push({
        joints: world.map((j) => ({ ...j })),
        blade: edge,
        age: 0,
      });
    }
    for (const g of ghosts)
      figure(this.dynamic, g.joints, g.blade, "hero", m.t, {
        thin: 0.6 + 0.38 * (g.age / life),
        dim: 0.9,
        grip: true,
      });
  }
  /** The echoes' glyphs, spilled where they fell apart and resting in the grass. */
  remnants(g: Game, time: number) {
    const k = B.echo,
      settled = ease(g.after / 0.7),
      left = 1 - ease(g.after - k.dissolve - k.afterglow);
    if (left <= 0) return;
    const count = this.low ? 70 : 180,
      b = this.dynamic;
    g.remains.forEach((spot, n) => {
      const r = rng(911 + n * 37);
      for (let i = 0; i < count; i++) {
        // Draw every random value first so each glyph keeps its place.
        const angle = r() * 2 * Math.PI,
          reach = 0.12 + Math.pow(r(), 0.75) * 1.5,
          airborne = r(),
          keep = r(),
          size = 0.1 + r() * 0.07,
          spin = r() - 0.5;
        if (keep > left) continue;
        const spread = 0.3 + 0.7 * settled,
          x = spot.x + Math.cos(angle) * reach * spread,
          z = spot.z + Math.sin(angle) * reach * spread * 0.85;
        b.add(
          x,
          height(x, z) + 0.13 + (1 - settled) * (0.25 + airborne * 1.1),
          z,
          size,
          "o+~x.*"[i % 6],
          i % 4 ? 0xef1b46 : 0xff99b4,
          0.8 + 0.3 * Math.sin(time * 2.6 + i * 1.7),
          0,
          spin * 0.9,
        );
      }
    });
  }
  drawActors() {
    const a = this.dynamic.data,
      s = innerHeight / this.depth,
      ctx = this.soft!,
      u = this.center;
    const list: number[] = [];
    for (let i = 0; i < this.dynamic.count * 10; i += 10)
      if (Math.abs(a[i] - u.x) < this.width * 0.5 + 0.1) list.push(i);
    list.sort((i, j) => a[i + 1] + a[i + 2] - a[j + 1] - a[j + 2]);
    for (let i of list) {
      const x = (a[i] - u.x) * s + innerWidth * 0.5,
        y = (a[i + 2] - u.z - a[i + 1]) * s * 0.7071 + innerHeight * 0.5;
      if (y < -20 || y > innerHeight + 20) continue;
      const rgb = [4, 5, 6].map((n) =>
        Math.min(255, Math.round(a[i + n] * 11) * 25),
      );
      const id = a[i + 7],
        key = id + ":" + rgb.join(",");
      let tile = this.sprites.get(key);
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = tile.height = 24;
        let k = tile.getContext("2d")!;
        k.textAlign = "center";
        k.textBaseline = "middle";
        k.font = "bold 21px Plex,monospace";
        k.fillStyle = "rgb(" + rgb.join(",") + ")";
        k.strokeStyle = "#050710dd";
        k.lineWidth = 3;
        k.strokeText(letters[id], 12, 12);
        k.fillText(letters[id], 12, 12);
        if (this.sprites.size > 1800) this.sprites.clear();
        this.sprites.set(key, tile);
      }
      let f = Math.max(5, a[i + 3] * s * 1.16);
      ctx.drawImage(tile, x - f / 2, y - f / 2, f, f);
    }
  }
}
