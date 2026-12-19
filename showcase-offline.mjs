// Run after npm run build. Keep the showcase separate from the Glyph release.
import { build } from "esbuild";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const read = (path) => readFileSync(join("dist", path));
const data = (file, mime) =>
  "data:" + mime + ";base64," + read(file).toString("base64");
const assets = {};
for (const file of readdirSync("dist/assets3d", { recursive: true })) {
  if (!/\.(glb|webp)$/.test(file)) continue;
  const path = "assets3d/" + file.replaceAll("\\", "/");
  assets[path] = data(
    path,
    file.endsWith(".glb") ? "model/gltf-binary" : "image/webp",
  );
}

// All model and texture loaders share Three's URL resolver. Intercept only
// local asset paths, leaving embedded glTF buffers and blob URLs untouched.
const { outputFiles } = await build({
  stdin: {
    contents: `import { DefaultLoadingManager } from "three";
      const media = ${JSON.stringify(assets)};
      DefaultLoadingManager.setURLModifier(url => media[url] ?? url);
      require("./src/view3d/showcase.ts");`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  legalComments: "eof",
});
const notices = readdirSync("dist/licenses")
  .map((name) => read("licenses/" + name).toString())
  .join("\n")
  .replace(/<\/script/gi, "<\\/script");
const script = outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const template = read("showcase3d.html").toString();
const entry = '<script src="showcase3d.js"></script>';
if (!template.includes(entry)) throw new Error("Missing showcase entry");
let html = template.replace(
  entry,
  () =>
    `<script type="text/plain" id="licenses">${notices}</script><script>${script}</script>`,
);
for (const font of ["cinzel.woff2", "ibm-plex-mono.woff2"]) {
  html = html.replaceAll(font, data(font, "font/woff2"));
}
const storm = process.argv.includes("--storm");
if (storm)
  html = html
    .replace("<html ", '<html data-place="storm" data-element="api" ')
    .replace(
      /<title>.*?<\/title>/,
      "<title>Forsaken World · Hujan Bara</title>",
    )
    .replace(
      "<body>",
      '<body><div id="loading" role="status" style="position:fixed;inset:0;z-index:20;display:grid;place-content:center;text-align:center;background:#080f18;color:#efca92;font:22px Georgia,serif;letter-spacing:.14em">FORSAKEN WORLD<small style="font:13px monospace;letter-spacing:.05em;margin-top:14px">Memuat Hujan Bara…</small></div>',
    );
const martial = process.argv.includes("--martial");
const preview = process.argv.includes("--preview");
const ascii = preview || process.argv.includes("--ascii");
if (preview)
  html = html
    .replace("<html ", '<html data-place="pond" data-element="api" ')
    .replace(
      /<title>.*?<\/title>/,
      "<title>Forsaken World · Telaga Gema</title>",
    )
    .replace(
      "<body>",
      '<body><div id="loading" role="status" style="position:fixed;inset:0;z-index:10;display:grid;place-content:center;text-align:center;background:#070b11;color:#edd4a6;font:20px Georgia,serif;letter-spacing:.14em">FORSAKEN WORLD<small style="font:13px monospace;letter-spacing:.04em;margin-top:13px">Memuat Telaga Gema…</small></div>',
    );
if (martial)
  html = html
    .replace("<html ", '<html data-place="dojo" ')
    .replace(
      /<title>.*?<\/title>/,
      "<title>Forsaken World · Sanggar Roh</title>",
    );
if (ascii) html = html.replace("<html ", '<html data-view="ascii" ');
writeFileSync(
  storm
    ? ascii
      ? "dist/Forsaken-World-Hujan-Bara-ASCII.html"
      : "dist/Forsaken-World-Hujan-Bara-Interaktif.html"
    : martial
      ? "dist/Forsaken-World-Sanggar-Roh.html"
      : preview
        ? "dist/Forsaken-World-Dua-Mode.html"
        : ascii
          ? "dist/Gerbang-Roh-ASCII.html"
          : "dist/Gerbang-Roh.html",
  html,
);
