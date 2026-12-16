import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The design tokens are the one place colours live (PRD, "UI semua layar").
const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");
const colour = (name: string) => {
  const m = css.match(new RegExp(`--fw-${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(m, `--fw-${name} is a #rrggbb token`);
  return m[1];
};
// WCAG 2 relative luminance and contrast ratio.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test("tokens keep the PRD palette", () => {
  assert.equal(colour("base").toLowerCase(), "#0e0c0d");
  assert.equal(colour("text").toLowerCase(), "#f2ede6");
  assert.equal(colour("danger").toLowerCase(), "#c02b2b");
  assert.equal(colour("action").toLowerCase(), "#e8762c");
  assert.equal(colour("gold").toLowerCase(), "#e0b567");
});

test("text tokens read at 4.5:1 on the base", () => {
  const base = colour("base");
  for (const name of ["text", "muted", "action", "gold"])
    assert.ok(contrast(colour(name), base) >= 4.5, `${name} on base`);
  // Danger marks bars and icons only, never small text: 3:1 is its floor.
  assert.ok(contrast(colour("danger"), base) >= 3, "danger on base");
  // Text on the panels and on the red title block, and on an action button.
  for (const ground of ["surface", "blood"])
    assert.ok(
      contrast(colour("text"), colour(ground)) >= 4.5,
      `text on ${ground}`,
    );
  assert.ok(
    contrast(colour("action-ink"), colour("action")) >= 4.5,
    "action ink",
  );
});

test("reduced motion stills every duration", () => {
  const still = css.match(
    /@media \(prefers-reduced-motion: reduce\)\s*{[^}]*{([^}]*)}/,
  );
  assert.ok(still, "a reduced-motion block");
  const durations = [...css.matchAll(/(--fw-dur-[a-z]+):/g)].map((m) => m[1]);
  assert.ok(durations.length >= 3);
  for (const d of new Set(durations))
    assert.match(still[1], new RegExp(`${d}:\\s*0ms`), d);
});
