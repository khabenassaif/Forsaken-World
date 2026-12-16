import * as T from "three";
import {
  gates,
  grass,
  height,
  lamps,
  meadow,
  objects,
  path,
  pond,
  rng,
} from "../world";

/**
 * One square of the valley for the 3D view, built from the same world data
 * as the Glyph view (height, path, meadow, grass, objects, lamps, gates,
 * pond), so things stand where the simulation says they do.
 */
export function buildTile(
  cx: number,
  cz: number,
  size: number,
  /** Grass and lantern light only near here; fog hides the rest. */
  focus: { x: number; z: number; r: number },
  still: boolean,
) {
  const group = new T.Group(),
    inside = (x: number, z: number, pad = 0) =>
      Math.abs(x - cx) < size / 2 - pad && Math.abs(z - cz) < size / 2 - pad,
    near = (x: number, z: number, r = focus.r) =>
      Math.hypot(x - focus.x, z - focus.z) < r;

  // Ground: the height field, tinted by meadow and path.
  const seg = 128,
    g = new T.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position,
    colour = new Float32Array(pos.count * 3),
    c = new T.Color(),
    dirt = new T.Color(0x5b4632),
    low = new T.Color(0x1b3020),
    lush = new T.Color(0x3b5a2b);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx,
      z = pos.getZ(i) + cz;
    pos.setXYZ(i, x, height(x, z), z);
    c.copy(low).lerp(lush, meadow(x, z) * 0.85);
    c.lerp(dirt, 0.85 * Math.max(0, 1 - path(x, z) / 0.95));
    c.toArray(colour, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colour, 3));
  g.computeVertexNormals();
  const ground = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  ground.receiveShadow = true;
  group.add(ground);

  // Pond: a still dark mirror over its ellipse.
  if (inside(pond.x, pond.z)) {
    const water = new T.Mesh(
      new T.CircleGeometry(1, 40),
      new T.MeshStandardMaterial({
        color: 0x0d1820,
        roughness: 0.08,
        metalness: 0.3,
        transparent: true,
        opacity: 0.92,
      }),
    );
    water.rotation.set(-Math.PI / 2, 0, -pond.turn);
    water.scale.set(pond.rx, pond.rz, 1);
    water.position.set(pond.x, height(pond.x, pond.z) + 0.05, pond.z);
    water.receiveShadow = true;
    group.add(water);
  }

  // Tall grass: one instanced draw, swaying in the shader unless the
  // player asked for less motion.
  const blade = new T.BufferGeometry();
  blade.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, 0, 1, 0], 3),
  );
  blade.setAttribute(
    "normal",
    new T.Float32BufferAttribute([0, 0.6, 0.8, 0, 0.6, 0.8, 0, 1, 0], 3),
  );
  const time = { value: 0 },
    sway = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.9 });
  sway.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float wave = sin(uTime * 1.7 + instanceMatrix[3].x * 0.8 + instanceMatrix[3].z * 0.6);
        transformed.x += wave * 0.14 * position.y;
        transformed.z += wave * 0.05 * position.y;`,
      );
  };
  const count = 5200,
    tuft = new T.InstancedMesh(blade, sway, count),
    random = rng(77),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    tint = new T.Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 8; tries++) {
    const x = focus.x + (random() * 2 - 1) * focus.r,
      z = focus.z + (random() * 2 - 1) * focus.r,
      dense = near(x, z) ? grass(x, z) : 0;
    if (dense < 0.18 || path(x, z) < 1.05 || random() > dense) continue;
    q.setFromAxisAngle(up, random() * Math.PI);
    const tall = 0.2 + 0.38 * dense * (0.6 + 0.4 * random());
    m.compose(
      new T.Vector3(x, height(x, z) - 0.02, z),
      q,
      new T.Vector3(1, tall, 1),
    );
    tuft.setMatrixAt(n, m);
    tuft.setColorAt(
      n,
      tint.setHSL(0.24 + 0.08 * random(), 0.42, 0.09 + 0.09 * random()),
    );
    n++;
  }
  tuft.count = n;
  tuft.receiveShadow = true;
  tuft.computeBoundingSphere();
  group.add(tuft);

  // Trees and rocks from the world's objects: two instanced draws each.
  const trees = objects.filter((o) => o.type === "tree" && inside(o.x, o.z)),
    rocks = objects.filter((o) => o.type === "rock" && inside(o.x, o.z)),
    bark = new T.MeshStandardMaterial({ color: 0x2b1d16, roughness: 1 }),
    needles = new T.MeshStandardMaterial({
      color: 0x1b2a22,
      roughness: 0.9,
      flatShading: true,
    }),
    stone = new T.MeshStandardMaterial({
      color: 0x4a4648,
      roughness: 0.95,
      flatShading: true,
    }),
    trunk = new T.InstancedMesh(
      new T.CylinderGeometry(0.1, 0.16, 1, 7),
      bark,
      Math.max(1, trees.length),
    ),
    crown = new T.InstancedMesh(
      new T.ConeGeometry(1, 1, 8),
      needles,
      Math.max(1, trees.length * 3),
    ),
    boulder = new T.InstancedMesh(
      new T.DodecahedronGeometry(1, 0),
      stone,
      Math.max(1, rocks.length),
    );
  trees.forEach((o, i) => {
    const y = height(o.x, o.z),
      s = o.s;
    m.compose(
      new T.Vector3(o.x, y + 1.1 * s, o.z),
      q.identity(),
      new T.Vector3(s, 2.2 * s, s),
    );
    trunk.setMatrixAt(i, m);
    for (let k = 0; k < 3; k++) {
      const r = (1.25 - 0.3 * k) * s;
      m.compose(
        new T.Vector3(o.x, y + (1.6 + 0.85 * k) * s, o.z),
        q.setFromAxisAngle(up, k + o.x),
        new T.Vector3(r, 1.5 * s, r),
      );
      crown.setMatrixAt(i * 3 + k, m);
    }
  });
  rocks.forEach((o, i) => {
    m.compose(
      new T.Vector3(o.x, height(o.x, o.z) + 0.15 * o.s, o.z),
      q.setFromAxisAngle(up, o.z),
      new T.Vector3(0.62 * o.s, 0.42 * o.s, 0.55 * o.s),
    );
    boulder.setMatrixAt(i, m);
  });
  trunk.count = trees.length;
  crown.count = trees.length * 3;
  boulder.count = rocks.length;
  for (const mesh of [trunk, crown, boulder]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // Torii at the gates: two red posts, a red tie beam, a dark lintel.
  const lacquer = new T.MeshStandardMaterial({
      color: 0x8e1d1b,
      roughness: 0.6,
    }),
    lintel = new T.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.8 });
  for (const gate of gates.filter((p) => inside(p.x, p.z))) {
    const y = height(gate.x, gate.z),
      torii = new T.Group();
    for (const d of [-1, 1]) {
      const post = new T.Mesh(
        new T.CylinderGeometry(0.16, 0.2, 3.3, 12),
        lacquer,
      );
      post.position.set(d * 2.4, 1.65, 0);
      torii.add(post);
    }
    const tie = new T.Mesh(new T.BoxGeometry(5.6, 0.18, 0.22), lacquer);
    tie.position.y = 2.65;
    const top = new T.Mesh(new T.BoxGeometry(6.6, 0.26, 0.36), lintel);
    top.position.y = 3.38;
    torii.add(tie, top);
    torii.position.set(gate.x, y, gate.z);
    torii.traverse((o) => (o.castShadow = o.receiveShadow = true));
    group.add(torii);
  }

  // Stone lanterns with a warm light each.
  for (const lamp of lamps.filter((p) => inside(p.x, p.z))) {
    const y = height(lamp.x, lamp.z),
      lantern = new T.Group(),
      granite = new T.MeshStandardMaterial({
        color: 0x6b6461,
        roughness: 0.95,
      });
    const foot = new T.Mesh(new T.BoxGeometry(0.5, 0.18, 0.5), granite);
    foot.position.y = 0.09;
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.11, 0.7, 8),
      granite,
    );
    shaft.position.y = 0.53;
    const box = new T.Mesh(
      new T.BoxGeometry(0.34, 0.3, 0.34),
      new T.MeshStandardMaterial({
        color: 0xffb35c,
        emissive: 0xffa040,
        emissiveIntensity: 2.2,
      }),
    );
    box.position.y = 1.03;
    const roof = new T.Mesh(new T.ConeGeometry(0.36, 0.26, 4), granite);
    roof.position.y = 1.31;
    roof.rotation.y = Math.PI / 4;
    lantern.add(foot, shaft, box, roof);
    lantern.traverse((o) => (o.castShadow = true));
    // Each point light costs every lit pixel: only lanterns near the focus glow.
    if (near(lamp.x, lamp.z, focus.r + 4)) {
      const glow = new T.PointLight(0xffa24a, 16, 10, 2);
      glow.position.y = 1.05;
      lantern.add(glow);
    }
    lantern.position.set(lamp.x, y, lamp.z);
    group.add(lantern);
  }

  return {
    group,
    update(t: number) {
      if (!still) time.value = t;
    },
  };
}
