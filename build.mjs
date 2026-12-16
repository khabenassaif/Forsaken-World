import { build } from "esbuild";
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
for (const f of ["index.html", "ui.css"]) cpSync("src/" + f, "dist/" + f);
// The painted valley is an optional override: without it the home scene paints its own.
for (const f of ["ronin-valley.webp"])
  if (existsSync("src/" + f)) cpSync("src/" + f, "dist/" + f);
for (const [name, w] of [
  ["cinzel", 600],
  ["ibm-plex-mono", 400],
]) {
  const base = "node_modules/@fontsource/" + name;
  cpSync(
    base + "/files/" + name + "-latin-" + w + "-normal.woff2",
    "dist/" + name + ".woff2",
  );
  cpSync(base + "/LICENSE", "dist/" + name + "-LICENSE.txt");
}
cpSync("licenses", "dist/licenses", { recursive: true });
await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  outfile: "dist/game.js",
  minify: true,
  target: "es2022",
  format: "iife",
  legalComments: "eof",
});
// Tahap 1 prototype of the 3D view (docs/PRD.md): its own page and bundle.
await build({
  entryPoints: ["src/view3d/prototype.ts"],
  bundle: true,
  outfile: "dist/prototype3d.js",
  minify: true,
  target: "es2022",
  format: "iife",
  legalComments: "eof",
});
writeFileSync(
  "dist/prototype3d.html",
  '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Prototipe 3D · Forsaken World</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#0e0c0d}canvas{display:block}</style><body><script src="prototype3d.js"></script></body></html>',
);
// Tahap 1A: model test page, and the CC0 3D assets beside it (only the 3D
// pages load them; the Glyph game never does).
await build({
  entryPoints: ["src/view3d/turntable.ts"],
  bundle: true,
  outfile: "dist/turntable3d.js",
  minify: true,
  target: "es2022",
  format: "iife",
  legalComments: "eof",
});
writeFileSync(
  "dist/turntable3d.html",
  '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Uji model 3D · Forsaken World</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#1b1a20}canvas{display:block}</style><body><script src="turntable3d.js"></script></body></html>',
);
// Tahap 1A showcase corner: Ronin, one yurei, torii, lantern, ground.
await build({
  entryPoints: ["src/view3d/showcase.ts"],
  bundle: true,
  outfile: "dist/showcase3d.js",
  minify: true,
  target: "es2022",
  format: "iife",
  legalComments: "eof",
});
writeFileSync(
  "dist/showcase3d.html",
  '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sudut pamer 3D · Forsaken World</title><style>@font-face{font-family:\'IBM Plex Mono\';src:url(ibm-plex-mono.woff2)}html,body{margin:0;height:100%;overflow:hidden;background:#0e0c0d}canvas{display:block}</style><body><script src="showcase3d.js"></script></body></html>',
);
cpSync("assets3d", "dist/assets3d", { recursive: true });
for (let i of [1, 2, 3]) {
  let dir = "stage-" + i;
  await build({
    entryPoints: [i === 1 ? "milestones/s1.ts" : "milestones/play.ts"],
    define: { STAGE: String(i) },
    bundle: true,
    minify: true,
    outfile: dir + "/game.js",
  });
  writeFileSync(
    dir + "/index.html",
    '<!doctype html><meta charset=utf-8><link rel="stylesheet" href="ui.css"><canvas></canvas><script src="game.js"></script>',
  );
}
