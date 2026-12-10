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
