import { Scene } from "../src/scene";
import { Effects } from "../src/fx";
import { Game, Action } from "../src/game";
import { physics } from "../src/physics";
declare const STAGE: number;
async function boot() {
  await document.fonts.load("24px Plex");
  const move = await physics(),
    s = new Scene(document.querySelector("canvas")!),
    fx = new Effects(
      document.body.appendChild(document.createElement("canvas")),
    );
  fx.canvas.style.cssText = "position:fixed;inset:0";
  let info = document.body.appendChild(document.createElement("div"));
  info.style.cssText =
    "position:fixed;top:10px;left:10px;background:#071513;padding:12px;font:14px Plex";
  function create() {
    let game = new Game(move, (msg, v, n) => fx.add(msg, v, n));
    if (STAGE === 2) game.enemies.length = 1;
    return game;
  }
  let g = create(),
    keys = new Set<string>(),
    last = 0,
    acc = 0;
  onkeydown = (e) => {
    keys.add(e.code);
    const a = (
      { KeyJ: "light", KeyK: "heavy", Space: "dodge", KeyE: "eat" } as Record<
        string,
        Action
      >
    )[e.code];
    if (a) g.press(a);
    if (e.code == "KeyR") g = create();
  };
  onkeyup = (e) => keys.delete(e.code);
  onblur = () => keys.clear();
  onresize = () => {
    s.resize();
    fx.resize();
  };
  function tick(t: number) {
    let dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    acc += dt;
    while (acc >= 1 / 60) {
      g.step(
        +keys.has("KeyD") - +keys.has("KeyA"),
        +keys.has("KeyS") - +keys.has("KeyW"),
      );
      acc -= 1 / 60;
    }
    s.render(g.p, g.enemies, t / 1000, g.state, g.elapsed, g.dir);
    fx.draw(g, s, t / 1000, dt);
    info.innerText =
      "S" +
      STAGE +
      " • WASD / J K / Space / E / R reset • HP " +
      Math.ceil(g.p.hp) +
      " • ST " +
      Math.ceil(g.p.stamina) +
      " • XP " +
      g.p.xp +
      " • " +
      g.mode;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
boot();
