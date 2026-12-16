import type { P3 } from "../skeleton";

/**
 * Where a limb drawn between two joints goes: its midpoint, its length,
 * and the turn [x, y, z, w] that lays a mesh built along +Y onto it.
 * Pure, so the 3D bodies and the tests share it.
 */
export function segment(a: P3, b: P3) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    length = Math.hypot(dx, dy, dz),
    mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  if (length < 1e-9) return { mid, length: 0, quat: [0, 0, 0, 1] };
  const x = dx / length,
    y = dy / length,
    z = dz / length;
  // Straight down: half a turn about X (the general formula divides by 0).
  if (y < -1 + 1e-9) return { mid, length, quat: [1, 0, 0, 0] };
  // From +Y to (x, y, z): axis +Y × v = (z, 0, -x), cos = y.
  const w = 1 + y,
    n = Math.hypot(z, x, w);
  return { mid, length, quat: [z / n, 0, -x / n, w / n] };
}
