import * as T from "three";

/**
 * Japanese props that no free pack has, modelled in code as PRD revisi 2
 * allows: bevelled edges, real details, and CC0 Poly Haven textures. No
 * plain boxes, cones or cylinders stand in for a shape.
 */
export type Textures = (
  name: string,
  repeat?: [number, number],
) => {
  map: T.Texture;
  normalMap: T.Texture;
  roughnessMap: T.Texture;
};

/** Rounded-rectangle outline, centred, for bevelled beams. */
function rounded(w: number, h: number, r: number) {
  const s = new T.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A beam of rounded section swept along a path (kasagi, shimaki, nuki). */
function beam(section: T.Shape, points: T.Vector3[], steps: number) {
  const g = new T.ExtrudeGeometry(section, {
    steps,
    bevelEnabled: false,
    extrudePath: new T.CatmullRomCurve3(points),
  });
  g.computeVertexNormals();
  return g;
}

/** Lathe from a side profile [radius, height] pairs. */
const lathe = (profile: [number, number][], sides: number) =>
  new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  );

/**
 * Myojin torii about 5.6 m wide and 4.6 m tall: leaning, tapered lacquered
 * pillars on stone bases with black sleeves, a pierced tie beam with
 * wedges, a central strut, and the upswept double lintel.
 */
export function torii(tex: Textures) {
  const group = new T.Group(),
    // Vermilion lacquer: the wood's grain and wear come through its normal
    // and roughness maps; its dark albedo would turn the red to brown.
    lacquer = new T.MeshStandardMaterial({
      name: "Lacquer",
      normalMap: tex("lacquered_cherry_wood", [1, 3]).normalMap,
      roughnessMap: tex("lacquered_cherry_wood", [1, 3]).roughnessMap,
      color: 0xc8341f,
      roughness: 0.6,
    }),
    ink = new T.MeshStandardMaterial({
      name: "Lacquer_Ink",
      ...tex("lacquered_cherry_wood", [3, 1]),
      color: 0x231b18,
      roughness: 0.6,
    }),
    stone = new T.MeshStandardMaterial({
      name: "Stone_Torii",
      ...tex("japanese_stone_wall", [1, 1]),
      color: 0xb9b2a6,
    });
  const span = 2.35,
    lean = 0.035;
  for (const side of [-1, 1]) {
    const pillar = new T.Group();
    // Tapered round pillar with a sleeve (nemaki) and a rounded cap.
    const shaft = new T.Mesh(
      lathe(
        [
          [0, 0],
          [0.22, 0],
          [0.21, 3.9],
          [0.19, 3.96],
          [0, 3.97],
        ],
        28,
      ),
      lacquer,
    );
    const sleeve = new T.Mesh(
      lathe(
        [
          [0.235, 0.02],
          [0.245, 0.06],
          [0.24, 0.62],
          [0.225, 0.66],
          [0.0, 0.66],
        ],
        28,
      ),
      ink,
    );
    // Stone base (kamebara): a low turtle-backed drum.
    const base = new T.Mesh(
      lathe(
        [
          [0, 0],
          [0.42, 0],
          [0.44, 0.06],
          [0.4, 0.2],
          [0.3, 0.26],
          [0, 0.27],
        ],
        24,
      ),
      stone,
    );
    base.position.y = -0.22;
    pillar.add(base, shaft, sleeve);
    pillar.position.x = side * span;
    pillar.rotation.z = -side * lean;
    group.add(pillar);
  }
  // Tie beam (nuki), through the pillars and out past them.
  const nuki = new T.Mesh(
    beam(
      rounded(0.16, 0.3, 0.04),
      [new T.Vector3(0, 0, -3.05), new T.Vector3(0, 0, 3.05)],
      1,
    ),
    lacquer,
  );
  nuki.position.y = 3.05;
  nuki.rotation.y = Math.PI / 2;
  // Wedges (kusabi) where the tie beam meets each pillar.
  for (const side of [-1, 1]) {
    const wedge = new T.Mesh(
      beam(
        rounded(0.1, 0.2, 0.02),
        [new T.Vector3(0, 0, -0.16), new T.Vector3(0, 0, 0.16)],
        1,
      ),
      ink,
    );
    wedge.position.set(side * 2.62, 3.05, 0);
    group.add(wedge);
  }
  // Lower lintel (shimaki) red, upper lintel (kasagi) black, both upswept.
  const sweep = (half: number, rise: number, n = 24) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = -half + (2 * half * i) / n,
        u = Math.abs(x) / half;
      return new T.Vector3(0, rise * u ** 3.2, x);
    });
  const shimaki = new T.Mesh(
    beam(rounded(0.34, 0.26, 0.05), sweep(3.15, 0.14), 32),
    lacquer,
  );
  shimaki.position.y = 4.05;
  shimaki.rotation.y = Math.PI / 2;
  const kasagi = new T.Mesh(
    beam(rounded(0.42, 0.3, 0.07), sweep(3.55, 0.36), 40),
    ink,
  );
  kasagi.position.y = 4.36;
  kasagi.rotation.y = Math.PI / 2;
  // Centre strut (gakuzuka) with a framed plaque.
  const strut = new T.Mesh(
    beam(
      rounded(0.2, 0.14, 0.03),
      [new T.Vector3(0, 3.18, 0), new T.Vector3(0, 3.92, 0)],
      1,
    ),
    lacquer,
  );
  const plaque = new T.Mesh(
    beam(
      rounded(0.46, 0.08, 0.03),
      [new T.Vector3(0, 3.24, 0.09), new T.Vector3(0, 3.86, 0.09)],
      1,
    ),
    ink,
  );
  group.add(nuki, shimaki, kasagi, strut, plaque);
  group.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
  });
  return group;
}

/**
 * Kasuga stone lantern about 2 m tall: hexagonal base, ringed post,
 * platform, a firebox with windows (lit inside), a roof with upturned
 * corners and a jewel finial. Returns the light so the scene can own it.
 */
export function ishidoro(tex: Textures) {
  const group = new T.Group(),
    stone = new T.MeshStandardMaterial({
      name: "Stone_Lantern",
      ...tex("mossy_rock", [1, 1]),
      color: 0xc9c3b6,
      roughness: 0.95,
    });
  const add = (g: T.BufferGeometry, y: number, m: T.Material = stone) => {
    const mesh = new T.Mesh(g, m);
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  };
  // Base (kiso), post (sao) with rings, platform (chudai): six-sided where
  // the old lanterns are, round where they are turned.
  add(
    lathe(
      [
        [0, 0],
        [0.42, 0],
        [0.42, 0.1],
        [0.34, 0.16],
        [0.18, 0.2],
        [0, 0.2],
      ],
      6,
    ),
    0,
  );
  add(
    lathe(
      [
        [0, 0],
        [0.12, 0],
        [0.115, 0.3],
        [0.135, 0.32],
        [0.135, 0.36],
        [0.11, 0.38],
        [0.105, 0.72],
        [0.13, 0.74],
        [0.13, 0.78],
        [0, 0.78],
      ],
      20,
    ),
    0.2,
  );
  add(
    lathe(
      [
        [0, 0],
        [0.2, 0],
        [0.34, 0.1],
        [0.34, 0.17],
        [0, 0.17],
      ],
      6,
    ),
    0.98,
  );
  // Firebox (hibukuro): six panels, windows cut through two facing pairs.
  const panel = (window: boolean) => {
    const s = rounded(0.27, 0.36, 0.01);
    if (window) {
      const hole = new T.Path();
      hole.moveTo(-0.08, -0.11);
      hole.lineTo(0.08, -0.11);
      hole.lineTo(0.08, 0.1);
      hole.quadraticCurveTo(0, 0.15, -0.08, 0.1);
      hole.lineTo(-0.08, -0.11);
      s.holes.push(hole);
    }
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.025);
    return g;
  };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6,
      p = new T.Mesh(panel(i % 3 !== 2), stone);
    p.position.set(Math.sin(a) * 0.235, 1.33, Math.cos(a) * 0.235);
    p.rotation.y = a;
    group.add(p);
  }
  // Paper-warm glow inside the firebox.
  const flame = new T.MeshStandardMaterial({
    color: 0xffc27a,
    emissive: 0xff9a3c,
    emissiveIntensity: 3.2,
    roughness: 1,
  });
  add(
    lathe(
      [
        [0, 0],
        [0.17, 0],
        [0.17, 0.3],
        [0, 0.3],
      ],
      6,
    ),
    1.18,
    flame,
  );
  // Roof (kasa): six-sided, flaring, with curled corners (warabite).
  add(
    lathe(
      [
        [0, 0],
        [0.52, 0],
        [0.55, 0.05],
        [0.46, 0.1],
        [0.24, 0.26],
        [0.1, 0.32],
        [0, 0.33],
      ],
      6,
    ),
    1.52,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      curl = new T.Mesh(
        new T.TorusGeometry(0.05, 0.022, 8, 14, Math.PI * 1.3),
        stone,
      );
    curl.position.set(Math.sin(a) * 0.55, 1.6, Math.cos(a) * 0.55);
    curl.rotation.set(0, a + Math.PI / 2, Math.PI / 2);
    group.add(curl);
  }
  // Jewel finial (hoju) on a lotus seat.
  add(
    lathe(
      [
        [0, 0],
        [0.09, 0],
        [0.11, 0.04],
        [0.07, 0.07],
        [0.1, 0.13],
        [0.09, 0.2],
        [0.05, 0.26],
        [0.01, 0.3],
        [0, 0.3],
      ],
      16,
    ),
    1.84,
  );
  group.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
  });
  const light = new T.PointLight(0xffa04a, 9, 9, 2);
  light.position.y = 1.33;
  light.castShadow = false;
  group.add(light);
  return { group, light };
}
