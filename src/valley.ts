import { landscape } from "./landscape";

type Marks = ReturnType<typeof landscape>;
type Layer = { art: HTMLCanvasElement; depth: number };

/**
 * The valley as separate painted planes. Each plane carries its own distance,
 * so looking around moves the near grass further than the far ridges without
 * warping a single flat image. Painting happens once; a frame is three draws.
 */
export class PaintedValley {
  private context: CanvasRenderingContext2D;
  private layers: Layer[] = [];
  private width = 0;
  private height = 0;
  private scale = 1;
  private left = 0;
  private top = 0;
  private camera = { x: 0, y: 0 };
  marks: Marks | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d", { alpha: false })!;
  }

  /** Repaints every plane. Only needed once, or when the aspect ratio changes. */
  paint(aspect: number) {
    const surface = () => document.createElement("canvas");
    const distance = surface(),
      figure = surface(),
      near = surface();
    this.marks = landscape(distance, figure, near, aspect);
    this.layers = [
      { art: distance, depth: 0.26 },
      { art: figure, depth: 0.62 },
      { art: near, depth: 1 },
    ];
  }

  private get reach() {
    return { x: this.width * 0.05, y: this.height * 0.034 };
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height || !this.layers.length) return;
    this.width = this.canvas.width = Math.round(Math.min(width, 1480));
    this.height = this.canvas.height = Math.round(
      (height * this.width) / width,
    );
    const art = this.layers[0].art;
    // Overscan leaves room for the furthest plane to slide without baring an edge.
    this.scale =
      Math.max(this.width / art.width, this.height / art.height) * 1.07;
    const span = { x: art.width * this.scale, y: art.height * this.scale };
    const anchor = this.marks?.figure ?? { x: 0.62, y: 0.66 };
    const margin = {
      x: this.reach.x * this.layers[0].depth + 1,
      y: this.reach.y * this.layers[0].depth + 1,
    };
    const frame = (want: number, box: number, total: number, slack: number) => {
      const low = Math.min(-slack, box - total + slack);
      return Math.min(-slack, Math.max(low, want));
    };
    this.left = frame(
      this.width * 0.6 - anchor.x * span.x,
      this.width,
      span.x,
      margin.x,
    );
    this.top = frame(
      this.height * 0.63 - anchor.y * span.y,
      this.height,
      span.y,
      margin.y,
    );
  }

  /** Where an image UV lands on screen, as a 0..1 fraction of the canvas. */
  project(u: number, v: number, depth = 0.26) {
    const art = this.layers[0]?.art;
    if (!art || !this.width) return { x: u, y: v };
    return {
      x:
        (this.left + u * art.width * this.scale - this.camera.x * depth) /
        this.width,
      y:
        (this.top + v * art.height * this.scale - this.camera.y * depth) /
        this.height,
    };
  }

  render(x: number, y: number) {
    if (!this.width || !this.layers.length) return;
    this.camera.x = x * this.reach.x;
    this.camera.y = y * this.reach.y;
    const c = this.context;
    c.fillStyle = "#0a0f0d";
    c.fillRect(0, 0, this.width, this.height);
    for (const { art, depth } of this.layers)
      c.drawImage(
        art,
        this.left - this.camera.x * depth,
        this.top - this.camera.y * depth,
        art.width * this.scale,
        art.height * this.scale,
      );
  }
}
