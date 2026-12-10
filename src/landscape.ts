import { paintLayer } from "./paint";
import { rng } from "./world";
// Original landscape geometry, finished with layered oil-brush marks.
export function landscape(
  canvas: HTMLCanvasElement,
  figure?: HTMLCanvasElement,
  foreground?: HTMLCanvasElement,
  aspect = innerWidth / Math.max(1, innerHeight),
) {
  const r = rng(4123),
    h = 480,
    w = Math.ceil(Math.min(2.8, Math.max(0.52, aspect)) * h),
    portrait = w < 550;
  canvas.width = w;
  canvas.height = h;
  for (const layer of [figure, foreground]) {
    if (layer) {
      layer.width = w;
      layer.height = h;
    }
  }
  let c = canvas.getContext("2d")!;
  const M = Math.floor(w * (portrait ? 0.71 : 0.703)),
    Y = portrait ? 113 : 136,
    R = portrait ? 44 : 57;
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  const line = (
    x: number,
    y: number,
    X: number,
    Z: number,
    color: string,
    s = 1,
  ) => {
    let n = Math.ceil(Math.hypot(X - x, Z - y)) || 1;
    for (let t = 0; t <= n; t++)
      rect(x + ((X - x) * t) / n, y + ((Z - y) * t) / n, s, s, color);
  };
  function poly(color: string, ...p: number[]) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2)
      c.lineTo(Math.round(p[i]), Math.round(p[i + 1]));
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function grad(x: number, y: number, radius: number, ...colors: string[]) {
    let gr = c.createRadialGradient(x, y, 0, x, y, radius);
    colors.forEach((v, i) => gr.addColorStop(i / (colors.length - 1), v));
    c.fillStyle = gr;
    c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  function fog(y: number, b: number, color: string) {
    let g = c.createLinearGradient(0, y, 0, b);
    g.addColorStop(0, "transparent");
    g.addColorStop(1, color);
    c.fillStyle = g;
    c.fillRect(0, y, w, b - y);
  }
  let sk = c.createLinearGradient(0, 0, 0, 380);
  sk.addColorStop(0, "#061516");
  sk.addColorStop(0.45, "#485b58");
  sk.addColorStop(0.81, "#b9b29a");
  sk.addColorStop(1, "#193733");
  c.fillStyle = sk;
  c.fillRect(0, 0, w, h);
  grad(M, Y, 258, "#e9dcc0", "#64968188", "#46877345", "#17323600");
  for (let i = 0; i < w * 0.65; i++) {
    let x = r() * w,
      y = r() * 202;
    rect(x, y, 1, 1, r() < 0.17 ? "#f9f3c8" : "#81ada499");
    if (i % 42 == 0) {
      line(x - 1, y, x + 1, y, "#a5c7b2");
      line(x, y - 2, x, y + 2, "#a5c7b2");
    }
  }
  grad(M, Y, R + 28, "#fff4c9", "#fff8d975", "#e7f7c000");
  for (let y = -R; y <= R; y++) {
    let d = Math.floor(Math.sqrt(R * R - y * y));
    rect(
      M - d,
      Y + y,
      d * 2,
      1,
      y < R * 0.32 ? "#e9dfc4" : y < R * 0.72 ? "#d8cbae" : "#cbbd9c",
    );
    for (let x = -d; x < d; x++)
      if (r() < 0.045 + 0.03 * Math.sin(y * 0.34 + x * 0.11))
        rect(M + x, Y + y, 1, 1, "#e7d9a775");
  }
  for (let i = 0; i < 115; i++) {
    let x = r() * w,
      y = 33 + r() * 192,
      len = 18 + r() * 120;
    if (Math.abs(x - M) < R * 0.93 && y < 168) continue;
    for (let j = 0; j < 12; j++)
      rect(
        x + (r() - 0.5) * len,
        y + (r() - 0.5) * 8,
        len * (0.1 + 0.48 * r()),
        r() * 1.8,
        r() < 0.45 ? "#c9e3b21a" : "#14363517",
      );
  }
  function pine(x: number, y: number, size: number, color: string) {
    let drift = (r() - 0.5) * size * 0.16;
    line(x, y, x + drift, y - size, color, Math.max(1, size / 50));
    for (let j = 0; j < size * 0.69; j++) {
      let t = r() * 0.81,
        a = x + drift * (1 - t),
        b = y - size + size * t,
        end =
          (r() < 0.5 ? 1 : -1) *
          size *
          (0.021 + t * 0.24) *
          (0.35 + r() * 0.71);
      line(a, b, a + end, b + Math.abs(end) * 0.48, color);
      if (size > 21)
        for (let k = 0; k < 6; k++) {
          let v = r();
          line(
            a + end * v,
            b + Math.abs(end) * v * 0.44,
            a + end * v * 1.17,
            b + Math.abs(end) * v * 0.5 + r() * size * 0.056,
            color,
          );
        }
    }
  }
  function ridge(
    base: number,
    amp: number,
    seed: number,
    col: string,
    lit: string,
    trees: number,
  ) {
    let noise = 0;
    for (let x = 0; x < w; x++) {
      let a = x - M,
        fn =
          Math.sin(a * 0.023 + seed) * 0.52 +
          Math.sin(a * 0.053 + seed * 3) * 0.24 +
          Math.sin(a * 0.13 + seed) * 0.07 +
          Math.sin(a * 0.29) * 0.045;
      noise = 0.91 * noise + (r() - 0.5) * 1.8;
      let y = Math.round(
        base - amp * (fn + 0.58 * Math.min(1.75, Math.abs(a) / 175)) + noise,
      );
      rect(x, y, 1, 480 - y, col);
      if (r() < 0.72)
        for (let j = 0; j < 4; j++) rect(x, y + r() * 39, 1, r() * 7, lit);
      if (trees && r() < 0.34) pine(x, y + 5, trees * (r() + 0.14), col);
    }
  }
  ridge(231, 74, 2.4, "#49796b", "#74968577", 0);
  fog(177, 257, "#afc7a578");
  ridge(262, 74, 3.9, "#275550", "#54806c66", 10);
  fog(191, 289, "#9bc0a488");
  ridge(291, 58, 7, "#153d39", "#51726055", 23);
  function tower(x: number, y: number, n: number, s: number, ink: string) {
    rect(x - 9 * s, y - 15 * n * s, 18 * s, 15 * n * s, ink);
    line(x, y - 15 * n * s, x, y - (15 * n + 19) * s, ink);
    for (let k = 0; k < n; k++) {
      let b = y - 15 * s * k,
        l = (21 - 1.65 * k) * s;
      rect(x - l * 0.53, b - 12 * s, l * 1.06, 13 * s, ink);
      for (let i = -3; i <= 3; i++)
        if (r() < 0.8)
          rect(
            x + i * 2.8 * s,
            b - 7 * s,
            s * 1.3,
            3 * s,
            r() < 0.4 ? "#f2ba67" : "#be9557",
          );
      poly(
        ink,
        x - l,
        b - 13 * s,
        x - l * 0.74,
        b - 12 * s,
        x - l * 0.31,
        b - 16 * s,
        x,
        b - 22 * s,
        x + l * 0.31,
        b - 16 * s,
        x + l * 0.74,
        b - 12 * s,
        x + l,
        b - 13 * s,
        x + l * 0.83,
        b - 9 * s,
        x - l * 0.83,
        b - 9 * s,
      );
      line(x - l, b - 14 * s, x - l * 0.84, b - 11 * s, ink);
      line(x + l, b - 14 * s, x + l * 0.84, b - 11 * s, ink);
    }
  }
  const T = M + Math.min(144, (w - M) * 0.63);
  poly(
    "#183936",
    T - 91,
    326,
    T - 52,
    266,
    T - 19,
    230,
    T + 15,
    230,
    T + 42,
    240,
    T + 83,
    216,
    w,
    236,
    w,
    370,
  );
  tower(T, 233, 4, 0.93, "#143532");
  for (let i = 0; i < 48; i++) {
    let x = T - 52 + r() * 135;
    pine(
      x,
      236 + Math.max(0, T - x - 15) * 0.98 + r() * 13,
      11 + r() * 29,
      "#143532",
    );
  }
  fog(218, 323, "#91b9a88f");
  for (let i = 0; i < w * 0.16; i++) {
    let x = r() * w;
    rect(x, 288 + r() * 40, r() * 48, 1, "#bdd3a643");
  }
  for (let i = 0; i < 125; i++) {
    let x = M - 240 + r() * 480;
    rect(x, 318 + r() * 40, 4 + r() * 40, 1, "#7caa9544");
  }
  for (let x = 0; x < w; x++) {
    let y =
      342 - Math.min(134, Math.abs(x - M) * 0.38) + 15 * Math.sin(x * 0.031);
    rect(x, y, 1, h - y, "#0b2422");
    if (r() < 0.24)
      pine(
        x,
        y + 8,
        12 + r() * Math.min(76, Math.abs(x - M) * 0.35),
        "#0b2422",
      );
  }
  for (let i = 0; i < 12; i++) {
    let x = w - r() * Math.min(72, w * 0.1);
    pine(x, 366 + r() * 39, 72 + r() * 145, "#071918");
  }
  for (let i = 0; i < 6; i++)
    pine(M - 164 - r() * 110, 369, 80 + r() * 117, "#081d1a");
  function ground(x: number) {
    return (
      365 +
      Math.min(64, Math.abs(x - M) * 0.27) +
      8 * Math.sin(x * 0.038) +
      3 * Math.sin(x * 0.12)
    );
  }
  for (let x = 0; x < w; x++) {
    let y = ground(x) + r() * 4;
    rect(x, y, 1, h - y, "#061312");
    for (let i = 0; i < 9; i++)
      rect(
        x,
        y + r() * 34,
        1 + r() * 3,
        1 + r() * 4,
        r() < 0.5 ? "#112b24" : "#1f372a",
      );
  }
  function grass(x: number, y: number, s: number, color: string) {
    for (let k = 0; k < 7; k++) {
      let dx = (r() - 0.7) * s * 0.86,
        z = (r() * 0.9 + 0.1) * s;
      line(x, y, x + dx * 0.33, y - z * 0.58, color);
      line(x + dx * 0.33, y - z * 0.58, x + dx, y - z, color);
      if (r() < 0.22) line(x + dx, y - z, x + dx - 3, y - z - 2, color, 1.2);
    }
  }
  for (let i = 0; i < w * 1.2; i++) {
    let x = r() * w,
      y = ground(x) + r() * 25;
    grass(
      x,
      y,
      r() * Math.min(37, Math.abs(x - M) * 0.38),
      ["#345343", "#122e26", "#779063", "#0a211d", "#426445"][i % 5],
    );
  }
  if (figure) c = figure.getContext("2d")!;
  c.save();
  c.translate(M, Math.round(ground(M)) + 3);
  let ink = "#050f12",
    rim = "#b1b791",
    lit = "#456058",
    mid = "#1f3432",
    red = "#b72c20";
  line(-10, -54, -69, -29, ink, 4);
  line(-15, -55, -70, -30, "#8c956e");
  line(-14, -51, -51, -34, ink, 3);
  line(12, -57, 34, -69, ink, 4);
  for (let i = 0; i < 6; i++)
    line(18 + i * 3, -58 - i * 1.65, 17 + i * 3, -61 - i * 1.65, "#a98659");
  line(18, -63, 22, -54, "#dfb965", 2);
  poly(
    ink,
    -17,
    -45,
    -1,
    -52,
    17,
    -46,
    21,
    -8,
    27,
    -3,
    27,
    0,
    9,
    0,
    4,
    -8,
    -2,
    -28,
    -10,
    -8,
    -10,
    0,
    -30,
    0,
    -30,
    -3,
    -21,
    -8,
  );
  for (let s of [-1, 1]) {
    line(14 * s, -16, 16 * s, -5, lit, 2);
    line(13 * s, -13, 18 * s, -15, "#66705c");
    line(14 * s, -10, 19 * s, -12, "#66705c");
  }
  poly(
    ink,
    -14,
    -61,
    13,
    -61,
    20,
    -43,
    32,
    -19,
    23,
    -22,
    23,
    -16,
    7,
    -22,
    -3,
    -20,
    -16,
    -16,
    -29,
    -20,
    -38,
    -17,
    -31,
    -26,
    -23,
    -36,
  );
  for (let i = 0; i < 17; i++) {
    let x = -16 + i * 1.9;
    line(x, -53, x * 1.73 - 2, -23 + r() * 4, i % 4 ? mid : lit);
  }
  poly(
    ink,
    -11,
    -104,
    11,
    -105,
    11,
    -91,
    23,
    -85,
    28,
    -70,
    35,
    -58,
    30,
    -55,
    23,
    -54,
    24,
    -48,
    17,
    -46,
    13,
    -52,
    -18,
    -52,
    -25,
    -46,
    -35,
    -54,
    -29,
    -76,
    -25,
    -87,
    -13,
    -90,
  );
  poly(
    mid,
    -13,
    -93,
    -23,
    -85,
    -30,
    -61,
    -19,
    -69,
    -17,
    -78,
    -13,
    -61,
    9,
    -60,
    16,
    -81,
    11,
    -94,
  );
  poly("#30433d", -13, -89, 4, -85, 12, -86, 6, -70, -3, -64, -13, -77);
  for (let i = 0; i < 17; i++) {
    let x = r() * 24 - 12;
    line(x, -85 + r() * 9, x - 4, -69 + r() * 8, r() < 0.42 ? lit : mid);
  }
  line(-25, -84, -32, -59, lit, 2);
  line(-31, -65, -36, -55, rim);
  line(17, -87, 24, -83, rim);
  line(23, -82, 29, -67, lit, 2);
  line(29, -69, 35, -58, rim);
  line(-17, -57, 15, -54, "#8c6140", 3);
  line(-17, -56, 14, -54, "#d4a267");
  line(-14, -60, 11, -57, ink, 2);
  poly(ink, -16, -111, 16, -111, 12, -97, 5, -92, -10, -94, -16, -98);
  poly(red, -14, -97, 0, -93, 13, -97, 15, -91, 7, -88, -9, -90, -16, -93);
  line(-11, -96, 3, -93, "#ec6032");
  poly(
    ink,
    -35,
    -105,
    -21,
    -112,
    -3,
    -123,
    3,
    -123,
    25,
    -111,
    35,
    -105,
    17,
    -102,
    -12,
    -102,
  );
  for (let i = -32; i <= 32; i += 2)
    line(
      i * 0.14,
      -121 + Math.abs(i) * 0.05,
      i,
      -106 + Math.abs(i) * 0.013,
      i % 6 == 0 ? "#a99666" : i < 0 ? "#655936" : "#4d4b37",
    );
  line(-34, -105, -3, -123, "#e4d496");
  line(3, -123, 34, -105, "#dfcd93");
  line(-35, -105, 35, -105, "#bca465");
  line(-6, -122, 6, -122, ink, 2);
  line(-3, -124, 3, -124, rim);
  for (let i = 0; i < 4; i++)
    line(-28 + i * 3, -104, -31 + i * 3, -98 + r() * 3, "#554d34");
  for (let i = 0; i < 24; i++)
    rect(
      Math.sin(i * 0.262) * 5,
      -78 + Math.cos(i * 0.262) * 5,
      1,
      1,
      "#d5cda1",
    );
  line(-3, -76, 0, -81, "#d5cda1");
  line(0, -81, 3, -76, "#d5cda1");
  c.restore();
  if (foreground) c = foreground.getContext("2d")!;
  for (let i = 0; i < w * 0.55; i++) {
    let x = r() * w;
    grass(x, ground(x) + r() * 80 + 23, 10 + r() * 31, "#051110");
  }
  for (let i = 0; i < 28; i++) {
    let x = M + (r() - 0.5) * 420,
      y = ground(x) + r() * 33;
    if (Math.abs(x - M) < 25) continue;
    line(x, y, x - 2, y - 9, "#627249");
    for (let j = 0; j < 5; j++)
      rect(
        x - 6 + r() * 8,
        y - 9 - r() * 5,
        2,
        2,
        j % 2 ? "#b63720" : "#f35a2e",
      );
  }
  c.font = "6px monospace";
  for (let i = 0; i < w * 12; i++) {
    let x = r() * w,
      y = r() * h;
    if (Math.hypot(x - M, y - Y) < R) continue;
    rect(x, y, 1, 1, r() < 0.5 ? "#bad4a115" : "#020d151f");
  }
  let fade = c.createLinearGradient(0, 0, w, 0);
  fade.addColorStop(0, "#02090af7");
  fade.addColorStop(0.23, "#04100ff0");
  fade.addColorStop(0.42, "#061213bc");
  fade.addColorStop(0.61, "#02100e00");
  fade.addColorStop(1, "#03100f25");
  c.fillStyle = fade;
  c.fillRect(0, 0, w, h);
  fog(391, h, "#02080af2");
  paintLayer(canvas, 811);
  if (figure) paintLayer(figure, 812);
  if (foreground) paintLayer(foreground, 813);
  // Landmarks in image UVs, so a camera can frame the valley at any aspect ratio.
  const lanterns: { x: number; y: number }[] = [];
  for (const k of [1, 2])
    lanterns.push({ x: T / w, y: (233 - 15 * 0.93 * k - 7 * 0.93) / h });
  return {
    moon: { x: M / w, y: Y / h, radius: R / w },
    figure: { x: M / w, y: ground(M) / h },
    tower: { x: T / w, y: 233 / h },
    horizon: 291 / h,
    lanterns,
  };
}
