type Point = { x: number; y: number };

function smooth(min: number, max: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

// The dots trace the Ronin's silhouette, including the scarf and hems, in image UVs.
const ronin = [
  [0.67, 0.53],
  [0.76, 0.47],
  [0.76, 0.44],
  [0.8, 0.41],
  [0.84, 0.45],
  [0.82, 0.46],
  [0.84, 0.51],
  [0.85, 0.56],
  [0.84, 0.64],
  [0.84, 0.72],
  [0.82, 0.755],
  [0.78, 0.76],
  [0.765, 0.74],
  [0.73, 0.71],
  [0.675, 0.67],
  [0.7, 0.61],
  [0.745, 0.53],
  [0.72, 0.54],
  [0.68, 0.56],
];

function characterWeight(x: number, y: number) {
  let inside = false;
  let distance = Infinity;
  for (let i = 0; i < ronin.length; i++) {
    const [ax, ay] = ronin[i];
    const [bx, by] = ronin[(i + 1) % ronin.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.min(
      1,
      Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)),
    );
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  // A softened boundary avoids tearing fabric edges when looking sideways.
  return 1 - smooth(0, 0.055, inside ? 0 : distance);
}

function depthAt(x: number, y: number) {
  const ground = smooth(0.23, 1, y) * 0.96;
  const framingTree = (1 - smooth(0.04, 0.42, x)) * 0.67;
  const shrine =
    0.48 * (1 - smooth(0.055, 0.19, Math.hypot((x - 0.59) * 0.9, y - 0.52)));
  return Math.max(ground, framingTree, shrine, characterWeight(x, y) * 0.91);
}

export class PaintedDepth {
  private context: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private left = 0;
  private top = 0;
  private scale = 1;
  private camera = { x: 0, y: 0 };
  private points: { u: number; v: number; depth: number; screen: Point }[] = [];
  private columns = 28;
  private rows = 22;

  constructor(
    private art: HTMLImageElement,
    private canvas: HTMLCanvasElement,
  ) {
    this.context = canvas.getContext("2d", { alpha: false })!;
    for (let row = 0; row <= this.rows; row++) {
      for (let col = 0; col <= this.columns; col++) {
        const u = col / this.columns;
        const v = row / this.rows;
        this.points.push({
          u,
          v,
          depth: depthAt(u, v),
          screen: { x: 0, y: 0 },
        });
      }
    }
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height || !this.art.naturalWidth) return;
    this.width = this.canvas.width = Math.round(Math.min(width, 1480));
    this.height = this.canvas.height = Math.round(
      (height * this.width) / width,
    );
    const [alignX, alignY] = getComputedStyle(this.art)
      .objectPosition.split(" ")
      .map(parseFloat);
    // Zoom around the viewport center so the camera has equal room at either edge.
    const cover = Math.max(
      this.width / this.art.naturalWidth,
      this.height / this.art.naturalHeight,
    );
    const overscan = 1.085;
    this.scale = cover * overscan;
    const baseLeft =
      ((this.width - this.art.naturalWidth * cover) * alignX) / 100;
    const baseTop =
      ((this.height - this.art.naturalHeight * cover) * alignY) / 100;
    this.left = baseLeft * overscan - (this.width * (overscan - 1)) / 2;
    this.top = baseTop * overscan - (this.height * (overscan - 1)) / 2;
  }

  private projectPoint(u: number, v: number, depth: number, point: Point) {
    const distance = 3.9 - depth * 2.25;
    const shift = 1 / distance - 1 / 3.9;
    point.x =
      this.left +
      u * this.art.naturalWidth * this.scale -
      this.camera.x * shift;
    point.y =
      this.top +
      v * this.art.naturalHeight * this.scale -
      this.camera.y * shift;
    return point;
  }

  project(u: number, v: number) {
    const point = this.projectPoint(u, v, depthAt(u, v), { x: 0, y: 0 });
    return { x: point.x / this.width, y: point.y / this.height };
  }

  render(x: number, y: number) {
    if (!this.width || !this.art.naturalWidth) return;
    this.camera.x = x * this.width * 0.1;
    this.camera.y = y * this.height * 0.07;
    const c = this.context;
    c.fillStyle = "#101512";
    c.fillRect(0, 0, this.width, this.height);
    c.drawImage(
      this.art,
      this.left,
      this.top,
      this.art.naturalWidth * this.scale,
      this.art.naturalHeight * this.scale,
    );
    if (Math.abs(x) + Math.abs(y) < 0.001) return;
    for (const point of this.points)
      this.projectPoint(point.u, point.v, point.depth, point.screen);

    const stride = this.columns + 1;
    const tileWidth = this.art.naturalWidth / this.columns;
    const tileHeight = this.art.naturalHeight / this.rows;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.columns; col++) {
        const i = row * stride + col;
        const a = this.points[i].screen;
        const b = this.points[i + 1].screen;
        const d = this.points[i + stride].screen;
        const e = this.points[i + stride + 1].screen;
        const sx = col * tileWidth,
          sy = row * tileHeight;
        this.triangle(a, b, d, sx, sy, tileWidth, tileHeight);
        this.triangle(
          e,
          d,
          b,
          sx + tileWidth,
          sy + tileHeight,
          -tileWidth,
          -tileHeight,
        );
      }
    }
  }

  private triangle(
    a: Point,
    b: Point,
    d: Point,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
  ) {
    const c = this.context;
    if (
      Math.max(a.x, b.x, d.x) < 0 ||
      Math.min(a.x, b.x, d.x) > this.width ||
      Math.max(a.y, b.y, d.y) < 0 ||
      Math.min(a.y, b.y, d.y) > this.height
    )
      return;
    c.save();
    // Subpixel overlap hides hairline seams from independently clipped triangles.
    const cx = (a.x + b.x + d.x) / 3;
    const cy = (a.y + b.y + d.y) / 3;
    c.beginPath();
    for (const p of [a, b, d]) {
      const expansion = 0.7 / Math.max(1, Math.hypot(p.x - cx, p.y - cy));
      c.lineTo(p.x + (p.x - cx) * expansion, p.y + (p.y - cy) * expansion);
    }
    c.closePath();
    c.clip();
    const xx = (b.x - a.x) / sw,
      xy = (b.y - a.y) / sw;
    const yx = (d.x - a.x) / sh,
      yy = (d.y - a.y) / sh;
    c.transform(
      xx,
      xy,
      yx,
      yy,
      a.x - xx * sx - yx * sy,
      a.y - xy * sx - yy * sy,
    );
    // Read only this tile (plus a small border for filtering).
    const left = Math.max(0, Math.min(sx, sx + sw) - 2);
    const top = Math.max(0, Math.min(sy, sy + sh) - 2);
    const right = Math.min(this.art.naturalWidth, Math.max(sx, sx + sw) + 2);
    const bottom = Math.min(this.art.naturalHeight, Math.max(sy, sy + sh) + 2);
    c.drawImage(
      this.art,
      left,
      top,
      right - left,
      bottom - top,
      left,
      top,
      right - left,
      bottom - top,
    );
    c.restore();
  }
}
