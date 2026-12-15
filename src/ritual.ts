import type { Scene } from "./scene";
import type { Game } from "./game";
import { B } from "./balance";
import { TALL } from "./actors";
import { clamp, rng, ease } from "./world";
const tau = 2 * Math.PI,
  ramp = (v: number) => clamp(v, 0, 1);
/**
 * Camera magnification. A small pulse greets the rift; after a won fight the
 * lens closes in until `close` world units of height fill the screen, but a
 * narrow screen keeps the ronin's sleeves in frame.
 */
export function focus(
  g: Game,
  off: boolean,
  base = 12,
  aspect = innerWidth / innerHeight,
) {
  if (off) return 1;
  const k = B.echo,
    pulse =
      g.age < 0 ? 0 : ease(g.age / 0.45) * (1 - ease((g.age - k.emerge) / 0.8)),
    close = Math.max(
      g.training ? k.closeTraining : k.closePlay,
      k.closeWidth / Math.max(0.3, aspect),
    );
  // The vigil shot plays as measured, but a narrow screen keeps both sleeves.
  return (1 + pulse * 0.105) * Math.min(g.zoom, Math.max(1, base / close));
}
export function ritual(
  c: CanvasRenderingContext2D,
  g: Game,
  sc: Scene,
  time: number,
) {
  const t = g.age,
    k = B.echo,
    u = innerHeight / sc.depth,
    r = rng(332),
    glow = ease(g.lens);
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
  // A ring of light over the head: blue for the ronin, red for his echoes,
  // white-hot when the lens holds on him.
  function halo(x: number, y: number, size: number, red = false, white = 0) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    const col = red ? "#ff456a" : white > 0.5 ? "#f4fbff" : "#6bbfff";
    mist(
      0,
      0,
      u * 0.67,
      u * 0.38,
      red ? "#d2072b1c" : `rgba(20,110,255,${0.22 - 0.19 * white})`,
    );
    c.lineWidth = Math.max(1.2, u * 0.011) * (1 + 1.3 * white);
    c.strokeStyle = col;
    c.shadowColor = red ? col : "#9fdcff";
    c.shadowBlur = sc.low ? 0 : 8 + 16 * white;
    c.beginPath();
    c.ellipse(0, 0, u * 0.39, u * 0.195, 0, 0, tau);
    c.stroke();
    for (let i = 0; i < 32; i++) {
      let a = (i / 32) * tau + time * 1.4;
      c.fillStyle = i % 4 && white < 0.5 ? col : "#ffffff";
      c.fillRect(Math.cos(a) * u * 0.39 - 1, Math.sin(a) * u * 0.195 - 1, 2, 2);
    }
    c.restore();
  }
  // The robed ronin is drawn taller, so his halo rides higher.
  const tall = g.p.id === "ronin" ? TALL : 1,
    head = sc.project(g.p, 2.53 * tall),
    crown = sc.project(g.p, 1.98 * tall),
    // A fallen ronin's flame goes out with him.
    living = g.mode === "dead" ? 0 : 1;
  if (living)
    mist(
      head.x,
      head.y,
      0.5 * u,
      0.52 * u,
      `rgba(57,137,255,${0.3 * (1 - 0.85 * glow)})`,
    );
  // Blue sparks rise from the crown like a flame; they grow with the lens.
  const spark = Math.max(1, u * 0.008);
  for (let i = 0; i < 20 * living; i++) {
    let a = i * 2.32 + time * 2,
      f = (time * 1.45 + i / 20) % 1;
    c.fillStyle = i % 3 ? "#5aaaff" : "#e4ffff";
    c.globalAlpha = 1 - f;
    c.fillRect(
      head.x + Math.cos(a) * u * (0.17 - f * 0.11),
      head.y - u * f * 0.48 + Math.sin(a) * u * 0.075,
      1.6 * spark,
      2.9 * spark,
    );
  }
  c.globalAlpha = 1;
  const on = t < 0 ? 0 : ease(t / 0.33) * (1 - g.fade),
    lift = Math.max(on, glow * 0.62);
  if (living) halo(crown.x, crown.y, 0.46 + 0.4 * lift, false, glow);
  if (t >= 0 && t < k.emerge + k.riftClose) {
    // The rift: a lens of light that opens, holds the echoes, then thins to a
    // line and closes once they step out.
    const o = sc.project(g.origin, 1.25),
      open = ease(t / k.anticipation),
      shut = ease((t - k.emerge) / (k.riftClose * 0.6)),
      gone = ease((t - k.emerge - k.riftClose * 0.5) / (k.riftClose * 0.5)),
      v = open * (1 - gone);
    const w = Math.min(u * 3.6, innerWidth * 0.46) * (0.45 + 0.55 * open),
      depth = (0.42 + 0.045 * Math.cos(36 * t)) * u * open * (1 - 0.94 * shut);
    if (v > 0.01) {
      c.save();
      c.translate(o.x, o.y);
      c.rotate(-0.042);
      c.globalAlpha = ramp(v * 1.8);
      if (!sc.low) {
        mist(0, 0, w * 1.44, depth * 5.7 + 2, "#dc164455");
        mist(0, 0, w * 1.23, depth * 2.38 + 1, "#ff1848ce");
      }
      // A white-hot core fills the tear.
      const core = c.createLinearGradient(0, -depth * 1.7, 0, depth * 1.7);
      core.addColorStop(0, "transparent");
      core.addColorStop(0.5, "#fff1f2");
      core.addColorStop(1, "transparent");
      c.fillStyle = core;
      c.beginPath();
      c.moveTo(-w, 0);
      c.quadraticCurveTo(0, -depth * 2.2, w, 0);
      c.quadraticCurveTo(0, depth * 2.2, -w, 0);
      c.fill();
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
          j === 3 || shut > 0.5 ? "#fff4f0" : j % 2 ? "#ff254d" : "#ff6079";
        c.lineWidth = j === 3 ? 3.6 : 1.4;
        c.stroke();
      }
      c.font = Math.max(8, u * 0.135) + "px Plex";
      for (let i = 0; i < (sc.low ? 130 : 440); i++) {
        let f = r() * 2 - 1,
          h = 1 - Math.abs(f),
          y = (r() - 0.5) * depth * 2.65 * h;
        let z = (t * 0.8 + r()) % 1;
        c.globalAlpha = (1 - z) * 0.95 * ramp(v * 1.8);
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
  const whole = g.form * (1 - g.fade) ** 3;
  for (let a of g.shades) {
    const h = sc.project(a, 1.78),
      p = sc.project(a, 0.88);
    if (whole > 0.05) {
      c.globalAlpha = whole;
      halo(h.x, h.y, 0.7, true);
      mist(p.x, p.y, 0.7 * u, 1.1 * u, "#ed0a353c");
      if (a.side === -1) {
        // Warm light from the flame in the off hand.
        const s = 0.88,
          x = -0.47 * s,
          z = 0.12 * s,
          hand = sc.project(
            {
              x: a.x + x * a.dir.z + z * a.dir.x,
              z: a.z + z * a.dir.z - x * a.dir.x,
            },
            1.15,
          );
        c.globalAlpha = whole * (0.75 + 0.25 * Math.sin(time * 17));
        mist(hand.x, hand.y, 0.55 * u, 0.5 * u, "#ff8a2a66");
      }
      c.globalAlpha = 1;
    }
    if (a.swing > 0) {
      const arc = 1 - a.swing / 0.38,
        angle = Math.atan2(a.dir.z, a.dir.x);
      c.save();
      c.translate(p.x, p.y);
      c.scale(1, 0.69);
      c.rotate(angle);
      c.globalAlpha = 1 - arc * arc;
      c.lineWidth = 2.7;
      c.strokeStyle = "#ff4668";
      c.shadowBlur = sc.low ? 0 : 12;
      c.shadowColor = "#ff1640";
      c.beginPath();
      c.arc(0, 0, 1.4 * u, -1.7 + arc * 1.32, -1.4 + arc * 3.18);
      c.stroke();
      c.restore();
    }
    if (g.fade > 0) {
      // The burst as an echo falls apart; what lands stays as remnants.
      const f = g.fade;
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
  c.restore();
}
