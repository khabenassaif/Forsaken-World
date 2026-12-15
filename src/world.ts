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
  for (let d of [-1, 1]) make(pos(g.x + d * 2.4, g.z), "gatepost", 0.38);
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

// North of the valley, past a bridge over the dark water, lies the Fortress
// in the Mist (Benteng Kabut): an outer wall, an inner wall, and the
// courtyard where the Cursed Daimyo waits. It stays sealed until the Ash
// Guardian falls.
/** The bridge: a plank deck over the water, half-width and its two ends. */
export const bridge = { half: 1.5, z0: -24.6, z1: -18 };
/** The fortress grounds, as a rectangle. */
export const fort = { x0: -14.5, x1: 14.5, z0: -55.5, z1: -24.5 };
/** The courtyard inside the inner wall, where the final fight happens. */
export const court = { x: 0, z: -49, x0: -9.6, x1: 9.6, z0: -55.5, z1: -42.9 };
/** The two fortress gates: gaps in the walls with a roofed gate over each. */
export const fortGates = [pos(0, -32), pos(0, -42.5)];
/** Inside the inner wall, where the daimyo keeps his ground. */
export const inCourt = (x: number, z: number) =>
  x > court.x0 && x < court.x1 && z < court.z1 + 0.6;
export const onBridge = (x: number, z: number) =>
  Math.abs(x) <= bridge.half && z <= bridge.z1 + 0.2 && z >= bridge.z0 - 0.2;
export const inFort = (x: number, z: number) =>
  x >= fort.x0 && x <= fort.x1 && z >= fort.z0 && z <= fort.z1;
/** Ground anyone can stand on: the valley, the bridge, the fortress. */
export const walkable = (x: number, z: number) =>
  (Math.abs(x) <= 18 && z >= -18 && z <= 18) || onBridge(x, z) || inFort(x, z);
/** Water lies between the valley and the fortress; past the walls, rock. */
export const moat = (x: number, z: number) =>
  !walkable(x, z) && z > fort.z1 - 1.2;
/** The keep stands behind the courtyard, beyond reach. */
export const keep = pos(0, -59.2);
/** 1 for the valley, 2 north of the water. */
export const area = (z: number) => (z < -18.2 ? 2 : 1);
/** The stone road from the bridge up through both gates. */
export const road = (x: number, z: number) =>
  Math.abs(x - 1.4 * Math.sin(z * 0.23 + 1.1) * clamp((-25 - z) / 6, 0, 1));
/**
 * Fortress lanterns, after the valley's four so old checkpoints keep their
 * numbers: one at the far end of the bridge, out of every foe's sight, and
 * one in the lee of the inner wall, where the daimyo cannot see it.
 */
lamps.push(pos(-1, -21.4), pos(-6.2, -40.6));
/** Where the fortress foes stand: archers on the flanks, spirits on the road. */
export const fortSpawns = [
  { id: 6, kind: "archer", at: pos(-6.5, -30.6) },
  { id: 7, kind: "archer", at: pos(-8, -36.5) },
  { id: 8, kind: "archer", at: pos(8.2, -37.2) },
  { id: 9, kind: "spirit", at: pos(4.5, -30.2) },
  { id: 10, kind: "spirit", at: pos(2.2, -35.8) },
] as const;
export const daimyoHome = pos(court.x, court.z);
places.push(
  { name: "Jembatan", x: 0, z: -21.3 },
  { name: "Gerbang Luar", x: 0, z: -31 },
  { name: "Gerbang Dalam", x: 0, z: -41.5 },
  { name: "Halaman Daimyo", x: 0, z: -51 },
);
{
  // Clear the valley's outer trees and rocks off the bridge and the grounds.
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    if (
      (o.type === "tree" || o.type === "rock") &&
      (moat(o.x, o.z) ||
        (Math.abs(o.x) < bridge.half + 1.2 + o.r && o.z < -17.2) ||
        (o.x > fort.x0 - 1 && o.x < fort.x1 + 1 && o.z < fort.z1 + 1))
    )
      objects.splice(i, 1);
  }
  const r = rng(4401);
  // Walls are rows of stone blocks close enough that nothing slips between.
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.8);
    for (let k = 0; k <= n; k++)
      make(
        pos(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n),
        "wall",
        0.5,
        0.9 + 0.25 * r(),
      );
  };
  // The outer wall, with a gate gap on the road.
  wall(fort.x0 + 0.5, -32, -2.4, -32);
  wall(2.4, -32, fort.x1 - 0.5, -32);
  // The inner wall closes the courtyard on three sides.
  wall(court.x0, -42.5, -2.4, -42.5);
  wall(2.4, -42.5, court.x1, -42.5);
  wall(court.x0, -42.5, court.x0, fort.z0 + 0.3);
  wall(court.x1, -42.5, court.x1, fort.z0 + 0.3);
  wall(court.x0, fort.z0 + 0.3, court.x1, fort.z0 + 0.3);
  for (const g of fortGates)
    for (const d of [-1, 1]) make(pos(g.x + d * 2.4, g.z), "gatepost", 0.38);
  // Torches light the gates and the four corners of the courtyard.
  // Torches stand in the wall line either side of each gate, out of the way.
  for (const g of fortGates)
    for (const d of [-1, 1]) make(pos(g.x + d * 3.2, g.z), "torch", 0.25);
  for (const x of [-7.8, 7.8])
    for (const z of [-44.6, -53.6]) make(pos(x, z), "torch", 0.25);
  // Red banners stand on the road between the gates.
  for (const z of [-34.5, -39.5])
    for (const d of [-1, 1]) make(pos(d * 3.4, z), "banner", 0.22);
  const keep = [...lamps.slice(4), ...fortSpawns.map((s) => s.at), daimyoHome];
  for (const p of lamps.slice(4)) make(p, "lamp", 0.45);
  // Pines on the slopes and in a dark band beyond the grounds, kept off the
  // road, the walls, the lanterns and the foes.
  for (let k = 0; k < 900; k++) {
    const p = pos(-21 + r() * 42, fort.z0 - 2 + r() * (fort.z1 - fort.z0 + 2)),
      s = 0.75 + 0.6 * r(),
      pine = r() < 0.85;
    const inCourt = p.x > court.x0 - 1 && p.x < court.x1 + 1 && p.z < -41.6;
    if (
      inCourt ||
      road(p.x, p.z) < 3.2 ||
      Math.abs(p.z + 32) < 1.6 ||
      Math.abs(p.z + 42.5) < 1.6 ||
      keep.some((t) => dist(t, p) < 3.4) ||
      objects.some((t) => dist(t, p) < t.r + 0.6 + 0.5 * s)
    )
      continue;
    make(p, pine ? "pine" : "rock", (pine ? 0.48 : 0.7) * s, s);
  }
}
