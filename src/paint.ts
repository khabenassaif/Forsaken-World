import { rng } from "./world";
/** Paint a static canvas into a higher-resolution, layered brush surface. */
export function paintLayer(canvas: HTMLCanvasElement, seed: number) {
  const source = document.createElement("canvas");
  const w = canvas.width,
    h = canvas.height;
  source.width = w;
  source.height = h;
  const original = source.getContext("2d")!;
  original.drawImage(canvas, 0, 0);
  const pixels = original.getImageData(0, 0, w, h).data;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const c = canvas.getContext("2d")!;
  c.scale(2, 2);
  c.imageSmoothingEnabled = true;
  c.drawImage(source, 0, 0);
  const random = rng(seed);
  c.lineCap = "round";
  // Broad underpainting, then fine broken-color marks. No work runs per frame.
  for (const size of [8, 3, 0.8]) {
    const count = Math.min(65000, Math.ceil(((w * h) / (size * size)) * 1.4));
    for (let i = 0; i < count; i++) {
      const x = random() * w,
        y = random() * h;
      const index = (Math.floor(y) * w + Math.floor(x)) * 4;
      if (pixels[index + 3] < 200) continue;
      const variation = (random() - 0.5) * 12;
      c.strokeStyle = `rgba(${pixels[index] + variation},${pixels[index + 1] + variation},${pixels[index + 2] + variation},${size > 4 ? 0.13 : 0.22})`;
      const length = size * (0.6 + random());
      const angle = -0.25 + Math.sin(x * 0.015 + y * 0.025) * 0.6;
      c.lineWidth = size * (0.25 + random() * 0.4);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + length * 0.5,
        y - size * 0.3,
        x + length * Math.cos(angle),
        y + length * Math.sin(angle),
      );
      c.stroke();
    }
  }
  // Subtle linen tooth, applied only over painted regions.
  c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < (w * h) / 2; i++) {
    const x = random() * w,
      y = random() * h;
    c.fillStyle = i % 2 ? "rgba(240,218,177,0.035)" : "rgba(8,10,12,0.055)";
    c.fillRect(x, y, 0.35, 0.7 + random() * 1.2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
