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
  ease,
  height,
  objects,
  clearPath,
  haunts,
  inscriptions,
  fortSpawns,
  daimyoHome,
  walkable,
  bridge,
  inCourt,
} from "./world";
import { Ragdoll } from "./ragdoll";
import { pose, place, scaleOf, toward } from "./skeleton";
import { B, heroes, HeroId, elements, Element } from "./balance";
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
const player = (hero: HeroId = "ronin") => ({
  ...start,
  id: hero as string,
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
export type Kind = "spirit" | "boss" | "archer" | "daimyo";
/** What stands at each id: the valley's five spirits and its Guardian, then the fortress. */
export const kindOf = (i: number): Kind =>
  i === 5
    ? "boss"
    : i === 11
      ? "daimyo"
      : (fortSpawns.find((s) => s.id === i)?.kind ?? "spirit");
/** The two that keep their feet when struck and fill the boss bar. */
export const big = (e: { type: Kind }) =>
  e.type === "boss" || e.type === "daimyo";
/** Which figure draws a foe. */
export const roleOf = (e: { type: Kind }) =>
  e.type === "boss"
    ? "guardian"
    : e.type === "daimyo"
      ? "daimyo"
      : e.type === "archer"
        ? "archer"
        : "wraith";
export type Pattern =
  | "claw"
  | "sweep"
  | "pulse"
  | "nodachi"
  | "lunge"
  | "volley";
export type Arrow = V & {
  dir: V;
  /** Seconds it still flies. */
  life: number;
  power: number;
  /** The daimyo's ash arrows burn a different colour. */
  ash: boolean;
  /** Passed through a roll: it can no longer wound. */
  grazed: boolean;
};
function enemy(p: V, i: number) {
  const type = kindOf(i),
    full =
      type === "spirit"
        ? i === 0
          ? B.spirit.hp
          : B.spirit.veteran
        : B[type].hp;
  return {
    ...p,
    home: { ...p },
    trail: [] as V[],
    id: i,
    type,
    hp: full,
    /** Full health, to heal back to and to measure the bar against. */
    max: full,
    /** The daimyo's stage: 0 whole, 1 with arrows, 2 in his rage. */
    stage: 0,
    /** A lunge in flight: seconds left, and whether it has already cut. */
    dash: 0,
    struck: false,
    /** Seconds before the daimyo will lunge or loose arrows again. */
    cool: 0,
    /** Fire on it: seconds left, and seconds to the next tick. Frost on it. */
    burn: 0,
    burnTick: 0,
    chill: 0,
    /** Cut but not felled: the next claw comes sooner. */
    riposte: false,
    deathAge: 0,
    enraged: false,
    recoil: pos(0, 0),
    dir: pos(0, 1),
    phase: "idle",
    timer: 0,
    flash: 0,
    turn: 0,
    patience: 0,
    poise: 0,
    span: 0,
    /** Which way it circles while it waits its turn to strike. */
    orbit: i % 2 ? 1 : -1,
    /** Ragdoll once it has fallen for good. */
    body: undefined as Ragdoll | undefined,
    seen: { ...p },
    pattern: "claw" as Pattern,
    /** The place a haunt keeps to, if it is one. */
    lair: "" as "" | "grave" | "bamboo",
  };
}
type Enemy = ReturnType<typeof enemy>;
/** Asleep under its grave or hidden in the bamboo: not yet part of any fight. */
export const asleep = (e: { phase: string }) =>
  e.phase === "dormant" || e.phase === "hidden";
/** Out of reach of any blade: asleep, or still rising or stirring. */
export const veiled = (e: { phase: string }) =>
  asleep(e) || e.phase === "rise" || e.phase === "stir";
/** How a spirit waits at home: a haunt asleep or hidden, any other one idle. */
const rest = (e: Enemy) =>
  e.lair === "grave" ? "dormant" : e.lair === "bamboo" ? "hidden" : "idle";
/** A haunt starts at its place, and goes back to it when it loses the ronin. */
function haunted(e: Enemy) {
  const h = haunts.find((h) => h.id === e.id);
  if (!h) return e;
  Object.assign(e, pos(h.at.x, h.at.z));
  e.home = pos(h.at.x, h.at.z);
  e.seen = pos(h.at.x, h.at.z);
  e.lair = h.kind;
  e.phase = rest(e);
  return e;
}
export type Shade = V & {
  side: number;
  dir: V;
  next: number;
  swing: number;
  walking: boolean;
};
/** How far a body has fallen: 0 standing, 1 lying on its back. */
export function fallen(e: {
  hp: number;
  deathAge: number;
  phase: string;
  timer: number;
  span: number;
}) {
  if (e.hp <= 0) return ease(e.deathAge / B.corpse.fall);
  // A grave spirit rises from lying on its back.
  if (e.phase === "rise") return ease(Math.max(0, e.timer) / B.lair.rise);
  if (e.phase !== "down") return 0;
  const k = B.knockdown,
    left = Math.max(0, e.timer);
  return Math.min(ease((e.span - left) / k.fall), ease(left / k.rise));
}
/** Where the story stands for a set of fallen foes. */
export function quest(d: number[]) {
  return {
    id: "valley",
    progress: d.length,
    status: d.includes(11)
      ? "complete"
      : d.includes(5)
        ? "fortress"
        : d.filter((i) => i < 5).length === 5
          ? "boss"
          : "spirits",
  };
}
export type Save = {
  schemaVersion: number;
  timestamp: number;
  checkpointId: number;
  player: ReturnType<typeof player>;
  defeatedIds: number[];
  quest: { id: string; progress: number; status: string };
};
/**
 * Lifts an older save rather than discarding it: one written before boons
 * existed, then one written before the fortress, whose Guardian may have
 * fallen already and so now opens the way north.
 */
export function upgrade(a: any) {
  if (a?.schemaVersion === 1 && a.player && typeof a.player === "object")
    a = {
      ...a,
      schemaVersion: 2,
      player: { ...a.player, spent: 0, edge: 0, pouch: 0 },
    };
  if (a?.schemaVersion === 2 && Array.isArray(a.defeatedIds))
    a = { ...a, schemaVersion: 3, quest: quest(a.defeatedIds) };
  return a;
}
export function valid(a: any): a is Save {
  if (
    a?.schemaVersion !== 3 ||
    !Number.isFinite(a.timestamp) ||
    !Array.isArray(a.defeatedIds) ||
    !Number.isInteger(a.checkpointId) ||
    !lamps[a.checkpointId]
  )
    return false;
  const p = a.player,
    d: number[] = a.defeatedIds;
  if (!d.every((i: any) => Number.isInteger(i) && i >= 0 && i < 12))
    return false;
  const n = d.length,
    b = d.includes(5),
    earned = (key: "xp" | "souls") =>
      d.reduce((total, i) => total + B[kindOf(i)][key], 0),
    q = quest(d);
  return (
    typeof p?.id === "string" &&
    Object.hasOwn(heroes, p.id) &&
    new Set(d).size === n &&
    // The Guardian rises only after the valley's five; the fortress and its
    // lanterns open only after the Guardian.
    (!b || d.filter((i) => i < 5).length === 5) &&
    (b || d.every((i) => i <= 5)) &&
    (b || a.checkpointId < 4) &&
    [p.hp, p.stamina, p.hunger].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= 100,
    ) &&
    p.hp > 0 &&
    Number.isInteger(p.rations) &&
    p.rations >= 0 &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.z) &&
    dist(p, lamps[a.checkpointId]) <= 2.5 &&
    walkable(p.x, p.z) &&
    objects.every((o) => dist(o, p) > o.r + 0.32) &&
    p.xp === earned("xp") &&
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
    p.souls === earned("souls") - p.spent &&
    p.level === 1 + Math.floor(p.xp / B.xpPerLevel) &&
    a.quest?.id === q.id &&
    a.quest.progress === q.progress &&
    a.quest.status === q.status
  );
}
export class Game {
  p = player();
  training = false;
  intro = 0;
  cooldown = 0;
  /** Seconds since Gema Ronin was cast, or -1 when no echo walks the valley. */
  age = -1;
  /** Centre of the rift; the echoes stand at the gates inside it. */
  origin = pos(0, 0);
  gates: V[] = [];
  /** Age at which the echoes left the fight to keep vigil, or -1 while they fight. */
  settle = -1;
  /** How long this vigil lasts: the full rite after a won fight, a breath if time ran out. */
  vigil = B.echo.vigil;
  shades: Shade[] = [];
  /** Where the echoes fell apart, and seconds since they began to. */
  remains: V[] = [];
  after = -1;
  /** Set by the input: walk unless the player asks to run. Combat always runs. */
  walking = false;
  /** Where between two fixed steps this state is drawn (set by renderState). */
  alpha = 1;
  /** Which cut of the light combo is playing, and how long a chain stays open. */
  combo = 0;
  chain = 0;
  /** Weight of the cinematic close-up, 0..1, and how long the ronin has stood still. */
  lens = 0;
  /** Camera magnification of the vigil shot, and where a pull-back started. */
  zoom = 1;
  pull = 0;
  pulled = 0;
  still = 0;
  /** Moving or fighting during the close-up ends it for the rest of this cast. */
  broken = false;
  practice() {
    this.training = true;
    this.intro = 1.3;
    this.p.x = 2.2;
    this.p.z = 1.8;
    this.targets();
  }
  targets() {
    // Practice dummies are all first-spirit sturdy, so a heavy fells either.
    this.enemies = [enemy(pos(-1.4, 0), 0), enemy(pos(2.4, -2.6), 1)];
    for (const e of this.enemies) e.hp = e.max = B.spirit.hp;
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
    this.settle = -1;
    this.shades = [];
    this.remains = [];
    this.after = -1;
    this.broken = false;
    // Practice recasts as soon as the echoes are gone; the field cooldown runs from the cast.
    this.cooldown = this.training ? 0 : B.echo.cooldown;
    this.p.stamina -= B.echo.cost;
    this.staminaDelay = B.staminaRecoveryDelay;
    this.open();
    this.event("rift", this.origin);
  }
  /** Living foes an echo may engage: near the ronin and not retreating, closest to `from` first. */
  foes(from: V) {
    return this.enemies
      .filter(
        (e) =>
          e.hp > 0 &&
          e.phase !== "return" &&
          !veiled(e) &&
          dist(e, this.p) < B.echo.range,
      )
      .sort((l, r) => dist(from, l) - dist(from, r));
  }
  /** The rift opens between the ronin and the nearest foe, or ahead of him. */
  open() {
    const p = this.p,
      skill = B.echo,
      foe = this.foes(p)[0];
    const ahead = foe
      ? unit(foe.x - p.x, foe.z - p.z)
      : unit(this.dir.x, this.dir.z);
    const reach = foe
      ? Math.min(skill.riftReach, Math.max(0, dist(foe, p) - 0.9))
      : skill.riftReach;
    const across = pos(-ahead.z, ahead.x);
    // Each gate is walked out from the ronin so a wall or trunk is never crossed.
    this.gates = [-1, 1].map((side) => {
      const gate = pos(p.x, p.z),
        x = ahead.x * reach + across.x * side * 0.62,
        z = ahead.z * reach + across.z * side * 0.62;
      for (let j = 0; j < 12; j++) this.move(gate, x / 12, z / 12);
      return gate;
    });
    this.origin = pos(
      (this.gates[0].x + this.gates[1].x) / 2,
      (this.gates[0].z + this.gates[1].z) / 2,
    );
  }
  /** The rift's shock throws nearby spirits off their feet. It wounds no one. */
  surge() {
    this.event("surge", this.origin);
    for (const e of this.enemies)
      if (
        e.hp > 0 &&
        e.phase !== "return" &&
        dist(e, this.origin) <= B.echo.riftRadius &&
        clearPath(this.origin, e)
      )
        this.topple(e, this.origin, B.echo.riftLie);
  }
  /** Knock a spirit onto its back, away from the source. A boss keeps its feet. */
  topple(e: Enemy, source: V, lie = B.knockdown.lie) {
    if (big(e) || e.hp <= 0 || e.phase === "down" || e.poise > 0 || veiled(e))
      return false;
    const away = unit(e.x - source.x, e.z - source.z),
      k = B.knockdown;
    e.dir = pos(-away.x, -away.z);
    e.recoil = pos(away.x * k.push, away.z * k.push);
    e.phase = "down";
    e.span = e.timer = k.fall + lie + k.rise;
    this.event("topple", e);
    return true;
  }
  /** The post an echo keeps during its vigil: in front of the ronin, facing out. */
  post(a: Shade) {
    return pos(this.p.x + a.side * B.echo.apart, this.p.z + B.echo.ahead);
  }
  /** 0 while an echo condenses inside the rift, 1 once it stands whole. */
  get form() {
    return this.age < 0 ? 0 : ease((this.age - B.echo.appear) / B.echo.form);
  }
  /** 0 until the vigil ends, then 1 as the echoes finish falling apart. */
  get fade() {
    if (this.age < 0 || this.settle < 0) return 0;
    return clamp((this.age - this.settle - this.vigil) / B.echo.dissolve, 0, 1);
  }
  /** Where the close-up looks: the vigil first, then the ronin alone, head to heel. */
  get lensPoint() {
    const alone = this.after >= 0 ? ease(this.after / 1.4) : 0,
      ground = height(this.p.x, this.p.z);
    return pos(this.p.x, this.p.z - ground * alone - 0.15 - 1.2 * alone);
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
    this.afterglow(dt);
    if (this.age < 0) return;
    const previousAge = this.age;
    const t = (this.age += dt);
    if (previousAge < skill.anticipation && t >= skill.anticipation)
      this.surge();
    if (t < skill.appear) return;
    if (!this.shades.length) {
      this.gates.forEach((gate, i) => {
        const foe = this.foes(gate)[0];
        this.shades.push({
          ...gate,
          side: i ? 1 : -1,
          dir: foe
            ? unit(foe.x - gate.x, foe.z - gate.z)
            : pos(this.dir.x, this.dir.z),
          next: skill.emerge + i * 0.12,
          swing: 0,
          walking: false,
        });
      });
      this.event("arrive", p);
    }
    if (this.settle >= 0 && t >= this.settle + this.vigil) {
      if (!this.remains.length) {
        // The echoes fall apart where they stand and their glyphs spill toward
        // the ronin, where they stay on the ground through the afterglow.
        this.remains = this.shades.map((a) =>
          pos(a.x + (p.x - a.x) * 0.45, a.z + (p.z - a.z) * 0.45),
        );
        this.after = 0;
        for (const a of this.shades) {
          a.walking = false;
          this.event("dissolve", a);
        }
      }
      if (t >= this.settle + this.vigil + skill.dissolve) {
        this.shades = [];
        this.age = -1;
        this.settle = -1;
        this.event("fade", p);
      }
      return;
    }
    if (t < skill.emerge) {
      // Still inside the rift: they stand and watch the nearest foe.
      for (const a of this.shades) {
        const foe = this.foes(a)[0];
        a.walking = false;
        if (foe) a.dir = unit(foe.x - a.x, foe.z - a.z);
      }
      return;
    }
    const near = this.foes(p),
      foes = t < skill.release ? near : [];
    if (this.settle < 0 && !foes.length) {
      this.settle = t;
      // Out of time with the fight unfinished, they do not stand idle beside it.
      this.vigil = near.length ? skill.vigilCut : skill.vigil;
      this.event("rally", p);
    } else if (this.settle >= 0 && foes.length) {
      // A new threat before the vigil ends calls them back to the fight.
      this.settle = -1;
    } else if (this.settle >= 0 && near.length)
      this.vigil = Math.min(this.vigil, t - this.settle + skill.vigilCut);
    const reserved = new Set<number>();
    for (let a of this.shades) {
      a.swing = Math.max(0, a.swing - dt);
      let target: Enemy | undefined;
      if (this.settle < 0) {
        const mine = this.foes(a);
        target = mine.find((e) => !reserved.has(e.id)) || mine[0];
        if (target) reserved.add(target.id);
      }
      let dest = this.post(a);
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
            : unit(a.side * 0.3, 1);
      if (a.walking) {
        let speed = Math.min(d, dt * (target ? 4.6 : 7.6));
        this.move(a, u.x * speed, u.z * speed);
      }
      if (
        target &&
        dist(a, target) < skill.reach &&
        clearPath(a, target) &&
        t >= a.next
      ) {
        a.next = t + skill.interval;
        a.swing = 0.38;
        this.event("cut", a);
        this.damage(target, skill.power, a, "echo");
      }
    }
  }
  /**
   * The close-up after a won fight. It builds only while the ronin stands
   * still and out of danger, and any step or blow lets it go for this cast.
   */
  /**
   * The camera's choreography for a vigil, measured from the footage: two
   * quick punch-ins as the echoes stand guard, a third as they fall apart,
   * a small settle back, then a slow creep. `t` counts from the rally.
   */
  shot(t: number) {
    const k = B.echo,
      fallen = k.vigil + k.dissolve + 0.2;
    let zoom = 1;
    for (const [at, span, factor] of [
      [1, 0.3, 1.62],
      [1.6, 0.17, 1.45],
      [fallen, 0.3, 1.62],
      [fallen + 0.87, 0.15, 0.91],
      [fallen + 4.1, 0.7, 1.08],
    ]) {
      // Each move eases out: it lunges, then lands.
      const p = clamp((t - at) / span, 0, 1);
      zoom *= factor ** (1 - (1 - p) ** 3);
    }
    return zoom;
  }
  afterglow(dt: number) {
    const skill = B.echo;
    if (this.after >= 0) {
      this.after += dt;
      if (this.after >= skill.dissolve + skill.afterglow + 1) {
        this.after = -1;
        this.remains = [];
      }
    }
    // Only a vigil or its afterglow needs to know whether the ronin is at rest.
    const watching = this.settle >= 0 || this.after >= 0 || this.lens > 0;
    const calm =
      watching &&
      this.mode === "playing" &&
      this.state === "idle" &&
      Math.hypot(this.velocity.x, this.velocity.z) < 0.05 &&
      !this.inCombat;
    this.still = calm ? this.still + dt : 0;
    if (!calm && this.zoom > 1.05) this.broken = true;
    // Where the shot stands: counted from the rally, through the afterglow.
    let t = -1;
    if (this.settle >= 0 && this.age >= 0) t = this.age - this.settle;
    else if (this.after >= 0 && this.after < skill.dissolve + skill.afterglow)
      t = skill.vigil + this.after;
    const holding = t >= 0 && !this.broken && this.still >= 0.35;
    if (holding) {
      this.zoom = this.shot(t);
      this.pull = 0;
    } else if (this.zoom > 1) {
      // Let go fast and smooth: the footage pulls out in about a fifth of a
      // second, quickest in the middle of the move.
      if (!this.pull) {
        this.pull = this.zoom;
        this.pulled = 0;
      }
      this.pulled += dt;
      const p = ease(this.pulled / B.echo.pullBack);
      this.zoom = Math.exp(Math.log(this.pull) * (1 - p));
      if (p >= 1) {
        this.zoom = 1;
        this.pull = 0;
      }
    }
    this.lens = Math.log(this.zoom) / Math.log(B.echo.closeZoom);
  }
  enemies = spawns.map((p, i) => haunted(enemy(p, i)));
  defeated: number[] = [];
  /** Arrows in flight: the archers' and the daimyo's ash arrows. */
  arrows: Arrow[] = [];
  /** The element bound to the weapon, seconds it still holds, and the wait after. */
  element: Element | null = null;
  bound = 0;
  rebind = 0;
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
  /** Real seconds of slow motion left after the blow that ended a fight. */
  slowmo = 0;
  /** The ronin's own body once he has fallen. */
  body: Ragdoll | undefined = undefined;
  constructor(
    public move: (p: V, x: number, z: number) => void,
    public event: EventFn = () => {},
    save?: Save,
    hero: HeroId = "ronin",
  ) {
    // The bridge north is sealed until the Ash Guardian falls.
    const free = move;
    this.move = (q, x, z) => {
      free(q, x, z);
      if (q.z < bridge.z1 && this.sealed) q.z = bridge.z1;
    };
    this.p = player(hero);
    if (save && valid(save)) {
      this.p = { ...save.player };
      this.checkpoint = save.checkpointId;
      this.defeated = [...save.defeatedIds];
      this.enemies = this.enemies.filter((e) => !this.defeated.includes(e.id));
      this.rouse();
      if (this.defeated.includes(11)) this.mode = "won";
    }
  }
  /** The chosen fighter's weapon and footwork. */
  get kit() {
    return heroes[this.p.id as HeroId] ?? heroes.ronin;
  }
  get sealed() {
    return !this.defeated.includes(5);
  }
  /**
   * Foes that appear as the story moves on: the Guardian once the valley's
   * five have fallen, the fortress and its daimyo once the Guardian has.
   */
  rouse() {
    const d = this.defeated,
      have = (id: number) =>
        d.includes(id) || this.enemies.some((e) => e.id === id);
    if (d.filter((i) => i < 5).length === 5 && !have(5))
      this.enemies.push(enemy(altar, 5));
    if (!d.includes(5)) return;
    for (const s of fortSpawns)
      if (!have(s.id)) this.enemies.push(enemy(s.at, s.id));
    if (!have(11)) this.enemies.push(enemy(daimyoHome, 11));
  }
  get near() {
    return lamps.findIndex(
      (s, i) => dist(s, this.p) <= 2.48 && (i < 4 || !this.sealed),
    );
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
  /** The inscribed stone the ronin stands close enough to read, or -1. */
  get readable() {
    if (this.training || this.mode !== "playing") return -1;
    return inscriptions.findIndex((s) => dist(s, this.p) <= B.readReach);
  }
  get inCombat() {
    return this.enemies.some(
      (enemy) =>
        enemy.hp > 0 &&
        !asleep(enemy) &&
        (dist(enemy, this.p) < 4 ||
          (enemy.phase !== "return" &&
            dist(enemy, this.p) <= B[enemy.type].aggro &&
            clearPath(enemy, this.p))),
    );
  }
  get guidance() {
    const exhausted =
      this.p.hp < 40 || (this.p.rations === 0 && this.p.hunger < 25);
    const candidates = exhausted
      ? lamps.filter((_, i) => i < 4 || !this.sealed)
      : this.enemies.filter((e) => e.hp > 0);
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
        : !("type" in target)
          ? "Lentera"
          : target.type === "boss"
            ? "Ash Guardian"
            : target.type === "daimyo"
              ? "Daimyo Terkutuk"
              : target.type === "archer"
                ? "Pemanah roh"
                : "Roh terdekat",
    };
  }
  get invincible() {
    const roll = this.kit.dodge;
    return (
      this.hurtGrace > 0 ||
      (this.state == "dodge" &&
        this.elapsed >= roll.start &&
        this.elapsed < roll.start + roll.active)
    );
  }
  snapshot(): Save {
    const player = { ...this.p };
    if (this.mode == "won") Object.assign(player, start);
    return {
      schemaVersion: 3,
      timestamp: Date.now(),
      checkpointId: this.mode == "won" ? 0 : this.checkpoint,
      player,
      defeatedIds: [...this.defeated],
      quest: quest(this.defeated),
    };
  }
  press(a: Action) {
    if (this.mode == "playing") {
      this.queue = a;
      this.ttl = B.inputBuffer;
    }
  }
  /**
   * Bind an element to the weapon at once, mid-swing or not: it costs
   * stamina, holds for a while, and then needs time before the next.
   */
  bind(kind: Element) {
    const p = this.p;
    if (this.mode !== "playing") return;
    if (this.bound > 0 || this.rebind > 0) return this.event("unready", p);
    if (p.stamina < elements.cost) return this.event("tired", p);
    p.stamina -= elements.cost;
    this.staminaDelay = B.staminaRecoveryDelay;
    this.element = kind;
    this.bound = elements.time;
    this.event("bind", p, ["api", "petir", "es", "cahaya"].indexOf(kind));
  }
  /** What the bound element does to a foe the fighter's own blow just struck. */
  infuse(e: Enemy, blow: "light" | "heavy") {
    const p = this.p;
    if (!this.element || this.bound <= 0) return;
    if (this.element === "cahaya") {
      const n = Math.min(100 - p.hp, elements.mend[blow]);
      if (n > 0) {
        p.hp += n;
        this.event("mend", p, n);
      }
      return;
    }
    if (this.element === "petir") {
      const next = this.enemies
        .filter(
          (o) =>
            o !== e &&
            o.hp > 0 &&
            !veiled(o) &&
            o.phase !== "return" &&
            dist(o, e) <= elements.chain.reach,
        )
        .sort((a, b) => dist(a, e) - dist(b, e))[0];
      if (next) {
        this.event("chain", e, next.id);
        this.damage(
          next,
          Math.round(this.kit[blow].power * elements.chain.share),
          e,
          "light",
          "zap",
        );
      }
      return;
    }
    if (e.hp <= 0) return;
    if (this.element === "api") {
      if (e.burn <= 0) e.burnTick = elements.burn.tick;
      e.burn = elements.burn.tick * elements.burn.ticks;
    } else {
      e.chill = elements.chill.time;
      this.event("chill", e);
    }
  }
  hurt(n: number, from?: V) {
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
      this.collapse(from, n);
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
    let skill = this.kit[a];
    if (p.stamina < skill.cost) return this.event("tired", p);
    // A light cut pressed as the last one ends chains into the next stroke.
    this.combo = a === "light" && this.chain > 0 ? (this.combo + 1) % 3 : 0;
    this.chain = 0;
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
            !veiled(e) &&
            dist(e, p) < this.kit[a].reach + 0.5 &&
            clearPath(p, e),
        )
        .sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (target) this.dir = unit(target.x - p.x, target.z - p.z);
    }
    this.event(a, p, a === "light" ? this.combo : undefined);
  }
  strike(a: "light" | "heavy") {
    let s = this.kit[a],
      p = this.p;
    // The monk's heavy blow spins the staff all the way round.
    const round = a === "heavy" && this.kit.heavy.round;
    if (this.elapsed + 1e-8 < s.start || this.elapsed >= s.start + s.active)
      return;
    for (let e of [...this.enemies]) {
      let d = dist(e, p);
      if (
        e.hp <= 0 ||
        this.hit.has(e.id) ||
        e.phase === "return" ||
        veiled(e) ||
        d > s.reach ||
        !clearPath(p, e) ||
        (!round &&
          (e.x - p.x) * this.dir.x + (e.z - p.z) * this.dir.z < 0.12 * d)
      )
        continue;
      this.hit.add(e.id);
      // The third cut of a chain lands harder and throws a spirit down.
      const finisher = a === "light" && this.combo === 2;
      this.damage(
        e,
        s.power * (finisher ? B.finisher : 1) + this.damageBonus,
        p,
        finisher ? "heavy" : a,
      );
      if (finisher && e.hp > 0) this.topple(e, p);
      this.infuse(e, a);
    }
  }
  /** The blow that ends a fight throws the body: a ragdoll seeded from its last pose. */
  fell(
    e: Enemy,
    away: V,
    impact: "light" | "heavy" | "echo",
    facing: V = e.dir,
  ) {
    const role = roleOf(e),
      scale = scaleOf(role),
      // The body starts already thrown back from where the blow came.
      rig = pose(role, {
        t: 0,
        walk: 0,
        gait: 0,
        hit: 1,
        hitFrom: toward(e.dir, -away.x, -away.z),
      }),
      joints = place(rig.joints, e, e.dir, scale, height(e.x, e.z)),
      heavy = big(e) ? 0.45 : 1,
      force = B.ragdoll.push[impact] * heavy,
      // Struck on the flank, the body turns as it goes down.
      flank = facing.x * away.z - facing.z * away.x;
    e.body = new Ragdoll(
      joints,
      { x: away.x * force, y: B.ragdoll.lift, z: away.z * force },
      scale,
      flank * B.ragdoll.twist * heavy,
    );
  }
  /**
   * The ronin falls. Struck down, he is thrown away from the blow and turned
   * by it if it caught him side-on; starved, he folds where he stands.
   */
  collapse(from?: V, force = 0) {
    const p = this.p,
      facing = this.visualDir,
      away = from
        ? unit(p.x - from.x, p.z - from.z)
        : pos(-facing.x, -facing.z),
      push = from ? Math.min(B.ragdoll.push.heavy, 1.6 + force * 0.08) : 0.5,
      flank = facing.x * away.z - facing.z * away.x,
      rig = pose("hero", {
        twin: this.p.id === "kunoichi",
        t: 0,
        walk: 0,
        gait: 0,
        hit: 1,
        hitFrom: toward(facing, -away.x, -away.z),
      });
    this.mode = "dead";
    this.state = "dead";
    this.body = new Ragdoll(
      place(rig.joints, p, facing, scaleOf("hero"), height(p.x, p.z)),
      { x: away.x * push, y: from ? B.ragdoll.lift : 0.2, z: away.z * push },
      scaleOf("hero"),
      from ? flank * B.ragdoll.twist : 0,
    );
    this.event("death", p);
  }
  /**
   * How fast the world runs against the clock: slowed right after the last
   * foe of a fight falls, easing back to full speed. Only the rate at which
   * fixed steps are taken changes, so the simulation stays deterministic.
   */
  pace() {
    const k = B.slowmo;
    if (this.slowmo <= 0) return 1;
    const back = Math.min(1, this.slowmo / k.ease);
    return 1 - (1 - k.rate) * back * back;
  }
  /** Others already committed to a strike on the ronin. */
  attackers(except: Enemy) {
    return this.enemies.filter(
      (o) => o !== except && o.hp > 0 && o.phase === "wind",
    ).length;
  }
  /** A spirit waiting its turn keeps its distance and circles the ronin. */
  circle(e: Enemy, d: number) {
    e.phase = "circle";
    const toward = e.dir,
      radial = clamp((d - B.circle.radius) * 1.6, -1, 1),
      way = unit(
        -toward.z * e.orbit * 0.8 + toward.x * radial,
        toward.x * e.orbit * 0.8 + toward.z * radial,
      ),
      stride = B.spirit.speed * B.circle.pace * B.step * this.thaw(e),
      before = pos(e.x, e.z);
    this.move(e, way.x * stride, way.z * stride);
    // Blocked by a trunk or a rock: circle the other way.
    if (dist(before, e) < stride * 0.3) e.orbit = -e.orbit;
  }
  damage(
    e: Enemy,
    power: number,
    source: V = this.p,
    impact: "light" | "heavy" | "echo" = "light",
    /** An element's wound: no hitstop, no stagger, its own event. */
    quiet?: "burn" | "zap",
  ) {
    if (
      e.hp <= 0 ||
      e.phase === "return" ||
      veiled(e) ||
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
    // The daimyo takes up his arrows at two thirds, and rages at one third.
    if (e.type === "daimyo" && e.hp > 0)
      while (e.stage < 2 && e.hp <= e.max * B.daimyo.stages[e.stage]) {
        e.stage++;
        e.enraged = e.stage === 2;
        this.event("stage", e, e.stage);
      }
    const away = unit(e.x - source.x, e.z - source.z);
    const force = quiet ? 0 : B.knockback[impact] * (big(e) ? 0.25 : 1);
    e.recoil = pos(away.x * force, away.z * force);
    if (!quiet) this.hitstop = Math.max(this.hitstop, B.hitstop[impact]);
    e.flash = quiet ? 0.06 : 0.13;
    this.event(quiet ?? "hit", e, power);
    // A downed spirit takes the blow where it lies; nothing keeps it down longer.
    if (e.hp > 0 && e.type === "spirit" && !quiet) e.riposte = true;
    if (e.hp > 0 && !big(e) && e.phase !== "down" && !quiet) {
      if (impact !== "echo" || !this.topple(e, source)) {
        e.phase = "stagger";
        e.timer = B.spiritStagger;
      }
    }
    if (e.hp == 0) {
      // The body falls onto its back, away from the blow that ended it,
      // turning if the blow caught it side-on.
      const facing = e.dir;
      e.dir = pos(-away.x, -away.z);
      this.fell(e, away, impact, facing);
      this.defeated.push(e.id);
      // The last foe of a fight falls slowed, unless an echo owns the moment.
      if (
        this.age < 0 &&
        !this.enemies.some(
          (o) =>
            o !== e && o.hp > 0 && !asleep(o) && dist(o, p) < B.slowmo.range,
        )
      )
        this.slowmo = B.slowmo.length;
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
      if (e.type === "daimyo") {
        this.mode = "won";
        this.arrows = [];
        this.event("won", p);
      } else if (e.type === "boss") {
        // The seal on the bridge breaks and the fortress wakes.
        this.rouse();
        this.event("seal", pos(0, bridge.z1));
      } else if (e.id < 5 && this.defeated.filter((i) => i < 5).length === 5) {
        this.rouse();
        this.hit.add(5);
        this.event("boss", altar);
      }
    }
  }
  /** How fast a foe's clock runs: frost slows it. */
  thaw(e: Enemy) {
    return e.chill > 0 ? elements.chill.pace : 1;
  }
  ai(e: Enemy, hold = false) {
    // Fire wounds on its own clock; a burning foe can fall to it.
    e.chill = Math.max(0, e.chill - B.step);
    if (e.burn > 0) {
      e.burn -= B.step;
      e.burnTick -= B.step;
      if (e.burnTick <= 1e-9) {
        e.burnTick += elements.burn.tick;
        this.damage(e, elements.burn.power, e, "light", "burn");
        if (e.hp <= 0) return;
      }
    }
    let t = B.step * this.thaw(e),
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
    e.cool = Math.max(0, e.cool - t);
    e.patience = Math.max(0, e.patience - t);
    e.poise = Math.max(0, e.poise - t);
    if (e.phase === "down") {
      if (e.timer > 0) return;
      // Back on its feet, it cannot be thrown again for a moment.
      e.phase = "idle";
      e.timer = 0;
      e.poise = B.knockdown.poise;
    }
    if (hold) return;
    // A haunt keeps to its place until the ronin comes near, then shows itself.
    if (asleep(e)) {
      const grave = e.phase === "dormant";
      if (d > (grave ? B.lair.wake : B.ambush.reach)) return;
      e.dir = unit(p.x - e.x, p.z - e.z);
      e.phase = grave ? "rise" : "stir";
      e.timer = grave ? B.lair.rise : B.ambush.stir;
      this.event(grave ? "rise" : "ambush", e);
      return;
    }
    if (e.phase === "rise" || e.phase === "stir") {
      e.dir = unit(p.x - e.x, p.z - e.z);
      if (e.timer > 0) return;
      if (e.phase === "stir") {
        e.phase = "lunge";
        e.timer = B.ambush.dash;
        return;
      }
      this.hunt(e);
    }
    // Out of the bamboo in one rush, then it fights like any spirit.
    if (e.phase === "lunge") {
      if (e.timer > 0 && d > B.ambush.close) {
        e.dir = unit(p.x - e.x, p.z - e.z);
        const step = B.ambush.speed * t;
        this.move(e, e.dir.x * step, e.dir.z * step);
        return;
      }
      this.hunt(e);
    }
    if (
      (e.phase === "chase" || e.phase === "circle") &&
      (d > def.aggro + B.enemyDisengageMargin ||
        dist(e, e.home) >
          (e.type === "boss"
            ? B.bossLeash
            : e.type === "daimyo"
              ? B.daimyoLeash
              : B.spiritLeash) ||
        e.trail.length >= 64)
    ) {
      e.phase = "return";
    }
    if (e.phase === "return") {
      const homeDistance = dist(e, e.home);
      if (homeDistance <= 0.15) {
        e.hp = e.max;
        e.riposte = false;
        e.enraged = false;
        e.stage = 0;
        e.dash = 0;
        e.phase = rest(e);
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
    // A lunge in flight: the daimyo crosses the ground in a straight line and
    // cuts whatever it passes, once.
    if (e.phase === "dash") {
      const step = Math.min(e.dash, t) * B.lunge.speed;
      e.dash = Math.max(0, e.dash - t);
      this.move(e, e.dir.x * step, e.dir.z * step);
      if (!e.struck && dist(e, p) <= B.lunge.radius + 0.35) {
        e.struck = true;
        this.hurt(B.lunge.power, e);
      }
      if (e.dash <= 0) {
        e.phase = "recover";
        e.timer = B.lunge.rest * (e.enraged ? B.daimyo.rageRest : 1);
      }
      return;
    }
    // An archer's aim follows the ronin, then holds still just before it looses.
    if (e.phase === "aim") {
      if (e.timer > B.arrow.lock) e.dir = unit(p.x - e.x, p.z - e.z);
      if (e.timer <= 0) {
        this.loose(e, e.dir, B.arrow.power, false);
        e.phase = "recover";
        e.timer = B.arrow.rest;
      }
      return;
    }
    if (e.phase == "wind") {
      if (e.timer <= 0 && e.pattern === "lunge") {
        e.phase = "dash";
        e.dash = B.lunge.reach / B.lunge.speed;
        e.struck = false;
        this.event("lunge", e);
        return;
      }
      if (e.timer <= 0 && e.pattern === "volley") {
        this.volley(e);
        e.phase = "recover";
        e.timer = a.rest * (e.enraged ? B.daimyo.rageRest : 1);
        return;
      }
      if (e.timer <= 0) {
        this.event("impact", e, a.radius);
        if (
          d <= a.radius &&
          clearPath(e, p) &&
          (e.pattern == "pulse" ||
            (p.x - e.x) * e.dir.x + (p.z - e.z) * e.dir.z >= d * 0.05)
        )
          this.hurt(a.power, e);
        e.phase = "recover";
        e.timer =
          a.rest *
          (!e.enraged
            ? 1
            : e.type === "daimyo"
              ? B.daimyo.rageRest
              : B.boss.rageRest);
      }
      return;
    }
    if (e.phase == "recover" && e.timer > 0) return;
    // The daimyo keeps to his courtyard: the duel begins inside the inner
    // gate, and once begun a roll back through it does not end it.
    const watched =
      e.type !== "daimyo" || e.phase !== "idle" || inCourt(p.x, p.z);
    if (d <= def.aggro && clearPath(e, p) && watched) {
      e.patience = B.losPatience;
      e.seen = pos(p.x, p.z);
    } else {
      // A hunter that loses sight searches the last sighting before giving up,
      // so stepping behind one trunk no longer resets an entire fight.
      const searching =
        e.patience > 0 &&
        (e.phase === "chase" ||
          e.phase === "stagger" ||
          e.phase === "circle") &&
        d <= def.aggro + B.enemyDisengageMargin &&
        watched;
      if (!searching) {
        if (
          e.phase === "chase" ||
          e.phase === "stagger" ||
          e.phase === "circle"
        )
          e.phase = "return";
        // The daimyo never waits outside his courtyard: he goes back to it.
        else
          e.phase =
            e.type === "daimyo" && dist(e, e.home) > 0.5 ? "return" : "idle";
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
    if (e.type === "archer") return this.shoot(e, d);
    // One spirit strikes at a time; the rest wait their turn at a distance.
    const waiting = e.type === "spirit" && this.attackers(e) >= B.attackers,
      pattern = waiting ? null : this.choose(e, d);
    if (waiting && d < B.circle.radius + 0.9) this.circle(e, d);
    else if (pattern) {
      e.phase = "wind";
      e.pattern = pattern;
      e.timer = e.riposte ? B.claw.riposte : B[e.pattern].wind;
      if (e.riposte) this.event("riposte", e);
      e.riposte = false;
      this.event("wind", e);
    } else {
      e.phase = "chase";
      if (dist(e, e.trail.at(-1) ?? e.home) >= 0.75) {
        e.trail.push(pos(e.x, e.z));
      }
      this.advance(e, def.speed * t);
    }
  }
  /** The blow a foe in reach starts now, or null to keep closing in. */
  choose(e: Enemy, d: number): Pattern | null {
    if (e.type === "spirit") return d <= 1.52 ? "claw" : null;
    if (e.type === "boss")
      return d > 2.35
        ? null
        : e.enraged
          ? (["sweep", "claw", "pulse"] as const)[e.turn++ % 3]
          : e.turn++ % 2
            ? "pulse"
            : "sweep";
    // The daimyo cuts up close, lunges across the middle distance, and once
    // he has taken up his arrows answers distance with a fan of them. In his
    // rage he follows a sweep with a lunge even up close.
    if (d <= 2.7) return e.stage === 2 && e.turn++ % 2 ? "lunge" : "nodachi";
    if (e.cool > 0) return null;
    if (d <= 6.5) {
      e.cool = 2.4;
      return "lunge";
    }
    if (e.stage >= 1 && d <= B.volley.radius - 1) {
      e.cool = 3;
      return "volley";
    }
    return null;
  }
  /**
   * An archer holds the middle distance: it backs away from a ronin who
   * comes close, walks in on one who stays far, and between the two it aims.
   * Backed against a wall it shoots from where it stands.
   */
  shoot(e: Enemy, d: number) {
    const k = B.archer;
    if (d < k.near) {
      const face = e.dir,
        before = pos(e.x, e.z),
        step = k.speed * B.step * this.thaw(e);
      e.phase = "kite";
      e.dir = pos(-face.x, -face.z);
      this.advance(e, step);
      e.dir = face;
      if (dist(before, e) < step * 0.3) this.aim(e);
      return;
    }
    if (d > k.far) {
      e.phase = "chase";
      if (dist(e, e.trail.at(-1) ?? e.home) >= 0.75)
        e.trail.push(pos(e.x, e.z));
      this.advance(e, k.speed * B.step * this.thaw(e));
      return;
    }
    this.aim(e);
  }
  aim(e: Enemy) {
    e.phase = "aim";
    e.timer = B.arrow.aim;
    this.event("aim", e);
  }
  /** An arrow leaves the bow (or the daimyo's blade) along `dir`. */
  loose(from: V, dir: V, power: number, ash: boolean) {
    this.arrows.push({
      x: from.x + dir.x * 0.6,
      z: from.z + dir.z * 0.6,
      dir: pos(dir.x, dir.z),
      life: B.arrow.range / B.arrow.speed,
      power,
      ash,
      grazed: false,
    });
    this.event("loose", from);
  }
  /** The daimyo's fan of ash arrows, centred on where the ronin stands. */
  volley(e: Enemy) {
    const v = B.volley,
      base = Math.atan2(e.dir.z, e.dir.x);
    for (let k = 0; k < v.arrows; k++) {
      const a = base + (k / (v.arrows - 1) - 0.5) * 2 * v.spread;
      this.loose(e, pos(Math.cos(a), Math.sin(a)), v.power, true);
    }
    this.event("volley", e);
  }
  /**
   * Arrows fly straight until they find the ronin, a wall, a trunk or the
   * end of their flight. One that passes through a roll is spent.
   */
  fly() {
    const t = B.step,
      p = this.p;
    this.arrows = this.arrows.filter((a) => {
      a.x += a.dir.x * B.arrow.speed * t;
      a.z += a.dir.z * B.arrow.speed * t;
      a.life -= t;
      if (a.life <= 0) return false;
      if (objects.some((o) => dist(o, a) < o.r)) {
        this.event("thunk", a);
        return false;
      }
      if (a.grazed || dist(a, p) > 0.5 || this.mode !== "playing") return true;
      if (this.invincible) {
        a.grazed = true;
        return true;
      }
      this.hurt(a.power, pos(a.x - a.dir.x, a.z - a.dir.z));
      this.event("pierce", a);
      return false;
    });
  }
  /**
   * A haunt that has shown itself knows where the ronin stands, so it goes
   * after him even with a grave or a clump between them.
   */
  hunt(e: Enemy) {
    e.phase = "chase";
    e.timer = 0;
    e.seen = pos(this.p.x, this.p.z);
    e.patience = B.losPatience;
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
      alpha,
      p: { ...this.p, ...blend(this.p) },
      enemies: this.enemies.map((enemy) => ({ ...enemy, ...blend(enemy) })),
      shades: this.shades.map((shade) => ({ ...shade, ...blend(shade) })),
      arrows: this.arrows.map((arrow) => ({ ...arrow, ...blend(arrow) })),
    });
  }
  step(x = 0, z = 0) {
    if (this.mode === "playing" && this.hitstop > 0) {
      this.hitstop--;
      this.previous.clear();
      return;
    }
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) {
        enemy.deathAge = Math.min(
          B.corpse.linger + B.corpse.fade,
          enemy.deathAge + B.step,
        );
        enemy.body?.step();
      }
    }
    this.body?.step();
    if (this.mode != "playing") return;
    this.previous.clear();
    for (const entity of [
      this.p,
      ...this.enemies,
      ...this.shades,
      ...this.arrows,
    ]) {
      this.previous.set(entity, pos(entity.x, entity.z));
    }
    const dt = B.step,
      p = this.p,
      m = unit(x, z);
    const strength = Math.min(1, Math.hypot(x, z));
    this.hurtGrace = Math.max(0, this.hurtGrace - dt);
    this.chain = Math.max(0, this.chain - dt);
    this.staminaDelay = Math.max(0, this.staminaDelay - dt);
    this.companions();
    if (this.mode !== "playing") return;
    // A binding fades, then the weapon needs a moment before the next.
    this.rebind = Math.max(0, this.rebind - dt);
    if (this.bound > 0) {
      this.bound = Math.max(0, this.bound - dt);
      if (this.bound === 0) {
        this.rebind = elements.cool;
        this.event("unbind", p);
        this.element = null;
      }
    }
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
        this.collapse();
        return;
      }
    }
    if ((this.ttl -= dt) <= 0) this.queue = null;
    this.elapsed += dt;
    let a = this.state;
    if (a === "move" || a === "idle") {
      const kit = this.kit,
        top = this.walking && !this.inCombat ? B.walk : kit.speed,
        target = pos(m.x * top * strength, m.z * top * strength);
      const dx = target.x - this.velocity.x,
        dz = target.z - this.velocity.z;
      const change = Math.hypot(dx, dz);
      const limit =
        (kit.speed * dt) / (x || z ? B.accelerationTime : B.decelerationTime);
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
      const kit = this.kit;
      if (a === "dodge") {
        let n =
          Math.min(dt, kit.dodge.end - this.elapsed + dt) * kit.dodge.speed;
        this.move(p, this.dir.x * n, this.dir.z * n);
      } else this.strike(a);
      if (this.elapsed + 1e-8 >= kit[a].end) {
        this.state = "idle";
        if (a === "light") this.chain = B.comboWindow;
      } else if (
        a !== "dodge" &&
        this.queue === "dodge" &&
        this.elapsed >= kit[a].start + kit[a].active &&
        p.stamina >= kit.dodge.cost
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
    // Practice targets wait out the intro and the rift, though a fall still plays out.
    const hold =
      this.training &&
      (this.intro > 0 || (this.age >= 0 && this.age < B.echo.emerge));
    for (let e of this.enemies)
      if (e.hp > 0 && this.mode == "playing") this.ai(e, hold);
    if (this.mode === "playing") this.fly();
  }
}
