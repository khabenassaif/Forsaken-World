// Elemental auras in glyphs, after the reference recording: fire licking up
// from the hat brim, shoulders and forearms; lightning forking off the head
// and arms; frost motes circling slowly; columns of holy light rising past
// the body; and the blue spirit that streams off a fighter as it rolls.
// Every particle is a pure function of time and its index, so nothing is
// allocated per frame and a paused frame stays the same.
import type { GlyphBatch } from "./actors";
import {
  type P3,
  HEAD,
  NECK,
  PELVIS,
  SHOULDER_L,
  SHOULDER_R,
  ELBOW_L,
  ELBOW_R,
  HAND_L,
  HAND_R,
  ANKLE_L,
  ANKLE_R,
} from "./skeleton";

export type Aura = "api" | "petir" | "es" | "cahaya" | "roh";

const fr = (x: number) => x - Math.floor(x);
/** A fixed pseudo-random number in 0..1 for a particle index. */
const hash = (i: number) => fr(Math.sin(i * 12.9898 + 78.233) * 43758.5453);

/** Where the auras gather: the hat brim, shoulders, elbows and hands. */
function anchors(J: P3[], s: number) {
  const head = J[HEAD],
    brim = { x: head.x, y: head.y + 0.06 * s, z: head.z };
  return {
    brim,
    crown: { x: head.x, y: head.y + 0.22 * s, z: head.z },
    arms: [
      [J[SHOULDER_L], J[ELBOW_L], J[HAND_L]],
      [J[SHOULDER_R], J[ELBOW_R], J[HAND_R]],
    ] as const,
    feet: (J[ANKLE_L].y + J[ANKLE_R].y) / 2,
    centre: J[PELVIS],
    neck: J[NECK],
  };
}

const lerp = (a: P3, b: P3, f: number) => ({
  x: a.x + (b.x - a.x) * f,
  y: a.y + (b.y - a.y) * f,
  z: a.z + (b.z - a.z) * f,
});

/**
 * Draw an aura around a posed figure. `k` scales it: 1 for a fighter's own
 * binding, less for the embers or frost left on a struck foe.
 */
export function aura(
  b: GlyphBatch,
  J: P3[],
  kind: Aura,
  t: number,
  s: number,
  k = 1,
  low = false,
) {
  const A = anchors(J, s),
    dense = (low ? 0.5 : 1) * k;
  if (kind === "api") fire(b, A, t, s, dense);
  else if (kind === "petir") lightning(b, A, t, s, dense);
  else if (kind === "es") frost(b, A, t, s, dense);
  else if (kind === "cahaya") holy(b, A, t, s, dense);
  else spirit(b, A, t, s, dense);
}

type Anchors = ReturnType<typeof anchors>;

/** Flames: white-gold where they start, orange, then red tongues that fade. */
function fire(b: GlyphBatch, A: Anchors, t: number, s: number, dense: number) {
  // Each flame is a short tongue of three glyphs: a hot core, its body and
  // a tip that licks upward and fades.
  const flame = (at: P3, i: number, reach: number) => {
    const h = hash(i),
      life = 0.45 + 0.35 * hash(i + 91),
      age = fr(t / life + h),
      sway = Math.sin(t * 9 + i * 1.7) * 0.05,
      x = at.x + (hash(i + 7) - 0.5) * 0.16 * s,
      z = at.z + (hash(i + 13) - 0.5) * 0.14 * s,
      y = at.y + age * reach * s;
    for (let k = 0; k < 3; k++) {
      const f = age + k * 0.12;
      if (f >= 1) break;
      b.add(
        x + sway * s * f,
        y + k * 0.07 * s,
        z,
        (0.19 - f * 0.1) * s,
        f < 0.22 ? "*" : f < 0.62 ? "^" : "'",
        f < 0.18
          ? 0xfff4b0
          : f < 0.45
            ? 0xffb347
            : f < 0.75
              ? 0xff6a1f
              : 0xc8321a,
        (2.4 - f * 1.5) * Math.min(1, dense + 0.2),
      );
    }
  };
  // The brim burns all the way round the hat.
  const rim = Math.round(44 * dense);
  for (let i = 0; i < rim; i++) {
    const a = (i / rim) * Math.PI * 2 + hash(i) * 0.3,
      at = {
        x: A.brim.x + Math.cos(a) * 0.3 * s,
        y: A.brim.y,
        z: A.brim.z + Math.sin(a) * 0.3 * s,
      };
    flame(at, i, 0.42);
  }
  // Shoulders, forearms and hands.
  let n = 100;
  for (const [sh, el, hand] of A.arms) {
    for (let i = 0; i < Math.round(16 * dense); i++) flame(sh, n++, 0.45);
    for (let i = 0; i < Math.round(12 * dense); i++)
      flame(lerp(el, hand, hash(n + 5)), n++, 0.32);
    for (let i = 0; i < Math.round(6 * dense); i++) flame(hand, n++, 0.28);
  }
  // Sparks rise faster than the flames and wink out.
  for (let i = 0; i < Math.round(8 * dense); i++) {
    const h = hash(i + 300),
      age = fr(t * 0.9 + h);
    b.add(
      A.crown.x + (h - 0.5) * 0.7 * s + Math.sin(t * 3 + i) * 0.06,
      A.crown.y + age * 0.9 * s,
      A.crown.z + (hash(i + 301) - 0.5) * 0.4 * s,
      0.07 * s,
      ".",
      0xffc46a,
      1.8 * (1 - age),
    );
  }
}

/** Lightning: forked bolts redrawn many times a second, and a pale halo. */
function lightning(
  b: GlyphBatch,
  A: Anchors,
  t: number,
  s: number,
  dense: number,
) {
  const seed = Math.floor(t / 0.075),
    bolt = (
      from: P3,
      dx: number,
      dy: number,
      dz: number,
      n: number,
      i: number,
    ) => {
      // Shown about two thirds of the time, so the bolts flicker.
      if (hash(seed * 7 + i) > 0.68) return;
      let p = from;
      for (let k = 0; k < n; k++) {
        const j = seed * 31 + i * 13 + k,
          q = {
            x: p.x + dx * s + (hash(j) - 0.5) * 0.2 * s,
            y: p.y + dy * s + (hash(j + 1) - 0.5) * 0.05 * s,
            z: p.z + dz * s + (hash(j + 2) - 0.5) * 0.12 * s,
          },
          slope = (q.x - p.x) / (Math.abs(q.y - p.y) + 1e-3);
        for (const f of [0, 0.33, 0.66]) {
          const at = lerp(p, q, f);
          b.add(
            at.x,
            at.y,
            at.z,
            0.085 * s,
            Math.abs(slope) < 0.35 ? "|" : slope > 0 ? "/" : "\\",
            k < 2 ? 0xfbffc2 : 0xe4ff5a,
            2.8 - k * 0.15,
          );
        }
        p = q;
      }
    };
  const forks = Math.round(8 * dense);
  for (let i = 0; i < forks; i++) {
    const a = (i / forks) * Math.PI * 2 + hash(seed + i) * 0.8;
    bolt(
      {
        x: A.brim.x + Math.cos(a) * 0.26 * s,
        y: A.brim.y + 0.05 * s,
        z: A.brim.z + Math.sin(a) * 0.26 * s,
      },
      Math.cos(a) * 0.04,
      0.1,
      Math.sin(a) * 0.03,
      8,
      i,
    );
  }
  let n = 40;
  for (const [, el, hand] of A.arms) {
    const out = { x: (hand.x - el.x) * 0.3, z: (hand.z - el.z) * 0.3 };
    for (let i = 0; i < Math.round(4 * dense); i++)
      bolt(lerp(el, hand, 0.2 + 0.6 * hash(n)), out.x, -0.05, out.z, 5, n++);
  }
  // A faint halo above the hat holds steady under the flicker.
  for (let i = 0; i < Math.round(14 * dense); i++) {
    const a = (i / 14) * Math.PI * 2 + t * 0.8;
    b.add(
      A.brim.x + Math.cos(a) * 0.36 * s,
      A.brim.y + 0.1 * s,
      A.brim.z + Math.sin(a) * 0.36 * s,
      0.08 * s,
      ".",
      0xe8ff8a,
      1.1 + 0.5 * Math.sin(t * 20 + i),
    );
  }
}

/** Frost: crystals circle slowly and twinkle; motes drift down like snow. */
function frost(b: GlyphBatch, A: Anchors, t: number, s: number, dense: number) {
  const mote = (c: P3, i: number, r: number, spread: number) => {
    const h = hash(i),
      a = h * Math.PI * 2 + t * (0.45 + 0.3 * hash(i + 3)) * (i % 2 ? 1 : -1),
      tw = Math.sin(t * 6 + h * 40);
    b.add(
      c.x + Math.cos(a) * r * (0.8 + 0.4 * hash(i + 5)) * s,
      c.y +
        (hash(i + 9) - 0.3) * spread * s +
        Math.sin(t * 1.3 + h * 6) * 0.05 * s,
      c.z + Math.sin(a) * r * (0.8 + 0.4 * hash(i + 5)) * s,
      (0.11 + 0.06 * hash(i + 2)) * s,
      tw > 0.6 ? "*" : tw > -0.2 ? "+" : ".",
      tw > 0.3 ? 0xf0fcff : 0x8fe0ff,
      1.3 + 0.8 * Math.max(0, tw),
    );
  };
  for (let i = 0; i < Math.round(48 * dense); i++) mote(A.brim, i, 0.4, 0.34);
  let n = 200;
  for (const [sh, el, hand] of A.arms) {
    for (let i = 0; i < Math.round(18 * dense); i++) mote(sh, n++, 0.2, 0.28);
    for (let i = 0; i < Math.round(14 * dense); i++)
      mote(lerp(el, hand, hash(n)), n++, 0.15, 0.16);
  }
  // Ice rimes the brim.
  for (let i = 0; i < Math.round(16 * dense); i++) {
    const a = (i / 16) * Math.PI * 2;
    b.add(
      A.brim.x + Math.cos(a) * 0.31 * s,
      A.brim.y + 0.02 * s,
      A.brim.z + Math.sin(a) * 0.31 * s,
      0.09 * s,
      "^",
      0xdff8ff,
      1.4,
    );
  }
  // Fine snow falls from above the head and melts at the hips.
  for (let i = 0; i < Math.round(10 * dense); i++) {
    const h = hash(i + 500),
      age = fr(t * 0.35 + h);
    b.add(
      A.crown.x + (h - 0.5) * 0.8 * s,
      A.crown.y + 0.3 * s - age * (A.crown.y - A.centre.y + 0.3 * s),
      A.crown.z + (hash(i + 501) - 0.5) * 0.6 * s,
      0.06 * s,
      ".",
      0xe6f8ff,
      1.2 * (1 - age),
    );
  }
}

/** Holy light: thin bright columns rise past the body; gold motes glint. */
function holy(b: GlyphBatch, A: Anchors, t: number, s: number, dense: number) {
  const columns = Math.round(36 * dense),
    floor = A.neck.y - 0.55 * s,
    top = A.crown.y + 0.75 * s;
  for (let i = 0; i < columns; i++) {
    const h = hash(i + 700),
      a = h * Math.PI * 2,
      r = (0.22 + 0.24 * hash(i + 701)) * s,
      length = (0.22 + 0.5 * hash(i + 702)) * s,
      rise = fr(t * (0.35 + 0.3 * hash(i + 703)) + h),
      y0 = floor + rise * (top - floor),
      x = A.neck.x + Math.cos(a) * r,
      z = A.neck.z + Math.sin(a) * r;
    for (let y = 0; y < length; y += 0.07 * s) {
      const f = y / length,
        fade =
          Math.sin(Math.PI * f) * Math.sin(Math.PI * Math.min(1, rise * 1.4));
      b.add(x, y0 + y, z, 0.13 * s, "|", 0xfff8e0, 0.6 + 1.9 * fade);
    }
  }
  for (let i = 0; i < Math.round(30 * dense); i++) {
    const h = hash(i + 800),
      tw = Math.sin(t * 5 + h * 30),
      a = h * Math.PI * 2 + t * 0.2;
    b.add(
      A.centre.x + Math.cos(a) * (0.25 + 0.3 * hash(i + 801)) * s,
      A.feet + hash(i + 802) * (A.crown.y - A.feet + 0.3 * s),
      A.centre.z + Math.sin(a) * (0.25 + 0.3 * hash(i + 801)) * s,
      (0.07 + 0.05 * Math.max(0, tw)) * s,
      tw > 0.4 ? "+" : ".",
      0xffe9a0,
      1.2 + 0.9 * Math.max(0, tw),
    );
  }
  // A soft ring of light stands over the hat.
  for (let i = 0; i < Math.round(16 * dense); i++) {
    const a = (i / 16) * Math.PI * 2 - t * 0.5;
    b.add(
      A.brim.x + Math.cos(a) * 0.34 * s,
      A.brim.y + 0.16 * s,
      A.brim.z + Math.sin(a) * 0.34 * s,
      0.07 * s,
      ".",
      0xfff4d0,
      1.5,
    );
  }
}

/** The spirit a fighter sheds when it rolls: blue glyphs that swirl upward. */
function spirit(
  b: GlyphBatch,
  A: Anchors,
  t: number,
  s: number,
  dense: number,
) {
  // A stream climbs off the head, narrowing as it rises.
  for (let i = 0; i < Math.round(50 * dense); i++) {
    const h = hash(i + 1000),
      age = fr(t * 1.2 + h),
      a = h * 40 + t * 2;
    b.add(
      A.crown.x + Math.cos(a) * (0.22 - 0.12 * age) * s,
      A.crown.y + age * 1.5 * s,
      A.crown.z + Math.sin(a) * (0.16 - 0.08 * age) * s,
      (0.16 - 0.06 * age) * s,
      age < 0.4 ? "*" : "+",
      age < 0.3 ? 0xeaf8ff : 0x5ab8ff,
      2.2 - 1.4 * age,
    );
  }
  const n = Math.round(110 * dense);
  for (let i = 0; i < n; i++) {
    const h = hash(i + 900),
      age = fr(t * 1.6 + h),
      a = h * Math.PI * 2 + age * 3,
      r = (0.38 + 0.45 * age) * s;
    b.add(
      A.centre.x + Math.cos(a) * r,
      A.feet + (0.2 + age * 1.9) * s,
      A.centre.z + Math.sin(a) * r * 0.7,
      (0.17 - 0.07 * age) * s,
      age < 0.3 ? "*" : age < 0.7 ? "+" : ".",
      age < 0.3 ? 0xe2f6ff : age < 0.6 ? 0x6cc8ff : 0x2f7bff,
      (2 - 1.5 * age) * Math.min(1, dense + 0.2),
    );
  }
}
