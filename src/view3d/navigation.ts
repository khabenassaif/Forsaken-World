import { corners } from "./arenaNav";
import { solids } from "./arena";
export { solids };
type Point = { x: number; z: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function clearPath(a: Point, b: Point, margin = 0.35) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    lengthSq = dx * dx + dz * dz;
  for (const [x, z, r] of solids) {
    const t = Math.min(
      1,
      Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (lengthSq || 1)),
    );
    const u = a.x + t * dx - x,
      v = a.z + t * dz - z;
    if (u * u + v * v < (r + margin) ** 2 - 1e-7) return false;
  }
  return true;
}
// Visibility shortcuts over Recast polygon corners. Recheck against exact
// collision radii because the bake quantizes contours to a 10 cm grid.
const points = corners
  .map(([x, z]) => ({ x: x / 10, z: z / 10 }))
  .filter((p) => clearPath(p, p, 0.36));
let graph: [number, number][][] | undefined;
export function waypoint(a: Point, b: Point): Point {
  if (clearPath(a, b)) return b;
  graph ??= points.map((p, i) =>
    points.flatMap((q, j): [number, number][] =>
      i !== j && clearPath(p, q) ? [[j, distance(p, q)]] : [],
    ),
  );
  // Search from the destination so every visible corner can be considered
  // as the first step. Stop as soon as no remaining path could be shorter.
  const cost = points.map((p) => (clearPath(p, b) ? distance(p, b) : Infinity));
  const visited = new Uint8Array(points.length);
  let best = Infinity,
    next = b;
  for (;;) {
    let n = -1,
      m = best;
    for (let j = 0; j < points.length; j++)
      if (!visited[j] && cost[j] < m) {
        m = cost[j];
        n = j;
      }
    if (n === -1) return next;
    visited[n] = 1;
    const p = points[n],
      d = distance(p, a);
    if (m + d < best && d > 0.001 && clearPath(a, p)) {
      best = m + d;
      next = p;
    }
    for (const [j, w] of graph[n]) if (m + w < cost[j]) cost[j] = m + w;
  }
}
