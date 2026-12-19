export const PARRY_WINDOW = 0.22;
/** Fixed-step combat resource rules, shared by both renderers. */
export interface Vitals {
  hp: number;
  stamina: number;
  cooldown: number;
}
export const resetVitals = (): Vitals => ({
  hp: 100,
  stamina: 100,
  cooldown: 0,
});
export function spend(v: Vitals, cost: number) {
  if (v.hp <= 0 || v.stamina < cost) return false;
  v.stamina -= cost;
  v.cooldown = 0.55;
  return true;
}
export function recover(v: Vitals, dt: number, guarding: boolean) {
  if (v.hp <= 0) return;
  v.cooldown = Math.max(0, v.cooldown - dt);
  if (!guarding && v.cooldown === 0)
    v.stamina = Math.min(100, v.stamina + dt * 23);
}
export function strikeResult(
  v: Vitals,
  guarding: boolean,
  guardTime: number,
  facing: boolean,
  invulnerable: boolean,
) {
  if (invulnerable) return "dodge";
  if (guarding && facing && guardTime < PARRY_WINDOW && spend(v, 8))
    return "parry";
  if (guarding && facing && spend(v, 17)) {
    v.hp = Math.max(0, v.hp - 4);
    return "block";
  }
  v.hp = Math.max(0, v.hp - 19);
  v.cooldown = 0.7;
  return "hit";
}

// Clip time 0.75 is always contact. Scale the animation and warning together.
export function pattern(wave: number, index: number) {
  if (wave >= 2 && index % 2 === 0)
    return { name: "Sapuan", windup: 1.08, range: 2.28, cosine: 0.5 };
  if (wave >= 3)
    return { name: "Cakar kilat", windup: 0.51, range: 1.6, cosine: 0.5 };
  return { name: "Cakar", windup: 0.75, range: 1.7, cosine: 0.5 };
}
