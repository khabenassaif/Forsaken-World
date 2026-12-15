export const B = {
  echo: {
    cost: 40,
    cooldown: 18,
    // The rift tears open toward the nearest foe and holds the echoes in its
    // light before they step out; it closes into a thin line behind them.
    anticipation: 0.3,
    appear: 0.74,
    form: 0.55,
    emerge: 2.1,
    riftClose: 0.75,
    riftReach: 1.7,
    // Spirits this close to the rift are thrown off their feet by its surge
    // and stay down until the echoes step out.
    riftRadius: 2.4,
    riftLie: 1.6,
    // Echoes look for foes this far from the ronin, until the release moment.
    range: 8.5,
    release: 8.6,
    // Quick cuts keep a spirit off balance; damage per second matches the
    // slower, heavier cuts they replaced.
    power: 10,
    reach: 1.7,
    interval: 0.95,
    // With nothing left to cut they keep vigil in front of the ronin, then
    // fall apart into glyphs that rest on the ground through the afterglow.
    ahead: 2,
    apart: 0.55,
    vigil: 2.8,
    vigilCut: 0.45,
    dissolve: 0.7,
    afterglow: 4.6,
    // The shot's closest magnification and how long it takes to let go.
    closeZoom: 3.8,
    pullBack: 0.22,
    // Height of the world the cinematic lens frames at its closest, and the
    // least width it keeps so a phone held upright still shows both sleeves.
    closeTraining: 2.5,
    closePlay: 2.8,
    closeWidth: 2.3,
  },
  step: 1 / 60,
  speed: 5.2,
  accelerationTime: 0.12,
  decelerationTime: 0.1,
  turnSpeed: 12,
  attackTurnSpeed: 28,
  cameraFollow: 8,
  cameraAhead: 0.22,
  traumaDecay: 1.7,
  recoilDuration: 0.1,
  regen: 22,
  staminaRecoveryDelay: 0.5,
  hunger: 0.15,
  starve: 2,
  heal: 42,
  feed: 32,
  rations: 3,
  // Souls buy permanent boons at a lantern. Chapter I yields 25 souls before
  // the Guardian, so escalating prices leave room for two deliberate choices.
  edgeCosts: [8, 14, 22],
  pouchCosts: [10, 18],
  xpPerLevel: 75,
  damagePerLevel: 4,
  spiritStagger: 0.18,
  // An echo strike or the rift surge knocks a spirit down. Once it stands
  // again it keeps its feet for a moment, so a fight is never a lock.
  knockdown: { fall: 0.22, lie: 0.75, rise: 0.38, poise: 0.9, push: 2.6 },
  // The fallen stay where they dropped before the valley takes them back.
  corpse: { fall: 0.45, linger: 28, fade: 1.6 },
  // The killing blow throws the body; the ground takes most of its slide.
  ragdoll: {
    gravity: 14,
    drag: 0.996,
    friction: 0.45,
    lift: 1.7,
    push: { light: 3.2, heavy: 4.8, echo: 2.6 },
    /** Spin, rad/s, from a blow that lands on the flank rather than the front. */
    twist: 4.5,
    /** Seconds the ronin's fall is shown before the ending card. */
    fallShown: 1.6,
  },
  /** The blow that ends a fight is shown slowed: real seconds, rate, ease back. */
  slowmo: { length: 0.75, rate: 0.3, ease: 0.3, range: 9 },
  hurtGrace: 0.32,
  hitstop: { light: 3, heavy: 5, echo: 1 },
  knockback: { light: 2.8, heavy: 4, echo: 1.8 },
  knockbackDecay: 14,
  enemySpacing: 0.95,
  // Only this many enemies strike at once; the others circle at a distance.
  attackers: 1,
  // Pose spring: how fast joints chase their pose and how much they overshoot.
  spring: { frequency: 19, damping: 0.62 },
  // Exploring, the ronin walks; near a foe, or when told to, he runs.
  walk: 1.8,
  // The valley is graded down to moonlight: colour kept, light kept.
  grade: { saturation: 0.42, gain: 0.62 },
  circle: { radius: 2.5, pace: 0.62 },
  // A light cut pressed within this window after the last chains into the
  // next stroke; the third lands harder and throws a spirit down.
  comboWindow: 0.32,
  finisher: 1.35,
  enemyDisengageMargin: 1,
  // A press is held this long so an action started late in a recovery still lands.
  inputBuffer: 0.28,
  // Cover breaks pursuit only after the hunter has searched the last sighting.
  losPatience: 1.6,
  spiritLeash: 10,
  bossLeash: 14,
  light: {
    cost: 15,
    power: 30,
    start: 0.12,
    active: 0.08,
    end: 0.4,
    reach: 2.45,
  },
  heavy: {
    cost: 32,
    power: 60,
    start: 0.3,
    active: 0.12,
    end: 0.75,
    reach: 2.85,
  },
  dodge: { cost: 24, start: 0.085, active: 0.1, end: 0.27, speed: 12 },
  // The first spirit teaches the cuts and falls to one heavy blow; the other
  // four take a heavy and a light, or a full chain of light cuts.
  spirit: { hp: 60, veteran: 90, xp: 25, souls: 5, speed: 2.12, aggro: 6.8 },
  // A haunt keeps to its place. The grave spirit wakes when the ronin comes
  // this near and takes this long to rise; while rising it cannot be cut.
  lair: { wake: 3.4, rise: 1.25 },
  // The bamboo spirit stirs (the warning), then dashes until it is this close.
  ambush: { reach: 3, stir: 0.55, speed: 7.2, dash: 0.42, close: 1.35 },
  // An inscribed stone can be read from this close.
  readReach: 1.75,
  // In its rage the Guardian follows each sweep with a claw and rests for
  // only `rageRest` of the usual time between blows.
  boss: { hp: 340, xp: 100, souls: 50, speed: 2.7, aggro: 12, rageRest: 0.6 },
  // A spirit cut but not felled answers sooner: its next claw winds up in
  // `riposte` seconds, still long enough to see and dodge.
  claw: { radius: 1.95, wind: 0.72, rest: 1.18, power: 16, riposte: 0.5 },
  pulse: { radius: 3.5, wind: 1.13, rest: 1.45, power: 31 },
  sweep: { radius: 2.7, wind: 0.7, rest: 1.05, power: 23 },
  // Archer spirits of the fortress keep their distance and shoot. The aim
  // follows the ronin until `lock` seconds before the release, then holds.
  archer: {
    hp: 50,
    xp: 30,
    souls: 6,
    speed: 2.5,
    aggro: 9,
    near: 3.6,
    far: 7.6,
  },
  arrow: { aim: 0.9, lock: 0.32, rest: 1.25, speed: 13, range: 11, power: 14 },
  // The Cursed Daimyo: a nodachi sweep up close, a lunge from the middle
  // distance, and from two thirds of his health a fan of ash arrows. Below a
  // third he rages and rests only `rageRest` of the usual time between blows.
  daimyo: {
    hp: 600,
    xp: 150,
    souls: 60,
    speed: 2.9,
    aggro: 11,
    rageRest: 0.62,
    stages: [2 / 3, 1 / 3],
  },
  nodachi: { radius: 3.05, wind: 0.9, rest: 1.15, power: 30 },
  lunge: {
    radius: 0.95,
    wind: 0.86,
    rest: 1.2,
    power: 30,
    reach: 6,
    speed: 17,
  },
  volley: {
    radius: 11,
    wind: 1.0,
    rest: 1.3,
    power: 13,
    arrows: 5,
    spread: 0.62,
  },
  daimyoLeash: 16,
};
/**
 * Elements a fighter can bind to the weapon for a while: fire burns what it
 * cuts, lightning leaps to the nearest other foe, frost slows a foe's whole
 * clock (its steps and its windups), holy light mends the fighter on each hit.
 */
export const elements = {
  cost: 25,
  /** Seconds a binding lasts, then seconds before another can be made. */
  time: 10,
  cool: 8,
  burn: { tick: 0.6, power: 6, ticks: 3 },
  chain: { reach: 4.2, share: 0.5 },
  chill: { time: 3, pace: 0.6 },
  mend: { light: 4, heavy: 8 },
};
export type Element = "api" | "petir" | "es" | "cahaya";
export const elementNames: Record<Element, string> = {
  api: "Api",
  petir: "Petir",
  es: "Es",
  cahaya: "Cahaya",
};
/**
 * The three fighters a player can choose. The ronin keeps the Chapter I
 * numbers. The monk's staff reaches further and his heavy blow spins all
 * the way round; the kunoichi's twin tanto are quick and her roll is long.
 */
export const heroes = {
  ronin: {
    name: "Ronin",
    weapon: "Katana",
    speed: B.speed,
    light: B.light,
    heavy: { ...B.heavy, round: false },
    dodge: B.dodge,
  },
  biksu: {
    name: "Biksu",
    weapon: "Tongkat",
    speed: 4.8,
    light: {
      cost: 16,
      power: 27,
      start: 0.15,
      active: 0.1,
      end: 0.46,
      reach: 2.95,
    },
    heavy: {
      cost: 36,
      power: 54,
      start: 0.34,
      active: 0.16,
      end: 0.86,
      reach: 3.2,
      round: true,
    },
    dodge: { cost: 26, start: 0.09, active: 0.1, end: 0.3, speed: 10.5 },
  },
  kunoichi: {
    name: "Kunoichi",
    weapon: "Tanto kembar",
    speed: 5.7,
    light: {
      cost: 11,
      power: 21,
      start: 0.08,
      active: 0.07,
      end: 0.3,
      reach: 2.1,
    },
    heavy: {
      cost: 28,
      power: 47,
      start: 0.22,
      active: 0.1,
      end: 0.6,
      reach: 2.45,
      round: false,
    },
    dodge: { cost: 18, start: 0.07, active: 0.15, end: 0.27, speed: 13.5 },
  },
};
export type HeroId = keyof typeof heroes;
