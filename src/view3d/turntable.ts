import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { makeRonin, makeYurei, type Actor } from "./actors";
import { ishidoro, torii, type Textures } from "./props";
import { supports3d } from "./support";
import { textures } from "./textures";

/**
 * Test page for one 3D model before it goes into a scene (PRD revisi 2:
 * every model is seen turning first). ?m= names a GLB in assets3d/nature/
 * or a coded prop (torii, ishidoro), or a dressed figure (ronin, yurei)
 * with ?p=Clip@seconds; ?a= holds one angle in degrees.
 */
const q = new URLSearchParams(location.search),
  name = q.get("m") ?? "torii",
  held = q.get("a");

const loader = new T.TextureLoader();
export const tex: Textures = textures(loader);

if (!supports3d(document.createElement("canvas")))
  document.body.textContent = "Mode 3D butuh WebGL 2.";
else show();

async function show() {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  document.body.append(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(0x1b1a20);
  scene.add(new T.HemisphereLight(0x9aa8c8, 0x2a2018, 1.4));
  const key = new T.DirectionalLight(0xdfe8ff, 2.4);
  key.position.set(-4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.02;
  const rim = new T.DirectionalLight(0xffb070, 1.6);
  rim.position.set(5, 3, -6);
  scene.add(key, rim);
  const floor = new T.Mesh(
    new T.CircleGeometry(1, 64),
    new T.MeshStandardMaterial(tex("forest_ground_04", [2, 2])),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  scene.environment = new T.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  scene.environmentIntensity = 0.35;
  let model: T.Object3D, actor: Actor | undefined;
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (name === "ronin" || name === "yurei") {
    actor = await (name === "ronin"
      ? makeRonin(gl, tex, loader)
      : makeYurei(gl, tex));
    const [clip, at] = (q.get("p") ?? "").split("@");
    const play = clip || [...actor.clips.keys()][0];
    // Sword clips are on guard (drawn); the rest are calm (sheathed).
    actor.stance?.(play.startsWith("Sword") ? 1 : 0);
    actor.pose([[play, +(at ?? 0), 1]]);
    actor.tick(+(at ?? 0));
    model = actor.root;
  } else if (name === "torii") model = torii(tex);
  else if (name === "ishidoro") model = ishidoro(tex).group;
  else {
    const gltf = await gl.loadAsync(
      `assets3d/${name.includes("/") ? name : "nature/" + name}.glb`,
    );
    model = gltf.scene;
    model.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
    });
  }
  // FBX conversions arrive in centimetres: characters stand 1.75 m tall.
  if (name.startsWith("chars/")) {
    const h = new T.Box3().setFromObject(model).getSize(new T.Vector3()).y;
    if (h > 3) model.scale.setScalar(1.75 / h);
  }
  scene.add(model);
  (window as unknown as { __scene: T.Scene }).__scene = scene;
  // Frame the model: floor under it, camera at a three-quarter view.
  const box = new T.Box3().setFromObject(model),
    size = box.getSize(new T.Vector3()),
    centre = box.getCenter(new T.Vector3()),
    radius = Math.max(size.x, size.y, size.z) * 0.62 + 0.2;
  floor.scale.setScalar(radius * 1.5);
  floor.position.y = box.min.y;
  key.shadow.camera.left = key.shadow.camera.bottom = -radius * 1.6;
  key.shadow.camera.right = key.shadow.camera.top = radius * 1.6;
  key.target.position.copy(centre);
  scene.add(key.target);
  const camera = new T.PerspectiveCamera(
    35,
    innerWidth / innerHeight,
    0.05,
    200,
  );
  // ?z= moves the camera closer (0.5 = half way), ?y= aims at a height.
  const dist =
    (radius / Math.tan((35 * Math.PI) / 360)) * 1.05 * +(q.get("z") ?? 1);
  if (q.get("y")) centre.y = +q.get("y")!;
  let tris = 0;
  model.traverse((o) => {
    const g = (o as T.Mesh).geometry;
    if (g) tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  const label = document.createElement("div");
  label.style.cssText =
    "position:fixed;left:16px;bottom:14px;font:13px ui-monospace,monospace;color:#d8d0c4;letter-spacing:.05em";
  label.textContent = `${name} · ${Math.round(tris).toLocaleString("id-ID")} segitiga · ${size.x.toFixed(2)}×${size.y.toFixed(2)}×${size.z.toFixed(2)} m`;
  // Debug readout only on request (PRD v3: no debug text in captures).
  if (q.has("debug")) document.body.append(label);
  let angle = held !== null ? +held : null;
  const draw = (now: number) => {
    const a = angle !== null ? (angle * Math.PI) / 180 : now / 2400;
    camera.position.set(
      centre.x + Math.sin(a) * dist,
      centre.y + size.y * 0.18 + dist * 0.28,
      centre.z + Math.cos(a) * dist,
    );
    camera.lookAt(centre);
    renderer.render(scene, camera);
    (window as unknown as { __ready: boolean }).__ready = true;
  };
  // Clip reels re-pose the figure without a reload: __pose(clip, s, deg).
  // With ?still nothing draws on its own; each __pose draws one frame.
  (
    window as unknown as { __pose: (c: string, t: number, d: number) => void }
  ).__pose = (clip, t, deg) => {
    actor?.stance?.(clip.startsWith("Sword") ? 1 : 0);
    actor?.pose([[clip, t, 1]]);
    actor?.tick(t);
    angle = deg;
    if (q.has("still")) draw(0);
  };
  if (q.has("still")) draw(0);
  else renderer.setAnimationLoop(draw);
}
