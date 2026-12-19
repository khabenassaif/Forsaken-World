import { PARRY_WINDOW } from "./duel";

export function quickSlot(code: string) {
  if (!/^Digit[0-4]$/.test(code)) return null;
  return (Number(code.slice(-1)) + 4) % 5;
}

export function radialIndex(x: number, y: number, radius: number) {
  if (Math.hypot(x, y) < radius * 0.42) return null;
  return (Math.round((Math.atan2(x, -y) * 5) / (2 * Math.PI)) + 5) % 5;
}

export function parryHint(t: number, windup: number) {
  if (t < 0 || t >= windup) return null;
  return { progress: t / windup, now: windup - t < PARRY_WINDOW };
}
export function stickOffset(dx: number, dy: number) {
  const f = Math.min(1, 30 / (Math.hypot(dx, dy) || 1));
  return [dx * f, dy * f];
}
