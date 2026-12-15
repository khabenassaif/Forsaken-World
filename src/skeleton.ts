// A small joint skeleton shared by the glyph renderer and the ragdoll.
// Poses are built in a local frame: +x right, +y up, +z the way the body faces.
// Limbs are placed with two-bone IK, so hands and feet go where an action
// needs them and the elbows and knees follow.
import { V } from "./world";

export type P3 = { x: number; y: number; z: number };
export type Role =
  | "hero"
  | "echo"
  | "wraith"
  | "guardian"
  | "archer"
  | "daimyo";
export const PELVIS = 0,
  CHEST = 1,
  NECK = 2,
  HEAD = 3,
  SHOULDER_L = 4,
  ELBOW_L = 5,
  HAND_L = 6,
  SHOULDER_R = 7,
  ELBOW_R = 8,
  HAND_R = 9,
  HIP_L = 10,
  KNEE_L = 11,
  ANKLE_L = 12,
  HIP_R = 13,
  KNEE_R = 14,
  ANKLE_R = 15,
  JOINTS = 16;
export const bones: [number, number][] = [
  [PELVIS, CHEST],
  [CHEST, NECK],
  [NECK, HEAD],
  [CHEST, SHOULDER_L],
  [SHOULDER_L, ELBOW_L],
  [ELBOW_L, HAND_L],
  [CHEST, SHOULDER_R],
  [SHOULDER_R, ELBOW_R],
  [ELBOW_R, HAND_R],
  [PELVIS, HIP_L],
  [HIP_L, KNEE_L],
  [KNEE_L, ANKLE_L],
  [PELVIS, HIP_R],
  [HIP_R, KNEE_R],
  [KNEE_R, ANKLE_R],
];
/** World scale of each figure; the skeleton itself is built at hero size. */
export const scaleOf = (role: Role) =>
  role === "hero"
    ? 1
    : role === "guardian"
      ? 1.46
      : role === "daimyo"
        ? 1.58
        : role === "echo"
          ? 0.88
          : role === "archer"
            ? 0.9
            : 0.84;
/** Carries a blade; spirits fight with claws and archers with a bow. */
export const armed = (role: Role) => role !== "wraith" && role !== "archer";

type Build = {
  pelvis: number;
  thigh: number;
  shin: number;
  spine: number;
  neck: number;
  head: number;
  shoulder: number;
  rise: number;
  upper: number;
  fore: number;
  hip: number;
  hunch: number;
};
const human: Build = {
  pelvis: 0.9,
  thigh: 0.44,
  shin: 0.42,
  spine: 0.6,
  neck: 0.22,
  head: 0.2,
  shoulder: 0.27,
  rise: 0.16,
  upper: 0.34,
  fore: 0.33,
  hip: 0.13,
  hunch: 0,
};
// Spirits stoop, and their arms hang long enough to rake the ground.
const builds: Record<Role, Build> = {
  hero: human,
  echo: human,
  guardian: { ...human, hunch: 0.05 },
  daimyo: { ...human, hunch: 0.02, shoulder: 0.3 },
  archer: { ...human, upper: 0.36, fore: 0.37, hunch: 0.16, pelvis: 0.88 },
  wraith: { ...human, upper: 0.4, fore: 0.43, hunch: 0.34, pelvis: 0.86 },
};

export type ActKind =
  | "light"
  | "heavy"
  | "cast"
  | "cut"
  | "claw"
  | "clawRest"
  | "sweep"
  | "sweepRest"
  | "pulse"
  | "pulseRest"
  | "lunge"
  | "dash"
  | "lungeRest"
  | "volley"
  | "volleyRest"
  | "aim"
  | "aimRest";
export type Act = { kind: ActKind; p: number; combo?: number };
export type Motion = {
  /** Seconds, for breathing and idle sway. */
  t: number;
  /** 0 standing still, 1 at full stride. */
  walk: number;
  /** Stride phase in radians. */
  gait: number;
  /** Stride length in local units at the current speed. */
  stride?: number;
  /** 0 walking, 1 running: leans the body in and pumps the arms. */
  run?: number;
  /** No foe near: the blade rides low at the side and the off hand swings free. */
  relaxed?: boolean;
  /** 0..1: how hard the figure has been working; it breathes harder after. */
  effort?: number;
  /** Where the head turns, relative to the body: yaw left-positive, pitch down-positive. */
  look?: { yaw: number; pitch: number };
  /** Local direction a blow came from; the body is thrown away from it. */
  hitFrom?: { x: number; z: number };
  act?: Act;
  /** Dodge progress 0..1. */
  roll?: number;
  /** Flinch from a blow, 1 at the moment of impact fading to 0. */
  hit?: number;
  /** Sideways lean from turning. */
  lean?: number;
  /** 0 standing, 1 lying on the back (an animated fall, not a ragdoll). */
  fall?: number;
  /** Offsets idle sway so two echoes never breathe in step. */
  side?: number;
  /** Holds a small flame in the off hand. */
  torch?: boolean;
  /** A blade in each hand: the off hand never joins the hilt. */
  twin?: boolean;
};
export type Rig = {
  joints: P3[];
  /** Unit vector along the blade, local frame. */
  blade: P3;
  /** Both hands on the hilt. */
  grip: boolean;
  /** Unit vector the face looks along, local frame. */
  face: P3;
};

const v3 = (x: number, y: number, z: number): P3 => ({ x, y, z }),
  add = (a: P3, b: P3) => v3(a.x + b.x, a.y + b.y, a.z + b.z),
  sub = (a: P3, b: P3) => v3(a.x - b.x, a.y - b.y, a.z - b.z),
  mul = (a: P3, k: number) => v3(a.x * k, a.y * k, a.z * k),
  dot = (a: P3, b: P3) => a.x * b.x + a.y * b.y + a.z * b.z,
  cross = (a: P3, b: P3) =>
    v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x),
  len = (a: P3) => Math.hypot(a.x, a.y, a.z),
  norm = (a: P3) => mul(a, 1 / (len(a) || 1)),
  mix = (a: P3, b: P3, k: number) => add(a, mul(sub(b, a), k)),
  smooth = (t: number) => {
    const v = Math.min(1, Math.max(0, t));
    return v * v * (3 - 2 * v);
  };
export const vec = { v3, add, sub, mul, dot, cross, len, norm, mix };

/** Rotate `p` about the unit `axis` through `pivot` by `angle` (Rodrigues). */
function turn(p: P3, pivot: P3, axis: P3, angle: number) {
  const r = sub(p, pivot),
    c = Math.cos(angle),
    s = Math.sin(angle);
  const out = add(
    add(mul(r, c), mul(cross(axis, r), s)),
    mul(axis, dot(axis, r) * (1 - c)),
  );
  return add(out, pivot);
}
/**
 * Two-bone IK: the middle joint for a limb from `root` to `goal`. The limb
 * bends toward `pole`; an unreachable goal is pulled back along the line.
 */
export function reach(root: P3, goal: P3, a: number, b: number, pole: P3) {
  let toward = sub(goal, root);
  const span = Math.min(
    a + b - 1e-4,
    Math.max(Math.abs(a - b) + 1e-4, len(toward)),
  );
  toward = norm(toward);
  const end = add(root, mul(toward, span));
  const along = (a * a + span * span - b * b) / (2 * span),
    out = Math.sqrt(Math.max(0, a * a - along * along));
  let bend = sub(pole, root);
  bend = sub(bend, mul(toward, dot(bend, toward)));
  if (len(bend) < 1e-6) bend = v3(0, 0, 1);
  return { mid: add(add(root, mul(toward, along)), mul(norm(bend), out)), end };
}

// Keyframes for a sword stroke: hand position, blade direction, torso twist,
// crouch and how far the lead foot lunges.
type Key = {
  hand: P3;
  blade: P3;
  yaw: number;
  crouch: number;
  lunge: number;
  pitch: number;
};
const guard: Key = {
  hand: v3(0.22, 0.98, 0.3),
  blade: norm(v3(0.32, -0.18, 0.93)),
  yaw: 0,
  crouch: 0,
  lunge: 0,
  pitch: 0.04,
};
const key = (
  hand: P3,
  blade: P3,
  yaw: number,
  crouch = 0,
  lunge = 0,
  pitch = 0.04,
): Key => ({ hand, blade: norm(blade), yaw, crouch, lunge, pitch });
// Three cuts chain into a combo: rising right to falling left, back again, then overhead.
const strokes: Key[][] = [
  [
    key(v3(0.36, 1.74, 0.02), v3(0.25, 0.85, -0.45), -0.45, 0.02),
    key(v3(-0.3, 1.02, 0.56), v3(-0.75, -0.35, 0.55), 0.5, 0.1, 1, 0.22),
  ],
  [
    key(v3(-0.26, 1.7, 0.08), v3(-0.3, 0.85, -0.4), 0.42, 0.02),
    key(v3(0.42, 1.05, 0.5), v3(0.8, -0.3, 0.5), -0.5, 0.1, 1, 0.22),
  ],
  [
    key(v3(0.04, 2.05, -0.06), v3(0.05, 0.5, -0.86), 0, 0, 0, -0.12),
    key(v3(0.04, 0.96, 0.62), v3(0, -0.45, 0.89), 0, 0.15, 1, 0.38),
  ],
];
const heavyStroke: Key[] = [
  key(v3(0.46, 1.24, -0.36), v3(0.55, 0.15, -0.82), -0.82, 0.18, 0, 0.1),
  key(v3(-0.42, 1.22, 0.46), v3(-0.9, 0.05, 0.4), 0.86, 0.16, 1, 0.24),
];
// At rest the katana is carried low along the right side, edge trailing.
const carry = key(v3(0.3, 0.94, 0.04), v3(0.14, -0.55, -0.82), 0, 0, 0, 0.02);
const raise = key(v3(0.04, 2.2, 0.14), v3(0, 1, 0.1), 0, 0, 0, -0.1);
const sweepKeys: Key[] = [
  key(v3(0.55, 1.1, -0.42), v3(0.6, 0.05, -0.8), -0.9, 0.2, 0, 0.12),
  key(v3(-0.5, 1.15, 0.42), v3(-0.92, 0, 0.38), 0.9, 0.12, 1, 0.2),
];
// The daimyo's lunge: blade drawn back level at the hip, then driven
// straight ahead with the whole body behind it.
const thrustKeys: Key[] = [
  key(v3(0.42, 1.12, -0.42), v3(0.12, 0.05, 1), -0.55, 0.22, 0, 0.12),
  key(v3(0.12, 1.2, 0.86), v3(0, -0.04, 1), 0.2, 0.18, 1, 0.3),
];
const slamKeys: Key[] = [
  key(v3(0.02, 2.2, -0.02), v3(0, 0.6, -0.8), 0, 0, 0, -0.16),
  key(v3(0.02, 0.72, 0.74), v3(0, -0.72, 0.69), 0, 0.28, 1, 0.5),
];
function blend(a: Key, b: Key, k: number): Key {
  return {
    hand: mix(a.hand, b.hand, k),
    blade: norm(mix(a.blade, b.blade, k)),
    yaw: a.yaw + (b.yaw - a.yaw) * k,
    crouch: a.crouch + (b.crouch - a.crouch) * k,
    lunge: a.lunge + (b.lunge - a.lunge) * k,
    pitch: a.pitch + (b.pitch - a.pitch) * k,
  };
}
/** Wind up until `start`, cut through by `end`, then settle back to guard. */
function stroke(keys: Key[], p: number, start: number, end: number) {
  if (p < start) return blend(guard, keys[0], smooth(p / start));
  if (p < end)
    return blend(keys[0], keys[1], smooth((p - start) / (end - start)));
  return blend(keys[1], guard, smooth((p - end) / (1 - end)));
}

export function pose(role: Role, m: Motion): Rig {
  const body = builds[role],
    t = m.t,
    side = m.side ?? 0,
    walk = Math.min(1, Math.max(0, m.walk)),
    stride = (m.stride ?? 0.32) * walk,
    run = Math.min(1, Math.max(0, m.run ?? 0)) * walk,
    phase = m.gait,
    wraith = role === "wraith";
  // The sword hand and stance for this instant.
  const rest = m.relaxed ? carry : guard;
  let k: Key = rest,
    claws = 0;
  const act = m.act;
  if (act) {
    const p = Math.min(1, Math.max(0, act.p));
    if (act.kind === "light")
      k = stroke(strokes[(act.combo ?? 0) % 3], p, 0.3, 0.5);
    else if (act.kind === "cut")
      k = stroke(strokes[(act.combo ?? 0) % 2], p, 0.32, 0.55);
    else if (act.kind === "heavy") k = stroke(heavyStroke, p, 0.4, 0.56);
    else if (act.kind === "cast") k = blend(rest, raise, Math.sin(Math.PI * p));
    else if (act.kind === "sweep")
      k = blend(guard, sweepKeys[0], smooth(p * 1.4));
    else if (act.kind === "sweepRest")
      k =
        p < 0.3
          ? blend(sweepKeys[0], sweepKeys[1], smooth(p / 0.12))
          : blend(sweepKeys[1], guard, smooth((p - 0.3) / 0.7));
    else if (act.kind === "pulse")
      k = blend(guard, slamKeys[0], smooth(p * 1.3));
    else if (act.kind === "pulseRest")
      k =
        p < 0.4
          ? blend(slamKeys[0], slamKeys[1], smooth(p / 0.1))
          : blend(slamKeys[1], guard, smooth((p - 0.4) / 0.6));
    else if (act.kind === "lunge")
      k = blend(guard, thrustKeys[0], smooth(p * 1.3));
    else if (act.kind === "dash")
      k = blend(thrustKeys[0], thrustKeys[1], smooth(p * 3));
    else if (act.kind === "lungeRest")
      k = blend(thrustKeys[1], guard, smooth(p));
    else if (act.kind === "volley") k = blend(guard, raise, smooth(p * 1.4));
    else if (act.kind === "volleyRest")
      k =
        p < 0.3
          ? blend(raise, sweepKeys[1], smooth(p / 0.15))
          : blend(sweepKeys[1], guard, smooth((p - 0.3) / 0.7));
    else if (act.kind === "claw") {
      // Rear back with both claws high, then rake down and forward.
      claws = -smooth(p * 1.25);
    } else if (act.kind === "clawRest") {
      claws = p < 0.35 ? 1 : 1 - smooth((p - 0.35) / 0.65);
    }
  }
  const roll = Math.sin(Math.PI * Math.min(1, Math.max(0, m.roll ?? 0))),
    hit = Math.min(1, Math.max(0, m.hit ?? 0)),
    effort = Math.min(1, Math.max(0, m.effort ?? 0)),
    // Breath quickens and deepens after a fight.
    breath =
      Math.sin(t * (2.6 + 2.2 * effort) + side * 1.7) * (1 + 2.2 * effort);
  const lunge = Math.max(k.lunge, Math.abs(claws) * (claws > 0 ? 1 : 0), roll),
    crouch =
      k.crouch +
      roll * 0.3 +
      hit * 0.06 +
      (wraith ? 0.04 : 0.02) +
      walk * 0.03 -
      breath * 0.006,
    pitch =
      k.pitch +
      body.hunch +
      walk * (wraith ? 0.2 : 0.04) +
      run * 0.12 +
      roll * 0.55 +
      effort * 0.06 -
      hit * 0.38 * (m.hitFrom ? m.hitFrom.z : 1) +
      (claws > 0 ? claws * 0.55 : claws * 0.3),
    yaw = k.yaw * (1 - roll) + Math.sin(phase) * walk * 0.12,
    roll2 =
      (m.lean ?? 0) * 0.8 +
      Math.sin(phase) * walk * 0.03 -
      hit * 0.32 * (m.hitFrom?.x ?? 0);

  // Standing still, the weight drifts slowly from one leg to the other.
  const idle = (1 - walk) * (act || roll || hit || m.fall ? 0 : 1),
    shift = Math.sin(t * 0.6 + side * 2.3) * idle;
  // Pelvis: dips as each foot takes weight, sways toward the planted foot.
  const pelvis = v3(
    Math.sin(phase) * walk * 0.025 + shift * 0.035,
    body.pelvis -
      crouch -
      Math.abs(Math.cos(phase)) * walk * 0.035 +
      walk * 0.02,
    lunge * 0.12 - hit * 0.08,
  );
  // Spine frame: twist, then lean forward, then tilt sideways.
  let right = v3(1, 0, 0),
    up = v3(0, 1, 0),
    fwd = v3(0, 0, 1);
  const origin = v3(0, 0, 0);
  const yawAxis = v3(0, 1, 0);
  right = turn(right, origin, yawAxis, -yaw);
  fwd = turn(fwd, origin, yawAxis, -yaw);
  up = turn(up, origin, right, pitch);
  fwd = turn(fwd, origin, right, pitch);
  up = turn(up, origin, fwd, -roll2);
  right = turn(right, origin, fwd, -roll2);
  // The lower back bends less than the upper, so the torso curves instead
  // of tilting as one block.
  const lower = norm(mix(v3(0, 1, 0), up, 0.6));
  const chest = add(pelvis, mul(lower, body.spine + breath * 0.008));
  // The neck curls a little further for a stooping spirit; the head stays level.
  const neckUp = norm(add(up, mul(fwd, body.hunch * 0.9)));
  const neck = add(chest, mul(neckUp, body.neck));
  const headUp = norm(mix(neckUp, v3(0, 1, 0.08), 0.55 + hit * -0.3));
  const head = add(
    add(neck, mul(headUp, body.head)),
    wraith ? mul(fwd, Math.sin(phase * 2 + 1.2) * walk * 0.04) : v3(0, 0, 0),
  );
  // Shoulders rise a little with each breath; a stalking spirit heaves them
  // with every step and its head bobs out of time with them.
  const heave = wraith ? Math.sin(phase * 2) * walk * 0.035 : 0;
  const shoulderBase = add(
    chest,
    mul(up, body.rise - 0.04 + breath * 0.012 + heave),
  );
  const shoulderL = add(shoulderBase, mul(right, -body.shoulder)),
    shoulderR = add(shoulderBase, mul(right, body.shoulder));

  // Hips turn only a little with a cut, and against the shoulders in a walk:
  // the hip of the leg swinging forward goes with it. The hip over the
  // swinging leg drops a little as the other takes the weight.
  const hipYaw = k.yaw * (1 - roll) * 0.3 - Math.sin(phase) * walk * 0.16,
    hipRight = norm(v3(Math.cos(hipYaw), 0, Math.sin(hipYaw))),
    drop = Math.cos(phase) * walk * 0.025;
  const hipL = add(add(pelvis, mul(hipRight, -body.hip)), v3(0, -drop, 0)),
    hipR = add(add(pelvis, mul(hipRight, body.hip)), v3(0, drop, 0));

  // Feet: a planted stance, a stride while moving, a lunge for a cut.
  const ankle = 0.07,
    lift = (0.09 + 0.06 * run) * walk + (wraith ? 0.02 : 0);
  const footL = v3(
    -0.16 - k.yaw * 0.04,
    ankle + Math.max(0, Math.cos(phase)) * lift,
    0.05 + Math.sin(phase) * stride + lunge * 0.32,
  );
  const footR = v3(
    0.16 - k.yaw * 0.04,
    ankle + Math.max(0, -Math.cos(phase)) * lift,
    -0.05 - Math.sin(phase) * stride - lunge * 0.24,
  );
  const kneeL = reach(
      hipL,
      footL,
      body.thigh,
      body.shin,
      add(hipL, v3(-0.05, -0.2, 1)),
    ),
    kneeR = reach(
      hipR,
      footR,
      body.thigh,
      body.shin,
      add(hipR, v3(0.05, -0.2, 1)),
    );

  // Hands.
  let handR: P3, handL: P3;
  let blade = k.blade,
    grip = (role !== "echo" || !m.torch) && !(m.relaxed && !act) && !m.twin;
  if (role === "archer") {
    // The bow is held out in the left hand; the right draws the string to
    // the cheek while it aims, then springs open as the arrow goes.
    const draw =
        act?.kind === "aim"
          ? smooth(Math.min(1, act.p * 1.6))
          : act?.kind === "aimRest"
            ? Math.max(0, 1 - act.p * 4) * 0.2
            : 0,
      aiming = act?.kind === "aim" || act?.kind === "aimRest";
    handL = aiming
      ? v3(-0.08, 1.42, 0.68)
      : v3(-0.34, 0.92 + breath * 0.01, 0.22 - Math.sin(phase) * walk * 0.12);
    handR = aiming
      ? mix(v3(-0.04, 1.42, 0.6), v3(0.16, 1.5, -0.02), draw)
      : v3(0.3, 0.9, 0.08 + Math.sin(phase) * walk * 0.12);
    grip = false;
    blade = v3(0, 1, 0);
  } else if (wraith) {
    // Claws hang forward, rear up during a wind-up and rake through on impact.
    const hang = (s: number) =>
      v3(
        s * 0.34,
        0.74 + breath * 0.01 + walk * 0.1,
        0.34 - Math.sin(phase) * walk * 0.18 * s,
      );
    const high = (s: number) => v3(s * 0.46, 1.95, -0.26);
    const low = (s: number) => v3(s * 0.24, 0.86, 0.9);
    const at = (s: number) =>
      claws < 0 ? mix(hang(s), high(s), -claws) : mix(hang(s), low(s), claws);
    handL = at(-1);
    handR = at(1);
    grip = false;
    blade = v3(0, -1, 0);
  } else {
    const swingArm = Math.sin(phase) * walk * (1 + run);
    handR = add(
      k.hand,
      v3(
        0,
        Math.abs(swingArm) * 0.02,
        swingArm * (k === carry ? -0.09 : k === guard ? 0.05 : 0),
      ),
    );
    if (roll) {
      // A low dash: the blade trails behind.
      handR = mix(handR, v3(0.3, 0.8, -0.2), roll);
      blade = norm(mix(blade, v3(0.2, 0.1, -1), roll));
    }
    if (hit) {
      handR = mix(handR, v3(0.48, 1.18, 0.05), hit * 0.7);
      blade = norm(mix(blade, v3(0.4, 0.7, 0.2), hit * 0.6));
    }
    if (m.torch && role === "echo") {
      // The flame is held out and low, away from the blade.
      handL = v3(-0.46, 1.0 + breath * 0.01, 0.18 + swingArm * 0.1);
    } else if (grip) {
      // Off hand rides the hilt just below the sword hand.
      handL = add(handR, add(mul(blade, -0.13), v3(-0.05, -0.02, -0.02)));
    } else handL = v3(-0.3, 0.98, 0.12 - swingArm * 0.18);
    if (hit) handL = mix(handL, v3(-0.5, 1.2, 0.05), hit * 0.7);
  }
  const elbowPole = (s: number, shoulder: P3) =>
    add(shoulder, add(mul(right, s * 0.7), v3(0, -0.6, -0.35)));
  const armL = reach(
      shoulderL,
      handL,
      body.upper,
      body.fore,
      elbowPole(-1, shoulderL),
    ),
    armR = reach(
      shoulderR,
      handR,
      body.upper,
      body.fore,
      elbowPole(1, shoulderR),
    );

  let joints: P3[] = [];
  joints[PELVIS] = pelvis;
  joints[CHEST] = chest;
  joints[NECK] = neck;
  joints[HEAD] = head;
  joints[SHOULDER_L] = shoulderL;
  joints[ELBOW_L] = armL.mid;
  joints[HAND_L] = armL.end;
  joints[SHOULDER_R] = shoulderR;
  joints[ELBOW_R] = armR.mid;
  joints[HAND_R] = armR.end;
  joints[HIP_L] = hipL;
  joints[KNEE_L] = kneeL.mid;
  joints[ANKLE_L] = kneeL.end;
  joints[HIP_R] = hipR;
  joints[KNEE_R] = kneeR.mid;
  joints[ANKLE_R] = kneeR.end;

  // An animated fall: knees fold, then the body tips onto its back about the heels.
  const fall = Math.min(1, Math.max(0, m.fall ?? 0));
  if (fall > 0) {
    const pivot = mix(joints[ANKLE_L], joints[ANKLE_R], 0.5);
    pivot.y = 0;
    const tip = smooth(fall) * 1.5,
      axis = v3(1, 0, 0),
      sag = Math.sin(Math.PI * fall) * 0.18;
    joints = joints.map((j, i) => {
      let q =
        i === ANKLE_L || i === ANKLE_R
          ? j
          : add(j, v3(0, -sag * Math.min(1, j.y), 0));
      // Arms fling out as it lands.
      if (i === HAND_L || i === ELBOW_L) q = add(q, v3(-0.25 * fall, 0, 0));
      if (i === HAND_R || i === ELBOW_R) q = add(q, v3(0.25 * fall, 0, 0));
      q = turn(q, pivot, axis, -tip);
      q.y = Math.max(0.04, q.y + fall * 0.12);
      return q;
    });
    blade = norm(turn(blade, origin, axis, -tip));
  }
  // The face turns from the chest's heading, within what a neck allows.
  const yawLook = Math.max(-1.1, Math.min(1.1, m.look?.yaw ?? 0)),
    pitchLook = Math.max(-0.5, Math.min(0.6, m.look?.pitch ?? 0));
  let face = turn(v3(fwd.x, 0, fwd.z), origin, v3(0, 1, 0), -yawLook);
  face = norm(add(norm(face), v3(0, -pitchLook, 0)));
  if (fall > 0)
    face = norm(turn(face, origin, v3(1, 0, 0), -smooth(fall) * 1.5));
  return { joints, blade, grip, face };
}

/** Place a local rig in the world: scale, face `dir`, stand at `at` on `ground`. */
export function place(
  local: P3[],
  at: V,
  dir: V,
  scale: number,
  ground: number,
) {
  const F = dir.x || dir.z ? dir : { x: 0, z: 1 };
  return local.map((p) =>
    v3(
      at.x + (p.x * F.z + p.z * F.x) * scale,
      ground + p.y * scale,
      at.z + (p.z * F.z - p.x * F.x) * scale,
    ),
  );
}
/**
 * How much stepping to show. Moving, it grows with speed; turning on the
 * spot, the feet still shuffle round instead of the body spinning on them.
 */
export function stepWeight(speed: number, spin: number, planted: boolean) {
  if (planted) return 0;
  return Math.max(
    Math.min(1, speed / 1.1),
    Math.min(0.6, Math.max(0, Math.abs(spin) - 1) * 0.3),
  );
}
/** Turn a local direction to the world (no scale, no offset). */
/** A world direction in a figure's own frame: x to its right, z ahead. */
export function toward(dir: V, x: number, z: number) {
  const F = dir.x || dir.z ? dir : { x: 0, z: 1 },
    l = Math.hypot(x, z) || 1;
  return { x: (x * F.z - z * F.x) / l, z: (x * F.x + z * F.z) / l };
}
export function orient(p: P3, dir: V) {
  const F = dir.x || dir.z ? dir : { x: 0, z: 1 };
  return v3(p.x * F.z + p.z * F.x, p.y, p.z * F.z - p.x * F.x);
}
