import { PaintedDepth } from "./home-depth";
import { PaintedValley } from "./valley";
import { rng } from "./world";

export class HomeScene {
  private ctx: CanvasRenderingContext2D;
  private mist = document.createElement("canvas");
  private lantern = document.createElement("canvas");
  private depth: PaintedDepth;
  private valley: PaintedValley;
  private painted = false;
  private paintedAspect = 0;
  private repaintTimer = 0;
  private trigger = document.getElementById("view-valley") as HTMLButtonElement;
  private controls = document.getElementById("valley-controls")!;
  private reset = document.getElementById("view-reset") as HTMLButtonElement;
  private back = document.getElementById("view-back") as HTMLButtonElement;
  private menuItems: HTMLElement[];
  private exploring = false;
  private drag: {
    id: number;
    x: number;
    y: number;
    fromX: number;
    fromY: number;
  } | null = null;
  private paintedX = 0;
  private paintedY = 0;
  private needsPaint = true;
  private reduce = matchMedia("(prefers-reduced-motion: reduce)");
  private pointer = { x: 0, y: 0 };
  private view = { x: 0, y: 0 };
  private time = 0;
  private last = 0;
  private failed = false;
  private motes = Array.from({ length: 24 }, (_, i) => {
    const random = rng(841 + i * 739);
    return {
      x: random(),
      y: random(),
      life: random(),
      speed: 0.7 + random() * 0.6,
    };
  });

  constructor(
    private home: HTMLElement,
    private art: HTMLImageElement,
    private canvas: HTMLCanvasElement,
    private fallback: HTMLCanvasElement,
    private depthCanvas: HTMLCanvasElement,
  ) {
    this.depth = new PaintedDepth(art, depthCanvas);
    this.valley = new PaintedValley(fallback);
    this.menuItems = Array.from(
      home.querySelectorAll(".brand, .tools, footer"),
    );
    this.trigger.onclick = () => this.setExploring(true);
    this.back.onclick = () => this.setExploring(false);
    this.reset.onclick = () => this.pan(0, 0);
    this.ctx = canvas.getContext("2d")!;
    this.mist.width = 320;
    this.mist.height = 48;
    const brush = this.mist.getContext("2d")!;
    brush.translate(160, 24);
    brush.scale(160, 24);
    const glaze = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    glaze.addColorStop(0, "#c0c7b925");
    glaze.addColorStop(0.58, "#a9b9b115");
    glaze.addColorStop(1, "#a9b9b100");
    brush.fillStyle = glaze;
    brush.fillRect(-1, -1, 2, 2);

    this.lantern.width = this.lantern.height = 64;
    const lamp = this.lantern.getContext("2d")!;
    const bloom = lamp.createRadialGradient(32, 32, 0, 32, 32, 32);
    bloom.addColorStop(0, "#ffc17388");
    bloom.addColorStop(0.28, "#df863741");
    bloom.addColorStop(1, "#df863700");
    lamp.fillStyle = bloom;
    lamp.fillRect(0, 0, 64, 64);

    art.addEventListener("load", () => this.resize(), { once: true });
    // No painting file shipped? The valley paints itself, and stays explorable.
    const paintOwnValley = () => {
      this.depthCanvas.hidden = true;
      this.art.hidden = true;
      try {
        this.painted = true;
        this.paintValley();
      } catch {
        this.painted = false;
        this.failed = true;
        this.trigger.hidden = true;
        if (this.exploring) this.setExploring(false);
        return;
      }
      this.fallback.hidden = false;
      this.trigger.hidden = this.exploring;
    };
    art.addEventListener("error", paintOwnValley, { once: true });
    if (art.complete && !art.naturalWidth) paintOwnValley();

    home.addEventListener("pointerdown", (event) => {
      if (
        !this.exploring ||
        this.drag ||
        event.button !== 0 ||
        (event.target as HTMLElement).closest("button")
      )
        return;
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        fromX: this.pointer.x,
        fromY: this.pointer.y,
      };
      home.setPointerCapture(event.pointerId);
      home.classList.add("dragging");
    });
    home.addEventListener("pointermove", (event) => {
      if (this.exploring) {
        if (!this.drag || this.drag.id !== event.pointerId) return;
        const normalizer = Math.max(180, Math.min(innerWidth, innerHeight));
        this.pan(
          this.drag.fromX - ((event.clientX - this.drag.x) * 2.6) / normalizer,
          this.drag.fromY - ((event.clientY - this.drag.y) * 2.6) / normalizer,
        );
      } else if (event.pointerType === "mouse" && !this.reduce.matches) {
        this.pan(
          event.clientX / Math.max(1, innerWidth) - 0.5,
          event.clientY / Math.max(1, innerHeight) - 0.5,
        );
      }
    });
    home.addEventListener("lostpointercapture", (event) => {
      if (this.drag?.id !== event.pointerId) return;
      this.drag = null;
      home.classList.remove("dragging");
    });
    home.addEventListener("pointerleave", () => {
      if (!this.exploring) this.pan(0, 0);
    });
    this.reduce.addEventListener("change", () => {
      if (!this.exploring) this.pan(0, 0);
      this.view.x = this.pointer.x;
      this.view.y = this.pointer.y;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.needsPaint = true;
      this.last = 0;
    });
    this.resize();
  }

  private pan(x: number, y: number) {
    this.pointer.x = Math.max(-1, Math.min(1, x));
    this.pointer.y = Math.max(-1, Math.min(1, y));
  }

  private setExploring(value: boolean) {
    if (value && this.failed) return;
    const dragId = this.drag?.id;
    if (dragId !== undefined && this.home.hasPointerCapture(dragId))
      this.home.releasePointerCapture(dragId);
    this.drag = null;
    this.home.classList.remove("dragging");
    this.exploring = value;
    this.home.classList.toggle("exploring", value);
    this.menuItems.forEach((element) => {
      element.inert = value;
    });
    this.controls.hidden = !value;
    this.trigger.hidden = value || this.failed;
    this.pan(0, 0);
    this.view.x = this.view.y = 0;
    if (value) this.home.scrollTop = 0;
    this.resize();
    (value ? this.back : this.trigger).focus({ preventScroll: true });
  }

  handleKey(event: KeyboardEvent) {
    if (!this.exploring) return false;
    switch (event.key) {
      case "ArrowLeft":
        this.pan(this.pointer.x - 0.22, this.pointer.y);
        break;
      case "ArrowRight":
        this.pan(this.pointer.x + 0.22, this.pointer.y);
        break;
      case "ArrowUp":
        this.pan(this.pointer.x, this.pointer.y - 0.22);
        break;
      case "ArrowDown":
        this.pan(this.pointer.x, this.pointer.y + 0.22);
        break;
      case "Home":
        this.pan(0, 0);
        break;
      case "Escape":
        this.setExploring(false);
        break;
      default:
        return true; // Let Enter, Space and Tab operate on view controls.
    }
    event.preventDefault();
    return true;
  }

  /** Repaints only when the window shape changed; brushwork is far too slow per frame. */
  private paintValley() {
    const box = this.fallback.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // Paint to the shape of its frame, so a phone strip is not a cropped widescreen.
    const aspect = box.width / box.height;
    const key = Math.round(Math.min(2.8, Math.max(0.52, aspect)) * 12);
    if (key !== this.paintedAspect) {
      // Brushwork costs hundreds of milliseconds, so never run it mid-drag.
      clearTimeout(this.repaintTimer);
      const repaint = () => {
        this.valley.paint(aspect);
        this.paintedAspect = key;
        this.valley.resize();
        this.needsPaint = true;
      };
      if (this.paintedAspect)
        this.repaintTimer = window.setTimeout(repaint, 180);
      else repaint();
    }
    this.valley.resize();
    this.needsPaint = true;
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.canvas.width = Math.round(Math.min(width, 760));
    this.canvas.height = Math.round((this.canvas.width * height) / width);
    if (this.painted) this.paintValley();
    if (this.art.naturalWidth) {
      this.depthCanvas.hidden = false;
      this.depth.resize();
      this.needsPaint = true;
    }
  }

  draw(now: number) {
    const reduced = this.reduce.matches;
    if (now - this.last < 1000 / 30) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.time += dt;
    const t = this.time;
    const ease = reduced ? 1 : 1 - Math.exp(-dt * (this.exploring ? 9 : 4));
    this.view.x += (this.pointer.x - this.view.x) * ease;
    this.view.y += (this.pointer.y - this.view.y) * ease;
    const x = this.view.x * (this.exploring ? 1 : 0.48);
    const y = this.view.y * (this.exploring ? 1 : 0.48);
    if (
      this.needsPaint ||
      Math.abs(x - this.paintedX) + Math.abs(y - this.paintedY) > 0.003
    ) {
      if (this.painted) this.valley.render(x, y);
      else this.depth.render(x, y);
      this.paintedX = x;
      this.paintedY = y;
      this.needsPaint = false;
    }
    if (reduced) return;

    const c = this.ctx,
      w = this.canvas.width,
      h = this.canvas.height;
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.31 + 0.12 * i + Math.sin(t / (11 + i) + i) * 0.075);
      const y = h * (0.51 + i * 0.046 + Math.sin(t / 17 + i) * 0.021);
      c.globalAlpha = 0.52 + Math.sin(t / 9 + i) * 0.22;
      c.drawImage(this.mist, x - w * 0.25, y, w * 0.5, h * 0.09);
    }
    // Project the painted windows with the same camera as their shrine.
    const windows: { x: number; y: number }[] = this.painted
      ? (this.valley.marks?.lanterns ?? [])
      : this.art.naturalWidth
        ? [
            { x: 0.573, y: 0.517 },
            { x: 0.623, y: 0.519 },
          ]
        : [];
    for (const [i, point] of windows.entries()) {
      const projected = this.painted
        ? this.valley.project(point.x, point.y)
        : this.depth.project(point.x, point.y);
      const x = w * projected.x;
      const y = h * projected.y;
      const size = h * 0.035;
      c.globalAlpha = 0.27 + (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2)) * 0.28;
      c.drawImage(this.lantern, x - size / 2, y - size / 2, size, size);
    }
    c.fillStyle = "#ebbc7f";
    for (const mote of this.motes) {
      const life = (mote.life + t * mote.speed * 0.032) % 1;
      const x =
        w * (0.44 + mote.x * 0.55 + Math.sin(t * 0.24 + mote.y * 11) * 0.019);
      const y = h * (0.91 - life * 0.32 + mote.y * 0.065);
      c.globalAlpha = Math.sin(life * Math.PI) * (0.13 + mote.y * 0.26);
      c.beginPath();
      c.ellipse(x, y, 0.65 + mote.y * 0.38, 0.55, -0.32, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
}
