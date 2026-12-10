import type { Scene } from "./scene";
import type { Game } from "./game";
import { B } from "./balance";
import { clamp, rng, dist, pos, height } from "./world";
const tau = 2 * Math.PI,
  ramp = (v: number) => clamp(v, 0, 1);
const ease = (t: number) => {
  let v = ramp(t);
  return v * v * (3 - 2 * v);
};
export function focus(g: Game, off: boolean) {
  if (off || g.age < 0) return 1;
  const pulse = ease(g.age / 0.45) * (1 - ease((g.age - 1.4) / 0.8));
  const close = ease((g.age - 7.35) / 1.22) * (1 - ease((g.age - 8.86) / 0.54));
  return 1 + pulse * 0.105 + close * (g.training ? 0.76 : 0.39);
}
export function ritual(
  c: CanvasRenderingContext2D,
  g: Game,
  sc: Scene,
  time: number,
) {
  const t = g.age,
    u = innerHeight / sc.depth,
    r = rng(332);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.textAlign = "center";
  function mist(x: number, y: number, w: number, h: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, color);
    gr.addColorStop(1, "transparent");
    c.fillStyle = gr;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function halo(x: number, y: number, k: number, red = false) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    const col = red ? "#ff456a" : "#6bbfff";
    mist(0, 0, u * 0.67, u * 0.38, red ? "#d2072b6e" : "#146eff66");
    c.lineWidth = 1.2;
    c.strokeStyle = col;
    c.shadowColor = col;
    c.shadowBlur = sc.low ? 0 : 8;
    c.beginPath();
    c.ellipse(0, 0, u * 0.39, u * 0.195, 0, 0, tau);
    c.stroke();
    for (let i = 0; i < 32; i++) {
      let a = (i / 32) * tau + time * 1.4;
      c.fillStyle = i % 4 ? col : "#ffffff";
      c.fillRect(Math.cos(a) * u * 0.39 - 1, Math.sin(a) * u * 0.195 - 1, 2, 2);
    }
    c.restore();
  }
  const head = sc.project(g.p, 2.53);
  mist(head.x, head.y, 0.5 * u, 0.52 * u, "#3989ff69");
  for (let i = 0; i < 20; i++) {
    let a = i * 2.32 + time * 2,
      f = (time * 1.45 + i / 20) % 1;
    c.fillStyle = i % 3 ? "#5aaaff" : "#e4ffff";
    c.globalAlpha = 1 - f;
    c.fillRect(
      head.x + Math.cos(a) * u * (0.17 - f * 0.11),
      head.y - u * f * 0.48 + Math.sin(a) * u * 0.075,
      1.6,
      2.9,
    );
  }
  c.globalAlpha = 1;
  if (t < 0) halo(head.x, head.y + 0.08 * u, 0.62);
  if (t >= 0) {
    let on = ease(t / 0.33) * (1 - ease((t - 8.74) / 0.66));
    halo(head.x, head.y + 0.08 * u, 0.6 + on * 0.86);
    const beam = B.echo;
    const release = beam.anticipation + beam.impact;
    if (t < release + beam.decay) {
      let o = sc.project(g.origin, 3.46),
        v =
          ease(t / beam.anticipation) * (1 - ease((t - release) / beam.decay));
      let w = Math.min(u * 3.29, innerWidth * 0.39) * v,
        depth = (0.32 + 0.041 * Math.cos(36 * t)) * u * v;
      if (v > 0.01) {
        c.save();
        c.translate(o.x, o.y);
        c.rotate(-0.042);
        c.globalAlpha = ramp(v * 1.8);
        if (!sc.low) {
          mist(0, 0, w * 1.44, depth * 5.7, "#dc164455");
          mist(0, 0, w * 1.23, depth * 2.38, "#ff1848ce");
        }
        for (let j = 0; j < 7; j++) {
          c.beginPath();
          for (let i = 0; i <= 100; i++) {
            let f = i / 50 - 1,
              l = 1 - Math.abs(f),
              amp = depth * l * (1.3 + r() * 0.6);
            c.lineTo(
              w * f,
              amp *
                ((j - 3) / 3 +
                  0.31 * Math.sin(t * 18 + i * 0.4 + j) +
                  0.32 * r()),
            );
          }
          c.strokeStyle =
            j === 3 || t > release + beam.decay * 0.5
              ? "#fff4f0"
              : j % 2
                ? "#ff254d"
                : "#ff6079";
          c.lineWidth = j === 3 ? 3.6 : 1.4;
          c.stroke();
        }
        c.font = Math.max(8, u * 0.135) + "px Plex";
        for (let i = 0; i < (sc.low ? 130 : 440); i++) {
          let f = r() * 2 - 1,
            h = 1 - Math.abs(f),
            y = (r() - 0.5) * depth * 2.65 * h;
          let z = (t * 0.8 + r()) % 1;
          c.globalAlpha = (1 - z) * 0.95;
          c.fillStyle = i % 3 ? "#ff4569" : "#fff4ea";
          c.fillText(
            "><=+%*~"[i % 7],
            f * w + z * u * 0.24,
            y + (i % 2 ? 1 : -1) * z * z * u * 0.98 * h,
          );
        }
        c.restore();
      }
    }
    for (let a of g.shades) {
      const h = sc.project(a, 2.12 + Math.max(0, 1.3 - t) * 3),
        p = sc.project(a, 0.88);
      if (t < 8.93) halo(h.x, h.y, 0.94, true);
      mist(p.x, p.y, 0.7 * u, 1.1 * u, "#ed0a353c");
      if (a.swing > 0) {
        const k = 1 - a.swing / 0.38,
          angle = Math.atan2(a.dir.z, a.dir.x);
        c.save();
        c.translate(p.x, p.y);
        c.scale(1, 0.69);
        c.rotate(angle);
        c.globalAlpha = 1 - k * k;
        c.lineWidth = 2.7;
        c.strokeStyle = "#ff4668";
        c.shadowBlur = sc.low ? 0 : 12;
        c.shadowColor = "#ff1640";
        c.beginPath();
        c.arc(0, 0, 1.4 * u, -1.7 + k * 1.32, -1.4 + k * 3.18);
        c.stroke();
        c.restore();
      }
      if (t > 8.6) {
        const f = (t - 8.6) / 0.8;
        c.globalAlpha = Math.sin(Math.PI * f);
        c.font = Math.max(7, u * 0.095) + "px Plex";
        for (let i = 0; i < (sc.low ? 80 : 230); i++) {
          let angle = r() * tau,
            l = (0.16 + r()) * f * u * 1.6;
          c.fillStyle = i % 4 ? "#ef1b46" : "#ff99b4";
          c.fillText(
            "o~.x+"[i % 5],
            p.x + l * Math.cos(angle),
            p.y + l * Math.sin(angle) * 0.81 - u * r() * 0.9 + u * f * 0.46,
          );
        }
        c.globalAlpha = 1;
      }
    }
  }
  c.restore();
}
