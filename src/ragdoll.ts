// A verlet ragdoll for the fallen. It starts from the pose a body had when it
// died, takes the killing blow as an impulse, keeps every bone its length,
// rests on the terrain and against trunks and rocks, then goes to sleep.
// It is pure arithmetic on a fixed step, so the same blow always lands the
// same way.
import { B } from "./balance";
import { height, objects } from "./world";
import {
  P3,
  bones,
  JOINTS,
  PELVIS,
  CHEST,
  NECK,
  HEAD,
  SHOULDER_L,
  SHOULDER_R,
  ELBOW_L,
  ELBOW_R,
  HAND_L,
  HAND_R,
  HIP_L,
  HIP_R,
  KNEE_L,
  KNEE_R,
  ANKLE_L,
  ANKLE_R,
} from "./skeleton";

// Braces keep the torso a box and the neck from folding into the chest.
const braces: [number, number][] = [
  [SHOULDER_L, SHOULDER_R],
  [HIP_L, HIP_R],
  [SHOULDER_L, HIP_L],
  [SHOULDER_R, HIP_R],
  [SHOULDER_L, HIP_R],
  [SHOULDER_R, HIP_L],
  [NECK, SHOULDER_L],
  [NECK, SHOULDER_R],
  [HEAD, CHEST],
  [HEAD, SHOULDER_L],
  [HEAD, SHOULDER_R],
  [PELVIS, NECK],
];
// Knees and elbows may bend but never fold flat: the ends keep a least span.
const hinges: [number, number, number, number][] = [
  [HIP_L, KNEE_L, ANKLE_L, 0.55],
  [HIP_R, KNEE_R, ANKLE_R, 0.55],
  [SHOULDER_L, ELBOW_L, HAND_L, 0.35],
  [SHOULDER_R, ELBOW_R, HAND_R, 0.35],
];
// How much of the blow each joint takes: the upper body is thrown, the feet drag.
const share = [
  0.7, 1, 1, 1, 1, 0.8, 0.6, 1, 0.8, 0.6, 0.45, 0.25, 0.12, 0.45, 0.25, 0.12,
];

export class Ragdoll {
  x = new Float64Array(JOINTS * 3);
  prev = new Float64Array(JOINTS * 3);
  links: { a: number; b: number; rest: number; min: boolean }[] = [];
  radius: number;
  scale: number;
  quiet = 0;
  asleep = false;
  /** Only the obstacles a body could reach are checked. */
  near: typeof objects;
  /**
   * `spin` turns the body about its own upright, in rad/s: a blow on the
   * flank throws the shoulders round as well as back.
   */
  constructor(joints: P3[], push: P3, scale: number, spin = 0) {
    this.radius = 0.07 * scale;
    this.scale = scale;
    const at = joints[PELVIS];
    this.near = objects.filter(
      (o) =>
        o.type !== "pond" &&
        Math.hypot(o.x - at.x, o.z - at.z) < o.r + 3.5 * scale,
    );
    joints.forEach((j, i) => {
      const floor = height(j.x, j.z) + this.radius;
      this.x.set([j.x, Math.max(floor, j.y), j.z], i * 3);
      // Verlet keeps velocity as the step from the previous position.
      const k = share[i] * B.step,
        rx = j.x - at.x,
        rz = j.z - at.z,
        vx = push.x + spin * rz,
        vz = push.z - spin * rx;
      this.prev.set(
        [j.x - vx * k, Math.max(floor, j.y) - push.y * k, j.z - vz * k],
        i * 3,
      );
    });
    const span = (a: number, b: number) =>
      Math.hypot(
        this.x[a * 3] - this.x[b * 3],
        this.x[a * 3 + 1] - this.x[b * 3 + 1],
        this.x[a * 3 + 2] - this.x[b * 3 + 2],
      );
    for (const [a, b] of [...bones, ...braces])
      this.links.push({ a, b, rest: span(a, b), min: false });
    for (const [a, m, b, least] of hinges)
      this.links.push({
        a,
        b,
        rest: (span(a, m) + span(m, b)) * least,
        min: true,
      });
  }
  step() {
    if (this.asleep) return;
    const dt = B.step,
      x = this.x,
      prev = this.prev,
      g = B.ragdoll.gravity * dt * dt,
      r = this.radius;
    let moved = 0;
    for (let i = 0; i < JOINTS * 3; i += 3) {
      const vx = (x[i] - prev[i]) * B.ragdoll.drag,
        vy = (x[i + 1] - prev[i + 1]) * B.ragdoll.drag,
        vz = (x[i + 2] - prev[i + 2]) * B.ragdoll.drag;
      prev[i] = x[i];
      prev[i + 1] = x[i + 1];
      prev[i + 2] = x[i + 2];
      x[i] += vx;
      x[i + 1] += vy - g;
      x[i + 2] += vz;
    }
    for (let pass = 0; pass < 8; pass++) {
      for (const { a, b, rest, min } of this.links) {
        const ia = a * 3,
          ib = b * 3;
        const dx = x[ib] - x[ia],
          dy = x[ib + 1] - x[ia + 1],
          dz = x[ib + 2] - x[ia + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-9;
        if (min && d >= rest) continue;
        const k = ((d - rest) / d) * 0.5;
        x[ia] += dx * k;
        x[ia + 1] += dy * k;
        x[ia + 2] += dz * k;
        x[ib] -= dx * k;
        x[ib + 1] -= dy * k;
        x[ib + 2] -= dz * k;
      }
      this.knees();
      for (let i = 0; i < JOINTS * 3; i += 3) this.collide(i, r);
    }
    for (let i = 0; i < JOINTS * 3; i++)
      moved = Math.max(moved, Math.abs(x[i] - prev[i]));
    this.quiet = moved < 0.0015 ? this.quiet + 1 : 0;
    if (this.quiet > 40) {
      this.asleep = true;
      prev.set(x);
    }
  }
  /**
   * Knees bend only forward. Forward is the way the chest faces, taken from
   * the hips and the spine; a knee that has swung behind the line from hip
   * to ankle is pushed back onto it.
   */
  knees() {
    const x = this.x,
      at = (i: number) => ({ x: x[i * 3], y: x[i * 3 + 1], z: x[i * 3 + 2] }),
      hl = at(HIP_L),
      hr = at(HIP_R),
      pv = at(PELVIS),
      nk = at(NECK);
    const ax = hr.x - hl.x,
      ay = hr.y - hl.y,
      az = hr.z - hl.z,
      bx = nk.x - pv.x,
      by = nk.y - pv.y,
      bz = nk.z - pv.z;
    // cross(right, up) points the way the body faces.
    let nx = ay * bz - az * by,
      ny = az * bx - ax * bz,
      nz = ax * by - ay * bx;
    for (const [h, k, a] of [
      [HIP_L, KNEE_L, ANKLE_L],
      [HIP_R, KNEE_R, ANKLE_R],
    ]) {
      const H = at(h),
        A = at(a),
        K = at(k);
      let ux = A.x - H.x,
        uy = A.y - H.y,
        uz = A.z - H.z;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul;
      uy /= ul;
      uz /= ul;
      // Forward, square to the leg.
      const along = nx * ux + ny * uy + nz * uz;
      let fx = nx - along * ux,
        fy = ny - along * uy,
        fz = nz - along * uz;
      const fl = Math.hypot(fx, fy, fz);
      if (fl < 1e-6) continue;
      fx /= fl;
      fy /= fl;
      fz /= fl;
      const d =
        (K.x - (H.x + A.x) / 2) * fx +
        (K.y - (H.y + A.y) / 2) * fy +
        (K.z - (H.z + A.z) / 2) * fz;
      if (d >= 0) continue;
      x[k * 3] -= d * fx;
      x[k * 3 + 1] -= d * fy;
      x[k * 3 + 2] -= d * fz;
    }
  }
  /** Keep a joint above the terrain and outside trunks, rocks and posts. */
  collide(i: number, r: number) {
    const x = this.x,
      prev = this.prev;
    const floor = height(x[i], x[i + 2]) + r;
    if (x[i + 1] < floor) {
      x[i + 1] = floor;
      // Ground contact kills the fall and most of the slide.
      prev[i + 1] = x[i + 1];
      prev[i] += (x[i] - prev[i]) * B.ragdoll.friction;
      prev[i + 2] += (x[i + 2] - prev[i + 2]) * B.ragdoll.friction;
    }
    for (const o of this.near) {
      const dx = x[i] - o.x,
        dz = x[i + 2] - o.z,
        reach = o.r + r;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const d = Math.hypot(dx, dz);
      const tall = o.type === "rock" ? 0.9 * o.s : 4;
      if (d >= reach || x[i + 1] > height(o.x, o.z) + tall) continue;
      const k = d > 1e-6 ? reach / d : 0;
      x[i] = o.x + (d > 1e-6 ? dx * k : reach);
      x[i + 2] = o.z + dz * k;
    }
  }
  /** Joint positions between the last two steps. */
  joints(alpha = 1): P3[] {
    const out: P3[] = [],
      x = this.x,
      p = this.prev;
    for (let i = 0; i < JOINTS; i++) {
      const j = i * 3;
      out.push({
        x: p[j] + (x[j] - p[j]) * alpha,
        y: p[j + 1] + (x[j + 1] - p[j + 1]) * alpha,
        z: p[j + 2] + (x[j + 2] - p[j + 2]) * alpha,
      });
    }
    return out;
  }
}
