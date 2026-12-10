import { Scene } from "../src/scene";
import { start, spawns } from "../src/world";
document.fonts.load("24px Plex").then(() => {
  const sc = new Scene(document.querySelector("canvas")!),
    samples: number[] = [];
  let begin = 0,
    last = 0;
  function run(t: number) {
    sc.render(
      start,
      spawns.map((p) => ({ ...p, hp: 60 })),
      t / 1000,
    );
    if (!begin) begin = t;
    else samples.push(t - last);
    last = t;
    if (t - begin < 300000) {
      if (samples.length % 60 === 0)
        document.title =
          "S1 · " +
          Math.floor((t - begin) / 1000) +
          " s · " +
          (sc.soft ? "Canvas" : "WebGL2");
      requestAnimationFrame(run);
    } else {
      samples.sort((a, b) => a - b);
      document.title = JSON.stringify([
        sc.soft ? "Canvas" : "WebGL2",
        samples.length,
        innerWidth,
        innerHeight,
        1000 / samples[Math.floor(samples.length * 0.5)],
        samples[Math.floor(samples.length * 0.95)],
      ]);
    }
  }
  requestAnimationFrame(run);
  onresize = () => sc.resize();
});
