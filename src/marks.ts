import { B } from "./balance";
import { height, type V } from "./world";

/** What a mark is drawn into: the scene's per-frame glyph batch. */
export interface GlyphSink {
  add(
    x: number,
    y: number,
    z: number,
    size: number,
    ch: string,
    color: number,
    k?: number,
    wind?: number,
    rot?: number,
  ): void;
}

export type Kind = "claw" | "sweep" | "pulse" | "cut" | "cleave" | "tell";

interface Mark {
  kind: Kind;
  x: number;
  z: number;
  /** Unit direction: where the blow travels. */
  dx: number;
  dz: number;
  born: number;
  seed: number;
}

/** How long each mark lives, seconds: impact, then a cooling aftermath. */
const life: Record<Kind, number> = {
  claw: 1.1,
  sweep: 1.3,
  pulse: 1.6,
  cut: 0.32,
  cleave: 0.75,
  tell: 0.3,
};
/** Hot core, body, cooled ember: every mark burns down through these. */
const hot = 0xfff0d0,
  ember = 0xff5a3c,
  ash = 0x6a2a24,
  steel = 0xfff6dc;

const ease = (t: number) => 1 - (1 - t) * (1 - t);
/** Glyph turn that lays a "|" along a world-space stroke as the camera sees it. */
const along = (dx: number, dy: number, dz: number) =>
  Math.atan2((dy - dz) * 0.7071, dx) - Math.PI / 2;
/** A stable 0..1 value from a seed and an index; no Math.random in the world. */
const hash = (seed: number, i: number) => {
  const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Glyph marks left by blows, drawn in the world under the HUD. Each one has
 * its own shape, so a claw never reads like a sweep or a pulse:
 *
 * - claw: three raking lines torn along the ground in front of the spirit;
 * - sweep: a crescent of shards thrown along the Guardian's arc, settling as ash;
 * - pulse: fault lines that crack outward from the Guardian, then cool;
 * - cut / cleave: the ronin's light and heavy hits, a slash across the target,
 *   the heavy crossed and throwing sparks;
 * - tell: a spirit's eyes flare as it gathers a quick answer to a cut.
 *
 * Each mark flashes hot for a frame or two, holds while its shape spreads, and
 * cools from ember to ash. Marks live in a fixed pool, so nothing is allocated
 * while fighting; with reduced motion they keep their shapes but nothing flies.
 */
export class Marks {
  private pool: Mark[] = Array.from({ length: 24 }, () => ({
    kind: "cut" as Kind,
    x: 0,
    z: 0,
    dx: 0,
    dz: 1,
    born: -99,
    seed: 0,
  }));
  private next = 0;
  still = false;

  add(kind: Kind, at: V, dx: number, dz: number, now: number) {
    const m = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    const l = Math.hypot(dx, dz) || 1;
    m.kind = kind;
    m.x = at.x;
    m.z = at.z;
    m.dx = dx / l;
    m.dz = dz / l;
    m.born = now;
    m.seed = (at.x * 7.13 + at.z * 3.71 + now * 0.37) % 997;
  }
  /** Marks still burning at `now`, for tests and for budgets. */
  live(now: number) {
    return this.pool.filter(
      (m) => now - m.born >= 0 && now - m.born < life[m.kind],
    ).length;
  }
  draw(b: GlyphSink, now: number) {
    for (const m of this.pool) {
      const age = now - m.born;
      if (age < 0 || age >= life[m.kind]) continue;
      const t = age / life[m.kind];
      // The first frames are white-hot; then the mark cools through ember to ash.
      const flash = age < 0.05,
        cool = (u: number) => (flash ? hot : u < 0.35 ? ember : ash),
        fade = 1 - ease(t);
      if (m.kind === "claw") this.claw(b, m, age, t, cool, fade, flash);
      else if (m.kind === "sweep") this.sweep(b, m, age, t, cool, fade, flash);
      else if (m.kind === "pulse") this.pulse(b, m, age, t, cool, fade, flash);
      else if (m.kind === "cut") this.cut(b, m, fade, flash);
      else if (m.kind === "cleave") this.cleave(b, m, t, cool, fade, flash);
      else this.tell(b, m, t, fade);
    }
  }
  private claw(
    b: GlyphSink,
    m: Mark,
    age: number,
    t: number,
    cool: (u: number) => number,
    fade: number,
    flash: boolean,
  ) {
    const reach = B.claw.radius * 0.9,
      grow = ease(Math.min(1, age / 0.09)),
      px = -m.dz,
      pz = m.dx,
      rot = along(m.dx, 0, m.dz);
    for (let line = -1; line <= 1; line++)
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9;
        if (u > grow) break;
        const s = 0.5 + u * reach,
          x = m.x + m.dx * s + px * line * 0.26 * (0.6 + u),
          z = m.z + m.dz * s + pz * line * 0.26 * (0.6 + u);
        b.add(
          x,
          height(x, z) + 0.06,
          z,
          0.3,
          "|",
          cool(t),
          (flash ? 2.2 : 1.5) * fade * (1.1 - u * 0.4),
          0,
          rot,
        );
      }
  }
  private sweep(
    b: GlyphSink,
    m: Mark,
    age: number,
    t: number,
    cool: (u: number) => number,
    fade: number,
    flash: boolean,
  ) {
    const r = B.sweep.radius,
      base = Math.atan2(m.dz, m.dx),
      spread = ease(Math.min(1, age / 0.14));
    for (let i = 0; i < 26; i++) {
      const a = base + (i / 25 - 0.5) * 3.04 * spread,
        lift = this.still
          ? 0
          : Math.max(0, Math.sin(Math.min(1, t * 2.2) * Math.PI)) *
            (0.4 + hash(m.seed, i) * 0.6),
        rr = r * (0.82 + hash(m.seed, i + 40) * 0.25),
        x = m.x + Math.cos(a) * rr,
        z = m.z + Math.sin(a) * rr;
      b.add(
        x,
        height(x, z) + 0.08 + lift,
        z,
        0.27,
        t < 0.45 ? "^" : ".",
        cool(t),
        (flash ? 2.2 : 1.4) * fade,
        0,
        -a,
      );
    }
  }
  private pulse(
    b: GlyphSink,
    m: Mark,
    age: number,
    t: number,
    cool: (u: number) => number,
    fade: number,
    flash: boolean,
  ) {
    const reach = B.pulse.radius,
      grow = ease(Math.min(1, age / 0.16));
    for (let crack = 0; crack < 7; crack++) {
      let a = (crack / 7) * 6.2832 + hash(m.seed, crack) * 0.6,
        x = m.x,
        z = m.z;
      // Each fault wanders as it runs out, in short straight segments.
      for (let i = 0; i < 10; i++) {
        const u = (i + 1) / 10;
        if (u > grow) break;
        a += (hash(m.seed, crack * 13 + i) - 0.5) * 0.7;
        x += Math.cos(a) * reach * 0.1;
        z += Math.sin(a) * reach * 0.1;
        const rot = along(Math.cos(a), 0, Math.sin(a));
        b.add(
          x,
          height(x, z) + 0.05,
          z,
          0.3,
          "|",
          cool(t + u * 0.2),
          (flash ? 2.4 : 1.6) * fade * (1.2 - u * 0.5),
          0,
          rot,
        );
        // The crack's end throws up a short column of embers.
        if (i === 9 && !this.still && t < 0.5)
          for (let h = 0; h < 3; h++)
            b.add(
              x,
              height(x, z) + 0.2 + h * 0.25 + t * 0.8,
              z,
              0.18,
              "'",
              ember,
              1.4 * (1 - t * 2),
              0,
              0,
            );
      }
    }
  }
  private cut(b: GlyphSink, m: Mark, fade: number, flash: boolean) {
    // A single stroke across the target, at right angles to the blow.
    const rot = along(-m.dz * 0.42, 0.22, m.dx * 0.42),
      y = height(m.x, m.z) + 1.05;
    for (let i = -3; i <= 3; i++) {
      const u = i / 3,
        x = m.x - m.dz * u * 0.42,
        z = m.z + m.dx * u * 0.42;
      b.add(
        x,
        y + u * 0.22,
        z,
        0.34,
        "|",
        steel,
        (flash ? 2.6 : 1.8) * fade * (1 - Math.abs(u) * 0.5),
        0,
        rot,
      );
    }
  }
  private cleave(
    b: GlyphSink,
    m: Mark,
    t: number,
    cool: (u: number) => number,
    fade: number,
    flash: boolean,
  ) {
    // Two crossing strokes, then sparks thrown on along the blow.
    const y = height(m.x, m.z) + 1.0;
    for (const side of [-1, 1]) {
      const rot = along(-m.dz * 0.55, side * 0.35, m.dx * 0.55);
      for (let i = -4; i <= 4; i++) {
        const u = i / 4,
          x = m.x - m.dz * u * 0.55,
          z = m.z + m.dx * u * 0.55;
        b.add(
          x,
          y + u * side * 0.35,
          z,
          0.36,
          "|",
          steel,
          (flash ? 2.8 : 2) *
            Math.max(0, 1 - t * 2.4) *
            (1 - Math.abs(u) * 0.45),
          0,
          rot,
        );
      }
    }
    if (this.still) return;
    for (let i = 0; i < 8; i++) {
      const a = Math.atan2(m.dz, m.dx) + (hash(m.seed, i) - 0.5) * 1.6,
        d = 0.3 + ease(t) * (1.4 + hash(m.seed, i + 9) * 1.2),
        x = m.x + Math.cos(a) * d,
        z = m.z + Math.sin(a) * d,
        drop = t * t * 1.4;
      b.add(
        x,
        height(x, z) + 1 + hash(m.seed, i + 20) * 0.4 - drop,
        z,
        0.16,
        "*",
        cool(t),
        1.6 * fade,
        0,
        0,
      );
    }
  }
  private tell(b: GlyphSink, m: Mark, t: number, fade: number) {
    // The eyes flare, and loose sparks are drawn in toward them.
    const y = height(m.x, m.z) + 1.55;
    for (const side of [-1, 1])
      b.add(
        m.x - m.dz * side * 0.09,
        y,
        m.z + m.dx * side * 0.09,
        0.15,
        "*",
        0xff4a3a,
        2.4 * fade,
        0,
        0,
      );
    if (this.still) return;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832 + m.seed,
        d = 0.9 * (1 - ease(t));
      b.add(
        m.x + Math.cos(a) * d,
        y + Math.sin(a * 2) * 0.3 * (1 - t),
        m.z + Math.sin(a) * d,
        0.12,
        ".",
        0xff7a5c,
        1.5 * fade,
        0,
        0,
      );
    }
  }
}
