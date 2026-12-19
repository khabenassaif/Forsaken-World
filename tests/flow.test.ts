import test from "node:test";
import assert from "node:assert/strict";
import { sampleRoutine, routines } from "../src/view3d/martial";
import {
  spend,
  recover,
  strikeResult,
  resetVitals,
  type Vitals,
} from "../src/view3d/duel";
import { solveKnee } from "../src/view3d/martialIK";
import { Vector3 } from "three";

test("key poses retain continuous velocity, including intermediate advancing motion", () => {
  let moving = 0;
  for (const r of routines)
    for (let i = 1; i < r.cues.length - 1; i++) {
      const t = r.cues[i][0],
        e = 1e-5;
      const a = sampleRoutine(r, t - e)[0],
        b = sampleRoutine(r, t)[0],
        c = sampleRoutine(r, t + e)[0];
      for (const k of Object.keys(b) as (keyof typeof b)[]) {
        const l = (b[k] - a[k]) / e,
          rr = (c[k] - b[k]) / e;
        assert.ok(Math.abs(l - rr) < 3, r.title + " " + k);
        if (Math.abs(l) > 1 && Math.abs(rr) > 1) moving++;
        assert.ok(Math.abs(b[k] - r.cues[i][1][k]) < 1e-5);
      }
    }
  assert.ok(moving > 40, "motion must flow through intermediate keyframes");
});
test("leg IK preserves bone lengths, bends toward authored knee and clamps unreachable targets", () => {
  const hip = new Vector3(0, 1, 0),
    knee = new Vector3(0, 0.55, 0.2),
    ankle = new Vector3(0.1, 0.2, 0);
  const l = 0.47,
    s = 0.45;
  for (const target of [ankle, new Vector3(0.3, -0.3, 0), hip.clone()]) {
    const out = solveKnee(hip, knee, target, l, s);
    assert.ok(Math.abs(hip.distanceTo(out.knee) - l) < 1e-6);
    assert.ok(Math.abs(out.knee.distanceTo(out.ankle) - s) < 1e-6);
    assert.ok(out.knee.z > 0);
  }
});
test("stamina costs block actions and regenerate after cooldown", () => {
  const v = resetVitals();
  assert.ok(spend(v, 30));
  assert.equal(v.stamina, 70);
  assert.equal(spend(v, 90), false);
  recover(v, 0.2, false);
  assert.equal(v.stamina, 70);
  recover(v, 1, false);
  assert.ok(v.stamina > 70 && v.stamina <= 100);
  recover(v, 10, false);
  assert.equal(v.stamina, 100);
});
test("defense distinguishes parry, block, dodging and exposed hits", () => {
  const v = resetVitals();
  assert.equal(strikeResult(v, true, 0.08, true, false), "parry");
  assert.equal(v.hp, 100);
  assert.equal(strikeResult(v, true, 0.7, true, false), "block");
  assert.ok(v.hp < 100);
  const hp = v.hp;
  assert.equal(strikeResult(v, false, 0, true, true), "dodge");
  assert.equal(v.hp, hp);
  assert.equal(strikeResult(v, true, 0.08, false, false), "hit");
  assert.ok(v.hp < hp);
  for (let i = 0; i < 10; i++) strikeResult(v, false, 0, true, false);
  assert.equal(v.hp, 0);
});
