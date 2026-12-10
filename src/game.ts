import {
  V,
  dist,
  pos,
  unit,
  start,
  altar,
  spawns,
  lamps,
  clamp,
  objects,
  clearPath,
} from "./world";
import { B } from "./balance";
export type Action = "echo" | "dodge" | "light" | "heavy" | "eat" | "save";
export type Boon = "edge" | "pouch";
export type EventFn = (what: string, v: V, n?: number) => void;
export const boonCosts: Record<Boon, number[]> = {
  edge: B.edgeCosts,
  pouch: B.pouchCosts,
};
/** Souls already converted into boons, which a save must account for exactly. */
const invested = (owned: number, costs: number[]) =>
  costs.slice(0, owned).reduce((total, cost) => total + cost, 0);
const player = () => ({
  ...start,
  id: "ronin",
  hp: 100,
  stamina: 100,
  hunger: 100,
  xp: 0,
  souls: 0,
  spent: 0,
  level: 1,
  edge: 0,
  pouch: 0,
  rations: B.rations,
});
function enemy(p: V, i: number) {
  const type: "boss" | "spirit" = i == 5 ? "boss" : "spirit";
  return {
    ...p,
    home: { ...p },
    trail: [] as V[],
    id: i,
    type,
    hp: B[type].hp,
    deathAge: 0,
    enraged: false,
    recoil: pos(0, 0),
    dir: pos(0, 1),
    phase: "idle",
    timer: 0,
    flash: 0,
    turn: 0,
    patience: 0,
    seen: { ...p },
    pattern: "claw" as "claw" | "sweep" | "pulse",
  };
}
type Enemy = ReturnType<typeof enemy>;
export type Save = {
  schemaVersion: number;
  timestamp: number;
  checkpointId: number;
  player: ReturnType<typeof player>;
  defeatedIds: number[];
  quest: { id: string; progress: number; status: string };
};
/** Lifts a Chapter I save written before boons existed, rather than discarding it. */
export function upgrade(a: any) {
  if (a?.schemaVersion === 1 && a.player && typeof a.player === "object")
    return {
      ...a,
      schemaVersion: 2,
      player: { ...a.player, spent: 0, edge: 0, pouch: 0 },
    };
  return a;
}
export function valid(a: any): a is Save {
  if (
    a?.schemaVersion !== 2 ||
    !Number.isFinite(a.timestamp) ||
    !Array.isArray(a.defeatedIds) ||
    !Number.isInteger(a.checkpointId) ||
    !lamps[a.checkpointId]
  )
    return false;
  const p = a.player,
    d = a.defeatedIds,
    n = d.length,
    b = d.includes(5);
  return (
    p?.id === "ronin" &&
    n <= 6 &&
    d.every((i: any) => Number.isInteger(i) && i >= 0 && i < 6) &&
    new Set(d).size === n &&
    (!b || n === 6) &&
    [p.hp, p.stamina, p.hunger].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= 100,
    ) &&
    p.hp > 0 &&
    Number.isInteger(p.rations) &&
    p.rations >= 0 &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.z) &&
    dist(p, lamps[a.checkpointId]) <= 2.5 &&
    Math.max(Math.abs(p.x), Math.abs(p.z)) <= 18 &&
    objects.every((o) => dist(o, p) > o.r + 0.32) &&
    p.xp === Math.min(n, 5) * B.spirit.xp + (b ? B.boss.xp : 0) &&
    Number.isInteger(p.edge) &&
    p.edge >= 0 &&
    p.edge <= B.edgeCosts.length &&
    Number.isInteger(p.pouch) &&
    p.pouch >= 0 &&
    p.pouch <= B.pouchCosts.length &&
    p.rations <= B.rations + p.pouch &&
    Number.isInteger(p.spent) &&
    p.spent ===
      invested(p.edge, B.edgeCosts) + invested(p.pouch, B.pouchCosts) &&
    p.souls ===
      Math.min(n, 5) * B.spirit.souls + (b ? B.boss.souls : 0) - p.spent &&
    p.level === 1 + Math.floor(p.xp / B.xpPerLevel) &&
    a.quest?.id === "valley" &&
    a.quest.progress === Math.min(5, n) &&
    a.quest.status === (b ? "complete" : n === 5 ? "boss" : "spirits")
  );
}
export class Game {
  p = player();
  training = false;
  intro = 0;
  cooldown = 0;
  age = -1;
  origin = pos(0, 0);
  shades: (V & {
    side: number;
    dir: V;
    next: number;
    swing: number;
    walking: boolean;
  })[] = [];
  practice() {
    this.training = true;
    this.intro = 1.3;
    this.p.x = 2.2;
    this.p.z = 1.8;
    this.targets();
  }
  targets() {
    this.enemies = [enemy(pos(-1.4, 0), 0), enemy(pos(2.4, -2.6), 1)];
    this.defeated = [];
    this.p.stamina = 100;
    this.p.hp = 100;
  }
  cast() {
    if (this.cooldown > 0 || this.age >= 0) {
      this.event("wait", this.p);
      return;
    }
    if (this.p.stamina < B.echo.cost) {
      this.event("tired", this.p);
      return;
    }
    if (this.training && this.intro === 0) {
      this.targets();
    }
    this.intro = 0;
    this.age = 0;
    this.cooldown = this.training ? B.echo.duration : B.echo.cooldown;
    this.p.stamina -= B.echo.cost;
    this.staminaDelay = B.staminaRecoveryDelay;
    this.origin = pos(this.p.x, this.p.z);
    this.event("rift", this.origin);
  }
  companions() {
    const dt = B.step,
      skill = B.echo,
      p = this.p;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.intro > 0) {
      this.intro = Math.max(0, this.intro - dt);
      if (this.intro === 0) this.cast();
    }
    if (this.age < 0) return;
    const previousAge = this.age;
    this.age += dt;
    if (previousAge < skill.anticipation && this.age >= skill.anticipation) {
      this.event("surge", this.origin);
    }
    if (this.age >= skill.duration) {
      this.shades = [];
      this.age = -1;
      this.event("fade", p);
      return;
    }
    if (this.age < skill.appear) return;
    if (!this.shades.length) {
      for (let side of [-1, 1]) {
        const a = {
          ...this.origin,
          side,
          dir: pos(0, -1),
          next: 1.8 + side * 0.12,
          swing: 0,
          walking: false,
        };
        for (let j = 0; j < 10; j++) this.move(a, side * 0.084, -0.06);
        this.shades.push(a);
      }
      this.event("arrive", p);
    }
    const reserved = new Set<number>();
    for (let a of this.shades) {
      a.swing = Math.max(0, a.swing - dt);
      const foes = this.enemies
        .filter((e) => e.hp > 0 && e.phase !== "return" && dist(e, p) < 8.5)
        .sort((l, r) => dist(a, l) - dist(a, r));
      const target =
        this.age < skill.release
          ? foes.find((t) => !reserved.has(t.id)) || foes[0]
          : undefined;
      if (target) reserved.add(target.id);
      let dest = pos(p.x + a.side * 0.87, p.z + 1.08);
      if (target) {
        const approach =
          Math.atan2(p.z - target.z, p.x - target.x) + a.side * 0.65;
        dest = pos(
          target.x + Math.cos(approach) * 1.1,
          target.z + Math.sin(approach) * 1.1,
        );
      }
      let d = dist(a, dest),
        u = unit(dest.x - a.x, dest.z - a.z);
      a.walking = d > 0.1;
      if (a.swing < 0.12)
        a.dir = target
          ? unit(target.x - a.x, target.z - a.z)
          : a.walking
            ? u
            : this.dir;
      if (this.age < 1.3 || this.age > 8.7) continue;
      if (a.walking) {
        let speed = Math.min(d, dt * (target ? 4.6 : 7.6));
        this.move(a, u.x * speed, u.z * speed);
      }
      if (
        target &&
        target.phase !== "return" &&
        dist(a, target) < skill.reach &&
        clearPath(a, target) &&
        this.age >= a.next
      ) {
        a.next = this.age + skill.interval;
        a.swing = 0.38;
        this.event("cut", a);
        this.damage(target, skill.power, a, "echo");
      }
      if (this.age >= 8.7 - dt && this.age < 8.7) this.event("dissolve", a);
    }
  }
  enemies = spawns.map(enemy);
  defeated: number[] = [];
  state = "idle";
  elapsed = 0;
  dir = pos(0, -1);
  previous = new Map<object, V>();
  velocity = pos(0, 0);
  visualDir = pos(0, -1);
  lean = 0;
  hitstop = 0;
  hurtGrace = 0;
  staminaDelay = 0;
  hit = new Set<number>();
  checkpoint = 0;
  queue: Action | null = null;
  ttl = 0;
  mode: "playing" | "dead" | "won" = "playing";
  constructor(
    public move: (p: V, x: number, z: number) => void,
    public event: EventFn = () => {},
    save?: Save,
  ) {
    if (save && valid(save)) {
      this.p = { ...save.player };
      this.checkpoint = save.checkpointId;
      this.defeated = [...save.defeatedIds];
      this.enemies = this.enemies.filter((e) => !this.defeated.includes(e.id));
      if (this.defeated.length == 5) this.enemies.push(enemy(altar, 5));
      if (this.defeated.length == 6) this.mode = "won";
    }
  }
  get near() {
    return lamps.findIndex((s) => dist(s, this.p) <= 2.48);
  }
  get needsRation() {
    return this.p.hp < 100 || this.p.hunger <= 99;
  }
  get damageBonus() {
    return (this.p.level - 1 + this.p.edge) * B.damagePerLevel;
  }
  get maxRations() {
    return B.rations + this.p.pouch;
  }
  /** Price of the next step of a boon, or null once it is fully forged. */
  cost(kind: Boon) {
    return boonCosts[kind][this.p[kind]] ?? null;
  }
  /** Spend souls at a lantern. The lantern also becomes the checkpoint. */
  offer(kind: Boon) {
    const p = this.p;
    if (this.mode !== "playing") return;
    if (this.training) return this.event("practice", p);
    if (this.near < 0) return this.event("far", p);
    if (this.inCombat) return this.event("unsafe", p);
    const price = this.cost(kind);
    if (price === null) return this.event("forged", p);
    if (p.souls < price) return this.event("poor", p, price - p.souls);
    p.souls -= price;
    p.spent += price;
    p[kind]++;
    this.checkpoint = this.near;
    this.event("boon", p, p[kind]);
  }
  get inCombat() {
    return this.enemies.some(
      (enemy) =>
        enemy.hp > 0 &&
        (dist(enemy, this.p) < 4 ||
          (enemy.phase !== "return" &&
            dist(enemy, this.p) <= B[enemy.type].aggro &&
            clearPath(enemy, this.p))),
    );
  }
  get guidance() {
    const exhausted =
      this.p.hp < 40 || (this.p.rations === 0 && this.p.hunger < 25);
    const candidates = exhausted ? lamps : this.enemies.filter((e) => e.hp > 0);
    const target = [...candidates].sort(
      (a, b) => dist(a, this.p) - dist(b, this.p),
    )[0];
    if (!target) return null;
    const distance = dist(target, this.p);
    const angle = Math.atan2(target.x - this.p.x, -(target.z - this.p.z));
    const compass = [
      "Utara",
      "Timur laut",
      "Timur",
      "Tenggara",
      "Selatan",
      "Barat daya",
      "Barat",
      "Barat laut",
    ];
    return {
      target,
      distance,
      direction: compass[(Math.round(angle / (Math.PI / 4)) + 8) % 8],
      label: exhausted
        ? "Lentera"
        : "type" in target && target.type === "boss"
          ? "Ash Guardian"
          : "Roh terdekat",
    };
  }
  get invincible() {
    return (
      this.hurtGrace > 0 ||
      (this.state == "dodge" &&
        this.elapsed >= B.dodge.start &&
        this.elapsed < B.dodge.start + B.dodge.active)
    );
  }
  snapshot(): Save {
    const n = this.defeated.length,
      player = { ...this.p };
    if (this.mode == "won") Object.assign(player, start);
    return {
      schemaVersion: 2,
      timestamp: Date.now(),
      checkpointId: this.mode == "won" ? 0 : this.checkpoint,
      player,
      defeatedIds: [...this.defeated],
      quest: {
        id: "valley",
        progress: Math.min(n, 5),
        status: n === 6 ? "complete" : n === 5 ? "boss" : "spirits",
      },
    };
  }
  press(a: Action) {
    if (this.mode == "playing") {
      this.queue = a;
      this.ttl = B.inputBuffer;
    }
  }
  hurt(n: number) {
    if (
      this.invincible ||
      this.mode != "playing" ||
      this.training ||
      !Number.isFinite(n) ||
      n <= 0
    )
      return;
    this.p.hp = clamp(this.p.hp - n);
    this.hurtGrace = B.hurtGrace;
    this.event("hurt", this.p, n);
    if (this.p.hp <= 0) {
      this.mode = "dead";
      this.state = "dead";
      this.event("death", this.p);
      return;
    }
    this.state = "hit";
    this.velocity = pos(0, 0);
    this.elapsed = 0;
    this.queue = null;
  }
  begin(a: Action, m: V) {
    let p = this.p;
    if (a === "echo") {
      this.cast();
      return;
    }
    if (a == "eat") {
      if (!p.rations || !this.needsRation) return this.event("full", p);
      p.rations--;
      p.hp = clamp(p.hp + B.heal);
      p.hunger = clamp(p.hunger + B.feed);
      this.event("eat", p);
      return;
    }
    if (a == "save") {
      if (this.training) return this.event("practice", p);
      if (this.near < 0) return this.event("far", p);
      if (this.inCombat) return this.event("unsafe", p);
      this.checkpoint = this.near;
      p.hp = p.stamina = p.hunger = 100;
      p.rations = this.maxRations;
      this.velocity = pos(0, 0);
      this.event("save", p);
      return;
    }
    let skill = B[a];
    if (p.stamina < skill.cost) return this.event("tired", p);
    p.stamina -= skill.cost;
    this.staminaDelay = B.staminaRecoveryDelay;
    this.velocity = pos(0, 0);
    this.state = a;
    this.elapsed = 0;
    this.hit.clear();
    if (m.x || m.z) this.dir = m;
    if (a != "dodge") {
      let target = this.enemies
        .filter(
          (e) =>
            e.hp > 0 &&
            e.phase !== "return" &&
            dist(e, p) < B[a].reach + 0.5 &&
            clearPath(p, e),
        )
        .sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (target) this.dir = unit(target.x - p.x, target.z - p.z);
    }
    this.event(a, p);
  }
  strike(a: "light" | "heavy") {
    let s = B[a],
      p = this.p;
    if (this.elapsed + 1e-8 < s.start || this.elapsed >= s.start + s.active)
      return;
    for (let e of [...this.enemies]) {
      let d = dist(e, p);
      if (
        e.hp <= 0 ||
        this.hit.has(e.id) ||
        e.phase === "return" ||
        d > s.reach ||
        !clearPath(p, e) ||
        (e.x - p.x) * this.dir.x + (e.z - p.z) * this.dir.z < 0.12 * d
      )
        continue;
      this.hit.add(e.id);
      this.damage(e, s.power + this.damageBonus, p, a);
    }
  }
  damage(
    e: Enemy,
    power: number,
    source: V = this.p,
    impact: "light" | "heavy" | "echo" = "light",
  ) {
    if (
      e.hp <= 0 ||
      e.phase === "return" ||
      this.mode !== "playing" ||
      !Number.isFinite(power) ||
      power <= 0
    )
      return;
    const p = this.p;
    e.hp = Math.max(0, e.hp - power);
    if (e.type === "boss" && e.hp > 0 && e.hp <= B.boss.hp / 2 && !e.enraged) {
      e.enraged = true;
      this.event("enrage", e);
    }
    const away = unit(e.x - source.x, e.z - source.z);
    const force = B.knockback[impact] * (e.type === "boss" ? 0.25 : 1);
    e.recoil = pos(away.x * force, away.z * force);
    this.hitstop = Math.max(this.hitstop, B.hitstop[impact]);
    e.flash = 0.13;
    this.event("hit", e, power);
    if (e.hp > 0 && e.type === "spirit") {
      e.phase = "stagger";
      e.timer = B.spiritStagger;
    }
    if (e.hp == 0) {
      this.defeated.push(e.id);
      if (this.training) {
        this.event("vanish", e);
        return;
      }
      p.xp += B[e.type].xp;
      p.souls += B[e.type].souls;
      const previousLevel = p.level;
      p.level = 1 + Math.floor(p.xp / B.xpPerLevel);
      this.event("kill", e, B[e.type].xp);
      if (p.level > previousLevel) this.event("level", p, p.level);
      if (e.type == "boss") {
        this.mode = "won";
        this.event("won", p);
      } else if (this.defeated.length == 5) {
        this.enemies.push(enemy(altar, 5));
        this.hit.add(5);
        this.event("boss", altar);
      }
    }
  }
  ai(e: Enemy) {
    let t = B.step,
      p = this.p,
      d = dist(p, e),
      def = B[e.type],
      a = B[e.pattern];
    e.flash = Math.max(0, e.flash - t);
    if (Math.hypot(e.recoil.x, e.recoil.z) > 0.01) {
      this.move(e, e.recoil.x * t, e.recoil.z * t);
      const decay = Math.exp(-t * B.knockbackDecay);
      e.recoil.x *= decay;
      e.recoil.z *= decay;
      d = dist(p, e);
    }
    e.timer -= t;
    e.patience = Math.max(0, e.patience - t);
    if (
      e.phase === "chase" &&
      (d > def.aggro + B.enemyDisengageMargin ||
        dist(e, e.home) > (e.type === "boss" ? B.bossLeash : B.spiritLeash) ||
        e.trail.length >= 64)
    ) {
      e.phase = "return";
    }
    if (e.phase === "return") {
      const homeDistance = dist(e, e.home);
      if (homeDistance <= 0.15) {
        e.hp = def.hp;
        e.enraged = false;
        e.phase = "idle";
        e.timer = 0;
        e.turn = 0;
        e.trail = [];
      } else {
        const waypoint = e.trail.at(-1) ?? e.home;
        if (e.trail.length && dist(e, waypoint) <= 0.2) e.trail.pop();
        else {
          e.dir = unit(waypoint.x - e.x, waypoint.z - e.z);
          this.advance(e, Math.min(def.speed * t, dist(e, waypoint)));
        }
      }
      return;
    }
    if (e.phase === "stagger" && e.timer > 0) return;
    if (e.phase == "wind") {
      if (e.timer <= 0) {
        this.event("impact", e, a.radius);
        if (
          d <= a.radius &&
          clearPath(e, p) &&
          (e.pattern == "pulse" ||
            (p.x - e.x) * e.dir.x + (p.z - e.z) * e.dir.z >= d * 0.05)
        )
          this.hurt(a.power);
        e.phase = "recover";
        e.timer = a.rest;
      }
      return;
    }
    if (e.phase == "recover" && e.timer > 0) return;
    if (d <= def.aggro && clearPath(e, p)) {
      e.patience = B.losPatience;
      e.seen = pos(p.x, p.z);
    } else {
      // A hunter that loses sight searches the last sighting before giving up,
      // so stepping behind one trunk no longer resets an entire fight.
      const searching =
        e.patience > 0 &&
        (e.phase === "chase" || e.phase === "stagger") &&
        d <= def.aggro + B.enemyDisengageMargin;
      if (!searching) {
        if (e.phase === "chase" || e.phase === "stagger") e.phase = "return";
        else e.phase = "idle";
        return;
      }
      e.phase = "chase";
      if (dist(e, e.seen) > 0.3) {
        e.dir = unit(e.seen.x - e.x, e.seen.z - e.z);
        if (dist(e, e.trail.at(-1) ?? e.home) >= 0.75)
          e.trail.push(pos(e.x, e.z));
        this.advance(e, def.speed * t);
      }
      return;
    }
    e.dir = unit(p.x - e.x, p.z - e.z);
    if (d <= (e.id === 5 ? 2.35 : 1.52)) {
      e.phase = "wind";
      e.pattern =
        e.id !== 5
          ? "claw"
          : e.enraged
            ? (["pulse", "sweep", "pulse"] as const)[e.turn++ % 3]
            : e.turn++ % 2
              ? "pulse"
              : "sweep";
      e.timer = B[e.pattern].wind;
      this.event("wind", e);
    } else {
      e.phase = "chase";
      if (dist(e, e.trail.at(-1) ?? e.home) >= 0.75) {
        e.trail.push(pos(e.x, e.z));
      }
      this.advance(e, def.speed * t);
    }
  }
  advance(enemy: Enemy, step: number) {
    const before = { x: enemy.x, z: enemy.z };
    let x = enemy.dir.x,
      z = enemy.dir.z;
    if (enemy.phase === "chase") {
      for (const other of this.enemies) {
        if (other === enemy || other.hp <= 0) continue;
        const distance = dist(enemy, other);
        if (distance >= B.enemySpacing) continue;
        const away =
          distance > 0.001
            ? unit(enemy.x - other.x, enemy.z - other.z)
            : pos(enemy.id < other.id ? -1 : 1, 0);
        const pressure = 1 - distance / B.enemySpacing;
        x += away.x * pressure;
        z += away.z * pressure;
      }
    }
    const direction = unit(x, z);
    this.move(enemy, direction.x * step, direction.z * step);
    if (dist(before, enemy) < step * 0.45) {
      const side = enemy.id % 2 ? 1 : -1;
      this.move(enemy, -enemy.dir.z * step * side, enemy.dir.x * step * side);
    }
  }
  renderState(alpha: number): Game {
    const blend = (entity: V) => {
      const before = this.previous.get(entity) ?? entity;
      return {
        ...entity,
        x: before.x + (entity.x - before.x) * alpha,
        z: before.z + (entity.z - before.z) * alpha,
      };
    };
    return Object.assign(Object.create(this), {
      p: { ...this.p, ...blend(this.p) },
      enemies: this.enemies.map((enemy) => ({ ...enemy, ...blend(enemy) })),
      shades: this.shades.map((shade) => ({ ...shade, ...blend(shade) })),
    });
  }
  step(x = 0, z = 0) {
    if (this.mode === "playing" && this.hitstop > 0) {
      this.hitstop--;
      this.previous.clear();
      return;
    }
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) enemy.deathAge = Math.min(1, enemy.deathAge + B.step);
    }
    if (this.mode != "playing") return;
    this.previous.clear();
    for (const entity of [this.p, ...this.enemies, ...this.shades]) {
      this.previous.set(entity, pos(entity.x, entity.z));
    }
    const dt = B.step,
      p = this.p,
      m = unit(x, z);
    const strength = Math.min(1, Math.hypot(x, z));
    this.hurtGrace = Math.max(0, this.hurtGrace - dt);
    this.staminaDelay = Math.max(0, this.staminaDelay - dt);
    this.companions();
    if (this.mode !== "playing") return;
    if (this.state === "move" || this.state === "idle") {
      this.state = x || z ? "move" : "idle";
      if (this.queue) {
        const q = this.queue;
        this.queue = null;
        this.begin(q, m);
      }
    }
    p.hunger = this.training ? 100 : clamp(p.hunger - B.hunger * dt);
    if (!p.hunger) {
      p.hp = clamp(p.hp - B.starve * dt);
      if (!p.hp) {
        this.mode = "dead";
        this.state = "dead";
        this.event("death", p);
        return;
      }
    }
    if ((this.ttl -= dt) <= 0) this.queue = null;
    this.elapsed += dt;
    let a = this.state;
    if (a === "move" || a === "idle") {
      const target = pos(m.x * B.speed * strength, m.z * B.speed * strength);
      const dx = target.x - this.velocity.x,
        dz = target.z - this.velocity.z;
      const change = Math.hypot(dx, dz);
      const limit =
        (B.speed * dt) / (x || z ? B.accelerationTime : B.decelerationTime);
      if (change > 0) {
        const factor = Math.min(1, limit / change);
        this.velocity.x += dx * factor;
        this.velocity.z += dz * factor;
      }
      if (x || z) this.dir = m;
      if (Math.hypot(this.velocity.x, this.velocity.z) > 0.001) {
        this.state = "move";
        this.move(p, this.velocity.x * dt, this.velocity.z * dt);
      }
      if (this.staminaDelay <= 1e-8)
        p.stamina = clamp(p.stamina + B.regen * dt);
    } else if (a == "light" || a == "heavy" || a == "dodge") {
      if (a === "dodge") {
        let n = Math.min(dt, B.dodge.end - this.elapsed + dt) * B.dodge.speed;
        this.move(p, this.dir.x * n, this.dir.z * n);
      } else this.strike(a);
      if (this.elapsed + 1e-8 >= B[a].end) this.state = "idle";
      else if (
        a !== "dodge" &&
        this.queue === "dodge" &&
        this.elapsed >= B[a].start + B[a].active &&
        p.stamina >= B.dodge.cost
      ) {
        // Recovery frames cancel into a dodge so a telegraph stays answerable.
        this.queue = null;
        this.begin("dodge", m);
      }
    } else if (a == "hit" && this.elapsed >= 0.22) this.state = "idle";
    const facing = Math.atan2(this.dir.z, this.dir.x);
    const previous = Math.atan2(this.visualDir.z, this.visualDir.x);
    const difference = Math.atan2(
      Math.sin(facing - previous),
      Math.cos(facing - previous),
    );
    const turnSpeed =
      this.state === "light" || this.state === "heavy"
        ? B.attackTurnSpeed
        : B.turnSpeed;
    const turn = Math.max(
      -turnSpeed * dt,
      Math.min(turnSpeed * dt, difference),
    );
    this.visualDir = pos(Math.cos(previous + turn), Math.sin(previous + turn));
    this.lean +=
      ((this.state === "move" ? (-turn / (B.turnSpeed * dt)) * 0.14 : 0) -
        this.lean) *
      Math.min(1, dt * 10);
    for (let e of this.enemies)
      if (
        e.hp > 0 &&
        this.mode == "playing" &&
        (!this.training ||
          (this.intro === 0 && (this.age < 0 || this.age > 1.35)))
      )
        this.ai(e);
  }
}
