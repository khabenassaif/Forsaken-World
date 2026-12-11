export type V = { x: number; z: number };
export const pos = (x: number, z: number) => ({ x, z }),
  dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z),
  unit = (x: number, z: number) => {
    let n = Math.hypot(x, z) || 1;
    return pos(x / n, z / n);
  },
  clamp = (a: number, l = 0, h = 100) => Math.min(h, Math.max(l, a)),
  /** Smoothstep over 0..1, clamped. */
  ease = (t: number) => {
    const v = clamp(t, 0, 1);
    return v * v * (3 - 2 * v);
  };
export function rng(s: number) {
  return () =>
    ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}
export function joystickInput(x: number, z: number) {
  const distance = Math.hypot(x, z);
  const deadzone = 7,
    radius = 36;
  if (distance <= deadzone) return pos(0, 0);
  const strength = Math.min(1, (distance - deadzone) / (radius - deadzone));
  return pos((x / distance) * strength, (z / distance) * strength);
}
export const height = (x: number, z: number) =>
  0.21 * Math.sin(x * 0.51 + z * 0.23) +
  0.21 * Math.cos(z * 0.48) +
  0.12 * Math.cos(x * 0.9 - z * 0.35);
export const spawns = [
    pos(1, 3),
    pos(-10, 4),
    pos(10, 1),
    pos(-8, -9),
    pos(8, -11),
  ],
  altar = pos(0, -6),
  start = pos(0, 11);
export const lamps = [pos(-2, 11), pos(-2, -3), pos(12, -6), pos(-13, -5)],
  gates = [pos(0, 6.7), pos(0, -13.5)];
export const path = (x: number, z: number) =>
  Math.min(
    Math.abs(x - 1.2 * Math.sin(z * 0.54)),
    Math.abs(z - 2 + 2 * Math.sin(x * 0.34)),
    Math.abs(z + 9 - 2 * Math.cos(x * 0.5)),
  );
export const objects: (V & { r: number; type: string; s: number })[] = [];
export function clearPath(from: V, to: V) {
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared === 0) return true;
  return objects.every((object) => {
    const along = clamp(
      ((object.x - from.x) * dx + (object.z - from.z) * dz) / lengthSquared,
      0,
      1,
    );
    return (
      Math.hypot(
        object.x - from.x - dx * along,
        object.z - from.z - dz * along,
      ) > object.r
    );
  });
}
const make = (p: V, type: string, r: number, s = 1) =>
  objects.push({ ...p, r, type, s });
for (let g of gates)
  for (let d of [-1, 1]) make(pos(g.x + d * 2.4, g.z), "post", 0.38);
for (let p of lamps) make(p, "lamp", 0.45);
const random = rng(382);
for (let k = 0; k < 400; k++) {
  let p = pos(random() * 48 - 24, random() * 48 - 24),
    outer = Math.max(Math.abs(p.x), Math.abs(p.z)) > 19;
  if (
    !outer &&
    (path(p.x, p.z) < 2.1 ||
      [...spawns, ...lamps, altar, start, ...gates].some(
        (t) => dist(t, p) < 3.6,
      ) ||
      objects.some((t) => dist(t, p) < 2.4))
  )
    continue;
  let tree = outer || random() < 0.64,
    s = 0.7 + 0.7 * random();
  make(p, tree ? "tree" : "rock", (tree ? 0.49 : 0.78) * s, s);
}
