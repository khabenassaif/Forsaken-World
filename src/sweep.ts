// The streak a fast blade leaves in the air. Each frame the blade's edge,
// from near the guard to the tip, is sampled while it moves fast enough to
// read as a swing; samples fade over a fraction of a second. Pure arithmetic,
// so it can be tested without a renderer.
import type { P3 } from "./skeleton";

export const sweepLife = 0.13,
  /** Tip speed, world units per second, below which a blade leaves nothing. */
  sweepSpeed = 6;

type Sample = { base: P3; tip: P3; age: number };

export class Sweep {
  samples: Sample[] = [];
  last: P3 | undefined;
  /** Record this frame's edge; age and drop the old samples. */
  push(base: P3, tip: P3, dt: number) {
    for (const s of this.samples) s.age += dt;
    this.samples = this.samples.filter((s) => s.age < sweepLife);
    const prev = this.last;
    this.last = tip;
    if (!prev || dt <= 0) return;
    const speed =
      Math.hypot(tip.x - prev.x, tip.y - prev.y, tip.z - prev.z) / dt;
    if (speed >= sweepSpeed) this.samples.push({ base, tip, age: 0 });
  }
  /**
   * Points to draw across the streak, each with a brightness 0..1: brightest
   * at the newest sample and towards the tip, where the edge moves fastest.
   */
  points(across = 5, between = 3) {
    const out: { p: P3; k: number }[] = [],
      s = this.samples;
    for (let i = 0; i + 1 < s.length; i++) {
      const a = s[i],
        b = s[i + 1];
      for (let m = 0; m < between; m++) {
        const f = m / between,
          age = a.age + (b.age - a.age) * f,
          fresh = 1 - age / sweepLife;
        if (fresh <= 0) continue;
        for (let c = 1; c <= across; c++) {
          const g = c / across,
            lerp = (u: P3, v: P3) => ({
              x: u.x + (v.x - u.x) * f,
              y: u.y + (v.y - u.y) * f,
              z: u.z + (v.z - u.z) * f,
            }),
            base = lerp(a.base, b.base),
            tip = lerp(a.tip, b.tip);
          out.push({
            p: {
              x: base.x + (tip.x - base.x) * g,
              y: base.y + (tip.y - base.y) * g,
              z: base.z + (tip.z - base.z) * g,
            },
            k: fresh * fresh * (0.35 + 0.65 * g),
          });
        }
      }
    }
    return out;
  }
}
