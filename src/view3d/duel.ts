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
  if (guarding && facing && guardTime < 0.22 && spend(v, 8)) return "parry";
  if (guarding && facing && spend(v, 17)) {
    v.hp = Math.max(0, v.hp - 4);
    return "block";
  }
  v.hp = Math.max(0, v.hp - 19);
  v.cooldown = 0.7;
  return "hit";
}
