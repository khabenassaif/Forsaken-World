import * as T from "three";
import {
  bones,
  orient,
  PELVIS,
  NECK,
  HEAD,
  SHOULDER_L,
  SHOULDER_R,
  ELBOW_L,
  ELBOW_R,
  HAND_L,
  HAND_R,
  ANKLE_L,
  ANKLE_R,
  type P3,
  type Rig,
} from "../skeleton";
import { height, rng, type V } from "../world";
import { segment } from "./bone";

/**
 * A figure for the 3D view, shaped in code on the shared 16-joint skeleton
 * (PRD approach A): no model files. set() lays it on the world joints that
 * pose() and place() give the Glyph view, so both views move alike.
 */
export type BodyKind = "ronin" | "roh";

// Same proportions as the Glyph ronin (LEGS and TRUNK in actors.ts): long
// legs under a short body, drawn only; hits use the skeleton.
const LEGS = 1.4,
  TRUNK = 1.06;

// Radius of each bone in `bones` order, then of each joint, at figure scale.
const RONIN_BONES = [
  0.06, 0.055, 0.05, 0.08, 0.085, 0.105, 0.08, 0.085, 0.105, 0.07, 0.08, 0.06,
  0.07, 0.08, 0.06,
];
const RONIN_JOINTS = [
  0.13, 0.15, 0.06, 0.1, 0.095, 0.1, 0.06, 0.095, 0.1, 0.06, 0.08, 0.07, 0.055,
  0.08, 0.07, 0.055,
];
const ROH_BONES = [
  0.05, 0.04, 0.035, 0.05, 0.045, 0.04, 0.05, 0.045, 0.04, 0.05, 0.05, 0.035,
  0.05, 0.05, 0.035,
];
const ROH_JOINTS = [
  0.1, 0.12, 0.045, 0.1, 0.06, 0.05, 0.04, 0.06, 0.05, 0.04, 0.06, 0.05, 0.035,
  0.06, 0.05, 0.035,
];

/** Rows of white glyph letters on black: the reference ronin's cloth. */
function glyphCloth() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0d0e11";
  g.fillRect(0, 0, 256, 256);
  g.font = "bold 19px monospace";
  g.textBaseline = "top";
  const rows = ["NZSBNKZBNSEZNZSBNKZBNS", "=-=Z-=-=-=N=-=-=Z-=-=-="];
  for (let r = 0; r < 10; r++) {
    g.fillStyle = r % 2 ? "#b8bcc2" : "#f2f3f5";
    g.fillText(rows[r % 2], 2, r * 25.6 + 3);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const unitCylinder = new T.CylinderGeometry(1, 1, 1, 10, 1),
  unitSphere = new T.SphereGeometry(1, 12, 8),
  // Scratch objects: set() runs every frame and allocates none of these.
  m4 = new T.Matrix4(),
  q = new T.Quaternion(),
  p3 = new T.Vector3(),
  s3 = new T.Vector3(),
  axis = new T.Vector3(),
  right = new T.Vector3(),
  lift = new T.Vector3();

const at = (p: P3) => p3.set(p.x, p.y, p.z);
/** Puts a +Y mesh (or an instance) along the bone from a to b. */
function lay(
  a: P3,
  b: P3,
  r: number,
  out: T.Object3D | [T.InstancedMesh, number],
  stretch = 1,
) {
  const s = segment(a, b);
  q.set(s.quat[0], s.quat[1], s.quat[2], s.quat[3]);
  if (Array.isArray(out)) {
    m4.compose(at(s.mid), q, s3.set(r, s.length * stretch, r));
    out[0].setMatrixAt(out[1], m4);
  } else {
    out.position.copy(at(s.mid));
    out.quaternion.copy(q);
    out.scale.set(r, s.length * stretch, r);
  }
}

export class Body {
  readonly group = new T.Group();
  private limbs: T.InstancedMesh;
  private joints: T.InstancedMesh;
  private torso: T.Mesh;
  private skin: T.MeshStandardMaterial;
  private parts: Record<string, T.Object3D> = {};
  private claws?: T.InstancedMesh;

  constructor(readonly kind: BodyKind) {
    const ronin = kind === "ronin";
    this.skin = ronin
      ? new T.MeshStandardMaterial({
          map: glyphCloth(),
          emissiveMap: null,
          roughness: 0.92,
        })
      : new T.MeshStandardMaterial({
          color: 0x2c2640,
          emissive: 0x7a6cb4,
          emissiveIntensity: 0.38,
          roughness: 0.6,
          transparent: true,
          opacity: 0.78,
        });
    if (ronin) {
      this.skin.emissiveMap = this.skin.map;
      this.skin.emissive = new T.Color(0xffffff);
      // The letters glow a little so the robe reads at dusk.
      this.skin.emissiveIntensity = 0.32;
    }
    this.limbs = new T.InstancedMesh(unitCylinder, this.skin, bones.length);
    this.joints = new T.InstancedMesh(unitSphere, this.skin, 16);
    this.torso = new T.Mesh(
      new T.CylinderGeometry(ronin ? 0.27 : 0.13, ronin ? 0.2 : 0.09, 1, 16),
      this.skin,
    );
    this.group.add(this.limbs, this.joints, this.torso);
    if (ronin) this.dress();
    else this.haunt();
    this.group.traverse((o) => {
      if ((o as T.Mesh).isMesh) o.castShadow = true;
    });
  }

  private add(name: string, o: T.Object3D) {
    this.parts[name] = o;
    this.group.add(o);
    return o;
  }

  /** The ronin's robe, obi, kasa, tabi and katana. */
  private dress() {
    const cloth = this.skin.map!.clone();
    cloth.repeat.set(3, 2.6);
    cloth.needsUpdate = true;
    const robe = new T.MeshStandardMaterial({
      map: cloth,
      emissiveMap: cloth,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.92,
      side: T.DoubleSide,
    });
    this.add(
      "robe",
      new T.Mesh(new T.CylinderGeometry(0.22, 0.34, 1, 24, 1, true), robe),
    );
    const gold = new T.MeshStandardMaterial({
      color: 0xe0b567,
      emissive: 0x6b4a18,
      emissiveIntensity: 0.6,
      metalness: 0.5,
      roughness: 0.35,
    });
    this.add(
      "obi",
      new T.Mesh(new T.CylinderGeometry(1, 1, 0.07, 20, 1, true), gold),
    );
    // Kasa: a shallow woven cone, a gold rim and a white crest.
    const kasa = new T.Group();
    const straw = new T.MeshStandardMaterial({
      color: 0x2a2118,
      roughness: 0.95,
      flatShading: true,
    });
    const cone = new T.Mesh(new T.ConeGeometry(0.44, 0.15, 28, 1), straw);
    cone.position.y = 0.075;
    const rim = new T.Mesh(new T.TorusGeometry(0.44, 0.016, 6, 48), gold);
    rim.rotation.x = Math.PI / 2;
    const crest = new T.Mesh(
      new T.SphereGeometry(0.05, 12, 6),
      new T.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.6,
      }),
    );
    crest.scale.y = 0.45;
    crest.position.y = 0.16;
    kasa.add(cone, rim, crest);
    this.add("kasa", kasa);
    const tabi = new T.MeshStandardMaterial({
      color: 0xe9e6df,
      roughness: 0.8,
    });
    for (const side of ["footL", "footR"])
      this.add(side, new T.Mesh(new T.BoxGeometry(0.1, 0.06, 0.24), tabi));
    // Kimono sleeves: flat panels hanging from each forearm, the wide
    // silhouette of the reference ronin.
    const sleeve = this.skin.map!.clone();
    sleeve.repeat.set(1, 1.4);
    sleeve.needsUpdate = true;
    const panel = new T.MeshStandardMaterial({
      map: sleeve,
      emissiveMap: sleeve,
      emissive: 0xffffff,
      emissiveIntensity: 0.32,
      roughness: 0.92,
    });
    for (const side of ["sleeveL", "sleeveR"])
      this.add(side, new T.Mesh(new T.BoxGeometry(0.05, 0.42, 0.3), panel));
    // Katana: hilt centred on the hand, guard, then the blade along +Y.
    const katana = new T.Group();
    const steel = new T.MeshStandardMaterial({
      color: 0xd9dde3,
      emissive: 0x5a6470,
      emissiveIntensity: 0.4,
      metalness: 0.6,
      roughness: 0.25,
    });
    const black = new T.MeshStandardMaterial({
      color: 0x141215,
      roughness: 0.7,
    });
    const hilt = new T.Mesh(
      new T.CylinderGeometry(0.018, 0.018, 0.26, 8),
      black,
    );
    const guard = new T.Mesh(
      new T.CylinderGeometry(0.045, 0.045, 0.014, 12),
      gold,
    );
    guard.position.y = 0.14;
    const blade = new T.Mesh(new T.BoxGeometry(0.012, 0.92, 0.034), steel);
    blade.position.y = 0.61;
    katana.add(hilt, guard, blade);
    this.add("katana", katana);
  }

  /** The spirit's wisp of a lower body, red eyes and claws. */
  private haunt() {
    const wisp = new T.MeshStandardMaterial({
      color: 0x231d33,
      emissive: 0x4b3f78,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.72,
      side: T.DoubleSide,
      depthWrite: false,
    });
    this.add(
      "tail",
      new T.Mesh(new T.CylinderGeometry(0.16, 0.01, 1, 12, 1, true), wisp),
    );
    // A torn shroud from the neck past the hips: its hem is ragged.
    const shroud = new T.CylinderGeometry(0.12, 0.36, 1, 16, 4, true),
      hem = shroud.attributes.position,
      tear = rng(5);
    for (let i = 0; i < hem.count; i++)
      if (hem.getY(i) < -0.45) {
        const k = 1 + 0.18 * tear();
        hem.setXYZ(
          i,
          hem.getX(i) * k,
          hem.getY(i) - 0.2 * tear(),
          hem.getZ(i) * k,
        );
      }
    shroud.computeVertexNormals();
    this.add("shroud", new T.Mesh(shroud, wisp));
    const eye = new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
    for (const side of ["eyeL", "eyeR"])
      this.add(side, new T.Mesh(new T.SphereGeometry(0.026, 8, 6), eye));
    this.claws = new T.InstancedMesh(
      new T.ConeGeometry(0.012, 0.13, 5),
      new T.MeshStandardMaterial({
        color: 0xe9e3ff,
        emissive: 0x8d7fc4,
        emissiveIntensity: 0.5,
      }),
      6,
    );
    this.group.add(this.claws);
  }

  /**
   * Lays the figure on world joints (from place()), with the rig's blade
   * and face in its own frame, facing `dir`. `scale` is scaleOf(role);
   * `flash` (0..1) lights the body when a blow lands.
   */
  set(world: P3[], rig: Rig, dir: V, scale: number, flash = 0) {
    const ronin = this.kind === "ronin";
    let J = world;
    if (ronin) {
      const floor = height(J[PELVIS].x, J[PELVIS].z),
        hip = J[PELVIS].y - floor;
      J = J.map((p) => {
        const y = p.y - floor;
        return {
          x: p.x,
          y: floor + (y < hip ? y * LEGS : hip * LEGS + (y - hip) * TRUNK),
          z: p.z,
        };
      });
    }
    const boneR = ronin ? RONIN_BONES : ROH_BONES,
      jointR = ronin ? RONIN_JOINTS : ROH_JOINTS;
    bones.forEach(([a, b], i) =>
      lay(J[a], J[b], boneR[i] * scale, [this.limbs, i]),
    );
    for (let i = 0; i < 16; i++) {
      m4.compose(at(J[i]), q.identity(), s3.setScalar(jointR[i] * scale));
      this.joints.setMatrixAt(i, m4);
    }
    this.limbs.instanceMatrix.needsUpdate =
      this.joints.instanceMatrix.needsUpdate = true;
    // Trunk from the pelvis to the neck, widest at the shoulders.
    lay(J[PELVIS], J[NECK], scale, this.torso);
    axis.set(0, 1, 0).applyQuaternion(this.torso.quaternion);
    const face = orient(rig.face, dir);
    right
      .set(
        J[SHOULDER_R].x - J[SHOULDER_L].x,
        J[SHOULDER_R].y - J[SHOULDER_L].y,
        J[SHOULDER_R].z - J[SHOULDER_L].z,
      )
      .normalize();
    this.skin.emissiveIntensity = (ronin ? 0.32 : 0.7) + 1.4 * flash;
    if (ronin) {
      const ankles = {
        x: (J[ANKLE_L].x + J[ANKLE_R].x) / 2,
        y: (J[ANKLE_L].y + J[ANKLE_R].y) / 2 + 0.14 * scale,
        z: (J[ANKLE_L].z + J[ANKLE_R].z) / 2,
      };
      // A long coat from the chest down, like the reference robe.
      const chest = {
        x: J[PELVIS].x + (J[NECK].x - J[PELVIS].x) * 0.8,
        y: J[PELVIS].y + (J[NECK].y - J[PELVIS].y) * 0.8,
        z: J[PELVIS].z + (J[NECK].z - J[PELVIS].z) * 0.8,
      };
      const robe = this.parts.robe;
      lay(chest, ankles, scale, robe);
      // A stride opens the skirt so the legs stay inside it.
      const spread = Math.hypot(
        J[ANKLE_L].x - J[ANKLE_R].x,
        J[ANKLE_L].z - J[ANKLE_R].z,
      );
      const wide = Math.max(1, spread / (0.62 * scale)) * scale;
      robe.scale.x = robe.scale.z = wide;
      // Obi a third of the way up the trunk.
      const obi = this.parts.obi;
      const k = 0.34;
      obi.position.set(
        J[PELVIS].x + (J[NECK].x - J[PELVIS].x) * k,
        J[PELVIS].y + (J[NECK].y - J[PELVIS].y) * k,
        J[PELVIS].z + (J[NECK].z - J[PELVIS].z) * k,
      );
      obi.quaternion.copy(this.torso.quaternion);
      obi.scale.set(0.265 * scale, 1, 0.265 * scale);
      // Kasa rests on the head, tipped with it.
      const kasa = this.parts.kasa;
      const head = segment(J[NECK], J[HEAD]);
      kasa.quaternion.set(
        head.quat[0],
        head.quat[1],
        head.quat[2],
        head.quat[3],
      );
      kasa.position.set(J[HEAD].x, J[HEAD].y + 0.05 * scale, J[HEAD].z);
      kasa.scale.setScalar(scale);
      const yaw = Math.atan2(dir.x || 0, dir.z || 1);
      // Each sleeve hangs below the middle of its forearm, turned with it.
      (
        [
          ["sleeveL", ELBOW_L, HAND_L],
          ["sleeveR", ELBOW_R, HAND_R],
        ] as const
      ).forEach(([name, e, h]) => {
        const sl = this.parts[name],
          fx = J[h].x - J[e].x,
          fz = J[h].z - J[e].z;
        sl.position.set(
          (J[e].x + J[h].x) / 2,
          (J[e].y + J[h].y) / 2 - 0.13 * scale,
          (J[e].z + J[h].z) / 2,
        );
        sl.rotation.set(
          0,
          Math.hypot(fx, fz) > 0.02 ? Math.atan2(fx, fz) : yaw,
          0,
        );
        sl.scale.setScalar(scale);
      });
      (["footL", "footR"] as const).forEach((name, i) => {
        const a = J[i ? ANKLE_R : ANKLE_L],
          foot = this.parts[name];
        foot.position.set(
          a.x + Math.sin(yaw) * 0.06,
          a.y - 0.03,
          a.z + Math.cos(yaw) * 0.06,
        );
        foot.rotation.set(0, yaw, 0);
        foot.scale.setScalar(scale);
      });
      const blade = orient(rig.blade, dir),
        b = segment({ x: 0, y: 0, z: 0 }, blade),
        katana = this.parts.katana;
      katana.position.copy(at(J[HAND_R]));
      katana.quaternion.set(b.quat[0], b.quat[1], b.quat[2], b.quat[3]);
      katana.scale.setScalar(scale);
    } else {
      const pelvis = J[PELVIS];
      lay(
        pelvis,
        { x: pelvis.x, y: pelvis.y - 1.05 * scale, z: pelvis.z },
        scale,
        this.parts.tail,
      );
      lay(
        J[NECK],
        { x: pelvis.x, y: pelvis.y - 0.5 * scale, z: pelvis.z },
        scale,
        this.parts.shroud,
      );
      (["eyeL", "eyeR"] as const).forEach((name, i) => {
        const side = i ? 1 : -1;
        this.parts[name].position.set(
          J[HEAD].x + face.x * 0.085 * scale + right.x * side * 0.035 * scale,
          J[HEAD].y + 0.01 * scale,
          J[HEAD].z + face.z * 0.085 * scale + right.z * side * 0.035 * scale,
        );
      });
      // Three claws on each hand, fanned along the forearm.
      [
        [ELBOW_L, HAND_L],
        [ELBOW_R, HAND_R],
      ].forEach(([e, h], hand) => {
        const s = segment(J[e], J[h]);
        for (let c = 0; c < 3; c++) {
          const spread = (c - 1) * 0.03 * scale;
          const tip = {
            x: J[h].x + right.x * spread,
            y: J[h].y,
            z: J[h].z + right.z * spread,
          };
          q.set(s.quat[0], s.quat[1], s.quat[2], s.quat[3]);
          p3.set(tip.x, tip.y, tip.z).add(
            lift.set(0, 0.06 * scale, 0).applyQuaternion(q),
          );
          m4.compose(p3, q, s3.setScalar(scale));
          this.claws!.setMatrixAt(hand * 3 + c, m4);
        }
      });
      this.claws!.instanceMatrix.needsUpdate = true;
    }
    // Bounds move every frame: keep culling right.
    this.limbs.computeBoundingSphere();
    this.joints.computeBoundingSphere();
    this.claws?.computeBoundingSphere();
  }
}
