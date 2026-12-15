import { ritual } from "./ritual";
import { Scene } from "./scene";
import { Game } from "./game";
import { B } from "./balance";
import {
  V,
  pos,
  clamp,
  rng,
  dist,
  lamps,
  objects,
  pond,
  pavilion,
  shore,
  brook,
  path,
  grass,
  dais,
  places,
  area,
  walkable,
  onBridge,
  moat,
  road,
  inCourt,
  fort,
} from "./world";
import { asleep, fallen, roleOf } from "./game";
import { scaleOf } from "./skeleton";
const tau = 2 * Math.PI;
export class Effects {
  ctx: CanvasRenderingContext2D;
  hitTime = 0;
  footsteps = 0;
  health = new Map<number, number>();
  next = 0;
  pool = Array.from({ length: 180 }, () => ({
    x: 0,
    z: 0,
    h: 0,
    vx: 0,
    vz: 0,
    t: 0,
    label: "",
    color: "",
    debris: false,
  }));
  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
  }
  resize() {
    this.canvas.width = innerWidth;
    this.canvas.height = innerHeight;
  }
  add(msg: string, p: V, n = 0) {
    if (msg === "hurt") this.hitTime = 0.32;
    if (
      ![
        "vanish",
        "kill",
        "hit",
        "hurt",
        "eat",
        "impact",
        "save",
        "topple",
        "rise",
        "ambush",
        "burn",
        "zap",
        "mend",
      ].includes(msg)
    )
      return;
    // Element wounds and mending: a number and a few motes in the element's colour.
    const element =
      msg === "burn"
        ? "#ff9a3c"
        : msg === "zap"
          ? "#e8ff5a"
          : msg === "mend"
            ? "#94ffae"
            : "";
    // The body stays where it falls, so a death throws up a little dust only.
    // A grave spirit throws up embers as it rises; the bamboo sheds leaves.
    const debris =
      msg === "kill" ||
      msg === "vanish" ||
      msg === "topple" ||
      msg === "rise" ||
      msg === "ambush";
    for (
      let i = 0;
      i < (element ? 5 : msg === "topple" ? 9 : debris ? 20 : 12);
      i++
    ) {
      let a = Math.random() * tau,
        speed = 0.6 + Math.random() * 3;
      Object.assign(this.pool[this.next++ % this.pool.length], {
        x: p.x,
        z: p.z,
        h: i ? 0.4 + Math.random() * 1.5 : 2,
        vx: i ? Math.cos(a) * speed : 0,
        vz: i ? Math.sin(a) * speed : 0,
        t:
          debris && i
            ? 2.4 + Math.random() * 1.1
            : i
              ? 0.32 + Math.random() * 0.3
              : 0.8,
        debris: debris && i > 0,
        label: i
          ? ""
          : msg == "eat"
            ? "+42"
            : msg == "mend"
              ? "+" + n
              : msg == "impact" || msg == "save"
                ? ""
                : msg == "vanish" || msg == "topple"
                  ? ""
                  : msg == "kill"
                    ? "+" + (n || 25) + " XP"
                    : "−" + n,
        color: element
          ? element
          : msg === "rise"
            ? "#ff7b5c"
            : msg === "ambush"
              ? "#6ce0a0"
              : msg === "topple"
                ? "#a9bb98"
                : debris
                  ? "#b86b86"
                  : msg == "hurt" || msg == "impact"
                    ? "#ff6856"
                    : msg == "eat"
                      ? "#94ffae"
                      : "#ffe7a4",
      });
    }
  }
  draw(g: Game, sc: Scene, time: number, dt: number) {
    const c = this.ctx,
      w = innerWidth,
      h = innerHeight,
      u = h / sc.depth;
    c.clearRect(0, 0, w, h);
    let glow = (x: number, y: number, r: number, color: string) => {
      let gr = c.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, color);
      gr.addColorStop(1, "transparent");
      c.fillStyle = gr;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    for (let s of lamps) {
      let a = sc.project(s, 1.35);
      glow(a.x, a.y, 1.5 * u, "#ffb33e75");
      c.fillStyle = "#ffe5a2";
      c.font = "16px Plex";
      c.textAlign = "center";
      c.fillText("◇", a.x, a.y - 1.15 * u);
    }
    // Low mist drifts across the valley floor: soft cold banks anchored in
    // the world, so they slide past as the ronin walks.
    if (!sc.low) {
      const near = pos(Math.round(g.p.x / 4) * 4, Math.round(g.p.z / 4) * 4);
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const cx = near.x + i * 4,
            cz = near.z + j * 4,
            seed = Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453,
            r = seed - Math.floor(seed);
          if (r > 0.55) continue;
          const drift = Math.sin(time * 0.07 + r * 40) * 1.6,
            a = sc.project(pos(cx + drift + r * 2, cz + r * 1.5), 0.35);
          c.save();
          c.globalCompositeOperation = "screen";
          c.translate(a.x, a.y);
          c.scale(1, 0.32);
          const m = c.createRadialGradient(0, 0, 0, 0, 0, (2.2 + r * 2.4) * u);
          m.addColorStop(0, `rgba(120,150,170,${0.05 + 0.05 * r})`);
          m.addColorStop(1, "rgba(120,150,170,0)");
          c.fillStyle = m;
          c.fillRect(-5 * u, -5 * u, 10 * u, 10 * u);
          c.restore();
        }
    }
    // Ground shadows and a moving wake keep the fighters grounded in the grass.
    const shadow = (entity: V, radius: number, opacity: number) => {
      const point = sc.project(entity, 0.05);
      c.save();
      c.fillStyle = `rgba(0, 4, 9, ${opacity})`;
      c.beginPath();
      c.ellipse(point.x, point.y, radius * u, radius * u * 0.29, 0, 0, tau);
      c.fill();
      c.restore();
    };
    shadow(g.p, 0.64, 0.35);
    // A bound element, or the spirit of a roll, glows around the fighter: a
    // halo over the hat and a softer haze about the body.
    const aura =
      g.element && g.bound > 0 ? g.element : g.state === "dodge" ? "roh" : null;
    if (aura) {
      const k = aura === "roh" ? 0.45 : Math.min(1, g.bound / 1.5),
        rgb = {
          api: "255,130,40",
          petir: "214,255,70",
          es: "130,215,255",
          cahaya: "255,238,190",
          roh: "70,150,255",
        }[aura],
        flicker =
          aura === "petir" ? 0.6 + 0.4 * Math.abs(Math.sin(time * 37)) : 1,
        head = sc.project(g.p, g.p.id === "ronin" ? 2.2 : 1.95),
        body = sc.project(g.p, 1.15);
      glow(head.x, head.y, 1.25 * u, `rgba(${rgb},${0.34 * k * flicker})`);
      glow(body.x, body.y, 1.9 * u, `rgba(${rgb},${0.16 * k * flicker})`);
    }
    for (const enemy of g.enemies) {
      if (enemy.hp > 0 && asleep(enemy)) continue;
      const fall = fallen(enemy),
        sink =
          enemy.hp > 0
            ? 0
            : clamp((enemy.deathAge - B.corpse.linger) / B.corpse.fade, 0, 1);
      if (sink >= 1) continue;
      // A fallen body throws a longer shadow under its chest, wherever it slid.
      const size = scaleOf(roleOf(enemy)),
        lie = 0.95 * fall * size,
        chest = enemy.body?.joints()[1];
      shadow(
        chest
          ? pos(chest.x, chest.z)
          : pos(enemy.x - enemy.dir.x * lie, enemy.z - enemy.dir.z * lie),
        size * 0.62 * (1 + 0.6 * fall),
        0.3 * (1 - sink),
      );
    }
    for (const shade of g.shades) shadow(shade, 0.5, 0.2);
    this.footsteps = Math.max(0, this.footsteps - dt);
    if (g.state === "move" && this.footsteps === 0) {
      this.footsteps = 0.22;
      for (let i = 0; i < (sc.low ? 2 : 5); i++) {
        const particle = this.pool[this.next++ % this.pool.length];
        Object.assign(particle, {
          x: g.p.x + (Math.random() - 0.5) * 0.7,
          z: g.p.z + (Math.random() - 0.5) * 0.7,
          h: 0.1,
          vx: (Math.random() - 0.5) * 0.7,
          vz: (Math.random() - 0.5) * 0.7,
          t: 0.25 + Math.random() * 0.3,
          label: "",
          color: "#b6c99b",
          debris: false,
        });
      }
    }
    let r = rng(717);
    for (let i = 0; i < (sc.low ? 12 : 35); i++) {
      let x = r() * w + Math.sin(time * 0.7 + i) * 25,
        y = (r() * h + time * (5 + r() * 7)) % h;
      c.fillStyle =
        "rgba(197,221,255," + (0.4 + 0.36 * Math.cos(time * 2 + i)) + ")";
      c.fillRect(x, y, 2, 2);
    }
    for (let e of g.enemies)
      if (e.hp > 0 && !asleep(e)) {
        let a = sc.project(e),
          bar = sc.project(e, scaleOf(roleOf(e)) * 2.97 + 0.15);
        // Stepping out of the bamboo is the warning: there is still time to move.
        if (e.phase === "stir") {
          c.font = "bold 24px Plex";
          c.fillStyle = "#ff9971";
          c.textAlign = "center";
          c.fillText("!", bar.x, bar.y - 11);
          continue;
        }
        if (e.phase === "rise") continue;
        // A lane on the ground shows where a shot or a lunge will go: thin
        // and pale while the aim still follows, solid once it has locked.
        const lane = (
          from: V,
          dir: V,
          length: number,
          half: number,
          fill: string,
          edge: string,
          k: number,
        ) => {
          const side = pos(-dir.z * half, dir.x * half),
            end = pos(from.x + dir.x * length, from.z + dir.z * length),
            corners = [
              pos(from.x + side.x, from.z + side.z),
              pos(end.x + side.x, end.z + side.z),
              pos(end.x - side.x, end.z - side.z),
              pos(from.x - side.x, from.z - side.z),
            ].map((q) => sc.project(q, 0.04));
          c.beginPath();
          corners.forEach((q, i) =>
            i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y),
          );
          c.closePath();
          c.fillStyle = fill;
          c.fill();
          c.strokeStyle = edge;
          c.lineWidth = 1.5;
          c.stroke();
          // The fill creeps along the lane as the release nears.
          const tip = sc.project(
            pos(from.x + dir.x * length * k, from.z + dir.z * length * k),
            0.04,
          );
          c.beginPath();
          c.moveTo(
            corners[0].x * 0.5 + corners[3].x * 0.5,
            corners[0].y * 0.5 + corners[3].y * 0.5,
          );
          c.lineTo(tip.x, tip.y);
          c.strokeStyle = "#ffd6a4";
          c.lineWidth = 2;
          c.stroke();
        };
        if (e.phase === "aim") {
          const locked = e.timer <= B.arrow.lock,
            k = 1 - e.timer / B.arrow.aim;
          lane(
            e,
            e.dir,
            B.arrow.range,
            locked ? 0.26 : 0.12,
            locked ? "rgba(255,60,40,0.34)" : "rgba(190,255,225,0.12)",
            locked ? "#ff7a5c" : "rgba(190,255,225,0.4)",
            k,
          );
          if (locked) {
            c.font = "bold 24px Plex";
            c.fillStyle = "#ff9971";
            c.textAlign = "center";
            c.fillText("!", bar.x, bar.y - 11);
          }
        }
        if (e.phase === "wind" && e.pattern === "lunge") {
          const k = 1 - e.timer / B.lunge.wind;
          lane(
            e,
            e.dir,
            B.lunge.reach + 0.6,
            B.lunge.radius + 0.35,
            "rgba(255,48,27," + (0.13 + 0.25 * k) + ")",
            "#ff705b",
            k,
          );
        } else if (e.phase === "wind" && e.pattern === "volley") {
          const k = 1 - e.timer / B.volley.wind,
            base = Math.atan2(e.dir.z, e.dir.x);
          for (let n = 0; n < B.volley.arrows; n++) {
            const a =
              base + (n / (B.volley.arrows - 1) - 0.5) * 2 * B.volley.spread;
            lane(
              e,
              pos(Math.cos(a), Math.sin(a)),
              B.arrow.range,
              0.18,
              "rgba(255,120,40," + (0.08 + 0.22 * k) + ")",
              "#ff9a5c",
              k,
            );
          }
        }
        if (
          e.phase == "wind" &&
          e.pattern !== "lunge" &&
          e.pattern !== "volley"
        ) {
          let s = B[e.pattern],
            k = 1 - e.timer / s.wind,
            angle = Math.atan2(e.dir.z, e.dir.x),
            arc = e.pattern == "pulse" ? Math.PI : 1.52;
          c.save();
          c.translate(a.x, a.y);
          c.scale(1, sc.sinT);
          c.beginPath();
          c.moveTo(0, 0);
          c.arc(0, 0, u * s.radius, angle - arc, angle + arc);
          c.closePath();
          c.fillStyle = "rgba(255,48,27," + (0.13 + 0.25 * k) + ")";
          c.fill();
          c.strokeStyle = "#ff705b";
          c.lineWidth = 2;
          c.stroke();
          c.beginPath();
          c.arc(0, 0, u * s.radius * k, angle - arc, angle + arc);
          c.strokeStyle = "#ffd6a4";
          c.stroke();
          c.restore();
          c.font = "bold 24px Plex";
          c.fillStyle = "#ff9971";
          c.textAlign = "center";
          c.fillText("!", bar.x, bar.y - 11);
        }
        if (
          e.phase === "wind" &&
          (e.pattern === "lunge" || e.pattern === "volley")
        ) {
          c.font = "bold 24px Plex";
          c.fillStyle = "#ff9971";
          c.textAlign = "center";
          c.fillText("!", bar.x, bar.y - 11);
        }
        if (e.type !== "boss" && e.type !== "daimyo") {
          let y = bar.y;
          const previousHp = this.health.get(e.id) ?? e.max;
          const delayedHp =
            e.hp > previousHp
              ? e.hp
              : e.hp + (previousHp - e.hp) * Math.exp(-dt * 5);
          this.health.set(e.id, delayedHp);
          c.fillStyle = "#140b0a";
          c.fillRect(bar.x - 24, y, 48, 6);
          c.fillStyle = "#f4c5a3";
          c.fillRect(bar.x - 23, y + 1, (46 * delayedHp) / e.max, 4);
          c.fillStyle = "#ff7960";
          c.fillRect(bar.x - 23, y + 1, (46 * e.hp) / e.max, 4);
        }
        if (e.phase === "down") {
          // Stars circle a downed spirit: it cannot strike, and it is open.
          const lie = 0.8 * fallen(e),
            over = sc.project(
              pos(e.x - e.dir.x * lie, e.z - e.dir.z * lie),
              0.75,
            );
          c.font = "bold 13px Plex";
          c.textAlign = "center";
          c.fillStyle = "#ffe08a";
          for (let i = 0; i < 3; i++) {
            const a = time * 4 + (i * tau) / 3;
            c.fillText(
              "*",
              over.x + Math.cos(a) * u * 0.32,
              over.y + Math.sin(a) * u * 0.1,
            );
          }
        }
        if (e.phase === "return") {
          c.font = "12px Plex";
          c.textAlign = "center";
          c.fillStyle = "#d4e4f0";
          c.fillText("Kembali", bar.x, bar.y - 8);
        }
      }
    let p = sc.project(g.p, 0.8),
      a = g.state;
    if (a == "light" || a == "heavy") {
      const move = g.kit[a],
        round = a === "heavy" && g.kit.heavy.round;
      let k = (g.elapsed - move.start + 0.055) / (move.active + 0.15),
        ang = Math.atan2(g.dir.z, g.dir.x);
      if (k >= 0 && k <= 1) {
        c.save();
        c.translate(p.x, p.y);
        c.scale(1, sc.sinT);
        c.rotate(ang);
        c.globalAlpha = Math.min(1, (1 - k) * 4);
        if (!sc.low) {
          c.shadowColor = "#ff392a";
          c.shadowBlur = 18;
        }
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          // The monk's spin sweeps the whole circle.
          c.arc(
            0,
            0,
            u * (move.reach - 0.18 * i),
            round ? k * tau : -1.36 + k * 0.85,
            round ? k * tau + 4.6 : -1.18 + k * 3.15,
          );
          c.strokeStyle = ["#d9224b", "#ff6883", "#fff5e8", "#ffb7c7"][i];
          c.lineWidth = [10, 6, 2.5, 1][i];
          c.stroke();
        }
        c.restore();
      } else if (k < 0) {
        c.strokeStyle = "#f1d28c";
        c.beginPath();
        c.arc(
          p.x,
          p.y,
          u * 0.96,
          -1.57,
          -1.57 + (tau * g.elapsed) / move.start,
        );
        c.stroke();
      }
    } else if (g.invincible) {
      glow(p.x, p.y, u * 1.6, "#b6fffcaa");
    }
    ritual(c, g, sc, time);
    for (let v of this.pool)
      if (v.t > 0) {
        v.t -= dt;
        v.h = v.debris ? Math.max(0.06, v.h - dt * 2.2) : v.h + dt * 1.8;
        const drift = v.debris ? Math.min(1, v.h * 2) : 1;
        v.x += v.vx * dt * drift;
        v.z += v.vz * dt * drift;
        let q = sc.project(v, v.h);
        c.globalAlpha = clamp(v.t * 4, 0, 1);
        c.fillStyle = v.color;
        c.font = v.label ? "bold 17px Plex" : "12px Plex";
        c.textAlign = "center";
        c.fillText(
          v.label ||
            (v.debris ? ".:x+"[Math.abs(Math.round(v.vx * 25)) % 4] : "+"),
          q.x,
          q.y,
        );
      }
    c.globalAlpha = 1;
    this.hitTime = Math.max(0, this.hitTime - dt);
    let shade = c.createRadialGradient(
      w / 2,
      h / 2,
      h * 0.2,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.55,
    );
    shade.addColorStop(0, "transparent");
    shade.addColorStop(
      1,
      this.hitTime > 0
        ? "rgba(225,36,12," + this.hitTime * 2 + ")"
        : "#000907ed",
    );
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  }
}
const charts = new Map<string, HTMLCanvasElement>();
/** Where each map is centred: the valley, or the fortress north of the water. */
const centre = (n: number) => (n === 2 ? -38.5 : 0);
/** The fortress ground in map colours. */
function fortGround(x: number, z: number): [number, number, number] {
  if (onBridge(x, z)) return [96, 72, 52];
  if (moat(x, z)) return [2, 8, 11];
  if (!walkable(x, z)) return [16, 20, 24];
  if (road(x, z) < 1.3) return [52, 54, 66];
  if (inCourt(x, z) && z < -42.9) return [70, 70, 78];
  return [34, 42, 46];
}
/**
 * The valley floor, painted once for each map size: lawn, meadows, paths,
 * water, the dais and every standing thing, in the colours they have below.
 * North of the water the fortress is painted the same way.
 */
function chart(size: number, n = 1) {
  let art = charts.get(size + ":" + n);
  if (art) return art;
  art = document.createElement("canvas");
  art.width = art.height = size;
  const c = art.getContext("2d")!,
    img = c.createImageData(size, size),
    s = size / 42;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / s - 21,
        z = (j + 0.5) / s - 21 + centre(n),
        ring = Math.hypot(x - dais.x, z - dais.z);
      const [r, gr, b] =
        n === 2 || z < -18.2
          ? fortGround(x, z)
          : Math.max(Math.abs(x), Math.abs(z)) > 18
            ? [10, 27, 29]
            : shore(x, z) < 1
              ? [2, 8, 11]
              : brook(x, z) < 1
                ? [46, 92, 112]
                : ring < dais.r
                  ? ring > 1.95 && ring < 2.25
                    ? [150, 82, 48]
                    : [74, 76, 80]
                  : path(x, z) < 1.3
                    ? [46, 47, 60]
                    : grass(x, z) > 0.5
                      ? [60, 76, 44]
                      : [20, 30, 29];
      const k = (j * size + i) * 4;
      img.data[k] = r;
      img.data[k + 1] = gr;
      img.data[k + 2] = b;
      img.data[k + 3] = 236;
    }
  c.putImageData(img, 0, 0);
  c.scale(s, s);
  c.translate(21, 21 - centre(n));
  const look: Record<string, [string, number]> = {
    tree: ["#2d5d55", 0.6],
    rock: ["#5d6767", 0.55],
    bamboo: ["#74a060", 0.5],
    grave: ["#a7adb3", 0.34],
    toro: ["#e8aa62", 0.36],
    stele: ["#d9dde0", 0.36],
    post: ["#a4473e", 0.4],
    wall: ["#8a8f98", 0.46],
    gatepost: ["#6a4a3a", 0.4],
    torch: ["#ff9a3c", 0.3],
    banner: ["#c0392b", 0.26],
    pine: ["#2f6a5e", 0.55],
  };
  for (const t of objects) {
    const kind = look[t.type];
    if (!kind) continue;
    c.fillStyle = kind[0];
    // Living and rough things are round; cut stone and timber are square.
    if (
      t.type === "tree" ||
      t.type === "rock" ||
      t.type === "bamboo" ||
      t.type === "pine"
    ) {
      c.beginPath();
      c.arc(t.x, t.z, kind[1], 0, tau);
      c.fill();
    } else c.fillRect(t.x - kind[1], t.z - kind[1], kind[1] * 2, kind[1] * 2);
  }
  // The pavilion reads as a roofed block.
  c.translate(pavilion.x, pavilion.z);
  c.rotate(pavilion.turn);
  c.fillStyle = "#4d5468";
  c.fillRect(
    -pavilion.w - 0.6,
    -pavilion.d - 0.6,
    (pavilion.w + 0.6) * 2,
    (pavilion.d + 0.6) * 2,
  );
  charts.set(size + ":" + n, art);
  return art;
}
/** The map: the painted valley, then lanterns, foes, echoes and the ronin. Names on request. */
export function map(c: CanvasRenderingContext2D, g: Game, names = false) {
  const size = c.canvas.width,
    s = size / 42,
    n = area(g.p.z),
    mid = centre(n);
  c.save();
  c.clearRect(0, 0, size, size);
  c.drawImage(chart(size, n), 0, 0);
  c.scale(s, s);
  c.translate(21, 21 - mid);
  c.strokeStyle = "#506b54";
  c.lineWidth = 0.35;
  if (n === 1) c.strokeRect(-18, -18, 36, 36);
  else c.strokeRect(fort.x0, fort.z0, fort.x1 - fort.x0, fort.z1 - fort.z0);
  function diamond(o: V, size: number, color: string) {
    c.save();
    c.translate(o.x, o.z);
    c.rotate(0.7854);
    c.fillStyle = color;
    c.fillRect(-size, -size, size * 2, size * 2);
    c.restore();
  }
  for (let o of lamps) diamond(o, 0.86, "#f5c76c");
  for (let o of g.enemies)
    if (o.hp > 0)
      diamond(
        o,
        o.type === "boss" || o.type === "daimyo" ? 1.65 : 0.92,
        "#ff6450",
      );
  for (let a of g.shades) diamond(a, 0.7, "#83daff");
  c.save();
  c.translate(g.p.x, g.p.z);
  c.rotate(Math.atan2(g.dir.z, g.dir.x));
  c.beginPath();
  c.moveTo(2.2, 0);
  c.lineTo(-1.5, 1.35);
  c.lineTo(-0.82, 0);
  c.lineTo(-1.5, -1.35);
  c.closePath();
  c.fillStyle = "#ffffef";
  c.fill();
  c.restore();
  c.restore();
  if (!names) return;
  // Names go on in screen pixels, dark-edged so they read over any ground.
  c.save();
  c.font = `${Math.round(size / 26)}px Cinzel, serif`;
  c.textAlign = "center";
  c.textBaseline = "top";
  c.lineJoin = "round";
  c.lineWidth = Math.max(3, size / 140);
  c.strokeStyle = "#020b0be6";
  c.fillStyle = "#f2e2b4";
  for (const p of places) {
    if (area(p.z) !== n) continue;
    // Kept whole inside the frame, even for a place by the edge.
    const half = c.measureText(p.name).width / 2 + size / 60,
      x = clamp((p.x + 21) * s, half, size - half),
      y = (p.z - mid + 21 + 1.7) * s;
    c.strokeText(p.name, x, y);
    c.fillText(p.name, x, y);
  }
  c.restore();
}
