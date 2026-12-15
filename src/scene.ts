import { B } from "./balance";
import { Sweep } from "./sweep";
import { Glow } from "./glow";
import { figure, type Look } from "./actors";
import { asleep, fallen, roleOf, type Game, type Pattern } from "./game";
import {
  northGround,
  fortProp,
  fortGate,
  keepHall,
  sealWall,
  arrowGlyphs,
} from "./fortress";
import { Marks } from "./marks";
import type { Aura } from "./aura";
/** Open water: the pond, the brook, the moat north of the valley. */
const wet = (x: number, z: number) =>
  shore(x, z) < 0.95 || brook(x, z) < 0.85 || (z < -18 && moat(x, z));
/** Whether a figure stands where water lies between it and the camera. */
function byWater(x: number, z: number) {
  for (let d = 0.4; d <= 2.8; d += 0.6) if (wet(x, z + d)) return true;
  return false;
}
/** The height of the water a figure at (x, z) would be mirrored in. */
const waterLevel = (x: number, z: number) =>
  shore(x, z + 1.5) < 1.4 ? height(pond.x, pond.z) - 0.16 : height(x, z) - 0.12;
/** The light a fighter carries, by aura: fire warm, lightning green-gold, frost blue. */
const tints: Record<Aura, [number, number, number]> = {
  api: [0.95, 0.45, 0.12],
  petir: [0.62, 0.78, 0.16],
  es: [0.3, 0.62, 0.9],
  cahaya: [0.88, 0.8, 0.52],
  roh: [0.15, 0.42, 1],
};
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
  archer: 2.5,
  daimyo: 2.9,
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
  brook,
  dais,
  grass,
  lamps,
  fortGates,
  keep,
  moat,
} from "./world";
const letters =
  " .:;,\x27`-=+*#%&@/\\|~^v!><(){}[]?oxwWHAOMiIrltu$YV_T0123456789NZSBEK";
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
uniform vec3 lights[8];
uniform float lit;
uniform vec3 carry;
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
col=tint;
// Lanterns throw warm pools of light on what stands near them, and the
// ronin carries a faint cool light of his own; both brighten lit glyphs more
// than dark ones, so the light reads on the forms instead of washing them.
vec3 warm=vec3(0.);
// The flame itself keeps its own colour: only what stands around it is lit.
for(int i=0;i<8;i++){float l=length(p.xz-lights[i].xy),f=max(0.,1.-l/4.4)*smoothstep(.45,1.,l);warm+=vec3(1.,.62,.3)*f*f*lights[i].z;}
float near=max(0.,1.-nearP/2.6);
col=col*(1.+(warm*2.4+carry*near*near)*lit)+(warm*.06+carry*near*near*.05)*lit;
col=mix(col,vec3(.028,.045,.069),smoothstep(6.,18.,d)*.81);
if(wind>0.)col*=(.5+.5*smoothstep(.5,1.4,nearP))*(1.+gust*.4);
opacity=(wind<0. && p.z>player.y && p.z<player.y+6. && abs(p.x-player.x)<1.65 && p.y>1.)?.18:1.;
}`;
// grade.x keeps that much colour, grade.y scales the light: the valley is
// graded down to a moonlit dark while the figures keep their full glow.
const frag = `uniform sampler2D sheet;uniform vec2 grade;uniform float lit;
varying vec2 vUV;varying vec3 col;varying float opacity;
void main(){
float a=texture2D(sheet,vUV).a;if(a<.18)discard;
if(opacity<.5 && mod(gl_FragCoord.x+gl_FragCoord.y*2.,5.)>1.)discard;
vec3 c=col*(.54+.46*a);
// Lift the highlights a little more than the shadows: moonlit tops and lit
// glyphs stand out while the dark between them stays dark.
c+=max(c-.32,0.)*.45*lit;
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
  /**
   * Mirror the glyphs drawn since `from` in still water at height `level`:
   * each goes as far below the surface as it stood above it, darker and
   * bluer, rippling, and only where water lies on the line of sight.
   */
  mirror(
    from: number,
    level: number,
    wet: (x: number, z: number) => boolean,
    time: number,
    /** How far nearer the camera a point's reflection shows, per unit of depth. */
    reach = 1,
  ) {
    const a = this.data,
      end = this.count;
    for (let i = from; i < end && this.count < this.cap; i++) {
      const o = i * 10,
        x = a[o],
        y = a[o + 1],
        z = a[o + 2],
        depth = y - level;
      // The camera looks down at 45°, so a point `depth` below the surface
      // shows where the surface lies `depth` nearer the camera.
      if (depth <= 0 || !wet(x, z + depth * reach)) continue;
      // Ripples break the image: some glyphs drop out, the rest sway.
      const wave = Math.sin(depth * 9 - time * 2.4 + x * 3);
      if (wave > 0.82) continue;
      const n = this.count++ * 10;
      a.copyWithin(n, o, o + 10);
      a[n] = x + wave * 0.035;
      a[n + 1] = level - depth;
      a[n + 4] *= 0.3;
      a[n + 5] *= 0.36;
      a[n + 6] *= 0.5;
    }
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
      Math.floor(pavilion.x / 6) == i && Math.floor(pavilion.z / 6) == j,
    tower = Math.floor(keep.x / 6) == i && Math.floor(keep.z / 6) == j,
    north = j * 6 < -18;
  let b = new Batch(tower ? 46000 : hall ? 30000 : north ? 34000 : 22000, mat),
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
      // North of the valley: the bridge, the moat and the fortress ground.
      if (z < -18) {
        northGround(b, x, y, z, pitch, r, pick, low);
        continue;
      }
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
      // The brook: shallow water between pebbles. It parts around a wader.
      const stream = brook(x, z);
      if (stream < 1.22) {
        if (stream < 1)
          b.add(
            x,
            y - 0.06,
            z,
            pitch * 1.9,
            r() < 0.06 ? "'" : stream > 0.8 ? "-" : pick("=~-=~"),
            r() < 0.06 ? 0xd8f0f8 : 0x4f93b0,
            0.7 + 0.35 * r() + 0.2 * (stream > 0.8 ? 1 : 0),
            0.12,
          );
        else
          b.add(
            x,
            y + 0.04,
            z,
            pitch * 1.6,
            pick("oO0.."),
            0x56625f,
            0.4 + 0.35 * r(),
          );
        continue;
      }
      // The Guardian's dais: worn flagstones ringed by ember runes.
      const ring = Math.hypot(x - dais.x, z - dais.z);
      if (ring < dais.r) {
        const rim = ring > dais.r - 0.3,
          rune = ring > 1.95 && ring < 2.25,
          seam = Math.round(ring * 3.2) % 3 === 0;
        b.add(
          x,
          y + 0.03,
          z,
          pitch * 1.5,
          rim ? "#" : rune ? pick("*+x^v=") : seam ? "-" : pick("=#=-"),
          rim ? 0x777b80 : rune ? 0xd2703c : ring < 0.7 ? 0x3a3a3c : 0x5c6066,
          rune ? 0.55 + 0.4 * r() : 0.55 + 0.25 * r(),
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
      // Tall grass grows in meadows; between them lies a dark, close-cropped
      // lawn. None grows by the brook, under the bamboo or among the graves.
      const tall = water || road ? 0 : grass(x, z);
      // The lawn is a close weave of small marks, dim but never a void.
      const lawn = !water && !road && tall <= 0.3;
      b.add(
        x,
        y,
        z,
        pitch * (lawn ? 2.1 : 1.48),
        water ? "~" : pick(road ? "..:-.o-=," : lawn ? "-=:-+=-" : ".:;.!+"),
        water ? 0x2a6873 : road ? 0x6e7082 : lawn ? 0x5a6866 : 0x2f4632,
        k * (lawn ? 0.75 : 1),
      );
      if (water || road || tall < 0.06) continue;
      const blade =
        (0.5 + r() * 0.5) *
        (0.8 +
          0.25 * Math.sin(x * 1.14 - z * 1.71) +
          0.1 * Math.cos(x * 2.4 + z)) *
        (0.3 + 0.75 * tall);
      const light = blade > 0.5 ? 0xa6d052 : 0x5f8a3a,
        angle = 0.3 + 0.14 * Math.sin(z * 1.7 + x) + r() * 0.26;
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
          (0.5 + 0.5 * f) * (0.72 + 0.3 * r()),
          blade * f,
          -angle,
        );
      }
      if (r() < 0.009 * tall)
        b.add(x + angle * blade * 0.55, y + blade, z, 0.165, "*", 0xd8e6a0);
    }
  for (let o of objects) {
    let { x, z, s, type } = o;
    if (type === "pond" || type === "pavilion") continue;
    if (Math.floor(x / 6) != i || Math.floor(z / 6) != j) continue;
    if (fortProp(b, o, r, pick, low)) continue;
    let y = height(x, z);
    const dot = (
      dx: number,
      dy: number,
      dz: number,
      ch: string,
      c: number,
      k = 1,
      size = 0.32,
      rot = 0,
    ) => b.add(x + dx * s, y + dy * s, z + dz * s, size * s, ch, c, k, -1, rot);
    /**
     * A spray of thin leaves hanging from a stem: each node puts out a leaf
     * on either side, turned to follow the stem as the camera sees it.
     */
    const spray = (
      ox: number,
      oy: number,
      oz: number,
      a: number,
      reach: number,
      leaves: number,
      lit: number,
      shade: number,
      glow: number,
    ) => {
      for (let q = 1; q <= leaves; q++) {
        const t = q / leaves,
          d = reach * t,
          dx = Math.cos(a) * d,
          dz = Math.sin(a) * d,
          dy = 0.3 * t - 0.85 * t * t * reach;
        // Screen direction of the stem: x across, depth and height share y.
        const stem = Math.atan2(
          (0.3 - 1.7 * t * reach - Math.sin(a) * reach) * 0.7071,
          Math.cos(a) * reach,
        );
        const size = 0.36 * (1.1 - 0.5 * t);
        for (const side of [-1, 1]) {
          // Shift each leaf half its length out along itself, so the pair
          // opens like a V from the stem instead of crossing in an X.
          const out = stem + side * 0.62,
            half = size * 0.42;
          dot(
            ox + dx + Math.cos(out) * half,
            oy + dy + (Math.sin(out) * half) / 0.7071,
            oz + dz,
            "|",
            (q + side) % 3 ? lit : shade,
            glow * (0.6 + 0.5 * t) * (0.8 + 0.4 * r()),
            size,
            out - Math.PI / 2,
          );
        }
      }
    };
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
      // A rounded crown made of short leaf sprays: dark ones inside, teal
      // ones on the surface, all leaning out and down like the footage.
      const sprays = low ? 18 : 40;
      for (let n = 0; n < sprays; n++) {
        const a = r() * 6.28,
          e = r() * 1.4 - 0.4,
          inner = n < sprays * 0.35,
          R = inner ? 0.7 : 1.35;
        spray(
          Math.cos(a) * R * Math.cos(e),
          4 + R * 0.65 * Math.sin(e),
          Math.sin(a) * R * Math.cos(e),
          a + (r() - 0.5) * 0.8,
          0.6 + r() * 0.5,
          low ? 4 : 6,
          inner ? 0x2a6e64 : 0x58d8c0,
          inner ? 0x1d4a44 : 0x2a6e64,
          inner ? 0.75 : 0.9 + 0.3 * r(),
        );
      }
    } else if (type == "bamboo") {
      // A clump of jointed stalks, each crowned with leaf sprays.
      const stalks = 3 + Math.floor(r() * 3);
      for (let n = 0; n < stalks; n++) {
        const a = r() * 6.28,
          d = 0.1 + r() * 0.24,
          ox = Math.cos(a) * d,
          oz = Math.sin(a) * d,
          tall = 4.4 + r() * 2.4,
          lx = (r() - 0.5) * 0.5,
          lz = (r() - 0.5) * 0.4,
          joint = 0.7 + r() * 0.25;
        for (let h = 0; h < tall; h += 0.13) {
          const u = h / tall,
            node = h % joint < 0.13;
          for (const t of [-1, 1])
            dot(
              ox + lx * u * u + t * 0.045,
              h,
              oz + lz * u * u,
              node ? "=" : "|",
              node ? 0xc6d89a : u > 0.45 ? 0x86b062 : 0x5e8a4c,
              (node ? 1 : 0.72 + 0.2 * u) * (t < 0 ? 1 : 0.8),
              0.3,
            );
        }
        for (let q = 0; q < (low ? 3 : 6); q++)
          spray(
            ox + lx,
            tall * (0.62 + 0.36 * r()),
            oz + lz,
            r() * 6.28,
            0.7 + r() * 0.6,
            low ? 4 : 6,
            0x6ce0a0,
            0x2f7a5a,
            0.95 + 0.3 * r(),
          );
      }
    } else if (type == "grave") {
      // An upright stone slab, a little askew, worn marks on its face and moss on top.
      const lean = (r() - 0.5) * 0.3;
      for (let h = 0; h < 1.36; h += 0.1)
        for (let t = -2; t <= 2; t++) {
          const face = t === 0 && h > 0.35 && h < 1.1,
            top = h > 1.25;
          dot(
            t * 0.12 + lean * h,
            h,
            0,
            top ? "^" : face ? pick("+|=") : "#",
            top ? 0x7a9a6a : face ? 0x454b52 : 0xa0a6ac,
            (top ? 0.95 : 0.75) + 0.07 * t,
            0.28,
          );
        }
      for (let t = -3; t <= 3; t++)
        for (const d of [0, 0.12])
          dot(t * 0.11, 0.04, 0.1 + d, "=", 0x6b7076, 0.85, 0.28);
    } else if (type == "stele") {
      // An inscribed stone: a tall slab on a plinth, rows of cut words on its
      // face, lichen on the shoulders.
      for (let h = 0; h < 1.75; h += 0.1)
        for (let t = -3; t <= 3; t++) {
          const edge = Math.abs(t) === 3,
            top = h > 1.62,
            words = !edge && !top && h > 0.35 && Math.round(h * 10) % 2 === 0;
          dot(
            t * 0.1,
            h,
            0,
            top ? "^" : words ? pick("=-+=") : "#",
            top ? 0x7a9a6a : words ? 0x464c54 : 0xb0b6bc,
            (top ? 0.95 : words ? 0.9 : 0.72) + (edge ? -0.12 : 0.04 * t),
            0.27,
          );
        }
      for (let t = -4; t <= 4; t++)
        for (const d of [0, 0.12])
          dot(t * 0.1, 0.05, 0.1 + d, "=", 0x6b7076, 0.9, 0.28);
    } else if (type == "toro") {
      // A stone lantern: foot, post, a fire box that still glows, a hat.
      for (let h = 0; h < 1.75; h += 0.11) {
        const box = h > 0.95 && h < 1.3,
          hat = h >= 1.3,
          half = hat
            ? 3 - Math.min(3, Math.round((h - 1.3) / 0.11))
            : box
              ? 2
              : h < 0.25
                ? 3
                : 1;
        for (let t = -half; t <= half; t++) {
          const fire = box && Math.abs(t) < 2;
          dot(
            t * 0.1,
            h,
            0,
            fire ? "#" : hat ? "^" : "=",
            fire ? 0xffb35c : 0x7d8287,
            fire ? 1.25 : 0.75 + 0.05 * t,
            0.26,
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
  for (const g of fortGates)
    if (Math.floor(g.x / 6) == i && Math.floor(g.z / 6) == j)
      fortGate(b, g, low);
  if (hall) building(b, low);
  if (tower) keepHall(b, low);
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
      // A dark underlay, so no grass shows through, streaked with pale
      // dashes running down the tiles like the roof in the footage.
      const iX = Math.round(X / step),
        iZ = Math.round(Z / step),
        streak = (((iX - iZ) % 4) + 4) % 4 === 0 && (iX + iZ) % 3 !== 0;
      at(X, y - 0.06, Z, "#", 0x1e2230, 0.7, 0.3);
      at(
        X,
        y,
        Z,
        eave ? "=" : streak ? "/" : row ? "#" : ".",
        eave ? 0x8c909c : streak ? 0xa4b2e6 : row ? 0x3a4256 : 0x2a3142,
        (streak ? 0.7 : 0.62) + 0.3 * (1 - across) + (Z < 0 ? 0.08 : -0.05),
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
  /** Every fire that lights the ground, and the eight nearest the camera that the shader takes. */
  fires: T.Vector3[] = [];
  glows: T.Vector3[] = [];
  /** Lightning leaping from a struck foe to the next: where from, to whom, when. */
  arcs: { x: number; z: number; id: number; born: number }[] = [];
  dynamic: Batch;
  /** Glyph marks left by blows, and the render time they are measured from. */
  marks: Marks;
  now = 0;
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
  /**
   * The camera's elevation. Play is seen from 45°; a close-up lowers it
   * toward 30°, so a figure stands tall as in the reference footage.
   */
  sinT = Math.SQRT1_2;
  /** The camera is in close (a vigil shot): figures draw finer detail. */
  near = false;
  /** Share of the full drawing resolution; lowered to hold 60 fps. */
  scale = 1;
  cosT = Math.SQRT1_2;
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
    } else {
      this.soft = canvas.getContext("2d");
      canvas.before(this.bg);
      this.bg.style.cssText =
        "position:fixed;inset:0 auto auto 0;width:auto;height:auto;will-change:transform;pointer-events:none";
    }
    // Every fixed flame in the valley: lanterns, the pavilion's paper
    // lanterns, the stone lanterns at the graves. z is how strongly each glows.
    const turn = pavilion.turn,
      eave = (X: number) =>
        new T.Vector3(
          pavilion.x +
            X * Math.cos(turn) -
            (pavilion.d + 0.12) * Math.sin(turn),
          pavilion.z +
            X * Math.sin(turn) +
            (pavilion.d + 0.12) * Math.cos(turn),
          0.7,
        ),
      fires = [
        ...lamps.map((l) => new T.Vector3(l.x, l.z, 1)),
        eave(-pavilion.w * 0.55),
        eave(pavilion.w * 0.55),
        ...objects
          .filter((o) => o.type === "toro")
          .map((o) => new T.Vector3(o.x, o.z, 0.55)),
        ...objects
          .filter((o) => o.type === "torch")
          .map((o) => new T.Vector3(o.x, o.z, 0.9)),
      ],
      glows = Array.from({ length: 8 }, () => new T.Vector3(0, 0, 0));
    this.fires = fires;
    this.glows = glows;
    const sheet = atlas(),
      material = (saturation: number, gain: number) =>
        new T.ShaderMaterial({
          uniforms: {
            clock: { value: 0 },
            player: { value: new T.Vector2() },
            lights: { value: glows },
            // The light the fighter carries: cool, or the colour of a bound element.
            carry: { value: new T.Vector3(0.2, 0.32, 0.48) },
            // Only the valley takes the light; the figures keep their own glow.
            lit: { value: saturation < 1 ? 1 : 0 },
            sheet: { value: sheet },
            grade: { value: new T.Vector2(saturation, gain) },
          },
          vertexShader: vert,
          fragmentShader: frag,
        });
    this.mat = material(B.grade.saturation, B.grade.gain);
    this.figureMat = material(1, 1);
    // Room for every figure plus a dodge's afterimages.
    // Room for the figures, their auras and their reflections in water.
    this.dynamic = new Batch(52000, this.figureMat);
    this.marks = new Marks();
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
      g.fillStyle = "#0e1015";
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
      const { saturation, gain } = B.grade;
      for (let [x, y, d, size, id, R, G, Bl, rot] of list) {
        let f = Math.max(5, Math.round(size * s * 0.86));
        // Graded like the WebGL valley, so the flat fallback is not garish.
        const l = 0.299 * R + 0.587 * G + 0.114 * Bl;
        R = (l + saturation * (R - l)) * gain;
        G = (l + saturation * (G - l)) * gain;
        Bl = (l + saturation * (Bl - l)) * gain;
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
          (Math.min(255, k * Bl + 8) & 240) +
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
      this.gl.setPixelRatio(
        Math.min(devicePixelRatio, this.low ? 1 : 1.6) * this.scale,
      );
      this.gl.setSize(innerWidth, innerHeight, false);
      if (this.low) {
        this.glow?.dispose();
        this.glow = undefined;
      } else {
        this.glow ??= new Glow();
        const size = this.gl.getDrawingBufferSize(new T.Vector2());
        this.glow.size(size.x, size.y);
      }
      // Between glyphs the floor shows the dim night of the footage, not a
      // void. The glyph shaders write colour as is; drawn straight to the
      // screen the clear colour is converted to match, but cleared into the
      // glow's buffer it is not, so there it is given as it should appear.
      this.gl.setClearColor(
        this.glow
          ? new T.Color().setRGB(
              14 / 255,
              16 / 255,
              21 / 255,
              T.LinearSRGBColorSpace,
            )
          : new T.Color(0x0e1015),
      );
    }
    Object.assign(this.camera, {
      left: -this.width / 2,
      right: this.width / 2,
      top: this.depth / 2,
      bottom: -this.depth / 2,
    });
    this.camera.updateProjectionMatrix();
  }
  /** Draws at a share of the full resolution (glyphs stay where they are). */
  sharpen(scale: number) {
    if (this.soft || scale === this.scale) return;
    this.scale = scale;
    this.resize();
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
          ((p.z - this.center.z) * this.sinT -
            (height(p.x, p.z) + h) * this.cosT) /
            this.depth),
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
    /** Mode Lihat moves the camera away from the ronin by this much. */
    pan: V = pos(0, 0),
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
    const aheadX = p.x + pan.x + velocity.x * B.cameraAhead;
    const aheadZ = p.z + pan.z - 1.04 + velocity.z * B.cameraAhead;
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
    // Closer in, the camera comes down: 45° at play distance, 30° up close.
    const tilt = this.soft
      ? Math.PI / 4
      : Math.PI / 4 - (Math.PI / 12) * clamp((magnification - 1.3) / 1.2, 0, 1);
    this.sinT = Math.sin(tilt);
    this.cosT = Math.cos(tilt);
    this.near = !this.soft && magnification > 1.3;
    this.camera.position.set(c.x, 45.25 * this.sinT, c.z + 45.25 * this.cosT);
    this.camera.lookAt(c.x, 0, c.z);
    for (const m of [this.mat, this.figureMat]) {
      m.uniforms.clock.value = time;
      m.uniforms.player.value.set(p.x, p.z);
    }
    // The shader takes eight fires: the ones nearest the camera.
    const near = [...this.fires].sort(
      (a, b) =>
        Math.hypot(a.x - c.x, a.y - c.z) - Math.hypot(b.x - c.x, b.y - c.z),
    );
    this.glows.forEach((g, i) => (near[i] ? g.copy(near[i]) : g.set(0, 0, 0)));
    {
      const live = game?.element && game.bound > 0 ? game.element : null,
        roll = action === "dodge",
        k = roll ? 0.8 : live ? Math.min(1, game!.bound / 1.5) * 1.6 : 0,
        to = tints[roll ? "roh" : (live ?? "es")],
        cool = [0.2, 0.32, 0.48];
      this.mat.uniforms.carry.value.set(
        cool[0] + (to[0] - cool[0]) * k,
        cool[1] + (to[1] - cool[1]) * k,
        cool[2] + (to[2] - cool[2]) * k,
      );
    }
    // Chunks stream in under a time budget so walking never hitches. A chunk
    // in view with nothing to stand in for it builds at once. A change of
    // detail, or a chunk just beyond the view, waits for a frame with time to
    // spare, and the other detail stands in meanwhile.
    const start = performance.now(),
      spare = () => performance.now() - start < 2.5;
    let seen = new Set<string>(),
      keep = new Set<string>();
    for (let i = -5; i <= 4; i++)
      for (let j = -11; j <= 4; j++) {
        let dx = Math.abs(i * 6 + 3 - c.x),
          dz = Math.abs(j * 6 + 3 - c.z),
          reach = (this.depth * 0.5) / this.sinT + 10;
        if (dx > this.width / 2 + 11.9 || dz > reach + 6) continue;
        const ahead = dx > this.width / 2 + 5.9 || dz > reach;
        let low = this.low || Math.hypot(dx, dz) > 14,
          key = i + "," + j + low,
          other = i + "," + j + !low,
          b = this.chunks.get(key);
        if (!b && (spare() || (!ahead && !this.chunks.has(other)))) {
          b = chunk(i, j, this.mat, low);
          this.chunks.set(key, b);
          this.scene.add(b.mesh);
        }
        if (ahead) {
          if (b) keep.add(key);
          continue;
        }
        if (!b) b = this.chunks.get((key = other))!;
        seen.add(key);
        b.mesh.visible = true;
      }
    for (let [key, b] of this.chunks)
      if (!seen.has(key)) {
        b.mesh.visible = false;
        if (this.chunks.size > 85 && !keep.has(key)) {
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
      // A haunt asleep shows only a sign of itself.
      if (e.hp > 0 && asleep(e)) {
        this.sign(e, time);
        continue;
      }
      const role: Role = roleOf(e),
        look: Look = {
          flash: e.hp > 0 ? e.flash > 0 : e.deathAge < 0.08,
          // A body lies dark where it fell, then crumbles back into the valley.
          // A haunt gathers out of dust as it rises or steps from the bamboo.
          dissolve:
            e.hp > 0
              ? e.phase === "rise"
                ? clamp(e.timer / B.lair.rise, 0, 1) * 0.9
                : e.phase === "stir"
                  ? clamp(e.timer / B.ambush.stir, 0, 1) * 0.85
                  : 0
              : clamp((e.deathAge - B.corpse.linger) / B.corpse.fade, 0, 1),
          dim: e.hp > 0 ? 1 : 0.74,
          grip: true,
          // An archer's string comes back as its aim fills.
          draw:
            e.phase === "aim"
              ? clamp((1 - e.timer / B.arrow.aim) * 1.6, 0, 1)
              : 0,
          // Fire still on it, or frost.
          aura:
            e.hp > 0 && e.burn > 0
              ? "api"
              : e.hp > 0 && e.chill > 0
                ? "es"
                : undefined,
          auraK: e.burn > 0 ? 0.45 : 0.5,
          low: this.low,
        };
      const from = b.count;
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
        this.water(from, e.x, e.z, time);
        continue;
      }
      // The nodachi swings in the Guardian's sweep; an archer's rest is the
      // bow coming down after the shot.
      const pattern = e.pattern as Pattern,
        stroke = (pattern === "nodachi" ? "sweep" : pattern) as
          | "claw"
          | "sweep"
          | "pulse"
          | "lunge"
          | "volley",
        act: Motion["act"] =
          e.phase === "aim"
            ? { kind: "aim", p: 1 - e.timer / B.arrow.aim }
            : e.phase === "dash"
              ? {
                  kind: "dash",
                  p: 1 - e.dash / (B.lunge.reach / B.lunge.speed),
                }
              : e.phase === "wind"
                ? { kind: stroke, p: 1 - e.timer / B[pattern].wind }
                : e.phase === "recover" && e.type === "archer"
                  ? { kind: "aimRest", p: 1 - e.timer / B.arrow.rest }
                  : e.phase === "recover"
                    ? {
                        kind: `${stroke}Rest` as const,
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
      this.water(from, e.x, e.z, time);
    }
    this.now = time;
    this.marks.draw(this.dynamic, time);
    // The dais runes smoulder while the Guardian stands, and flare in its rage.
    const guardian = enemies.find((e) => e.id === 5 && e.hp > 0);
    if (guardian) this.runes(time, guardian.enraged);
    this.bolts(enemies, time);
    // The seal hangs across the bridge until the Guardian falls; arrows fly.
    if (game?.sealed && Math.abs(c.z + 18) < 16) sealWall(b, time);
    for (const a of game?.arrows ?? [])
      if (dist(a, c) < 18) arrowGlyphs(b, a, time);
    if (game) {
      const form = game.form,
        fade = game.fade;
      for (let a of game.shades) {
        const from = b.count;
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
            kind: game.p.id as Look["kind"],
          },
          dt,
          false,
          nearest(enemies, a, 6),
        );
        this.water(from, a.x, a.z, time);
      }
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
        { grip: false, dim: 0.85, kind: game.p.id as Look["kind"] },
      );
      b.end();
      this.present();
      return;
    }
    const kit = game?.kit,
      kind = (game?.p.id ?? "ronin") as Look["kind"],
      // The monk's heavy blow turns him all the way round with the staff.
      spin =
        action === "heavy" && kit?.heavy.round
          ? ease(
              clamp(
                (clock - kit.heavy.start * 0.5) /
                  (kit.heavy.active + kit.heavy.start * 0.9),
                0,
                1,
              ),
            ) *
            Math.PI *
            2
          : 0,
      facing = game?.visualDir ?? dir,
      // A bound element wraps the fighter and colours the light it carries;
      // a roll sheds blue spirit instead, for as long as it lasts.
      bound = game?.element && game.bound > 0 ? game.element : null,
      rolling = action === "dodge",
      cloak: Aura | undefined = rolling ? "roh" : (bound ?? undefined),
      cloakK = rolling
        ? Math.sin(Math.PI * clamp(clock / (kit ?? B).dodge.end, 0, 1))
        : bound
          ? Math.min(1, game!.bound / 1.5)
          : 0,
      turned = spin
        ? pos(
            facing.x * Math.cos(spin) - facing.z * Math.sin(spin),
            facing.x * Math.sin(spin) + facing.z * Math.cos(spin),
          )
        : facing;
    const busy =
      action === "light" ||
      action === "heavy" ||
      action === "dodge" ||
      action === "hit";
    const mirrorFrom = b.count;
    this.animate(
      "hero",
      "hero",
      p,
      turned,
      {
        t: time,
        walk: busy ? 0 : 1,
        gait: 0,
        lean: game?.lean ?? 0,
        twin: kind === "kunoichi",
        act:
          action === "light"
            ? {
                kind: "light",
                p: clock / (kit ?? B).light.end,
                combo: game?.combo ?? 0,
              }
            : action === "heavy"
              ? { kind: "heavy", p: clock / (kit ?? B).heavy.end }
              : age >= 0 && age < 1.2
                ? { kind: "cast", p: age / 1.2 }
                : undefined,
        roll: action === "dodge" ? clock / (kit ?? B).dodge.end : 0,
        hit: action === "hit" ? clamp(1 - clock / 0.22, 0, 1) : 0,
        hitFrom:
          action === "hit"
            ? struck(enemies, p, game?.visualDir ?? dir)
            : undefined,
        relaxed: !!game && !game.inCombat && game.age < 0,
      },
      {
        flash: action === "hit",
        kind,
        aura: cloak,
        auraK: cloakK,
        low: this.low,
      },
      dt,
      true,
      // The hero glances at the closest threat; with none he looks into turns.
      nearest(enemies, p, 8),
    );
    this.water(mirrorFrom, p.x, p.z, time);
    b.end();
    this.present();
  }
  /**
   * Leave a mark for a blow: an enemy's claw, sweep or pulse where it lands,
   * the ronin's cut or cleave on what he hit, a spirit's tell as it answers.
   */
  mark(msg: string, v: V & { dir?: V; pattern?: string }, n: number, from: V) {
    if (msg === "impact" && v.dir && v.pattern)
      this.marks.add(
        v.pattern === "nodachi" ? "sweep" : (v.pattern as "claw"),
        v,
        v.dir.x,
        v.dir.z,
        this.now,
      );
    else if (msg === "chain")
      this.arcs.push({ x: v.x, z: v.z, id: n, born: this.now });
    // The lunge rakes the ground along the line it will cross.
    else if (msg === "lunge" && v.dir)
      this.marks.add(
        "claw",
        pos(v.x + v.dir.x * 3, v.z + v.dir.z * 3),
        v.dir.x,
        v.dir.z,
        this.now,
      );
    else if (msg === "riposte" && v.dir)
      this.marks.add("tell", v, v.dir.x, v.dir.z, this.now);
    else if (msg === "hit")
      this.marks.add(
        n >= B.heavy.power * 0.9 ? "cleave" : "cut",
        v,
        v.x - from.x,
        v.z - from.z,
        this.now,
      );
  }
  /** A figure standing by open water is mirrored in it (not on low quality). */
  water(from: number, x: number, z: number, time: number) {
    if (!this.low && byWater(x, z))
      this.dynamic.mirror(
        from,
        waterLevel(x, z),
        wet,
        time,
        this.cosT / this.sinT,
      );
  }
  /** Lightning leaping between foes: a jagged line redrawn as it flickers. */
  bolts(enemies: any[], time: number) {
    this.arcs = this.arcs.filter((a) => time - a.born < 0.3);
    for (const a of this.arcs) {
      const to = enemies.find((e) => e.id === a.id);
      if (!to) continue;
      const seed = Math.floor(time / 0.04),
        n = 9;
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          jag = i === 0 || i === n ? 0 : 1,
          h = Math.sin((seed * 31 + i * 7) * 12.9898) * 43758.5453,
          r = h - Math.floor(h);
        this.dynamic.add(
          a.x + (to.x - a.x) * f + (r - 0.5) * 0.5 * jag,
          1.25 + Math.sin(f * Math.PI) * 0.4 + (r - 0.5) * 0.35 * jag,
          a.z + (to.z - a.z) * f + (0.5 - r) * 0.3 * jag,
          0.2,
          r > 0.66 ? "/" : r > 0.33 ? "\\" : "|",
          i % 3 ? 0xdaff4a : 0xfbffc2,
          2.4 * (1 - (time - a.born) / 0.3),
        );
      }
    }
  }
  /** What a sleeping haunt lets show: embers over its grave, eyes in the bamboo. */
  sign(e: V & { phase: string; id: number }, time: number) {
    const b = this.dynamic,
      y = height(e.x, e.z);
    if (e.phase === "dormant") {
      for (let i = 0; i < 7; i++) {
        const k = (time * 0.32 + i / 7) % 1;
        b.add(
          e.x + Math.sin(i * 2.4 + time * 0.8) * 0.26,
          y + 0.1 + k * 1.2,
          e.z + Math.cos(i * 1.7) * 0.2,
          0.16,
          i % 2 ? "'" : ".",
          0xff5951,
          0.95 * (1 - k),
        );
      }
      return;
    }
    // The eyes open now and then, never for long.
    if (Math.sin(time * 1.3 + e.id) < 0.6) return;
    for (const side of [-1, 1])
      b.add(e.x + side * 0.1, y + 1.4, e.z, 0.13, "*", 0xff5951, 1.5);
  }
  /** The ring of runes on the Guardian's dais, lit from within. */
  runes(time: number, rage: boolean) {
    const n = 44,
      glyphs = "*+x^v=";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        x = dais.x + Math.cos(a) * 2.1,
        z = dais.z + Math.sin(a) * 2.1,
        k = rage
          ? 1.2 + 0.5 * Math.sin(time * 7 - i * 0.6)
          : 0.4 + 0.12 * Math.sin(time * 2 + i);
      this.dynamic.add(
        x,
        height(x, z) + 0.07,
        z,
        0.25,
        glyphs[i % glyphs.length],
        rage ? 0xff8a3c : 0xd2703c,
        k,
      );
    }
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
      near: this.near,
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
