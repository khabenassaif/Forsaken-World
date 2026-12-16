import * as T from "three";
import {
  place,
  pose,
  scaleOf,
  toward,
  type Motion,
  type P3,
} from "../skeleton";
import { height, type V } from "../world";
import { Body } from "./body";
import { buildTile } from "./ground";
import { supports3d } from "./support";

/**
 * Tahap 1 prototype of the 3D view (docs/PRD.md): one square of the valley,
 * the Ronin and one spirit, moved by the same pose() and place() as the
 * Glyph view. A loop plays: stand, walk, light and heavy blows, the spirit's
 * claw and flinch. `?t=3.2` holds the loop at one moment for screenshots.
 */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
  held = new URLSearchParams(location.search).get("t");

const note = (text: string) => {
  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;left:16px;top:14px;max-width:min(520px,calc(100vw - 32px));font:12px/1.6 ui-monospace,monospace;color:#f2ede6;letter-spacing:.04em;pointer-events:none;text-shadow:0 1px 3px #000";
  box.textContent = text;
  document.body.append(box);
  return box;
};

if (!supports3d(document.createElement("canvas")))
  note(
    "Mode 3D butuh WebGL 2, dan browser ini tidak menyediakannya. Mode Glyph tetap bisa dipakai.",
  );
else run();

function run() {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  document.body.append(renderer.domElement);

  // Dusk: a low warm sun with the one shadow, a violet sky light, and a
  // haze that swallows the far valley.
  const scene = new T.Scene(),
    haze = 0x6e3d3c;
  scene.background = new T.Color(haze);
  scene.fog = new T.Fog(haze, 13, 40);
  scene.add(new T.HemisphereLight(0x7d6aa8, 0x1d140e, 1.3));
  const sun = new T.DirectionalLight(0xffbd85, 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    near: 1,
    far: 60,
  });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  const cool = new T.DirectionalLight(0x8fa6ff, 0.45);
  cool.position.set(6, 8, 14);
  scene.add(cool);

  // The spirit stands ahead and to the right, so the camera behind the
  // ronin sees both.
  const A = { x: -0.7, z: 9.9 },
    B = { x: 0.45, z: 7.7 },
    C = { x: 1.55, z: 6.25 };
  const tile = buildTile(0, 2, 48, { x: 0, z: 7.5, r: 11 }, still);
  scene.add(tile.group);
  const ronin = new Body("ronin"),
    roh = new Body("roh");
  scene.add(ronin.group, roh.group);

  const camera = new T.PerspectiveCamera(40, 1, 0.1, 120),
    look = new T.Vector3(),
    info = note("");
  const fit = () => {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    // Upright screens see less across: widen the lens so both fighters fit.
    camera.fov = aspect < 0.8 ? 58 : 40;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  };
  addEventListener("resize", fit);
  fit();

  const smooth = (x: number) => {
    const v = Math.min(1, Math.max(0, x));
    return v * v * (3 - 2 * v);
  };
  // The loop, in seconds: where the ronin stands, how far he has walked
  // (for the stride phase), which way he faces, and what he is doing.
  const PERIOD = 7.2;
  function act(t: number) {
    const go = smooth((t - 1.4) / 1.5),
      back = smooth((t - 5.5) / 1.5),
      k = go - back,
      at: V = { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k },
      walked = 2.3 * (go + back),
      dir = facing(t),
      walking = (t > 1.4 && t < 2.9) || (t > 5.5 && t < 7),
      m: Motion = {
        t,
        walk: walking ? 1 : 0,
        gait: (walked * Math.PI * 2) / 1.3,
        relaxed: t < 1.4 || t > 5.2,
        look: { yaw: 0, pitch: 0.08 },
      };
    if (t >= 2.9 && t < 3.45) m.act = { kind: "light", p: (t - 2.9) / 0.55 };
    if (t >= 3.6 && t < 4.5) m.act = { kind: "heavy", p: (t - 3.6) / 0.9 };
    return { at, dir, m };
  }

  // Which way he faces, as keyed angles eased between: toward the spirit
  // when still, along the path when walking.
  const angle = (from: V, to: V) => Math.atan2(to.x - from.x, to.z - from.z),
    keys: [number, number][] = [
      [0, angle(A, C)],
      [1.25, angle(A, C)],
      [1.55, angle(A, B)],
      [2.75, angle(A, B)],
      [2.95, angle(B, C)],
      [5.2, angle(B, C)],
      [5.5, angle(B, A)],
      [6.95, angle(B, A)],
      [7.2, angle(A, C) + Math.PI * 2],
    ];
  function facing(t: number): V {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const [t0, a0] = keys[i],
      [t1, a1] = keys[i + 1],
      a = a0 + (a1 - a0) * smooth((t - t0) / (t1 - t0));
    return { x: Math.sin(a), z: Math.cos(a) };
  }
  const ground = (p: V) => height(p.x, p.z);
  let shown = 0,
    frames = 0,
    since = performance.now(),
    fps = 0;
  renderer.setAnimationLoop((now: number) => {
    const clock = held ? +held : now / 1000,
      t = clock % PERIOD,
      hero = act(t);
    const heroRig = pose("hero", hero.m);
    ronin.set(
      place(heroRig.joints, hero.at, hero.dir, 1, ground(hero.at)) as P3[],
      heroRig,
      hero.dir,
      1,
    );

    // The spirit hovers facing him, claws once, and flinches at each blow.
    const toHero = { x: hero.at.x - C.x, z: hero.at.z - C.z },
      l = Math.hypot(toHero.x, toHero.z) || 1,
      face = { x: toHero.x / l, z: toHero.z / l },
      blow = (at: number) => (t > at ? Math.max(0, 1 - (t - at) / 0.35) : 0),
      hit = Math.max(blow(3.12), blow(4.05)),
      sm: Motion = {
        t: t + 1.7,
        walk: 0,
        gait: 0,
        side: 0.4,
        hit,
        hitFrom: toward(face, -face.x, -face.z),
      };
    if (t >= 2.2 && t < 2.85) sm.act = { kind: "claw", p: (t - 2.2) / 0.65 };
    const s = scaleOf("wraith"),
      rig = pose("wraith", sm),
      float = 0.12 + (still ? 0 : 0.06 * Math.sin(clock * 2.1));
    roh.set(
      place(rig.joints, C, face, s, ground(C) + float) as P3[],
      rig,
      face,
      s,
      hit,
    );

    // Camera behind and above, looking down about 30°, north up the screen.
    const pitch = (30 * Math.PI) / 180,
      far = 10.5;
    look.set(hero.at.x, ground(hero.at) + 0.9, hero.at.z - 1.6);
    camera.position.set(
      look.x,
      look.y + Math.sin(pitch) * far,
      look.z + Math.cos(pitch) * far,
    );
    camera.lookAt(look);
    sun.position.set(look.x - 9, look.y + 11, look.z - 7);
    sun.target.position.copy(look);
    tile.update(clock);

    renderer.render(scene, camera);
    frames++;
    if (now - since > 500) {
      fps = (frames * 1000) / (now - since);
      frames = 0;
      since = now;
    }
    const r = renderer.info.render;
    (window as unknown as { __fw3d: object }).__fw3d = {
      calls: r.calls,
      triangles: r.triangles,
      fps,
    };
    if (now - shown > 500) {
      shown = now;
      info.textContent = `PROTOTIPE 3D · TAHAP 1 — petak lembah, Ronin, satu roh\ndraw call ${r.calls} · segitiga ${(r.triangles / 1000).toFixed(1)} rb · ${Math.round(fps)} fps`;
      info.style.whiteSpace = "pre-line";
    }
  });
}
