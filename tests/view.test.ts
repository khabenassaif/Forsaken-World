import test from "node:test";
import assert from "node:assert/strict";
import { VIEW, view, zoomBy, panBy, reset, settle } from "../src/view";

test("view zoom and pan stay in bounds", () => {
  const v = view();
  zoomBy(v, 100);
  assert.equal(v.want, VIEW.max);
  zoomBy(v, 0.0001);
  assert.equal(v.want, VIEW.min);
  panBy(v, 30, 40);
  assert.ok(Math.abs(Math.hypot(v.wx, v.wz) - VIEW.reach) < 1e-9);
});

test("view eases to its target and back", () => {
  const v = view();
  zoomBy(v, 3);
  panBy(v, 2, -1);
  for (let i = 0; i < 60; i++) settle(v, 1 / 60);
  assert.ok(Math.abs(v.zoom - 3) < 0.01, "zoom " + v.zoom);
  assert.ok(Math.abs(v.x - 2) < 0.01 && Math.abs(v.z + 1) < 0.01);
  // One frame moves only part of the way: no jump.
  reset(v);
  settle(v, 1 / 60);
  assert.ok(v.zoom > 2.4 && v.zoom < 3);
  for (let i = 0; i < 60; i++) settle(v, 1 / 60);
  assert.ok(Math.abs(v.zoom - 1) < 0.01 && Math.abs(v.x) < 0.01);
});
