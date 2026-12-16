import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Clothes for the CC0 Quaternius mannequins (Universal Animation Library),
 * modelled in bind pose around each mannequin's measured body and skinned
 * to its own skeleton, so every garment follows the animation clips.
 * Sizes in the tables come from the meshes: the male stands 1.83 m, the
 * female 1.81 m, both facing +Z with their left hand on +X.
 */

/** Joint names by role: UAL 1 uses Rigify DEF-*, UAL 2 the UE layout. */
const NAMES: Record<string, string[]> = {
  hips: ["DEF-hips", "pelvis"],
  spine1: ["DEF-spine.001", "spine_01"],
  spine2: ["DEF-spine.002", "spine_02"],
  spine3: ["DEF-spine.003", "spine_03"],
  neck: ["DEF-neck", "neck_01"],
  head: ["DEF-head", "Head"],
};
for (const [role, rigify, ue] of [
  ["clav", "shoulder", "clavicle"],
  ["arm", "upper_arm", "upperarm"],
  ["fore", "forearm", "lowerarm"],
  ["hand", "hand", "hand"],
  ["thigh", "thigh", "thigh"],
  ["shin", "shin", "calf"],
  ["foot", "foot", "foot"],
  ["toe", "toe", "ball"],
]) {
  NAMES[role + ".L"] = [`DEF-${rigify}.L`, `${ue}_l`];
  NAMES[role + ".R"] = [`DEF-${rigify}.R`, `${ue}_r`];
}
// GLTFLoader drops dots and spaces from node names.
const plain = (n: string) => n.replace(/[\s.:/[\]]/g, "");

export type Side = "L" | "R";
type W = Map<number, number>;

export class Rig {
  readonly skeleton: T.Skeleton;
  /** Bind matrix for garments modelled in metres (see constructor). */
  readonly bindW: T.Matrix4;
  private byName = new Map<string, number>();
  private rest: T.Vector3[];
  private parts = new Map<T.Material, T.BufferGeometry[]>();
  constructor(readonly body: T.SkinnedMesh) {
    this.skeleton = body.skeleton;
    this.skeleton.bones.forEach((b, i) => this.byName.set(plain(b.name), i));
    let top: T.Object3D = body;
    while (top.parent) top = top.parent;
    top.updateMatrixWorld(true);
    // Meshopt quantizes positions and folds the scale back into the
    // inverse bind matrices, so mesh space is not metres. Garments are
    // modelled in metres in the rest pose; their bind matrix undoes the
    // rest pose's mesh-to-metres map.
    const hips = this.skeleton.bones[this.i("hips")],
      toMetres = new T.Matrix4()
        .multiplyMatrices(
          hips.matrixWorld,
          this.skeleton.boneInverses[this.i("hips")],
        )
        .multiply(body.bindMatrix);
    this.bindW = body.bindMatrix.clone().multiply(toMetres.invert());
    this.rest = this.skeleton.bones.map((b) =>
      new T.Vector3().setFromMatrixPosition(b.matrixWorld),
    );
  }
  /** Bone index for a role such as "fore.L". */
  i(role: string) {
    for (const n of NAMES[role] ?? []) {
      const k = this.byName.get(plain(n));
      if (k !== undefined) return k;
    }
    throw new Error("no joint for " + role);
  }
  /** Joint position in the rest pose, in metres. */
  at(role: string) {
    return this.rest[this.i(role)].clone();
  }
  /** Queues a garment (modelled in metres) for this skeleton. */
  wear(geometry: T.BufferGeometry, material: T.Material) {
    const list = this.parts.get(material) ?? [];
    list.push(geometry);
    this.parts.set(material, list);
  }
  /** One skinned mesh per material: a dressed figure costs few draw calls. */
  done() {
    const out = new Map<T.Material, T.SkinnedMesh[]>();
    for (const [material, list] of this.parts) {
      const merged = list.length > 1 ? mergeGeometries(list) : list[0];
      for (const g of merged ? [merged] : list) {
        const m = new T.SkinnedMesh(g, material);
        m.position.copy(this.body.position);
        m.quaternion.copy(this.body.quaternion);
        m.scale.copy(this.body.scale);
        m.castShadow = !(material as T.ShaderMaterial).isShaderMaterial;
        m.receiveShadow = true;
        m.frustumCulled = false;
        this.body.parent!.add(m);
        m.bind(this.skeleton, this.bindW);
        out.set(material, [...(out.get(material) ?? []), m]);
      }
    }
    this.parts.clear();
    return out;
  }
  /** Bones whose names match, with their rest rotations (finger poses). */
  rested(match: RegExp) {
    return this.skeleton.bones
      .filter((b) => match.test(plain(b.name)))
      .map((b) => [b, b.quaternion.clone()] as const);
  }
  /** Eases bones back toward their rest rotation after a clip is applied. */
  calm(amounts: [role: string, share: number][]) {
    const held = amounts.map(([role, share]) => {
      const b = this.skeleton.bones[this.i(role)];
      return [b, b.quaternion.clone(), share] as const;
    });
    return () => {
      for (const [b, q, s] of held) b.quaternion.slerp(q, s);
    };
  }
}

const one = (b: number): W => new Map([[b, 1]]);
function blend(...parts: [W, number][]): W {
  const m: W = new Map();
  for (const [w, f] of parts)
    if (f > 0) for (const [b, v] of w) m.set(b, (m.get(b) ?? 0) + v * f);
  return m;
}
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Smoothstep that also runs downhill when a > b. */
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/**
 * Weights along a chain: bone k owns s from marks[k] to marks[k + 1] and
 * hands over to its neighbour within `soft` of each joint. Marks rise.
 */
function chain(bones: number[], marks: number[], s: number, soft = 0.06) {
  let k = 0;
  while (k + 1 < bones.length && s >= marks[k + 1]) k++;
  const w: W = new Map();
  if (k > 0 && s - marks[k] < soft) {
    const f = 0.5 + (s - marks[k]) / (2 * soft);
    w.set(bones[k], f).set(bones[k - 1], 1 - f);
  } else if (k + 1 < bones.length && marks[k + 1] - s < soft) {
    const f = 0.5 + (marks[k + 1] - s) / (2 * soft);
    w.set(bones[k], f).set(bones[k + 1], 1 - f);
  } else w.set(bones[k], 1);
  return w;
}
function pack(w: W): [number[], number[]] {
  const e = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4),
    sum = e.reduce((s, [, v]) => s + v, 0) || 1,
    i = [0, 0, 0, 0],
    v = [0, 0, 0, 0];
  e.forEach(([b, x], k) => {
    i[k] = b;
    v[k] = x / sum;
  });
  return [i, v];
}
/** Knife pleats: 0 at each fold, rising to 1 at the next. */
const pleat = (a: number, n: number) => {
  const f = (a / (Math.PI * 2)) * n;
  return f - Math.floor(f);
};

/** One cross-section of a loft, in bind space. */
export interface Ring {
  c: T.Vector3;
  /** Section axes; x × y points along the loft, which keeps normals out. */
  x: T.Vector3;
  y: T.Vector3;
  at: (a: number) => [number, number];
  w: (a: number) => W;
  /** Extra height for this point (the hakama's raised back board). */
  lift?: (a: number) => number;
  /** 0..1 fold shadow baked into the vertex colour. */
  shade?: (a: number) => number;
}

/** Cloth surface through rings; u wraps `uRepeat` times, v runs in metres. */
export function loft(rings: Ring[], seg: number, uRepeat: number, vM = 0.3) {
  const cols = seg + 1,
    n = rings.length * cols,
    pos = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    col = new Float32Array(n * 3),
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4),
    p = new T.Vector3();
  let v = 0;
  rings.forEach((r, k) => {
    if (k) v += r.c.distanceTo(rings[k - 1].c) / vM;
    for (let j = 0; j < cols; j++) {
      const a = ((j % seg) / seg) * Math.PI * 2,
        [px, py] = r.at(a),
        o = k * cols + j,
        s = r.shade ? r.shade(a) : 1,
        [bi, bw] = pack(r.w(a));
      p.copy(r.c).addScaledVector(r.x, px).addScaledVector(r.y, py);
      if (r.lift) p.y += r.lift(a);
      pos.set([p.x, p.y, p.z], o * 3);
      uv.set([(j / seg) * uRepeat, v], o * 2);
      col.set([s, s, s], o * 3);
      si.set(bi, o * 4);
      sw.set(bw, o * 4);
    }
  });
  const index: number[] = [];
  for (let k = 0; k + 1 < rings.length; k++)
    for (let j = 0; j < seg; j++) {
      const a = k * cols + j,
        c = a + cols;
      index.push(a, a + 1, c, a + 1, c + 1, c);
    }
  const g = skinned(pos, si, sw);
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam column repeats the first: share one normal so no crease shows.
  const nr = g.attributes.normal as T.BufferAttribute;
  for (let k = 0; k < rings.length; k++) {
    const a = k * cols,
      b = a + seg,
      x = nr.getX(a) + nr.getX(b),
      y = nr.getY(a) + nr.getY(b),
      z = nr.getZ(a) + nr.getZ(b),
      l = Math.hypot(x, y, z) || 1;
    nr.setXYZ(a, x / l, y / l, z / l);
    nr.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

function skinned(pos: Float32Array, si: Uint16Array, sw: Float32Array) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  return g;
}

/** Hem turned back on itself: cloth reads as cloth, not as a skin. */
function fold(r: Ring, back: T.Vector3): Ring {
  return {
    ...r,
    c: r.c.clone().add(back),
    at: (a) => {
      const [x, y] = r.at(a),
        l = Math.hypot(x, y) || 1,
        k = Math.max(0, l - 0.012) / l;
      return [x * k, y * k];
    },
    shade: () => 0.35,
    lift: undefined,
  };
}

/** Gives a rigid prop's geometry (already in bind space) to one bone. */
export function rigid(g: T.BufferGeometry, bone: number) {
  const n = g.attributes.position.count,
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) {
    si[k * 4] = bone;
    sw[k * 4] = 1;
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  return g;
}

/** Ribbon laid along a path on the body (kimono collar). */
function ribbon(
  pts: T.Vector3[],
  nor: T.Vector3[],
  w0: number,
  w1: number,
  out: number,
  weigh: (p: T.Vector3) => W,
) {
  const n = pts.length,
    pos = new Float32Array(n * 6),
    norm = new Float32Array(n * 6),
    uv = new Float32Array(n * 4),
    col = new Float32Array(n * 6).fill(1),
    si = new Uint16Array(n * 8),
    sw = new Float32Array(n * 8),
    t = new T.Vector3(),
    s = new T.Vector3(),
    q = new T.Vector3();
  let len = 0;
  for (let k = 0; k < n; k++) {
    t.subVectors(
      pts[Math.min(n - 1, k + 1)],
      pts[Math.max(0, k - 1)],
    ).normalize();
    s.crossVectors(nor[k], t).normalize();
    if (k) len += pts[k].distanceTo(pts[k - 1]);
    const [bi, bw] = pack(weigh(pts[k]));
    [w0, w1].forEach((w, e) => {
      const o = k * 2 + e;
      q.copy(pts[k]).addScaledVector(nor[k], out).addScaledVector(s, w);
      pos.set([q.x, q.y, q.z], o * 3);
      norm.set([nor[k].x, nor[k].y, nor[k].z], o * 3);
      uv.set([e, len / 0.06], o * 2);
      si.set(bi, o * 4);
      sw.set(bw, o * 4);
    });
  }
  const index: number[] = [];
  for (let k = 0; k + 1 < n; k++) {
    const a = k * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = skinned(pos, si, sw);
  g.setAttribute("normal", new T.BufferAttribute(norm, 3));
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  g.setAttribute("color", new T.BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1);

/** Body measurements for one mannequin, rows run from the top down. */
export interface Fit {
  /** Kimono body: [y, half width, half depth, centre z]. */
  top: number[][];
  /** Sleeve along the arm: [reach, radius, hanging pocket]. */
  sleeve: number[][];
  /** Skirt from the waist: [y, half width, half depth, centre z, pleat depth]. */
  skirt: number[][];
  /** Head wrap or hair cap: [y, half width, half depth, centre z]. */
  head: number[][];
}

/** Rigify and UE spines both run hips → neck. */
function spineOf(rig: Rig) {
  const roles = ["hips", "spine1", "spine2", "spine3", "neck", "head"],
    bones = roles.map((r) => rig.i(r)),
    marks = roles.map((r) => rig.at(r).y);
  return (y: number, soft = 0.07) => chain(bones, marks, y, soft);
}
function legOf(rig: Rig, side: Side) {
  const roles = ["thigh", "shin", "foot"].map((r) => `${r}.${side}`),
    bones = roles.map((r) => rig.i(r)),
    marks = roles.map((r) => -rig.at(r).y);
  return (y: number) => chain(bones, marks, -y, 0.08);
}

/** Kimono body down the torso, yoke weighted to the shoulders. */
export function kimonoBody(rig: Rig, fit: Fit) {
  const spine = spineOf(rig),
    rows = fit.top,
    rings: Ring[] = rows.map(([y, rx, rz, cz]) => ({
      c: new T.Vector3(0, y, cz),
      x: X,
      y: Z,
      at: (a) => {
        const k = 1 + 0.01 * Math.sin(3 * a + y * 31);
        return [rx * Math.cos(a) * k, rz * Math.sin(a) * k];
      },
      w: (a) => {
        const base = spine(y),
          reach = Math.abs(rx * Math.cos(a)),
          s = smooth(0.1, 0.2, reach) * smooth(1.3, 1.42, y);
        if (s <= 0) return base;
        const side = Math.cos(a) > 0 ? "L" : "R";
        return blend(
          [base, 1 - s],
          [one(rig.i("clav." + side)), s * 0.5],
          [one(rig.i("arm." + side)), s * 0.5],
        );
      },
      // Folds gather under the arms and at the back of the waist.
      shade: (a) =>
        0.82 +
        0.18 * Math.abs(Math.sin(a)) -
        0.08 * smooth(1.2, 1.0, y) * Math.max(0, -Math.sin(a)),
    }));
  rings.push(fold(rings[rings.length - 1], Y.clone().multiplyScalar(0.02)));
  return loft(rings, 56, 4, 0.3);
}

/** Wide kimono sleeve with the hanging pocket (sode) below the arm. */
export function sleeve(rig: Rig, fit: Fit, side: Side) {
  const sgn = side === "L" ? 1 : -1,
    t = new T.Vector3(sgn, 0, 0),
    y = new T.Vector3().crossVectors(t, Y),
    arm = rig.at("arm." + side),
    roles = ["clav", "arm", "fore", "hand"].map((r) => `${r}.${side}`),
    bones = roles.map((r) => rig.i(r)),
    marks = roles.map((r) => rig.at(r).x * sgn);
  marks[1] -= 0.04; // the sleeve's shoulder already turns with the arm
  const rings: Ring[] = fit.sleeve.map(([d, r, bag]) => ({
    c: new T.Vector3(sgn * d, arm.y + 0.004, arm.z),
    x: Y,
    y,
    at: (a) => {
      const down = Math.max(0, -Math.cos(a));
      return [r * Math.cos(a) - bag * down * down, 0.8 * r * Math.sin(a)];
    },
    w: () => chain(bones, marks, d, 0.06),
    shade: (a) => 0.72 + 0.28 * (0.5 + 0.5 * Math.cos(a)),
  }));
  rings.push(fold(rings[rings.length - 1], t.clone().multiplyScalar(-0.02)));
  return loft(rings, 36, 3, 0.3);
}

/** Pleated skirt from the waist; its lower half follows the thighs. */
export function skirt(rig: Rig, fit: Fit, pleats: number, back = 0) {
  const spine = spineOf(rig),
    legL = legOf(rig, "L"),
    legR = legOf(rig, "R"),
    rows = fit.skirt,
    top = rows[0][0],
    bottom = rows[rows.length - 1][0];
  const rings: Ring[] = rows.map(([y, rx, rz, cz, d], k) => ({
    c: new T.Vector3(0, y, cz),
    x: X,
    y: Z,
    at: (a) => {
      const m = 1 + d * pleat(a, pleats);
      return [rx * Math.cos(a) * m, rz * Math.sin(a) * m];
    },
    lift:
      k === 0 && back
        ? (a) => back * Math.max(0, -Math.sin(a)) ** 3
        : undefined,
    w: (a) => {
      const left = smooth(-0.35, 0.35, Math.cos(a)),
        down = 0.9 * smooth(top - 0.05, bottom, y),
        legs = blend([legL(y), left], [legR(y), 1 - left]);
      return blend([spine(y), 1 - down], [legs, down]);
    },
    shade: (a) => 1 - (d / 0.04) * 0.4 * (1 - pleat(a, pleats)),
  }));
  rings.push(fold(rings[rings.length - 1], Y.clone().multiplyScalar(0.025)));
  return loft(rings, pleats * 6, pleats / 2, 0.3);
}

/** One wide hakama leg: [y, centre x, radius, pleat depth], top down. */
export function trouser(rig: Rig, rows: number[][], side: Side) {
  const sgn = side === "L" ? 1 : -1,
    leg = legOf(rig, side),
    hips = one(rig.i("hips")),
    top = rows[0][0];
  const rings: Ring[] = rows.map(([y, cx, r, d]) => ({
    c: new T.Vector3(sgn * cx, y, 0),
    x: X,
    y: Z,
    at: (a) => {
      const m = 1 + d * pleat(a, 10);
      return [r * Math.cos(a) * m, 0.92 * r * Math.sin(a) * m];
    },
    w: () => {
      const h = 0.4 * smooth(top - 0.12, top, y);
      return blend([leg(y), 1 - h], [hips, h]);
    },
    shade: (a) => 1 - (d / 0.04) * 0.38 * (1 - pleat(a, 10)),
  }));
  rings.push(fold(rings[rings.length - 1], Y.clone().multiplyScalar(0.025)));
  return loft(rings, 60, 5, 0.3);
}

/** A band round the waist (obi, cords): [y top, y bottom, rx, rz, cz]. */
export function band(
  rig: Rig,
  y0: number,
  y1: number,
  rx: number,
  rz: number,
  cz = 0,
) {
  const spine = spineOf(rig),
    rows: [number, number][] = [
      [y0 + 0.003, -0.006],
      [y0, 0],
      [y1, 0],
      [y1 - 0.003, -0.006],
    ];
  return loft(
    rows.map(([y, e]) => ({
      c: new T.Vector3(0, y, cz),
      x: X,
      y: Z,
      at: (a) => [(rx + e) * Math.cos(a), (rz + e) * Math.sin(a)],
      w: () => spine(y),
      shade: (a) => 0.85 + 0.15 * Math.abs(Math.sin(a)),
    })),
    56,
    6,
    0.3,
  );
}

/** Wrap round head and neck (fukumen) or a hair cap. */
export function headWrap(rig: Rig, rows: number[][]) {
  const spine = spineOf(rig);
  const rings: Ring[] = rows.map(([y, rx, rz, cz]) => ({
    c: new T.Vector3(0, y, cz),
    x: X,
    y: Z,
    at: (a) => [rx * Math.cos(a), rz * Math.sin(a)],
    w: () => spine(y, 0.04),
    shade: (a) => 0.8 + 0.2 * Math.abs(Math.sin(a)),
  }));
  rings.push(fold(rings[rings.length - 1], Y.clone().multiplyScalar(0.015)));
  return loft(rings, 40, 3, 0.25);
}

/** Point on the kimono body's front at (x, y), with its outward normal. */
function onBody(fit: Fit, x: number, y: number, lift: number) {
  const rows = fit.top;
  let k = 0;
  while (k + 2 < rows.length && rows[k + 1][0] > y) k++;
  const [ya, ...a] = rows[k],
    [yb, ...b] = rows[k + 1],
    f = clamp((ya - y) / (ya - yb), 0, 1),
    [rx, rz, cz] = a.map((v, i) => v + (b[i] - v) * f),
    q = clamp(x / rx, -0.97, 0.97),
    p = new T.Vector3(x, y, cz + rz * Math.sqrt(1 - q * q)),
    n = new T.Vector3(x / (rx * rx), 0, (p.z - cz) / (rz * rz)).normalize();
  return { p: p.addScaledVector(n, lift), n };
}

/**
 * Kimono collar (eri): from under the obi up one lapel, round the back of
 * the neck and down the other lapel to where it tucks in. `over` is +1 for
 * the living (left lapel over right) and -1 for the dead (right over left).
 */
export function collar(
  rig: Rig,
  fit: Fit,
  over: 1 | -1,
  neck: [number, number, number, number],
  waist: number,
  w0: number,
  w1: number,
  lift: number,
) {
  const spine = spineOf(rig),
    [ny, nrx, nrz, ncz] = neck,
    pts: T.Vector3[] = [],
    nor: T.Vector3[] = [];
  const lapel = (x0: number, y0: number, x1: number, y1: number, n: number) => {
    for (let k = 0; k <= n; k++) {
      const f = k / n,
        s = onBody(fit, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, lift);
      pts.push(s.p);
      nor.push(s.n);
    }
  };
  const nx = nrx * Math.cos(0.9);
  // Outer lapel: from the waist on one side up to the neck on the other.
  lapel(-0.12 * over, waist, nx * over, ny - 0.01, 14);
  // Round the back of the neck.
  for (let k = 1; k < 16; k++) {
    const th =
        over > 0
          ? 0.9 - (k / 16) * (Math.PI + 1.8)
          : Math.PI - 0.9 + (k / 16) * (Math.PI + 1.8),
      p = new T.Vector3(
        nrx * Math.cos(th),
        ny + 0.012 * Math.sin((k / 16) * Math.PI),
        ncz + nrz * Math.sin(th),
      ),
      n = new T.Vector3(Math.cos(th) / nrx, 0, Math.sin(th) / nrz).normalize();
    pts.push(p.addScaledVector(n, lift));
    nor.push(n);
  }
  // Inner lapel: down to where the outer one covers it.
  lapel(-nx * over, ny - 0.01, 0.005 * over, ny - 0.19, 6);
  return ribbon(pts, nor, w0, w1, 0.002, (p) => spine(p.y));
}

/**
 * Conical straw kasa: a slightly bellied cone, thick at the crown and thin
 * at the rolled brim. The apex of its underside sits at the origin.
 */
export function kasa(radius: number, rise: number) {
  const f = (u: number) => u ** 0.88,
    pts: T.Vector2[] = [];
  for (let k = 0; k <= 12; k++) {
    const u = k / 12;
    pts.push(new T.Vector2(u * radius, 0.02 - rise * f(u) - 0.012 * u));
  }
  pts.push(new T.Vector2(radius * 1.012, -rise - 0.006));
  for (let k = 12; k >= 0; k--) {
    const u = k / 12;
    pts.push(new T.Vector2(u * radius * 0.985, -rise * f(u) - 0.003 * u));
  }
  return new T.LatheGeometry(pts, 56);
}

/** Yurei hair: strands from the scalp, falling over face, shoulders, back. */
export function hair(rig: Rig, fit: Fit, count: number, seed = 7) {
  const spine = spineOf(rig),
    head = rig.at("head"),
    cy = head.y + 0.12,
    [rx, ry, rz, cz] = [0.092, 0.13, 0.118, 0.02],
    rows = fit.top,
    rand = mulberry(seed),
    pos: number[] = [],
    uv: number[] = [],
    nrm: number[] = [],
    si: number[] = [],
    sw: number[] = [],
    index: number[] = [];
  // Keeps a strand point outside the body at its height.
  const outside = (p: T.Vector3) => {
    let k = 0;
    while (k + 2 < rows.length && rows[k + 1][0] > p.y) k++;
    if (p.y > rows[0][0] + 0.02 || p.y < rows[rows.length - 1][0]) return;
    const [, bx, bz, bc] = rows[k],
      dx = p.x / (bx + 0.035),
      dz = (p.z - bc) / (bz + 0.035),
      r = Math.hypot(dx, dz);
    if (r < 1) {
      p.x /= r;
      p.z = bc + (p.z - bc) / r;
    }
  };
  for (let s = 0; s < count; s++) {
    const phi = (s / count) * Math.PI * 2 + rand() * 0.12,
      sx = Math.cos(phi),
      sz = Math.sin(phi),
      front = Math.max(0, sz),
      // Face curtain reaches the chest, the back hangs to the waist.
      end =
        front > 0.55
          ? 1.22 + rand() * 0.06
          : sz < -0.3
            ? 0.98 + rand() * 0.1
            : 1.1 + rand() * 0.08,
      width = 0.034 + rand() * 0.016,
      steps = 14,
      base = pos.length / 3,
      pts: T.Vector3[] = [];
    // Over the crown along the meridian, then straight down.
    for (let k = 0; k <= 4; k++) {
      const e = (Math.PI / 2) * (1 - k / 4) * 0.92 + 0.04,
        lift = 0.007 + 0.0015 * k;
      pts.push(
        new T.Vector3(
          (rx + lift) * Math.cos(e) * sx,
          cy + (ry + lift) * Math.sin(e),
          cz + (rz + lift) * Math.cos(e) * sz,
        ),
      );
    }
    const last = pts[pts.length - 1];
    for (let k = 1; k <= steps; k++) {
      const f = k / steps,
        y = last.y + (end - last.y) * f,
        wave = 0.008 * Math.sin(f * 7 + phi * 3),
        flare = 0.012 * f,
        p = new T.Vector3(
          last.x + sx * flare + wave * -sz,
          y,
          last.z + sz * flare + wave * sx + front * 0.004 * f,
        );
      outside(p);
      pts.push(p);
    }
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const p = pts[k],
        t = new T.Vector3()
          .subVectors(pts[Math.min(n - 1, k + 1)], pts[Math.max(0, k - 1)])
          .normalize(),
        out = new T.Vector3(p.x, 0, p.z - cz).normalize(),
        side = new T.Vector3().crossVectors(out, t).normalize(),
        w = width * (1 - 0.35 * (k / n)),
        // Scalp on the skull; the falling hair hangs from neck and back.
        held = smooth(head.y - 0.04, head.y + 0.1, p.y),
        [bi, bw] = pack(
          blend([one(rig.i("head")), held], [spine(p.y, 0.09), 1 - held]),
        );
      for (const e of [-0.5, 0.5]) {
        pos.push(
          p.x + side.x * w * e,
          p.y + side.y * w * e,
          p.z + side.z * w * e,
        );
        nrm.push(out.x, out.y, out.z);
        uv.push(e + 0.5, k / (n - 1));
        si.push(...bi);
        sw.push(...bw);
      }
      if (k + 1 < n) {
        const a = base + k * 2;
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const g = skinned(
    new Float32Array(pos),
    new Uint16Array(si),
    new Float32Array(sw),
  );
  g.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** Small deterministic random source (strand placement). */
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
