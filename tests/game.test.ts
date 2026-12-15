import test from "node:test";
import assert from "node:assert/strict";
import { Game, fallen, upgrade, valid } from "../src/game";
import { physics } from "../src/physics";
import {
  dist,
  pos,
  objects,
  start,
  unit,
  lamps,
  rng,
  clearPath,
  joystickInput,
  walkable,
} from "../src/world";
import { B, HeroId } from "../src/balance";
const move = await physics();
function run(g: Game, n: number, x = 0, z = 0) {
  for (let i = 0; i < n; i++) g.step(x, z);
}
test("QA01 diagonal, boundary and solid props", () => {
  let a = new Game(move),
    b = new Game(move);
  run(a, 20, 1, 0);
  run(b, 20, 1, 1);
  assert.ok(Math.abs(dist(a.p, start) - dist(b.p, start)) < 0.002);
  let c = new Game(move);
  run(c, 100, -1);
  assert.ok(c.p.x > -1.23 && c.p.x < -1);
  let d = new Game(move);
  run(d, 200, 0, 1);
  assert.ok(d.p.z <= 18);
});
test("Rendering interpolates positions without modifying simulation or saves", () => {
  const g = new Game(move);
  const before = { ...g.p };
  g.step(1, 0);
  const after = { ...g.p };
  const halfway = g.renderState(0.5);
  assert.ok(Math.abs(halfway.p.x - (before.x + after.x) / 2) < 1e-8);
  assert.deepEqual(g.p, after);
  halfway.p.x += 10;
  assert.deepEqual(g.p, after);
  assert.ok(valid(g.snapshot()));
});
test("Movement accelerates, decelerates, turns smoothly, and stops for attacks", () => {
  const g = new Game(move);
  g.enemies = [];
  g.step(1, 0);
  assert.ok(g.velocity.x > 0 && g.velocity.x < 5.2);
  assert.ok(g.visualDir.z < -0.8);
  run(g, 7, 1, 0);
  assert.ok(Math.abs(g.velocity.x - 5.2) < 0.001);
  g.step();
  assert.ok(g.velocity.x > 0 && g.velocity.x < 5.2);
  run(g, 6);
  assert.ok(Math.hypot(g.velocity.x, g.velocity.z) < 0.001);
  run(g, 8, 1, 0);
  g.press("light");
  g.step(1, 0);
  assert.equal(g.state, "light");
  assert.equal(Math.hypot(g.velocity.x, g.velocity.z), 0);
});
test("QA02 active frames, one hit, zero stamina", () => {
  let g = new Game(move),
    e = g.enemies[0];
  e.z = 10;
  g.press("light");
  run(g, 7);
  assert.equal(e.hp, 60);
  run(g, 7);
  assert.equal(e.hp, 30);
  assert.equal(g.p.stamina, 85);
  g.p.stamina = 0;
  for (let i = 0; i < 24; i++) {
    g.press("heavy");
    g.step();
  }
  assert.equal(e.hp, 30);
  assert.ok(g.p.stamina >= 0);
});
test("QA03 dodge window, stun, death", () => {
  for (let [step, hp] of [
    [5, 84],
    [6, 100],
    [11, 100],
    [12, 84],
  ]) {
    let g = new Game(move);
    g.press("dodge");
    run(g, step);
    g.hurt(16);
    assert.equal(g.p.hp, hp);
  }
  let g = new Game(move);
  g.hurt(150);
  run(g, 60, 1, 1);
  assert.equal(g.mode, "dead");
  assert.equal(g.p.hp, 0);
});
test("Echoes consume stamina, reward once, expire, and respect cooldown", () => {
  const g = new Game(move);
  const spirit = g.enemies[0];
  g.p.x = 1;
  g.p.z = 5;
  spirit.x = 1;
  spirit.z = 3;
  g.press("echo");
  g.step();
  assert.ok(g.p.stamina >= 60 && g.p.stamina < 61);
  assert.equal(g.age >= 0, true);
  const staminaAfterCast = g.p.stamina;
  g.press("echo");
  g.step();
  assert.ok(g.p.stamina >= staminaAfterCast);
  run(g, 360);
  assert.equal(g.defeated.filter((id) => id === 0).length, 1);
  assert.equal(g.p.xp, 25);
  assert.equal(g.p.souls, 5);
  run(g, 300);
  assert.equal(g.shades.length, 0);
  assert.equal(g.age, -1);
  assert.equal(g.p.xp, 25);
  assert.ok(g.cooldown > 0);
  run(g, 500);
  assert.equal(g.cooldown, 0);
  assert.ok(valid(new Game(move).snapshot()));
});
test("Practice combat cannot alter progression or the stored checkpoint", () => {
  const g = new Game(move);
  g.practice();
  g.enemies.forEach((enemy) => g.damage(enemy, 60));
  assert.equal(g.p.xp, 0);
  assert.equal(g.p.souls, 0);
  assert.equal(g.defeated.length, 2);
  assert.equal(
    g.enemies.some((enemy) => enemy.id === 5),
    false,
  );
});
test("QA04 + QA05 play Chapter I from spawn using movement and combat, replay", () => {
  const events: string[] = [];
  const g = new Game(move, (msg) => events.push(msg));
  let cp = g.snapshot();
  assert.ok(valid(cp));
  for (
    let i = 0;
    i < 60 * 180 && g.mode === "playing" && !g.defeated.includes(5);
    i++
  ) {
    let e = g.enemies
        .filter((e) => e.hp)
        .sort((a, b) => dist(g.p, a) - dist(g.p, b))[0],
      d = dist(e, g.p),
      u = unit(e.x - g.p.x, e.z - g.p.z);
    if (g.p.hp < 65 && g.p.rations) g.press("eat");
    else if (d < 2.75 && g.p.stamina >= 32) g.press("heavy");
    else if (d < 2.35 && g.p.stamina >= 15 && e.id == 5) g.press("light");
    if (d > 2.55) g.step(u.x, u.z);
    else g.step();
  }
  // The Guardian's fall no longer ends the game: it breaks the seal north.
  assert.equal(g.mode, "playing");
  assert.ok(g.defeated.includes(5));
  assert.equal(g.p.xp, 225);
  assert.equal(g.p.level, 4);
  assert.equal(g.p.souls, 75);
  assert.equal(events.filter((x) => x == "boss").length, 1);
  assert.equal(events.filter((x) => x == "seal").length, 1);
  assert.deepEqual(
    g.enemies.filter((e) => e.hp > 0).map((e) => e.id),
    [6, 7, 8, 9, 10, 11],
  );
  Object.assign(g.p, { x: lamps[0].x + 1.22, z: lamps[0].z });
  g.press("save");
  run(g, 1);
  const final = g.snapshot();
  assert.equal(final.quest.status, "fortress");
  assert.ok(valid(final));
  let next = new Game(move, undefined, final);
  assert.equal(next.enemies.length, 6);
  assert.deepEqual(next.p, final.player);
  for (const v of [
    null,
    {},
    { ...cp, schemaVersion: 0 },
    { ...cp, defeatedIds: [0, 0] },
    { ...cp, player: { ...cp.player, hp: NaN } },
    { ...final, defeatedIds: [5] },
  ])
    assert.equal(valid(v), false);
});
/** A game whose Guardian has fallen: the fortress is open. */
function fortress(hero: HeroId = "ronin") {
  const cp = new Game(move, undefined, undefined, hero).snapshot();
  const open = {
    ...cp,
    defeatedIds: [0, 1, 2, 3, 4, 5],
    quest: { id: "valley", progress: 6, status: "fortress" },
    player: { ...cp.player, xp: 225, souls: 75, level: 4 },
  };
  assert.ok(valid(open));
  return new Game(move, undefined, open);
}
function boss() {
  const cp = new Game(move).snapshot();
  const five = {
    ...cp,
    defeatedIds: [0, 1, 2, 3, 4],
    quest: { ...cp.quest, progress: 5, status: "boss" },
    player: { ...cp.player, xp: 125, souls: 25, level: 2 },
  };
  assert.ok(valid(five));
  return new Game(move, undefined, five);
}
test("Rations, rest and five-kill snapshot", () => {
  const g = new Game(move);
  g.p.hp = 40;
  g.p.hunger = 20;
  g.press("eat");
  g.step();
  assert.equal(g.p.hp, 82);
  assert.equal(g.p.rations, 2);
  assert.ok(g.p.hunger <= 52);
  g.press("save");
  g.step();
  let cp = g.snapshot();
  assert.ok(valid(cp));
  g.hurt(101);
  let copy = new Game(move, undefined, cp);
  assert.equal(copy.p.hp, 100);
  const second = boss();
  assert.equal(second.enemies.length, 1);
  assert.equal(second.enemies[0].type, "boss");
});
test("Empty hunger drains HP and rations never become negative", () => {
  const g = new Game(move);
  g.p.hunger = 0;
  run(g, 60);
  assert.ok(Math.abs(g.p.hp - 98) < 1e-6);
  g.p.rations = 0;
  g.press("eat");
  g.step();
  assert.equal(g.p.rations, 0);
  g.p.hp = 0.01;
  g.step();
  assert.equal(g.mode, "dead");
});
test("Boss performs both announced patterns and observes recovery", () => {
  let g = boss();
  const e = g.enemies[0];
  e.x = g.p.x;
  e.z = g.p.z - 1.5;
  g.step();
  assert.equal(e.pattern, "sweep");
  assert.equal(e.phase, "wind");
  run(g, 35);
  assert.equal(g.p.hp, 100);
  run(g, 10);
  assert.equal(g.p.hp, 77);
  assert.equal(e.phase, "recover");
  run(g, 65);
  assert.equal(e.pattern, "pulse");
  assert.equal(e.phase, "wind");
  run(g, 69);
  assert.equal(g.p.hp, 46);
});
test("Rejected save and duplicate reward are safe", () => {
  const g = new Game(move);
  const cp = g.snapshot();
  for (let a of [
    { ...cp, player: { ...cp.player, souls: 75 } },
    { ...cp, player: { ...cp.player, x: 16 } },
    { ...cp, quest: null },
  ]) {
    assert.equal(valid(a), false);
    let fresh = new Game(move, undefined, a as any);
    assert.equal(fresh.p.souls, 0);
    assert.equal(fresh.defeated.length, 0);
  }
  g.enemies[0].z = 10;
  g.press("heavy");
  run(g, 46);
  g.press("heavy");
  run(g, 46);
  assert.equal(g.p.xp, 25);
  assert.equal(g.p.souls, 5);
});
test("All lanterns produce valid saves", () => {
  lamps.forEach((lamp, i) => {
    // The fortress lanterns can be reached only once the Guardian has fallen.
    let g = i < 4 ? new Game(move) : fortress();
    g.enemies = [];
    Object.assign(g.p, { x: lamp.x + 1.22, z: lamp.z });
    g.press("save");
    g.step();
    const s = g.snapshot();
    assert.equal(g.checkpoint, i);
    assert.ok(valid(s));
    assert.deepEqual(
      new Game(move, undefined, JSON.parse(JSON.stringify(s))).p,
      g.p,
    );
  });
});
test("Uncommitted progress rolls back upon death", () => {
  let game = new Game(move);
  const save = game.snapshot();
  game.enemies[0].z = 10;
  game.press("heavy");
  run(game, 46);
  assert.equal(game.p.xp, 25);
  game.hurt(120);
  let restored = new Game(move, undefined, save);
  assert.equal(restored.p.xp, 0);
  assert.equal(restored.defeated.length, 0);
  assert.equal(restored.enemies.filter((e) => e.hp === e.max).length, 5);
});
test("Heavy windup, recovery and stamina regeneration follow the 60 Hz tick", () => {
  const g = new Game(move),
    e = g.enemies[0];
  e.z = 10;
  g.press("heavy");
  run(g, 17);
  assert.equal(e.hp, 60);
  run(g, 2);
  assert.equal(e.hp, 0);
  assert.equal(g.p.stamina, 68);
  run(g, 26 + B.hitstop.heavy);
  assert.equal(g.p.stamina, 68);
  assert.equal(g.state, "idle");
  run(g, 60);
  assert.ok(Math.abs(g.p.stamina - 90) < 1e-6);
});
test("Rapid input cannot duplicate kills, exceed bounds or tunnel through terrain", () => {
  const rand = rng(201),
    actions = ["light", "heavy", "dodge", "eat", "save"] as const;
  let g = new Game(move),
    v = pos(1, 0);
  for (let i = 0; i < 12000; i++) {
    if (g.mode !== "playing") g = new Game(move);
    if (i % 37 === 0) v = unit(rand() - 0.5, rand() - 0.5);
    if (i % 3 === 0) g.press(actions[Math.floor(rand() * 5)]);
    g.step(v.x, v.z);
    assert.ok(
      [g.p.hp, g.p.hunger, g.p.stamina].every((n) => n >= 0 && n <= 100),
    );
    assert.ok(g.p.rations >= 0 && g.p.rations <= 3);
    assert.ok(Math.max(Math.abs(g.p.x), Math.abs(g.p.z)) <= 18);
    assert.ok(objects.every((o) => dist(o, g.p) > o.r + 0.31));
    assert.equal(g.defeated.length, new Set(g.defeated).size);
  }
});
test("Obstacles block katana, enemy strikes, and summoned attacks", () => {
  for (const attack of ["light", "heavy"] as const) {
    const g = new Game(move),
      e = g.enemies[0];
    g.enemies = [e];
    Object.assign(g.p, pos(3.15, 6.7));
    Object.assign(e, pos(1.65, 6.7));
    e.home = pos(e.x, e.z);
    assert.equal(clearPath(g.p, e), false);
    g.dir = pos(-1, 0);
    g.press(attack);
    run(g, 48);
    assert.equal(e.hp, B.spirit.hp);
    assert.equal(g.p.hp, 100);
    e.phase = "wind";
    e.timer = 0.001;
    e.dir = pos(1, 0);
    g.step();
    assert.equal(g.p.hp, 100);
    // Out of the rift and fighting, an echo still cannot cut through a trunk.
    g.age = B.echo.emerge + 0.5;
    g.shades = [
      { ...g.p, side: 1, dir: pos(-1, 0), next: 0, swing: 0, walking: false },
    ];
    g.companions();
    assert.equal(e.hp, B.spirit.hp);
    assert.equal(g.p.xp, 0);
  }
});
test("Lost enemies retrace their route and reset without granting farmable rewards", () => {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(g.p, pos(1, 7));
  run(g, 40);
  assert.equal(e.phase, "chase");
  assert.ok(e.trail.length > 0);
  e.hp = 30;
  Object.assign(g.p, pos(15, 15));
  g.step();
  assert.equal(e.phase, "return");
  g.damage(e, 60);
  assert.equal(e.hp, 30);
  run(g, 300);
  assert.equal(e.phase, "idle");
  assert.ok(dist(e, e.home) <= 0.15);
  assert.equal(e.hp, B.spirit.hp);
  assert.equal(e.trail.length, 0);
  assert.equal(g.p.xp, 0);
});
test("Hits stagger a spirit but preserve a boss telegraph", () => {
  const g = new Game(move),
    e = g.enemies[0];
  Object.assign(e, pos(0, 9.6));
  e.home = pos(e.x, e.z);
  g.enemies = [e];
  e.phase = "wind";
  e.timer = 0.01;
  g.damage(e, 30);
  assert.equal(e.phase, "stagger");
  run(g, 10);
  assert.equal(g.p.hp, 100);
  run(g, 3 + B.hitstop.light);
  assert.equal(e.phase, "chase");
  run(g, 20);
  assert.equal(e.phase, "wind");
  assert.equal(g.p.hp, 100);
  const guardian = boss(),
    b = guardian.enemies[0];
  b.phase = "wind";
  b.timer = 0.5;
  guardian.damage(b, 30);
  assert.equal(b.phase, "wind");
  assert.equal(b.timer, 0.5);
});
test("Level rewards strengthen katana and preserve older checkpoints", () => {
  const g = boss(),
    e = g.enemies[0];
  assert.equal(g.p.level, 2);
  assert.equal(g.damageBonus, 4);
  Object.assign(e, pos(0, 9.2));
  e.home = pos(e.x, e.z);
  const hp = e.hp;
  g.press("light");
  run(g, 14);
  assert.equal(e.hp, hp - B.light.power - 4);
  const checkpoint = boss().snapshot();
  assert.ok(valid(checkpoint));
  assert.equal(new Game(move, undefined, checkpoint).damageBonus, 4);
});
test("A pursuing enemy prevents resting even outside immediate melee range", () => {
  const messages: string[] = [];
  const g = new Game(move, (name) => messages.push(name));
  const e = g.enemies[0];
  g.enemies = [e];
  Object.assign(e, pos(0, 5.5));
  e.phase = "chase";
  g.p.hp = 50;
  g.p.rations = 1;
  g.press("save");
  g.step();
  assert.ok(messages.includes("unsafe"));
  assert.equal(g.p.hp, 50);
  assert.equal(g.p.rations, 1);
  Object.assign(g.p, pos(15, 15));
  run(g, 300);
  Object.assign(g.p, start);
  g.press("save");
  g.step();
  assert.ok(messages.includes("save"));
  assert.equal(g.p.hp, 100);
  assert.equal(g.p.rations, B.rations);
  assert.ok(valid(g.snapshot()));
});
test("Summon impact fires once per cast and corpse animation cannot duplicate rewards", () => {
  const events: string[] = [];
  const g = new Game(move, (message) => events.push(message));
  g.press("echo");
  run(g, 17);
  assert.equal(events.includes("surge"), false);
  run(g, 10);
  assert.equal(events.filter((message) => message === "surge").length, 1);
  const spirit = g.enemies[0];
  g.damage(spirit, 100);
  assert.equal(spirit.deathAge, 0);
  const reward = g.p.xp;
  g.damage(spirit, 100);
  run(g, 50);
  assert.ok(spirit.deathAge >= 0.7);
  assert.equal(g.p.xp, reward);
  assert.equal(events.filter((message) => message === "surge").length, 1);
});
test("Victory presentation advances dissolution while gameplay stays finished", () => {
  const g = fortress(),
    daimyo = g.enemies.find((e) => e.type === "daimyo")!;
  g.damage(daimyo, 1000);
  assert.equal(g.mode, "won");
  const player = { ...g.p };
  run(g, 50, 1, 1);
  assert.deepEqual(g.p, player);
  assert.ok(daimyo.deathAge >= 0.7);
  assert.equal(g.p.xp, 225 + B.daimyo.xp);
  const end = g.snapshot();
  assert.ok(valid(end));
  assert.equal(end.quest.status, "complete");
  assert.equal(new Game(move, undefined, end).mode, "won");
});
test("Hitstop holds combat timers and buffered input before collision-safe recoil", () => {
  const g = new Game(move),
    enemy = g.enemies[0];
  g.enemies = [enemy];
  enemy.z = 10;
  g.press("light");
  run(g, 8);
  assert.equal(g.hitstop, B.hitstop.light);
  const before = { ...g.p },
    elapsed = g.elapsed,
    timer = enemy.timer;
  const location = pos(enemy.x, enemy.z);
  g.press("heavy");
  const inputTime = g.ttl;
  run(g, B.hitstop.light);
  assert.deepEqual(g.p, before);
  assert.equal(g.elapsed, elapsed);
  assert.equal(enemy.timer, timer);
  assert.equal(g.queue, "heavy");
  assert.equal(g.ttl, inputTime);
  g.step();
  assert.ok(dist(enemy, location) > 0);
  assert.ok(objects.every((object) => dist(object, enemy) > object.r + 0.31));
  assert.equal(enemy.hp, 30);
});
test("Enemy approach steering separates coincident fighters deterministically", () => {
  const g = new Game(move);
  const [left, right] = g.enemies;
  g.enemies = [left, right];
  Object.assign(left, pos(0, 6));
  Object.assign(right, pos(0, 6));
  left.home = pos(0, 6);
  right.home = pos(0, 6);
  g.step();
  assert.ok(left.x < right.x);
  run(g, 25);
  assert.ok(dist(left, right) > 0.2);
});
test("Attack facing catches up with auto-aim before a rear target is hit", () => {
  const g = new Game(move),
    enemy = g.enemies[0];
  g.enemies = [enemy];
  enemy.x = 0;
  enemy.z = 12;
  enemy.home = pos(0, 12);
  g.press("light");
  run(g, 8);
  assert.equal(enemy.hp, 30);
  assert.ok(g.visualDir.x * g.dir.x + g.visualDir.z * g.dir.z > 0.99);
});
test("Touch input has a deadzone, proportional speed, and a full-speed cap", () => {
  assert.deepEqual(joystickInput(0, 0), pos(0, 0));
  assert.deepEqual(joystickInput(7, 0), pos(0, 0));
  assert.ok(Math.abs(joystickInput(21.5, 0).x - 0.5) < 1e-9);
  assert.equal(joystickInput(100, 0).x, 1);
  const diagonal = joystickInput(36, 36);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.z) - 1) < 1e-9);
  const slow = new Game(move),
    full = new Game(move);
  slow.enemies = full.enemies = [];
  run(slow, 12, 0.25, 0);
  run(full, 12, 1, 0);
  assert.ok(Math.abs(slow.velocity.x - B.speed * 0.25) < 1e-9);
  assert.ok(Math.abs(full.velocity.x - B.speed) < 1e-9);
  run(full, 12, 1, 1);
  assert.ok(Math.hypot(full.velocity.x, full.velocity.z) <= B.speed + 1e-9);
});
test("Simultaneous enemy impacts cause one hit and protection expires", () => {
  const events: string[] = [];
  const g = new Game(move, (event) => events.push(event));
  g.enemies = g.enemies.slice(0, 2);
  for (const [index, enemy] of g.enemies.entries()) {
    Object.assign(enemy, pos(index * 0.6, 9.8));
    enemy.phase = "wind";
    enemy.timer = 0.001;
    enemy.dir = unit(g.p.x - enemy.x, g.p.z - enemy.z);
  }
  g.step();
  assert.equal(g.p.hp, 84);
  assert.equal(events.filter((event) => event === "hurt").length, 1);
  assert.ok(g.invincible);
  g.hurt(30);
  assert.equal(g.p.hp, 84);
  run(g, Math.ceil(B.hurtGrace / B.step) + 1);
  assert.equal(g.invincible, false);
  g.hurt(16);
  assert.equal(g.p.hp, 68);
  for (const invalid of [NaN, Infinity, -50, 0]) g.hurt(invalid);
  assert.equal(g.p.hp, 68);
});
test("Damage protection preserves starvation and an available ration acts first", () => {
  const hungry = new Game(move);
  hungry.enemies = [];
  hungry.hurt(16);
  hungry.p.hunger = 0;
  hungry.step();
  assert.ok(hungry.p.hp < 84);
  const rescued = new Game(move);
  rescued.enemies = [];
  rescued.p.hp = 0.01;
  rescued.p.hunger = 0;
  rescued.press("eat");
  rescued.step();
  assert.equal(rescued.mode, "playing");
  assert.equal(rescued.p.rations, B.rations - 1);
  assert.ok(rescued.p.hp > 42);
  assert.ok(rescued.p.hunger > 31);
  const fatal = new Game(move);
  fatal.enemies = [];
  fatal.p.hp = 0.01;
  fatal.p.hunger = 0;
  fatal.p.rations = 0;
  fatal.press("eat");
  fatal.step();
  assert.equal(fatal.mode, "dead");
});
test("Summoned allies face the enemy at each strike and respawn clears protection", () => {
  let cuts = 0;
  const g = new Game(move, (event, source) => {
    if (event !== "cut") return;
    const shade = g.shades.find((ally) => ally === source)!;
    const enemy = g.enemies[0];
    const toward = unit(enemy.x - shade.x, enemy.z - shade.z);
    assert.ok(shade.dir.x * toward.x + shade.dir.z * toward.z > 0.98);
    cuts++;
  });
  g.enemies = g.enemies.slice(0, 1);
  Object.assign(g.p, pos(1, 5.5));
  g.press("echo");
  run(g, 200);
  assert.ok(cuts > 0);
  const checkpoint = new Game(move).snapshot();
  const restored = new Game(move, undefined, checkpoint);
  assert.equal(restored.hurtGrace, 0);
  assert.equal(restored.invincible, false);
  assert.ok(valid(checkpoint));
});

test("Stamina cannot regenerate immediately after dodge or summon", () => {
  const g = new Game(move);
  g.enemies = [];
  g.press("dodge");
  g.step();
  run(g, 22);
  assert.equal(g.p.stamina, 76);
  run(g, 10);
  assert.ok(g.p.stamina > 76);
  g.cooldown = 0;
  g.age = -1;
  g.state = "idle";
  g.press("echo");
  g.step();
  const spent = g.p.stamina;
  run(g, 28);
  assert.equal(g.p.stamina, spent);
  run(g, 4);
  assert.ok(g.p.stamina > spent);
});
test("Guardian second phase announces once and resets on return", () => {
  const g = boss();
  const e = g.enemies[0];
  const events: string[] = [];
  g.event = (name) => events.push(name);
  g.damage(e, B.boss.hp / 2 - 1);
  assert.equal(e.enraged, false);
  g.damage(e, 1);
  assert.equal(e.enraged, true);
  assert.equal(events.filter((x) => x === "enrage").length, 1);
  e.phase = "idle";
  e.turn = 0;
  e.timer = 0;
  Object.assign(g.p, { x: e.x + 1, z: e.z });
  g.ai(e);
  assert.equal(e.pattern, "sweep");
  e.phase = "return";
  Object.assign(e, e.home);
  g.ai(e);
  assert.equal(e.enraged, false);
  assert.equal(e.hp, B.boss.hp);
});
test("Souls forge permanent boons at a lantern and stay accountable", () => {
  const g = boss();
  g.enemies = [];
  assert.equal(g.near, 0);
  assert.equal(g.p.souls, 25);
  assert.equal(g.damageBonus, B.damagePerLevel);
  g.offer("edge");
  assert.equal(g.p.edge, 1);
  assert.equal(g.p.souls, 25 - B.edgeCosts[0]);
  assert.equal(g.p.spent, B.edgeCosts[0]);
  assert.equal(g.damageBonus, B.damagePerLevel * 2);
  const cp = g.snapshot();
  assert.ok(valid(cp));
  assert.equal(new Game(move, undefined, cp).damageBonus, B.damagePerLevel * 2);
  g.offer("pouch");
  assert.equal(g.maxRations, B.rations + 1);
  g.press("save");
  g.step();
  assert.equal(g.p.rations, B.rations + 1);
  assert.ok(valid(g.snapshot()));
  const tampered = g.snapshot();
  for (const player of [
    { ...tampered.player, souls: 25 },
    { ...tampered.player, edge: 2 },
    { ...tampered.player, spent: 0 },
    { ...tampered.player, rations: B.rations + 2 },
  ])
    assert.equal(valid({ ...tampered, player }), false);
});
test("A boon cannot be bought unsafely, unpaid, or past its last step", () => {
  const messages: string[] = [];
  const away = new Game(move, (name) => messages.push(name));
  away.enemies = [];
  Object.assign(away.p, pos(8, 0));
  away.offer("edge");
  assert.ok(messages.includes("far"));
  assert.equal(away.p.edge, 0);
  const guarded = boss();
  guarded.event = (name) => messages.push(name);
  Object.assign(guarded.enemies[0], pos(lamps[0].x, lamps[0].z + 2));
  guarded.offer("edge");
  assert.ok(messages.includes("unsafe"));
  assert.equal(guarded.p.edge, 0);
  const poor = boss();
  poor.enemies = [];
  poor.event = (name) => messages.push(name);
  poor.offer("edge");
  poor.offer("edge");
  assert.equal(poor.p.edge, 2);
  assert.equal(poor.p.souls, 25 - B.edgeCosts[0] - B.edgeCosts[1]);
  poor.offer("edge");
  assert.ok(messages.includes("poor"));
  assert.equal(poor.p.edge, 2);
  assert.ok(valid(poor.snapshot()));
  poor.p.edge = B.edgeCosts.length;
  assert.equal(poor.cost("edge"), null);
  poor.offer("edge");
  assert.ok(messages.includes("forged"));
});
test("A Chapter I save written before boons is lifted, not discarded", () => {
  const modern = new Game(move).snapshot();
  const old: any = {
    ...modern,
    schemaVersion: 1,
    player: { ...modern.player },
  };
  delete old.player.spent;
  delete old.player.edge;
  delete old.player.pouch;
  assert.equal(valid(old), false);
  const lifted = upgrade(old);
  assert.ok(valid(lifted));
  assert.equal(lifted.player.edge, 0);
  assert.equal(lifted.player.pouch, 0);
  assert.equal(upgrade(null), null);
  assert.equal(upgrade(modern), modern);
});
test("A press late in a recovery is buffered until the action ends", () => {
  const g = new Game(move);
  g.enemies = [];
  g.press("heavy");
  run(g, 32);
  assert.equal(g.state, "heavy");
  g.press("light");
  run(g, 12);
  assert.equal(g.state, "heavy");
  run(g, 2);
  assert.equal(g.state, "light");
  assert.equal(g.queue, null);
});
test("Dodge cancels attack recovery but never its active frames", () => {
  const g = new Game(move);
  g.enemies = [];
  g.press("heavy");
  run(g, 20);
  assert.equal(g.state, "heavy");
  g.press("dodge");
  g.step();
  assert.equal(g.state, "heavy");
  run(g, 10);
  assert.equal(g.state, "dodge");
  assert.equal(g.p.stamina, 100 - B.heavy.cost - B.dodge.cost);
  const poor = new Game(move);
  poor.enemies = [];
  poor.press("light");
  poor.step();
  poor.p.stamina = B.dodge.cost - 1;
  poor.press("dodge");
  run(poor, 30);
  assert.equal(poor.state, "idle");
});
test("Cover delays pursuit instead of resetting a fight instantly", () => {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(g.p, pos(3.15, 6.7));
  Object.assign(e, pos(1.65, 6.7));
  e.home = pos(e.x, e.z);
  assert.equal(clearPath(g.p, e), false);
  e.phase = "chase";
  e.hp = 30;
  e.patience = B.losPatience;
  run(g, 20);
  assert.equal(e.phase, "chase");
  assert.equal(e.hp, 30);
  e.patience = 0;
  g.step();
  assert.equal(e.phase, "return");
});
test("Guidance follows remaining objectives and directs endangered Ronin to rest", () => {
  const g = new Game(move);
  let target = g.guidance!;
  assert.equal(target.label, "Roh terdekat");
  assert.ok(Number.isFinite(target.distance));
  const nearest = target.target;
  g.enemies = g.enemies.filter((e) => e !== nearest);
  assert.notEqual(g.guidance!.target, nearest);
  g.p.hp = 20;
  assert.equal(g.guidance!.label, "Lentera");
  assert.ok(lamps.includes(g.guidance!.target));
  g.p.hp = 100;
  g.enemies = [];
  assert.equal(g.guidance, null);
});

/** A ronin at (1, 5) with a single spirit two steps ahead of him. */
function duel(events: string[] = []) {
  const g = new Game(move, (message) => events.push(message));
  g.enemies = g.enemies.slice(0, 1);
  const spirit = g.enemies[0];
  Object.assign(g.p, pos(1, 5));
  Object.assign(spirit, pos(1, 3));
  spirit.home = pos(1, 3);
  return { g, spirit, events };
}
test("Gema Ronin opens a rift toward the foe and holds the echoes in it until they emerge", () => {
  const { g, spirit, events } = duel();
  g.press("echo");
  g.step();
  // The rift tears open between the ronin and the spirit, not on top of him.
  assert.ok(g.origin.z < g.p.z && g.origin.z > spirit.z);
  run(g, Math.ceil(B.echo.appear / B.step));
  assert.equal(g.shades.length, 2);
  const held = g.shades.map((a) => pos(a.x, a.z));
  run(g, Math.floor((B.echo.emerge - B.echo.appear) / B.step) - 2);
  g.shades.forEach((a, i) => assert.ok(dist(a, held[i]) < 1e-9));
  assert.equal(events.includes("cut"), false);
  assert.ok(g.form > 0.99);
  run(g, 60);
  assert.ok(events.includes("cut"));
});
test("The rift's surge topples a nearby spirit without wounding it, never the Guardian", () => {
  const { g, spirit, events } = duel();
  g.press("echo");
  run(g, Math.ceil(B.echo.anticipation / B.step) + 2);
  assert.equal(spirit.phase, "down");
  assert.equal(spirit.hp, B.spirit.hp);
  assert.ok(events.includes("topple"));
  const k = B.knockdown,
    span = k.fall + B.echo.riftLie + k.rise;
  const winds = events.filter((m) => m === "wind").length;
  run(g, Math.floor((span - 0.12) / B.step));
  // Lying down it cannot start a strike, though the ronin stands in reach.
  assert.equal(spirit.phase, "down");
  assert.equal(events.filter((m) => m === "wind").length, winds);
  assert.ok(fallen(spirit) > 0 && fallen(spirit) < 1);
  run(g, 12);
  assert.notEqual(spirit.phase, "down");
  assert.ok(spirit.poise > 0);
  assert.equal(g.p.hp, 100);
  const guarded = boss(),
    guardian = guarded.enemies[0];
  Object.assign(guarded.p, pos(guardian.x, guardian.z + 2.4));
  guarded.press("echo");
  run(guarded, 40);
  assert.notEqual(guardian.phase, "down");
});
test("Echo cuts topple a spirit, but a fallen spirit is wounded, never juggled", () => {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(e, pos(1, 3));
  e.home = pos(1, 3);
  g.damage(e, 10, pos(1, 5), "echo");
  assert.equal(e.phase, "down");
  // It falls onto its back, away from the echo that cut it.
  assert.ok(e.dir.z > 0.99);
  const timer = e.timer;
  g.damage(e, 10, pos(1, 5), "echo");
  g.damage(e, 5, pos(1, 5), "light");
  assert.equal(e.phase, "down");
  assert.equal(e.timer, timer);
  assert.equal(e.hp, B.spirit.hp - 25);
  run(g, Math.ceil(timer / B.step) + 12);
  assert.notEqual(e.phase, "down");
  // Just back on its feet, another cut only staggers it.
  g.damage(e, 5, pos(1, 5), "echo");
  assert.equal(e.phase, "stagger");
});
test("A defeated spirit lies where it fell and crumbles long after, granting nothing more", () => {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(e, pos(1, 3));
  e.home = pos(1, 3);
  g.damage(e, 100, pos(1, 5), "heavy");
  assert.equal(e.hp, 0);
  assert.ok(e.dir.z > 0.99);
  run(g, 60);
  assert.equal(fallen(e), 1);
  Object.assign(g.p, pos(1, 4));
  assert.equal(g.foes(g.p).length, 0);
  assert.equal(g.inCombat, false);
  run(g, Math.ceil(B.corpse.linger / B.step));
  assert.ok(e.deathAge >= B.corpse.linger - 0.2);
  assert.ok(e.deathAge <= B.corpse.linger + B.corpse.fade);
  run(g, Math.ceil(B.corpse.fade / B.step) + 20);
  assert.equal(e.deathAge, B.corpse.linger + B.corpse.fade);
  assert.equal(g.p.xp, B.spirit.xp);
  assert.equal(g.defeated.length, 1);
});
test("With the fight won the echoes keep vigil before the ronin, then fall into remnants", () => {
  const { g, spirit, events } = duel();
  g.press("echo");
  let settled = -1;
  for (let i = 0; i < 60 * 8 && settled < 0; i++) {
    g.step();
    if (g.settle >= 0) settled = g.age;
  }
  assert.equal(spirit.hp, 0);
  assert.ok(events.includes("rally"));
  run(g, 60);
  for (const a of g.shades) {
    assert.ok(dist(a, g.post(a)) < 0.15);
    assert.ok(a.z > g.p.z);
    assert.ok(a.dir.z > 0.9);
  }
  const posts = g.shades.map((a) => pos(a.x, a.z));
  run(g, Math.ceil((settled + B.echo.vigil - g.age) / B.step) + 1);
  assert.ok(g.fade > 0);
  // Their glyphs spill from where each stood toward the ronin.
  g.remains.forEach((r, i) =>
    assert.ok(
      Math.abs(dist(r, posts[i]) + dist(r, g.p) - dist(posts[i], g.p)) < 1e-9,
    ),
  );
  assert.equal(events.filter((m) => m === "dissolve").length, 2);
  run(g, Math.ceil(B.echo.dissolve / B.step) + 1);
  assert.equal(g.age, -1);
  assert.equal(g.shades.length, 0);
  assert.equal(g.remains.length, 2);
  assert.ok(g.after > 0);
  run(g, Math.ceil((B.echo.afterglow + 1) / B.step) + 1);
  assert.equal(g.after, -1);
  assert.equal(g.remains.length, 0);
  assert.equal(g.p.xp, B.spirit.xp);
});
test("A threat before the vigil ends calls the echoes back to the fight", () => {
  const { g } = duel();
  const late = new Game(move).enemies[1];
  Object.assign(late, pos(-14, -14));
  late.home = pos(-14, -14);
  g.enemies.push(late);
  g.press("echo");
  for (let i = 0; i < 60 * 8 && g.settle < 0; i++) g.step();
  assert.ok(g.settle >= 0 && g.age < B.echo.release);
  Object.assign(late, pos(1, 2.6));
  late.home = pos(1, 2.6);
  g.step();
  assert.equal(g.settle, -1);
  assert.equal(g.fade, 0);
});
test("The close-up builds only on a still ronin and lets go for good once he moves", () => {
  const { g } = duel();
  g.press("echo");
  g.step();
  for (let i = 0; i < 60 * 14 && g.age >= 0; i++) g.step();
  assert.equal(g.age, -1);
  assert.ok(g.lens > 0.6);
  run(g, 120);
  assert.ok(g.lens > 0.9);
  run(g, 20, 1, 0);
  assert.ok(g.lens < 0.5);
  run(g, 150);
  assert.ok(g.lens < 0.01);
  const restless = duel().g;
  restless.press("echo");
  restless.step();
  for (let i = 0; i < 60 * 14 && restless.age >= 0; i++)
    restless.step(Math.sin(i / 20) * 0.4, Math.cos(i / 20) * 0.4);
  assert.ok(restless.lens < 0.05);
});
test("Practice targets hold through the rift while a toppled one still falls", () => {
  const g = new Game(move);
  g.practice();
  run(g, Math.ceil(1.3 / B.step) + 1);
  assert.equal(g.age >= 0, true);
  // Each practice cast sets out fresh targets.
  const [near, far] = g.enemies;
  const farFrom = pos(far.x, far.z);
  run(g, Math.ceil(B.echo.anticipation / B.step) + 30);
  assert.equal(near.phase, "down");
  assert.ok(fallen(near) > 0.99);
  assert.equal(far.phase, "idle");
  assert.ok(dist(far, farFrom) < 1e-9);
  run(g, Math.ceil((B.echo.emerge - g.age) / B.step) + 60);
  assert.ok(dist(far, farFrom) > 0.05 || far.phase !== "idle");
});
test("Echoes whose time runs out mid-fight fade at once instead of keeping vigil", () => {
  const guarded = boss(),
    guardian = guarded.enemies[0];
  Object.assign(guarded.p, pos(guardian.x, guardian.z + 2.6));
  guarded.press("echo");
  guarded.step();
  // Keep the ronin standing so only the echoes' timeline is under test.
  for (let i = 0; i < 60 * 12 && guarded.settle < 0; i++) {
    guarded.p.hp = 100;
    guarded.step();
  }
  assert.ok(guardian.hp > 0);
  assert.ok(guarded.age >= B.echo.release);
  assert.equal(guarded.vigil, B.echo.vigilCut);
  for (
    let i = 0;
    i < Math.ceil((B.echo.vigilCut + B.echo.dissolve) / B.step) + 2;
    i++
  ) {
    guarded.p.hp = 100;
    guarded.step();
  }
  assert.equal(guarded.age, -1);
  assert.ok(guarded.lens < 0.05);
});
import { bones, HEAD, PELVIS } from "../src/skeleton";
import {
  height as ground,
  objects as props,
  pond,
  pavilion,
  shore,
  spawns,
} from "../src/world";
function slain(at = pos(1, 3), from = pos(1, 5)) {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(e, at);
  e.home = { ...at };
  g.damage(e, 100, from, "heavy");
  return { g, e };
}
test("A fallen spirit becomes a ragdoll that keeps its bones, lies on the ground and sleeps", () => {
  const { g, e } = slain();
  assert.ok(e.body);
  const first = e.body!.joints();
  const rest = bones.map(([a, b]) =>
    Math.hypot(
      first[a].x - first[b].x,
      first[a].y - first[b].y,
      first[a].z - first[b].z,
    ),
  );
  run(g, 60 * 4);
  assert.ok(e.body!.asleep);
  const last = e.body!.joints();
  bones.forEach(([a, b], i) => {
    const d = Math.hypot(
      last[a].x - last[b].x,
      last[a].y - last[b].y,
      last[a].z - last[b].z,
    );
    assert.ok(Math.abs(d - rest[i]) / rest[i] < 0.04, `bone ${i} stretched`);
  });
  for (const j of last) assert.ok(j.y >= ground(j.x, j.z) - 0.01);
  // Thrown away from the blow: the head lands further from the striker than it stood.
  assert.ok(last[HEAD].z < first[HEAD].z - 0.4);
  assert.ok(last[HEAD].y < first[PELVIS].y);
  // The same blow always lands the same way.
  const again = slain();
  run(again.g, 60 * 4);
  assert.deepEqual(again.e.body!.joints(), last);
});
test("A ragdoll never sinks into a trunk", () => {
  const tree = props.find(
    (o) => o.type === "tree" && Math.abs(o.x) < 15 && Math.abs(o.z) < 15,
  )!;
  const { g, e } = slain(
    pos(tree.x, tree.z + tree.r + 0.5),
    pos(tree.x, tree.z + tree.r + 2.5),
  );
  run(g, 60 * 4);
  for (const j of e.body!.joints())
    assert.ok(Math.hypot(j.x - tree.x, j.z - tree.z) >= tree.r - 1e-6);
});
test("Three light cuts chain into a combo whose last cut throws a spirit down", () => {
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(g.p, pos(1, 4.6));
  Object.assign(e, pos(1, 3));
  e.home = pos(1, 3);
  e.hp = 500;
  const combos: number[] = [],
    marks: number[] = [];
  for (let cut = 0; cut < 3; cut++) {
    g.press("light");
    g.step();
    combos.push(g.combo);
    const before = e.hp;
    for (let i = 0; i < 60 && g.state === "light"; i++) {
      // Press again late in the recovery, as a player would.
      if (cut < 2 && g.elapsed > B.light.end - 0.15 && g.queue === null)
        g.press("light");
      g.step();
    }
    marks.push(before - e.hp);
    if (cut === 2) assert.equal(e.phase, "down");
    else assert.notEqual(e.phase, "down");
    g.p.stamina = 100;
  }
  assert.deepEqual(combos, [0, 1, 2]);
  assert.equal(marks[2], B.light.power * B.finisher);
  // A pause longer than the window starts the chain over.
  run(g, Math.ceil(B.comboWindow / B.step) + 30);
  g.press("light");
  g.step();
  assert.equal(g.combo, 0);
});
test("Only one spirit strikes at a time; the others circle at a distance and wait", () => {
  const g = new Game(move),
    [a, b] = g.enemies;
  g.enemies = [a, b];
  Object.assign(g.p, pos(1, 4.4));
  Object.assign(a, pos(0.2, 3.4));
  Object.assign(b, pos(1.9, 3.4));
  a.home = pos(0.2, 3.4);
  b.home = pos(1.9, 3.4);
  let both = 0,
    circled = 0,
    second = false;
  for (let i = 0; i < 60 * 4; i++) {
    g.p.hp = 100;
    g.step();
    const winding = g.enemies.filter((e) => e.phase === "wind").length;
    if (winding > 1) both++;
    if (g.enemies.some((e) => e.phase === "circle")) circled++;
    if (b.phase === "wind" && a.phase !== "wind") second = true;
  }
  assert.equal(both, 0);
  assert.ok(circled > 0);
  assert.ok(second || g.enemies.every((e) => e.phase !== "circle"));
});
test("The pond and pavilion are solid ground features, and water hides no one", () => {
  // Nothing that matters sits in the water or under the roof.
  for (const p of [...spawns, ...lamps, start])
    assert.ok(shore(p.x, p.z) > 1.2, "marker in the pond");
  const g = new Game(move);
  Object.assign(g.p, pos(pond.x + pond.rx + 1.2, pond.z));
  run(g, 90, -1, 0);
  assert.ok(shore(g.p.x, g.p.z) > 0.95, "walked into the pond");
  // Sight crosses water but not the pavilion.
  const north = pos(pond.x, pond.z - pond.rz - 0.8),
    south = pos(pond.x, pond.z + pond.rz + 0.8);
  assert.ok(shore(pond.x, pond.z) < 0.1);
  assert.ok(clearPath(north, south));
  assert.equal(
    clearPath(pos(pavilion.x - 4, pavilion.z), pos(pavilion.x + 4, pavilion.z)),
    false,
  );
});
import { pose, stepWeight } from "../src/skeleton";
test("The ronin walks while exploring and runs near a foe or when asked", () => {
  const stroll = new Game(move);
  stroll.enemies = [];
  stroll.walking = true;
  run(stroll, 30, 1, 0);
  assert.ok(Math.abs(stroll.velocity.x - B.walk) < 1e-9);
  // Asked to run, he runs.
  stroll.walking = false;
  run(stroll, 30, 1, 0);
  assert.ok(Math.abs(stroll.velocity.x - B.speed) < 1e-9);
  // A foe close by turns any walk into a run.
  const pressed = new Game(move),
    foe = pressed.enemies[0];
  pressed.enemies = [foe];
  Object.assign(pressed.p, pos(foe.x + 2.2, foe.z));
  pressed.walking = true;
  assert.equal(pressed.inCombat, true);
  pressed.step(0, 1);
  for (let i = 0; i < 20; i++) {
    pressed.p.hp = 100;
    pressed.step(0, 1);
  }
  assert.ok(Math.hypot(pressed.velocity.x, pressed.velocity.z) > B.walk + 1);
});
test("At rest the katana rides low and trailing; near a foe both hands take the guard", () => {
  const calm = pose("hero", { t: 0, walk: 1, gait: 1, relaxed: true }),
    ready = pose("hero", { t: 0, walk: 1, gait: 1 });
  assert.equal(calm.grip, false);
  assert.ok(calm.blade.z < -0.5 && calm.blade.y < 0);
  assert.equal(ready.grip, true);
  assert.ok(ready.blade.z > 0.5);
});
test("Standing at rest the weight drifts between the legs; a cut holds it still", () => {
  const at = (t: number, act?: { kind: "light"; p: number }) =>
    pose("hero", { t, walk: 0, gait: 0, act }).joints[0].x;
  // At the two ends of the drift the pelvis has moved over to the other leg.
  assert.ok(
    Math.abs(at(Math.PI / 2 / 0.6) - at((3 * Math.PI) / 2 / 0.6)) > 0.03,
  );
  assert.ok(
    Math.abs(
      at(Math.PI / 2 / 0.6, { kind: "light", p: 0.5 }) -
        at((3 * Math.PI) / 2 / 0.6, { kind: "light", p: 0.5 }),
    ) < 1e-9,
  );
});
test("The vigil shot follows the footage: two punch-ins, a third as the echoes fall, a settle", () => {
  const g = new Game(move),
    k = B.echo,
    fallen = k.vigil + k.dissolve + 0.2,
    near = (a: number, b: number) => Math.abs(a - b) < 0.02;
  assert.equal(g.shot(0.99), 1);
  assert.ok(near(g.shot(1.3), 1.62));
  assert.ok(near(g.shot(1.8), 1.62 * 1.45));
  assert.ok(near(g.shot(fallen - 0.01), 1.62 * 1.45));
  assert.ok(near(g.shot(fallen + 0.3), 1.62 * 1.45 * 1.62));
  assert.ok(near(g.shot(fallen + 1.1), 1.62 * 1.45 * 1.62 * 0.91));
  // Each move lunges then lands: most of it happens in its first third.
  const begin = g.shot(1),
    third = g.shot(1.1),
    end = g.shot(1.3);
  assert.ok(Math.log(third / begin) / Math.log(end / begin) > 0.65);
});
test("Stepping out of the close-up pulls the camera back in about a fifth of a second", () => {
  const { g } = duel();
  g.press("echo");
  g.step();
  for (let i = 0; i < 60 * 14 && g.age >= 0; i++) g.step();
  run(g, 60);
  assert.ok(g.zoom > 3);
  let frames = 0;
  while (g.zoom > 1 && frames < 60) {
    g.step(1, 0);
    frames++;
  }
  assert.ok(frames * B.step <= B.echo.pullBack + 0.05, `took ${frames} frames`);
  assert.equal(g.zoom, 1);
});
test("The head turns to look without turning the body", () => {
  const ahead = pose("hero", { t: 0, walk: 0, gait: 0 }),
    left = pose("hero", {
      t: 0,
      walk: 0,
      gait: 0,
      look: { yaw: 0.8, pitch: 0 },
    });
  assert.ok(ahead.face.z > 0.95 && Math.abs(ahead.face.x) < 0.1);
  // Turned toward its own left (local -x), the chest unmoved.
  assert.ok(left.face.x < -0.5);
  assert.ok(
    Math.abs(left.joints[1].x - ahead.joints[1].x) < 1e-9 &&
      Math.abs(left.joints[1].z - ahead.joints[1].z) < 1e-9,
  );
  // The neck has a limit.
  const far = pose("hero", {
    t: 0,
    walk: 0,
    gait: 0,
    look: { yaw: 3, pitch: 0 },
  });
  assert.ok(far.face.z > 0.3);
});
test("A bent figure curves through the back instead of tilting as one block", () => {
  const r = pose("hero", { t: 0, walk: 0, gait: 0, roll: 0.5 }).joints,
    tilt = (a: number, b: number) =>
      Math.atan2(Math.hypot(r[b].x - r[a].x, r[b].z - r[a].z), r[b].y - r[a].y);
  // The upper back bends further from upright than the lower back.
  assert.ok(tilt(1, 2) > tilt(0, 1) + 0.1);
});
test("A blow throws the body away from the side it came from", () => {
  const lean = (x: number, z: number) => {
    const j = pose("wraith", {
      t: 0,
      walk: 0,
      gait: 0,
      hit: 1,
      hitFrom: { x, z },
    }).joints;
    return { x: j[1].x - j[0].x, z: j[1].z - j[0].z };
  };
  assert.ok(lean(1, 0).x < -0.05, "struck from the right, leans left");
  assert.ok(lean(-1, 0).x > 0.05, "struck from the left, leans right");
  assert.ok(
    lean(0, -1).z > lean(0, 1).z + 0.1,
    "struck from behind, pitches forward",
  );
});
test("A stalking spirit's head bobs and its shoulders heave with the step", () => {
  const at = (gait: number) =>
    pose("wraith", { t: 0, walk: 1, gait, stride: 0.3 }).joints;
  const head = (j: { x: number; y: number; z: number }[]) => j[3].z - j[2].z,
    shoulder = (j: { x: number; y: number; z: number }[]) => j[4].y - j[1].y;
  const q = Math.PI / 4;
  // Bob and heave run out of step with each other.
  assert.ok(Math.abs(head(at(q - 0.6)) - head(at(3 * q - 0.6))) > 0.03);
  assert.ok(Math.abs(shoulder(at(q)) - shoulder(at(3 * q))) > 0.03);
});
test("Walking, the hips turn against the shoulders and drop over the swinging leg", () => {
  const at = (gait: number) =>
    pose("hero", { t: 0, walk: 1, gait, stride: 0.3 }).joints;
  const angle = (j: { x: number; z: number }[], a: number, b: number) =>
    Math.atan2(j[b].z - j[a].z, j[b].x - j[a].x);
  for (const g of [Math.PI / 2, (3 * Math.PI) / 2]) {
    const j = at(g),
      shoulders = angle(j, 4, 7),
      hips = angle(j, 10, 13);
    assert.ok(shoulders * hips < 0, "turned in opposite directions");
    assert.ok(Math.abs(hips) > 0.08);
  }
  const j = at(0);
  assert.ok(Math.abs(j[10].y - j[13].y) > 0.03);
});
test("After hard work the body breathes deeper and faster", () => {
  const swing = (effort: number) => {
    let lo = Infinity,
      hi = -Infinity;
    for (let t = 0; t < 3; t += 0.02) {
      const y = pose("hero", {
        t,
        walk: 0,
        gait: 0,
        effort,
        act: { kind: "light", p: 0 },
      }).joints[4].y;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    return hi - lo;
  };
  assert.ok(swing(1) > swing(0) * 2);
});
test("Turning on the spot the feet still step; standing still or striking they do not", () => {
  assert.equal(stepWeight(0, 0.5, false), 0);
  assert.ok(stepWeight(0, 4, false) > 0.3);
  assert.equal(stepWeight(0, 4, true), 0);
  assert.equal(stepWeight(1.1, 0, false), 1);
});
import { follow, trail, trailDelay } from "../src/hud";
test("The HP bar keeps a pale trail of a loss, waits, then drains to meet it", () => {
  let t = trail(100);
  t = follow(t, 60, 1 / 60);
  assert.equal(t.at, 100, "the trail stays where the bar was");
  assert.equal(t.flash > 0.8, true, "and the bar flashes");
  for (let s = 0; s < trailDelay - 0.05; s += 1 / 60) t = follow(t, 60, 1 / 60);
  assert.equal(t.at, 100, "still waiting");
  assert.equal(t.flash, 0, "the flash is brief");
  for (let s = 0; s < 0.6; s += 1 / 60) t = follow(t, 60, 1 / 60);
  assert.equal(t.at, 60, "drained to the bar within about half a second");
});
test("A second blow restarts the wait; healing moves the trail at once", () => {
  let t = trail(100);
  for (let s = 0; s < 0.15; s += 1 / 60) t = follow(t, 80, 1 / 60);
  t = follow(t, 70, 1 / 60);
  for (let s = 0; s < 0.15; s += 1 / 60) t = follow(t, 70, 1 / 60);
  assert.equal(t.at, 100, "the chunk from both blows still shows");
  t = follow(t, 100, 1 / 60);
  assert.equal(t.at, 100);
  t = follow(trail(40), 90, 1 / 60);
  assert.equal(t.at, 90);
  assert.equal(t.flash, 0, "no flash on a gain");
});
import { Ragdoll } from "../src/ragdoll";
import { place as placeJoints, scaleOf as sizeOf } from "../src/skeleton";
function standing(dir = pos(0, 1)) {
  const rig = pose("wraith", { t: 0, walk: 0, gait: 0 });
  return placeJoints(
    rig.joints,
    pos(1, 3),
    dir,
    sizeOf("wraith"),
    ground(1, 3),
  );
}
test("A ragdoll's knees bend only forward", () => {
  const j = standing();
  // Kick both knees well behind the line from hip to ankle (the body faces +z).
  for (const k of [11, 14]) j[k] = { ...j[k], z: j[k].z - 0.4 };
  const body = new Ragdoll(j, { x: 0, y: 0, z: 0 }, sizeOf("wraith"));
  body.step();
  const out = body.joints();
  for (const [h, k, a] of [
    [10, 11, 12],
    [13, 14, 15],
  ])
    assert.ok(
      out[k].z - (out[h].z + out[a].z) / 2 > -0.01,
      `knee ${k} still bent backward`,
    );
});
test("A blow on the flank turns the body as it falls", () => {
  const yaw = (spin: number) => {
    const body = new Ragdoll(
      standing(),
      { x: -1.5, y: 1, z: -2.5 },
      sizeOf("wraith"),
      spin,
    );
    for (let i = 0; i < 12; i++) body.step();
    const j = body.joints();
    return Math.atan2(j[7].z - j[4].z, j[7].x - j[4].x);
  };
  // Struck from the front right, the right shoulder is thrown back first.
  assert.ok(yaw(4) - yaw(0) < -0.15);
  // The game turns a flank blow into that spin.
  const g = new Game(move),
    e = g.enemies[0];
  g.enemies = [e];
  Object.assign(e, pos(1, 3));
  e.home = pos(1, 3);
  e.dir = pos(0, 1);
  g.damage(e, 100, pos(2.2, 4.2), "heavy");
  const flat = new Game(move),
    f = flat.enemies[0];
  flat.enemies = [f];
  Object.assign(f, pos(1, 3));
  f.home = pos(1, 3);
  f.dir = unit(1.2, 1.2);
  flat.damage(f, 100, pos(2.2, 4.2), "heavy");
  const turn = (b: Ragdoll) => {
    const line = (j: { x: number; z: number }[]) =>
        Math.atan2(j[7].z - j[4].z, j[7].x - j[4].x),
      from = line(b.joints());
    for (let i = 0; i < 12; i++) b.step();
    const d = line(b.joints()) - from;
    return Math.atan2(Math.sin(d), Math.cos(d));
  };
  assert.ok(turn(e.body!) < -0.15, "struck on the flank, it turns");
  assert.ok(Math.abs(turn(f.body!)) < 0.15, "struck square on, it does not");
});
test("The ronin falls as a ragdoll, away from the blow that kills him", () => {
  const g = new Game(move);
  g.enemies = [];
  Object.assign(g.p, pos(1, 3));
  g.visualDir = pos(0, 1);
  const standingHead = 1.6 + ground(1, 3);
  // The killing blow comes from his right.
  g.hurt(500, pos(2.5, 3));
  assert.equal(g.mode, "dead");
  assert.ok(g.body, "a body to fall");
  for (let i = 0; i < 60 * 3; i++) g.step();
  const j = g.body!.joints();
  assert.ok(j[HEAD].y < standingHead - 0.8, "lying down");
  assert.ok(j[HEAD].x < 1 - 0.4, "thrown away from the spirit at his right");
  for (const k of j) assert.ok(k.y >= ground(k.x, k.z) - 0.01);
  // Starved, he folds where he stands rather than flying.
  const s = new Game(move);
  s.enemies = [];
  Object.assign(s.p, pos(1, 3));
  s.collapse();
  for (let i = 0; i < 60 * 3; i++) s.step();
  const q = s.body!.joints();
  assert.ok(Math.hypot(q[PELVIS].x - 1, q[PELVIS].z - 3) < 0.9);
});
import { Sweep, sweepLife } from "../src/sweep";
test("A fast blade leaves a fading streak; a slow one leaves none", () => {
  const swing = (rate: number) => {
    const s = new Sweep();
    for (let i = 0; i < 8; i++) {
      const a = i * rate * (1 / 60),
        tip = { x: Math.cos(a), y: 1, z: Math.sin(a) };
      s.push({ x: tip.x * 0.3, y: 1, z: tip.z * 0.3 }, tip, 1 / 60);
    }
    return s;
  };
  assert.equal(swing(2).points().length, 0, "a carried blade draws nothing");
  const fast = swing(14),
    pts = fast.points();
  assert.ok(pts.length > 20);
  // Brighter towards the tip than at the guard.
  const near = pts.filter((q) => Math.hypot(q.p.x, q.p.z) < 0.5),
    far = pts.filter((q) => Math.hypot(q.p.x, q.p.z) > 0.9);
  const mean = (l: typeof pts) => l.reduce((a, q) => a + q.k, 0) / l.length;
  assert.ok(mean(far) > mean(near));
  // Held still, it is gone within its life.
  const tip = fast.last!;
  for (let t = 0; t < sweepLife + 0.02; t += 1 / 60)
    fast.push(tip, tip, 1 / 60);
  assert.equal(fast.points().length, 0);
  assert.equal(fast.samples.length, 0, "and forgotten");
});
test("The last foe of a fight falls in slow motion; one of many does not", () => {
  const { g } = slain();
  assert.equal(g.slowmo, B.slowmo.length);
  assert.ok(Math.abs(g.pace() - B.slowmo.rate) < 1e-9, "slowed at once");
  // Eases back rather than snapping to full speed.
  g.slowmo = B.slowmo.ease / 2;
  assert.ok(g.pace() > B.slowmo.rate && g.pace() < 1);
  g.slowmo = 0;
  assert.equal(g.pace(), 1);
  // With another spirit still close, the fight is not over.
  const many = new Game(move),
    [a, b] = many.enemies;
  many.enemies = [a, b];
  Object.assign(a, pos(1, 3));
  Object.assign(b, pos(2.5, 3));
  a.home = pos(1, 3);
  b.home = pos(2.5, 3);
  many.damage(a, 100, pos(1, 5), "heavy");
  assert.equal(many.slowmo, 0);
});
import {
  brook,
  brookLine,
  grove,
  thicket,
  graves,
  yard,
  dais,
  altar,
  gates,
  grass,
  path,
  places,
  local,
} from "../src/world";
const solid = (type: string) => objects.filter((o) => o.type === type);
test("The new places stand clear of every lantern, spawn, gate and the start", () => {
  const markers = [...spawns, ...lamps, ...gates, altar, start];
  for (const m of markers) {
    assert.ok(brook(m.x, m.z) > 1.3, "marker in the brook");
    assert.ok(!yard(m.x, m.z, 1), "marker among the graves");
    for (const o of [
      ...solid("bamboo"),
      ...solid("grave"),
      ...solid("toro"),
      ...solid("stele"),
    ])
      assert.ok(dist(o, m) > o.r + 2.5, `${o.type} crowds a marker`);
  }
  // Old saves sit within 2.5 of a lantern; none of them may now be inside a prop.
  for (const lamp of lamps)
    for (let a = 0; a < 6.28; a += 0.2)
      for (const d of [1, 1.8, 2.5]) {
        const p = pos(lamp.x + Math.cos(a) * d, lamp.z + Math.sin(a) * d);
        const before = objects.filter((o) =>
          ["bamboo", "grave", "toro", "stele"].includes(o.type),
        );
        assert.ok(before.every((o) => dist(o, p) > o.r + 0.32));
      }
  assert.ok(solid("bamboo").length >= 12, "a grove, not a few stalks");
  assert.ok(solid("grave").length >= 8);
  assert.equal(solid("toro").length, 2);
  assert.deepEqual(
    places.map((p) => p.name),
    [
      "Kolam",
      "Paviliun",
      "Sungai",
      "Hutan Bambu",
      "Makam",
      "Altar",
      "Jembatan",
      "Gerbang Luar",
      "Gerbang Dalam",
      "Halaman Daimyo",
    ],
  );
  for (const p of places) assert.ok(walkable(p.x, p.z), p.name);
});
test("The brook can be waded and seen across; nothing solid stands in it", () => {
  for (const o of objects)
    if (o.type !== "pond")
      assert.ok(brook(o.x, o.z) > 1, `${o.type} in the brook`);
  const g = new Game(move);
  g.enemies = [];
  Object.assign(g.p, pos(-12.6, 3.9));
  assert.ok(brook(-12.6, 5.7) < 0.5, "the brook runs here");
  run(g, 120, 0, 1);
  assert.ok(g.p.z > 7, "waded across");
  assert.ok(clearPath(pos(-12.6, 4), pos(-12.6, 7.5)));
  // It runs from the valley's west edge into the pond.
  assert.ok(brookLine[0].x < -18);
  assert.ok(shore(brookLine.at(-1)!.x, brookLine.at(-1)!.z) < 1.05);
});
test("The eastern path runs through the bamboo grove, and the bamboo is solid", () => {
  const g = new Game(move);
  g.enemies = [];
  const road = (x: number) => 2 - 2 * Math.sin(x * 0.34);
  Object.assign(g.p, pos(10.8, road(10.8)));
  for (let i = 0; i < 400 && g.p.x < 17; i++) {
    const ahead = g.p.x + 0.8;
    const u = unit(ahead - g.p.x, road(ahead) - g.p.z);
    g.step(u.x, u.z);
  }
  assert.ok(g.p.x > 17, "walked through the grove on its path");
  assert.ok(
    solid("bamboo").every((o) => thicket(o.x, o.z) < 1 && path(o.x, o.z) > 1.6),
  );
  // A clump stops the ronin at its edge and hides what lies behind it.
  const clump = solid("bamboo")[0];
  const w = new Game(move);
  w.enemies = [];
  Object.assign(w.p, pos(clump.x - 2.5, clump.z));
  run(w, 120, 1, 0);
  assert.ok(dist(w.p, clump) >= clump.r + 0.32 - 1e-6, "walked into bamboo");
  assert.equal(
    clearPath(pos(clump.x - 2, clump.z), pos(clump.x + 2, clump.z)),
    false,
  );
  assert.ok(thicket(grove.x, grove.z) < 0.01);
});
test("Graves are solid, in rows a ronin can walk between", () => {
  const stones = [...solid("grave"), ...solid("toro")];
  for (const s of stones)
    assert.ok(yard(s.x, s.z, 0.8), "stone outside the yard");
  for (let i = 0; i < stones.length; i++)
    for (let j = i + 1; j < stones.length; j++)
      assert.ok(
        dist(stones[i], stones[j]) > stones[i].r + stones[j].r + 0.72,
        "two stones too close to pass between",
      );
  // Down the aisle between the first two rows, from the gate to the back.
  const along = (X: number, Z: number) =>
    pos(
      graves.x + X * Math.cos(graves.turn) - Z * Math.sin(graves.turn),
      graves.z + X * Math.sin(graves.turn) + Z * Math.cos(graves.turn),
    );
  const g = new Game(move);
  g.enemies = [];
  Object.assign(g.p, along(-1.5, 4));
  const goal = along(-1.5, -3.6);
  for (let i = 0; i < 300 && dist(g.p, goal) > 0.3; i++) {
    const u = unit(goal.x - g.p.x, goal.z - g.p.z);
    g.step(u.x, u.z);
  }
  assert.ok(dist(g.p, goal) <= 0.3, "walked the aisle");
  assert.ok(Math.abs(local(graves, g.p.x, g.p.z).x + 1.5) < 0.4);
});
test("The Guardian's dais is open ground, and meadows leave the paths and places bare", () => {
  for (const o of objects)
    assert.ok(dist(o, dais) > dais.r + o.r, `${o.type} on the dais`);
  assert.deepEqual(pos(dais.x, dais.z), altar);
  let tall = 0,
    all = 0;
  for (let x = -17.5; x < 18; x += 0.5)
    for (let z = -17.5; z < 18; z += 0.5) {
      if (path(x, z) < 1.6 || shore(x, z) < 1.1) continue;
      all++;
      if (grass(x, z) > 0.5) tall++;
      if (brook(x, z) < 1.2 || yard(x, z, 0.4) || thicket(x, z) < 0.9)
        assert.equal(grass(x, z), 0, "grass where it should not grow");
    }
  // Patches, like the footage: neither a bare floor nor wall-to-wall grass.
  assert.ok(tall / all > 0.3 && tall / all < 0.6, `meadow share ${tall / all}`);
});
import { asleep, veiled } from "../src/game";
import { haunts, inscriptions, inYard } from "../src/world";
const haunt = (g: Game, id: number) => g.enemies.find((e) => e.id === id)!;
test("The grave spirit sleeps unseen and untouchable, rises when the ronin comes near, and sleeps again when it loses him", () => {
  const events: string[] = [];
  const g = new Game(move, (m) => events.push(m));
  const e = haunt(g, 3);
  assert.equal(e.phase, "dormant");
  assert.ok(yard(e.x, e.z), "it sleeps among the graves");
  // Within sight but beyond waking distance: nothing stirs, and it is no fight.
  Object.assign(g.p, inYard(0, 5.2));
  run(g, 60);
  assert.equal(e.phase, "dormant");
  assert.equal(g.inCombat, false);
  g.damage(e, 50);
  assert.equal(e.hp, e.max, "a sleeping haunt cannot be cut");
  // Closer, it wakes and rises from its back, still out of reach.
  Object.assign(g.p, inYard(0, 3.9));
  assert.ok(dist(g.p, e) < B.lair.wake);
  g.step();
  assert.equal(e.phase, "rise");
  assert.equal(events.filter((m) => m === "rise").length, 1);
  assert.ok(fallen(e) > 0.95, "it starts lying down");
  g.damage(e, 50);
  assert.equal(e.hp, e.max, "rising, it cannot be cut");
  run(g, Math.ceil(B.lair.rise * 60) + 2);
  assert.notEqual(e.phase, "rise");
  assert.equal(fallen(e), 0, "it stands");
  assert.equal(g.inCombat, true);
  g.damage(e, 10);
  assert.equal(e.hp, e.max - 10, "risen, it can be cut");
  // Left behind, it goes home, heals and lies down again.
  Object.assign(g.p, pos(12, 14));
  run(g, 60 * 20);
  assert.equal(e.phase, "dormant");
  assert.equal(e.hp, e.max);
  assert.ok(dist(e, e.home) <= 0.15);
});
test("The bamboo spirit waits unseen, shows itself as a warning, then rushes the ronin on the path", () => {
  const events: string[] = [];
  const g = new Game(move, (m) => events.push(m));
  const e = haunt(g, 2);
  const road = (x: number) => 2 - 2 * Math.sin(x * 0.34);
  assert.equal(e.phase, "hidden");
  assert.ok(thicket(e.x, e.z) < 1, "it hides in the grove");
  g.enemies = [e];
  Object.assign(g.p, pos(9.4, road(9.4)));
  run(g, 40);
  assert.equal(e.phase, "hidden");
  assert.equal(g.inCombat, false);
  // A step further along the path and it stirs.
  Object.assign(g.p, pos(10.8, road(10.8)));
  g.step();
  assert.equal(e.phase, "stir");
  assert.equal(events.filter((m) => m === "ambush").length, 1);
  g.damage(e, 50);
  assert.equal(e.hp, e.max, "stirring, it cannot be cut yet");
  // The warning comes in time: no blow lands before stir plus a full claw windup.
  const fair = Math.floor((B.ambush.stir + B.claw.wind) * 60);
  let rushed = Infinity;
  for (let i = 0; i < fair; i++) {
    g.step();
    rushed = Math.min(rushed, dist(e, g.p));
    assert.equal(g.p.hp, 100, `struck too soon, at frame ${i}`);
  }
  assert.ok(rushed <= B.ambush.close + 0.3, "it rushed the ronin");
  run(g, 120);
  assert.ok(g.p.hp < 100, "and then it strikes");
  assert.ok(!veiled(e));
});
test("Haunts stay out of every fight until they show themselves", () => {
  const g = new Game(move);
  const e = haunt(g, 2);
  g.enemies = [e];
  // The rift's shock passes over a hidden spirit.
  g.origin = pos(e.x + 0.5, e.z);
  g.surge();
  assert.equal(e.phase, "hidden");
  // Echoes and auto-aim do not look for it.
  Object.assign(g.p, pos(e.x - 1.4, e.z + 0.2));
  assert.equal(g.foes(g.p).length, 0);
  assert.ok(asleep(e) && veiled(e));
  assert.deepEqual(
    haunts.map((h) => h.id),
    [2, 3],
  );
  // Only the chapter's own spirits keep places; practice targets never hide.
  const practice = new Game(move);
  practice.practice();
  assert.ok(practice.enemies.every((t) => !veiled(t)));
});
test("Each place has an inscription that can be read up close, never where F would save", () => {
  assert.equal(inscriptions.length, 5);
  for (const [i, s] of inscriptions.entries()) {
    assert.ok(
      solid("stele").some((o) => dist(o, s) < 1e-9),
      `stone ${i} stands`,
    );
    for (const lamp of lamps)
      assert.ok(dist(lamp, s) > 2.48 + B.readReach, "too near a lantern");
    assert.ok(s.pages.length >= 1 && s.title.length > 0);
    for (const page of s.pages)
      assert.ok(page.length > 20 && page.length <= 180);
    // Read from beside the stone, not from across the clearing.
    const g = new Game(move);
    g.enemies = [];
    const beside = [0, 1.57, 3.14, 4.71]
      .map((a) => pos(s.x + Math.cos(a) * 1.2, s.z + Math.sin(a) * 1.2))
      .find((p) => objects.every((o) => dist(o, p) > o.r + 0.32))!;
    assert.ok(beside, `room to stand by stone ${i}`);
    Object.assign(g.p, beside);
    assert.equal(g.readable, i);
    Object.assign(g.p, pos(s.x + 3, s.z));
    assert.equal(g.readable, -1);
  }
  const practice = new Game(move);
  practice.practice();
  Object.assign(practice.p, pos(inscriptions[0].x + 1.2, inscriptions[0].z));
  assert.equal(practice.readable, -1);
});
test("The first spirit falls to one heavy blow; the four after it need a second cut", () => {
  const g = new Game(move);
  const [first, ...rest] = g.enemies.filter((e) => e.type === "spirit");
  assert.equal(first.max, B.spirit.hp);
  assert.ok(B.heavy.power >= first.max, "one heavy fells the first");
  for (const e of rest) {
    assert.equal(e.max, B.spirit.veteran);
    assert.ok(B.heavy.power < e.max, "a heavy alone does not fell a veteran");
    assert.ok(B.heavy.power + B.light.power >= e.max, "a heavy and a light do");
  }
});
test("A spirit cut but not felled answers sooner, still in time to dodge", () => {
  const g = new Game(move);
  const e = g.enemies.find((o) => o.id === 1)!;
  g.enemies = [e];
  Object.assign(g.p, pos(e.x + 1.2, e.z));
  g.damage(e, 10);
  assert.equal(e.phase, "stagger");
  // The hit freezes the fight for a few frames before the stagger runs out.
  run(g, Math.ceil(B.spiritStagger * 60) + B.hitstop.light + 2);
  assert.equal(e.phase, "wind");
  assert.ok(
    Math.abs(e.timer - B.claw.riposte) < 0.05,
    `riposte windup ${e.timer}`,
  );
  // A human sees and answers a telegraph in about a quarter second; the
  // riposte leaves twice that, and the windup after it is the usual one.
  assert.ok(B.claw.riposte >= 0.45 && B.claw.riposte < B.claw.wind);
  run(g, Math.ceil(B.claw.riposte * 60) + Math.ceil(B.claw.rest * 60) + 2);
  assert.equal(e.riposte, false);
});
test("In its rage the Guardian follows a sweep with a claw and rests less", () => {
  const g = boss();
  const e = g.enemies[0];
  g.damage(e, B.boss.hp / 2);
  assert.equal(e.enraged, true);
  Object.assign(g.p, pos(e.x + 1, e.z));
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    e.phase = "idle";
    e.timer = 0;
    g.ai(e);
    seen.push(e.pattern);
    e.timer = 0;
    g.ai(e);
    assert.equal(e.phase, "recover");
    assert.ok(Math.abs(e.timer - B[e.pattern].rest * B.boss.rageRest) < 1e-9);
    g.p.hp = 100;
    g.hurtGrace = 0;
  }
  assert.deepEqual(seen, ["sweep", "claw", "pulse"]);
});
/** A Chapter I player that decides every `delay` frames; the skilled one dodges telegraphs. */
function chapter(skilled: boolean, delay: number) {
  const g = new Game(move);
  let minHp = 100,
    x = 0,
    z = 0;
  for (
    let i = 0;
    i < 60 * 300 && g.mode === "playing" && !g.defeated.includes(5);
    i++
  ) {
    if (i % delay === 0) {
      const live = g.enemies
        .filter((e) => e.hp > 0)
        .sort((a, b) => dist(g.p, a) - dist(g.p, b));
      const e = live[0],
        d = dist(e, g.p),
        u = unit(e.x - g.p.x, e.z - g.p.z);
      const threat = live.find(
        (o) =>
          o.phase === "wind" &&
          dist(o, g.p) <= B[o.pattern].radius + 0.6 &&
          o.timer <= 0.5,
      );
      const wary = skilled && e.phase === "wind" && d < 3.2;
      if (skilled && threat && g.p.stamina >= B.dodge.cost) {
        const away = unit(g.p.x - threat.x, g.p.z - threat.z);
        [x, z] = [away.x, away.z];
        g.step(x, z);
        g.press("dodge");
        continue;
      }
      if (g.p.hp < 55 && g.p.rations) g.press("eat");
      else if (!wary && d < 2.75 && g.p.stamina >= 32) g.press("heavy");
      else if (!wary && d < 2.35 && g.p.stamina >= 15) g.press("light");
      [x, z] = d > 2.4 ? [u.x, u.z] : wary ? [-u.x, -u.z] : [0, 0];
    }
    g.step(x, z);
    minHp = Math.min(minHp, g.p.hp);
  }
  // Chapter I ends when the Guardian falls and the way north opens.
  const mode = g.defeated.includes(5) ? "won" : g.mode;
  return { mode, minHp, rations: g.p.rations };
}
test("Fights press a player who never dodges; reading the telegraphs is what wins", () => {
  // Both decide every 300 ms. One trades blows and eats; one dodges windups.
  const naive = chapter(false, 18),
    skilled = chapter(true, 18);
  assert.equal(skilled.mode, "won");
  assert.ok(
    naive.mode === "dead" || naive.rations === 0,
    "trading blows should cost every ration or the run",
  );
  assert.ok(naive.minHp < 40, `naive lowest HP ${naive.minHp}`);
  assert.ok(
    skilled.minHp >= naive.minHp + 15 && skilled.rations > naive.rations,
    `skilled ${JSON.stringify(skilled)} vs naive ${JSON.stringify(naive)}`,
  );
});
import { Marks } from "../src/marks";
test("Blow marks flash, cool and vanish on time, from a fixed pool, the same every run", () => {
  const glyphs = (m: Marks, now: number) => {
    const out: number[] = [];
    m.draw(
      { add: (x, y, z, s, _c, color, k = 1) => out.push(x, y, z, s, color, k) },
      now,
    );
    return out;
  };
  const a = new Marks(),
    b = new Marks();
  for (const m of [a, b]) {
    m.add("claw", pos(1, 2), 0, -1, 10);
    m.add("pulse", pos(0, -6), 1, 0, 10);
    m.add("cleave", pos(3, 1), 1, 1, 10.2);
  }
  assert.equal(a.live(10.3), 3);
  assert.deepEqual(glyphs(a, 10.4), glyphs(b, 10.4), "no randomness");
  // White-hot in the first frames, then cooler and dimmer.
  const early = glyphs(a, 10.02),
    late = glyphs(a, 10.9);
  assert.ok(early.length > 0 && late.length > 0);
  assert.ok(
    Math.max(...early.filter((_, i) => i % 6 === 5)) >
      Math.max(...late.filter((_, i) => i % 6 === 5)),
  );
  assert.equal(a.live(12), 0);
  assert.equal(glyphs(a, 12).length, 0);
  // The pool never grows: the oldest mark gives way.
  for (let i = 0; i < 40; i++) a.add("cut", pos(i, 0), 1, 0, 20);
  assert.equal(a.live(20.1), 24);
  // Reduced motion keeps the strokes but throws no sparks.
  const calm = new Marks(),
    moving = new Marks();
  calm.still = true;
  for (const m of [calm, moving]) m.add("cleave", pos(0, 0), 1, 0, 0);
  assert.ok(glyphs(calm, 0.1).length > 0);
  assert.ok(glyphs(calm, 0.1).length < glyphs(moving, 0.1).length);
});
test("A spirit's quick answer is announced once, so it can be shown", () => {
  const events: string[] = [];
  const g = new Game(move, (m) => events.push(m));
  const e = g.enemies.find((o) => o.id === 1)!;
  g.enemies = [e];
  Object.assign(g.p, pos(e.x + 1.2, e.z));
  g.damage(e, 10);
  run(g, 30);
  assert.equal(events.filter((m) => m === "riposte").length, 1);
  assert.ok(events.indexOf("riposte") < events.lastIndexOf("wind"));
});
import { bridge, fortSpawns, daimyoHome, court } from "../src/world";
import { heroes } from "../src/balance";
import { kindOf, quest } from "../src/game";
test("The bridge north stays sealed until the Ash Guardian falls", () => {
  const g = new Game(move);
  g.enemies = [];
  Object.assign(g.p, { x: 0, z: -16 });
  run(g, 120, 0, -1);
  assert.equal(g.p.z, bridge.z1, "held at the seal");
  assert.equal(g.near, -1);
  const open = fortress();
  open.enemies = [];
  Object.assign(open.p, { x: 0, z: -16 });
  run(open, 120, 0, -1);
  assert.ok(open.p.z < bridge.z0 - 1, `walked onto the far shore: ${open.p.z}`);
  // Off the bridge's planks the water holds anyone back.
  Object.assign(open.p, { x: 0, z: -21 });
  run(open, 60, 1, 0);
  assert.ok(open.p.x <= bridge.half);
});
test("The fortress holds three archers, two spirits and the daimyo, by id", () => {
  assert.deepEqual([6, 7, 8, 9, 10, 11].map(kindOf), [
    "archer",
    "archer",
    "archer",
    "spirit",
    "spirit",
    "daimyo",
  ]);
  const g = fortress();
  for (const s of fortSpawns) {
    const e = g.enemies.find((e) => e.id === s.id)!;
    assert.equal(e.type, s.kind);
    assert.ok(walkable(e.x, e.z));
    assert.ok(objects.every((o) => dist(o, e) > o.r + 0.32));
  }
  const lord = g.enemies.find((e) => e.id === 11)!;
  assert.deepEqual(pos(lord.x, lord.z), daimyoHome);
  assert.ok(lord.x > court.x0 && lord.x < court.x1 && lord.z < court.z1);
});
/** One foe alone with the player, `d` away along -z, everything else gone. */
function standoff(id: number, d: number, hero: HeroId = "ronin") {
  const g = fortress(hero),
    e = g.enemies.find((e) => e.id === id)!;
  g.enemies = [e];
  // The daimyo is met in his courtyard; the others in the outer yard.
  const at = id === 11 ? -44.5 : -28;
  Object.assign(g.p, { x: 0, z: at });
  Object.assign(e, { x: 0, z: at - d });
  e.home = pos(e.x, e.z);
  return { g, e };
}
test("An archer aims (shown), holds its aim, then looses an arrow that wounds", () => {
  const events: string[] = [],
    { g, e } = standoff(6, 6);
  g.event = (m) => events.push(m);
  g.step();
  assert.equal(e.phase, "aim");
  assert.deepEqual(events, ["aim"]);
  run(g, Math.round(B.arrow.aim * 60) + 1);
  assert.ok(events.includes("loose"));
  assert.equal(g.arrows.length, 1);
  assert.equal(e.phase, "recover");
  run(g, 40);
  assert.equal(g.p.hp, 100 - B.arrow.power);
  assert.ok(events.includes("pierce"));
  assert.equal(g.arrows.length, 0);
});
test("A step aside after the aim locks lets the arrow fly past", () => {
  const { g, e } = standoff(6, 6);
  g.step();
  run(g, Math.round((B.arrow.aim - B.arrow.lock) * 60) + 2);
  assert.equal(e.phase, "aim");
  run(g, 50, 1, 0);
  assert.equal(g.p.hp, 100);
});
test("A roll through an arrow is spent on it; a wall stops one", () => {
  const { g } = standoff(6, 6);
  g.enemies = [];
  g.loose(pos(0, -36), pos(0, 1), B.arrow.power, false);
  let rolled = false;
  for (let i = 0; i < 60; i++) {
    const a = g.arrows[0];
    // Rolling into it: the roll's untouchable moment meets the arrow.
    if (!rolled && a && dist(a, g.p) < 3) {
      g.press("dodge");
      rolled = true;
    }
    g.step();
  }
  assert.ok(rolled);
  assert.equal(g.p.hp, 100);
  // Behind the outer wall the same shot never arrives.
  const wall = objects.find((o) => o.type === "wall" && o.z === -32)!;
  Object.assign(g.p, { x: wall.x, z: wall.z + 1.2 });
  g.loose(pos(wall.x, wall.z - 3), pos(0, 1), B.arrow.power, false);
  run(g, 40);
  assert.equal(g.p.hp, 100);
  assert.equal(g.arrows.length, 0);
});
test("An archer backs away from a ronin who closes in", () => {
  const { g, e } = standoff(6, 2);
  const start = dist(g.p, e);
  run(g, 30);
  assert.ok(dist(g.p, e) > start + 0.8, `kept its distance: ${dist(g.p, e)}`);
  assert.ok(e.phase === "kite" || e.phase === "aim");
});
test("The daimyo cuts close, lunges from the middle distance, and only later looses arrows", () => {
  const events: string[] = [],
    { g, e } = standoff(11, 2);
  g.event = (m) => events.push(m);
  g.step();
  assert.equal(e.pattern, "nodachi");
  assert.equal(e.phase, "wind");
  // A lunge from five paces, announced, then a dash that cuts once.
  const far = standoff(11, 5);
  far.g.event = (m) => events.push(m);
  far.g.step();
  assert.equal(far.e.pattern, "lunge");
  run(far.g, Math.round(B.lunge.wind * 60) + 1);
  assert.equal(far.e.phase, "dash");
  run(far.g, 30);
  assert.equal(far.g.p.hp, 100 - B.lunge.power);
  // Whole, he never shoots; from two thirds he answers distance with a fan.
  const wide = standoff(11, 9);
  run(wide.g, 30);
  assert.notEqual(wide.e.pattern, "volley");
  wide.g.damage(wide.e, wide.e.max / 3 + 1);
  assert.equal(wide.e.stage, 1);
  run(wide.g, B.hitstop.light);
  Object.assign(wide.e, {
    x: 0,
    z: wide.g.p.z - 9,
    phase: "idle",
    timer: 0,
    cool: 0,
  });
  wide.g.step();
  assert.equal(wide.e.pattern, "volley");
  run(wide.g, Math.round(B.volley.wind * 60) + 1);
  assert.equal(wide.g.arrows.length, B.volley.arrows);
  assert.ok(wide.g.arrows.every((a) => a.ash));
});
test("The daimyo rages at a third, rests less, and his fall ends the game", () => {
  const events: { m: string; n?: number }[] = [],
    { g, e } = standoff(11, 2);
  g.event = (m, _v, n) => events.push({ m, n });
  g.damage(e, e.max * 0.7);
  assert.equal(e.stage, 2);
  assert.ok(e.enraged);
  assert.deepEqual(
    events.filter((x) => x.m === "stage").map((x) => x.n),
    [1, 2],
  );
  run(g, B.hitstop.light + 1);
  assert.equal(e.pattern, "nodachi");
  run(g, Math.round(B.nodachi.wind * 60) + 1);
  assert.equal(e.phase, "recover");
  assert.ok(e.timer <= B.nodachi.rest * B.daimyo.rageRest + 1e-9);
  g.damage(e, e.hp);
  assert.equal(g.mode, "won");
  assert.equal(quest(g.defeated).status, "complete");
});
test("Each fighter has the kit it is shown with", () => {
  // The monk's heavy blow spins the staff round: it hits a foe behind him.
  const m = standoff(9, 1.6, "biksu");
  m.g.dir = pos(0, 1);
  m.e.x = 0;
  m.e.z = m.g.p.z - 1.6;
  m.g.visualDir = pos(0, 1);
  m.g.press("heavy");
  m.g.step(0, 0);
  m.g.dir = pos(0, 1);
  const before = m.e.hp;
  run(m.g, Math.round(heroes.biksu.heavy.end * 60));
  assert.ok(m.e.hp < before, "the spin reaches behind");
  const r = standoff(9, 1.6, "ronin");
  r.g.press("heavy");
  r.g.step();
  r.g.dir = pos(0, 1);
  const whole = r.e.hp;
  run(r.g, Math.round(heroes.ronin.heavy.start * 60) + 3);
  assert.equal(r.e.hp, whole, "a katana cut does not reach behind");
  // The kunoichi's roll keeps her untouchable longest; she runs fastest.
  const roll = (h: HeroId) => heroes[h].dodge.active;
  assert.ok(roll("kunoichi") > roll("ronin") && roll("ronin") >= roll("biksu"));
  assert.ok(heroes.kunoichi.speed > heroes.ronin.speed);
  assert.ok(heroes.biksu.light.reach > heroes.ronin.light.reach);
  // The choice is kept in the save, and an unknown fighter is refused.
  const s = fortress("kunoichi").snapshot();
  assert.equal(s.player.id, "kunoichi");
  assert.equal(new Game(move, undefined, s).kit.name, "Kunoichi");
  assert.equal(valid({ ...s, player: { ...s.player, id: "samurai" } }), false);
  assert.equal(
    valid({ ...s, player: { ...s.player, id: "constructor" } }),
    false,
  );
});
test("A finished Chapter I save from before the fortress opens the way north", () => {
  const done = fortress().snapshot(),
    old: any = {
      ...done,
      schemaVersion: 2,
      quest: { id: "valley", progress: 5, status: "complete" },
    };
  assert.equal(valid(old), false);
  const lifted = upgrade(old);
  assert.ok(valid(lifted));
  assert.equal(lifted.quest.status, "fortress");
  const g = new Game(move, undefined, lifted);
  assert.equal(g.mode, "playing");
  assert.equal(g.enemies.length, 6);
  // A fortress lantern is no checkpoint while the Guardian stands.
  const early = new Game(move).snapshot();
  assert.equal(
    valid({
      ...early,
      checkpointId: 4,
      player: { ...early.player, x: lamps[4].x + 1.2, z: lamps[4].z },
    }),
    false,
  );
  // Nor can the fortress's foes have fallen before the Guardian did.
  assert.equal(
    valid({
      ...early,
      defeatedIds: [6],
      quest: quest([6]),
      player: { ...early.player, xp: B.archer.xp, souls: B.archer.souls },
    }),
    false,
  );
});
/**
 * A player in the fortress who looks every `delay` steps. The skilled one
 * rolls from windups, aims and arrows and keeps breath for a roll; the naive
 * one trades blows and eats. Both rest once at the inner lantern.
 */
function siege(hero: HeroId, skilled: boolean, delay: number) {
  const g = fortress(hero),
    kit = heroes[hero],
    yard = (q: { z: number }) =>
      q.z > -18.3 ? 0 : q.z > -32 ? 1 : q.z > -42.5 ? 2 : 3,
    gates = [-18, -32, -42.5];
  let minHp = 100,
    x = 0,
    z = 0,
    i = 0,
    stuck = 0,
    last = pos(0, 0),
    rested = false,
    pending = 0;
  for (; i < 60 * 400 && g.mode === "playing"; i++) {
    const live = g.enemies
      .filter((e) => e.hp > 0)
      .sort((a, b) => dist(g.p, a) - dist(g.p, b));
    if (pending > 0) {
      pending--;
      if (g.state !== "dodge") g.press("dodge");
    }
    if (i % delay === 0) {
      const e = live[0];
      let goal = e ? pos(e.x, e.z) : pos(0, -50);
      if (e?.id === 11 && !rested && yard(g.p) === 2) {
        if (g.near === 5) {
          g.press("save");
          rested = true;
        }
        goal = pos(lamps[5].x + 1.2, lamps[5].z);
      }
      const py = yard(g.p),
        ty = yard(goal);
      if (py !== ty) {
        const gz = gates[Math.min(py, ty)],
          sign = ty > py ? -1 : 1;
        goal =
          Math.abs(g.p.x) > 0.8
            ? pos(0, gz - sign * 1.5)
            : pos(0, gz + sign * 2.5);
      }
      const d = e ? dist(e, g.p) : 99,
        u = unit(goal.x - g.p.x, goal.z - g.p.z),
        melee = live.find(
          (o) =>
            o.phase === "wind" &&
            o.pattern !== "lunge" &&
            o.pattern !== "volley" &&
            dist(o, g.p) <= B[o.pattern].radius + 0.6 &&
            o.timer <= 0.55,
        ),
        other =
          live.find(
            (o) =>
              (o.phase === "wind" &&
                o.pattern === "lunge" &&
                dist(o, g.p) <= B.lunge.reach + 1.5 &&
                o.timer <= 0.55) ||
              (o.phase === "wind" &&
                o.pattern === "volley" &&
                o.timer <= 0.5) ||
              (o.phase === "aim" && o.timer <= 0.45),
          ) ??
          g.arrows.find(
            (a) =>
              !a.grazed &&
              dist(a, g.p) < 3.5 &&
              (g.p.x - a.x) * a.dir.x + (g.p.z - a.z) * a.dir.z > 0,
          ),
        threat = melee ?? other;
      if (skilled && threat) {
        const dir =
            threat && "life" in threat
              ? threat.dir
              : unit(g.p.x - threat.x, g.p.z - threat.z),
          away = melee ? dir : i % 2 ? pos(-dir.z, dir.x) : pos(dir.z, -dir.x);
        [x, z] = [away.x, away.z];
        if (g.p.stamina >= kit.dodge.cost) {
          g.press("dodge");
          pending = 15;
        }
      } else {
        pending = 0;
        const wary =
            skilled &&
            e &&
            (e.phase === "wind" || e.phase === "aim") &&
            d < 3.6,
          open =
            !skilled ||
            !e ||
            e.type !== "daimyo" ||
            ["recover", "chase", "idle"].includes(e.phase),
          reserve = skilled ? kit.dodge.cost : 0;
        if (g.p.hp < 60 && g.p.rations && !wary) g.press("eat");
        else if (
          e &&
          open &&
          !wary &&
          d < kit.heavy.reach - 0.1 &&
          g.p.stamina >= kit.heavy.cost + reserve
        )
          g.press("heavy");
        else if (
          e &&
          open &&
          !wary &&
          d < kit.light.reach - 0.1 &&
          g.p.stamina >= kit.light.cost + reserve
        )
          g.press("light");
        [x, z] =
          wary && py === ty
            ? [-u.x, -u.z]
            : d > 2 || py !== ty
              ? [u.x, u.z]
              : [0, 0];
        if (
          skilled &&
          e?.type === "daimyo" &&
          g.p.stamina < kit.dodge.cost + kit.light.cost &&
          !wary &&
          d < 4
        )
          [x, z] = [-u.x, -u.z];
      }
      if (e && d < 3 && !clearPath(g.p, e)) [x, z] = [-u.z, u.x];
      if (dist(last, g.p) < 0.05 && (x || z)) stuck++;
      else stuck = 0;
      last = pos(g.p.x, g.p.z);
      if (stuck > 3) [x, z] = [z, -x];
    }
    g.step(x, z);
    minHp = Math.min(minHp, g.p.hp);
  }
  return { mode: g.mode, minHp, rations: g.p.rations, secs: i / 60 };
}
test("The fortress falls to any fighter who reads its tells; trading blows costs everything", () => {
  // Reactions of 300, 400 and 500 ms. The bot is simple and can stall on
  // a wall corner, so a stall is allowed; dying with the tells read is not.
  for (const hero of ["ronin", "biksu", "kunoichi"] as HeroId[]) {
    const runs = [18, 24, 30].map((delay) => siege(hero, true, delay));
    assert.ok(
      runs.every((r) => r.mode !== "dead"),
      `${hero} ${JSON.stringify(runs)}`,
    );
    const wins = runs.filter((r) => r.mode === "won");
    assert.ok(wins.length >= 2, `${hero} ${JSON.stringify(runs)}`);
    assert.ok(wins.every((r) => r.minHp >= 40));
  }
  for (const delay of [18, 24, 30]) {
    const naive = siege("ronin", false, delay);
    assert.ok(
      naive.rations === 0 && naive.minHp < 40,
      `naive ${JSON.stringify(naive)}`,
    );
  }
});
import { elements } from "../src/balance";
test("Binding an element costs stamina, holds for its time, then needs to recharge", () => {
  const events: string[] = [],
    g = new Game(move, (m) => events.push(m));
  g.enemies = [];
  g.bind("api");
  assert.equal(g.element, "api");
  assert.equal(g.p.stamina, 100 - elements.cost);
  g.bind("es");
  assert.equal(g.element, "api", "one binding at a time");
  assert.ok(events.includes("unready"));
  run(g, Math.round(elements.time * 60) + 1);
  assert.equal(g.element, null);
  assert.ok(events.includes("unbind"));
  g.bind("es");
  assert.equal(g.element, null, "still recharging");
  run(g, Math.round(elements.cool * 60) + 1);
  g.bind("es");
  assert.equal(g.element, "es");
  // Too tired, nothing is bound.
  const t = new Game(move, (m) => events.push(m));
  t.p.stamina = elements.cost - 1;
  t.bind("cahaya");
  assert.equal(t.element, null);
});
/** A spirit right in front of the fighter, and a second one close behind it. */
function pair() {
  const g = new Game(move),
    // Spirits 1 and 4: the haunts (2 and 3) are hidden until they show.
    [a, b] = g.enemies.filter((e) => e.id === 1 || e.id === 4);
  g.enemies = [a, b];
  Object.assign(g.p, { x: 0, z: 0 });
  g.dir = pos(0, -1);
  Object.assign(a, { x: 0, z: -1.6, hp: 90, max: 90 });
  Object.assign(b, { x: 1.4, z: -3.4, hp: 90, max: 90 });
  a.home = pos(a.x, a.z);
  b.home = pos(b.x, b.z);
  return { g, a, b };
}
test("Fire keeps wounding after the cut; lightning leaps to the next foe", () => {
  const f = pair();
  f.g.bind("api");
  f.g.press("light");
  run(f.g, 30);
  const cut = 90 - B.light.power;
  assert.ok(f.a.hp <= cut, `cut: ${f.a.hp}`);
  const after = f.a.hp;
  run(f.g, 120);
  assert.equal(
    after - f.a.hp,
    elements.burn.power * elements.burn.ticks,
    "three ticks of fire",
  );
  assert.equal(f.b.hp, 90, "fire stays on the one it cut");
  const l = pair();
  l.g.bind("petir");
  l.g.press("light");
  run(l.g, 30);
  assert.equal(
    l.b.hp,
    90 - Math.round(B.light.power * elements.chain.share),
    "the spark reached the second spirit",
  );
});
test("Frost slows a foe's whole clock; holy light mends the fighter", () => {
  const cold = pair(),
    warm = pair();
  cold.g.bind("es");
  // Both swing once; then each spirit winds up its answer.
  for (const s of [cold, warm]) {
    s.g.press("light");
    run(s.g, 12);
  }
  assert.ok(cold.a.chill > 0);
  // Measure the spirit's first answer: how many steps its windup takes.
  const windup = (s: typeof cold) => {
    let i = 0,
      n = 0;
    while (s.a.phase !== "wind" && i++ < 240) s.g.step();
    while (s.a.phase === "wind" && i++ < 480) {
      s.g.step();
      n++;
    }
    return n;
  };
  const coldWind = windup(cold),
    warmWind = windup(warm);
  assert.ok(
    coldWind >= warmWind / elements.chill.pace - 2,
    `a chilled windup lasts longer: ${coldWind} vs ${warmWind}`,
  );
  const h = pair();
  h.g.p.hp = 50;
  h.g.bind("cahaya");
  h.g.press("heavy");
  run(h.g, 40);
  assert.equal(h.g.p.hp, 50 + elements.mend.heavy);
});
test("Fire can fell a foe and still counts the kill", () => {
  const f = pair();
  f.a.hp = 40;
  f.g.bind("api");
  f.g.press("light");
  run(f.g, 30);
  assert.ok(f.a.hp > 0 && f.a.hp <= 10, `left: ${f.a.hp}`);
  run(f.g, 150);
  assert.equal(f.a.hp, 0);
  assert.ok(f.g.defeated.includes(f.a.id));
  assert.equal(f.g.p.xp, B.spirit.xp);
});
