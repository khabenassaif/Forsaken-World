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
// Beside the opening path lies a dark pond, and beyond it an old pavilion.
// Sizes are half-extents; `turn` rotates each in plan.
export const pond = { x: -4.7, z: 8.8, rx: 1.95, rz: 1.3, turn: -0.35 },
  pavilion = { x: -9.4, z: 9.7, w: 2.1, d: 1.6, turn: 0.3 };
/** Coordinates of `x, z` in a landmark's own rotated frame. */
export function local(
  m: { x: number; z: number; turn: number },
  x: number,
  z: number,
) {
  const c = Math.cos(m.turn),
    s = Math.sin(m.turn),
    dx = x - m.x,
    dz = z - m.z;
  return pos(dx * c + dz * s, dz * c - dx * s);
}
/** 0 at the pond's centre, 1 on its shore. */
export function shore(x: number, z: number) {
  const q = local(pond, x, z);
  return Math.hypot(q.x / pond.rx, q.z / pond.rz);
}
export function clearPath(from: V, to: V) {
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared === 0) return true;
  return objects.every((object) => {
    // Water does not hide anyone.
    if (object.type === "pond") return true;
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

// Clear the trees and rocks that the pond and pavilion now stand on, then
// give both solid footprints made of circles.
{
  const roof = (o: V) => {
    const q = local(pavilion, o.x, o.z);
    return Math.abs(q.x) < pavilion.w + 1.4 && Math.abs(q.z) < pavilion.d + 1.4;
  };
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (o.type !== "tree" && o.type !== "rock") continue;
    if (shore(o.x, o.z) < 1 + (o.r + 0.6) / pond.rz || roof(o))
      objects.splice(i, 1);
  }
  const along = (m: typeof pond | typeof pavilion, x: number, z: number) =>
    pos(
      m.x + x * Math.cos(m.turn) - z * Math.sin(m.turn),
      m.z + x * Math.sin(m.turn) + z * Math.cos(m.turn),
    );
  for (const k of [-1, 0, 1])
    make(along(pond, k * (pond.rx - pond.rz), 0), "pond", pond.rz * 0.92);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      make(
        along(pavilion, x * pavilion.w * 0.48, z * pavilion.d * 0.4),
        "pavilion",
        1.18,
      );
}

// Beyond the opening path the valley opens into named places, each drawn in
// glyphs and shown on the map.
/** A shallow brook runs in from the west edge and feeds the pond. It can be waded. */
export const brookLine = [
  pos(-18.6, 5),
  pos(-15.5, 6.2),
  pos(-12.6, 5.7),
  pos(-10, 6.5),
  pos(-7.9, 7.9),
  pos(-6.3, 9.3),
];
/** 0 on the brook's centre line, 1 on its bank. */
export function brook(x: number, z: number) {
  // Far from the water, skip the segments: nothing out here needs the distance.
  if (x > -4.3 || z < 3 || z > 11.3) return 9;
  let best = Infinity;
  for (let i = 1; i < brookLine.length; i++) {
    const a = brookLine[i - 1],
      b = brookLine[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best / (0.55 + 0.12 * Math.sin(x * 1.3 + 0.4));
}
/** A bamboo grove in the east; the eastern path runs through it. */
export const grove = { x: 15, z: 3.4, rx: 3.6, rz: 5.4 };
/** 0 at the grove's heart, 1 at its edge. */
export const thicket = (x: number, z: number) =>
  Math.hypot((x - grove.x) / grove.rx, (z - grove.z) / grove.rz);
/** Old ronin graves in the north-west, rows of stones behind two stone lanterns. */
export const graves = { x: -14.5, z: -13.6, w: 2.6, d: 2.3, turn: 0.18 };
/** Whether a point lies inside the graveyard, grown out by `pad`. */
export function yard(x: number, z: number, pad = 0) {
  const q = local(graves, x, z);
  return Math.abs(q.x) < graves.w + pad && Math.abs(q.z) < graves.d + pad;
}
/** A round stone dais where the Ash Guardian rises; flat, so the arena stays open. */
export const dais = { x: altar.x, z: altar.z, r: 2.7 };
/** How tall the grass stands here, 0..1. Meadows grow in patches with soft edges. */
export function meadow(x: number, z: number) {
  const n =
    0.5 * Math.sin(x * 0.52 + z * 0.31 + 0.7) +
    0.45 * Math.cos(z * 0.63 - x * 0.27) +
    0.25 * Math.sin(x * 0.97 - z * 0.81 + 1.9) +
    0.1 * Math.cos(x * 1.9 + z * 1.6);
  return ease((n + 0.02) / 0.3);
}
/** Tall grass here, 0..1: the meadows, but none by the brook, under the bamboo or among the graves. */
export const grass = (x: number, z: number) =>
  yard(x, z, 0.5) || thicket(x, z) < 0.95
    ? 0
    : meadow(x, z) * clamp(brook(x, z) - 1.2, 0, 1);
/** A point in the graveyard's own frame: X along the rows, Z toward its gate. */
export const inYard = (X: number, Z: number) =>
  pos(
    graves.x + X * Math.cos(graves.turn) - Z * Math.sin(graves.turn),
    graves.z + X * Math.sin(graves.turn) + Z * Math.cos(graves.turn),
  );
/**
 * Spirits that keep to a place. One sleeps under the graves and rises when
 * the ronin comes near; one waits unseen in the bamboo and springs out.
 */
export const haunts: { id: number; kind: "grave" | "bamboo"; at: V }[] = [
  { id: 2, kind: "bamboo", at: pos(13.25, 1.5) },
  { id: 3, kind: "grave", at: inYard(0, 0.8) },
];
/** Stones with words cut into them, one at each place. */
export const inscriptions: (V & { title: string; pages: string[] })[] = [
  {
    ...pos(-15.2, 4.4),
    title: "Batu Penyeberangan",
    pages: [
      "Airnya dangkal, tetapi tak pernah diam. Para peziarah dulu menyeberang di sini tanpa alas kaki, supaya lembah mengenali langkah mereka.",
      "Siapa menyeberang dengan pedang terhunus, airnya akan mengingat.",
    ],
  },
  {
    ...pos(-10.29, 12.57),
    title: "Papan Paviliun",
    pages: [
      "Paviliun Penantian. Di bawah atap ini para ronin menunggu tuan yang tak pernah kembali. Lentera di bawah teritisnya tidak pernah dipadamkan.",
    ],
  },
  {
    ...pos(11, 4.6),
    title: "Batu di Rumpun Bambu",
    pages: [
      "Jangan percaya pada sunyi di antara bambu. Angin di sini menyimpan napas sesuatu yang menunggu.",
    ],
  },
  {
    ...inYard(0, 3),
    title: "Batu Peringatan Makam",
    pages: [
      "Di sini berbaring mereka yang menjaga lembah sebelum kami. Tiap nisan mengikat satu nama.",
      "Satu nama tidak mau tidur.",
    ],
  },
  {
    ...pos(2.6, -3.8),
    title: "Prasasti Altar",
    pages: [
      "Lima roh mengikat yang keenam. Bila kelimanya bebas, abu di altar ini akan berdiri dan mencari tuannya.",
      "Saat amarahnya memuncak, rune di lingkaran ini menyala.",
    ],
  },
];
/** Names for the map, placed where each place is. */
export const places = [
  { name: "Kolam", x: pond.x, z: pond.z - 4.4 },
  { name: "Paviliun", x: pavilion.x, z: pavilion.z },
  { name: "Sungai", x: -14, z: 6 },
  { name: "Hutan Bambu", x: grove.x, z: grove.z },
  { name: "Makam", x: graves.x, z: graves.z },
  { name: "Altar", x: altar.x, z: altar.z },
];
{
  // Clear what the new places stand on: trees in the water, the grove, the yard.
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (o.type !== "tree" && o.type !== "rock") continue;
    if (
      brook(o.x, o.z) < 1 + (o.r + 0.35) / 0.55 ||
      thicket(o.x, o.z) < 1.08 ||
      yard(o.x, o.z, 1.2) ||
      dist(o, dais) < dais.r + o.r + 0.6
    )
      objects.splice(i, 1);
  }
  // Bamboo grows in clumps on a jittered grid, leaving the path open.
  const r = rng(911),
    keep = [...spawns, ...lamps, ...gates, altar, start];
  for (let x = grove.x - grove.rx; x <= grove.x + grove.rx; x += 1.4)
    for (let z = grove.z - grove.rz; z <= grove.z + grove.rz; z += 1.4) {
      const p = pos(x + (r() - 0.5) * 0.7, z + (r() - 0.5) * 0.7),
        s = 0.85 + 0.3 * r();
      if (
        thicket(p.x, p.z) < 1 &&
        path(p.x, p.z) > 1.6 &&
        Math.abs(p.x) < 17.6 &&
        Math.abs(p.z) < 17.6 &&
        keep.every((t) => dist(t, p) > 3.6)
      )
        make(p, "bamboo", 0.42, s);
    }
  // Four rows of graves, a few long gone, and a stone lantern at each front corner.
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const s = 0.85 + 0.3 * r();
      if (r() < 0.14) continue;
      make(
        inYard(-2.25 + i * 1.5 + (r() - 0.5) * 0.2, -1.9 + j * 1.75),
        "grave",
        0.3,
        s,
      );
    }
  for (const x of [-2.3, 2.3]) make(inYard(x, 3.05), "toro", 0.36);
  // Each inscribed stone stands on cleared ground.
  for (const t of inscriptions)
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if ((o.type === "tree" || o.type === "rock") && dist(o, t) < o.r + 0.7)
        objects.splice(i, 1);
    }
  for (const t of inscriptions) make(t, "stele", 0.3);
}
