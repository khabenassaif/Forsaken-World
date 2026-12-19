/**
 * Forsaken World martial arts library. Original stylized keyframes based on
 * the reference sheet and pose sketches, not captured motion or a tutorial.
 * Angles are in degrees, offsets in metres, in each actor's forward frame.
 */
export interface MartialPose {
  lean: number;
  twist: number;
  turn: number;
  side: number;
  forward: number;
  lateral: number;
  lift: number;
  la: number;
  lf: number;
  ra: number;
  rf: number;
  latL: number;
  latR: number;
  lt: number;
  ls: number;
  rt: number;
  rs: number;
  spread: number;
}
export type PosePatch = Partial<MartialPose>;
export type Cue = [fraction: number, lead: MartialPose, partner: MartialPose];
export interface Routine {
  id: number;
  title: string;
  style: string;
  seconds: number;
  source: "sketch" | "list";
  paired: boolean;
  duel: boolean;
  gap: number;
  cues: Cue[];
  impacts: number[];
}
const base: MartialPose = {
  lean: 6,
  twist: 0,
  turn: 0,
  side: 0,
  forward: 0,
  lateral: 0,
  lift: 0,
  la: 42,
  lf: 146,
  ra: 20,
  rf: 139,
  latL: 0.16,
  latR: -0.16,
  lt: 24,
  ls: -9,
  rt: -18,
  rs: -3,
  spread: 0.12,
};
export const pose = (p: PosePatch = {}): MartialPose => ({ ...base, ...p });
const guard = pose();
const cover = pose({ la: 64, lf: 160, ra: 60, rf: 158, lean: -10 });
const reel = pose({
  lean: -25,
  turn: -18,
  la: 58,
  lf: 115,
  ra: 32,
  rf: 105,
  forward: -0.21,
  lt: 32,
  ls: -4,
  rt: -40,
  rs: 0,
});
const low = pose({
  lean: 16,
  la: 55,
  lf: 130,
  ra: 25,
  rf: 125,
  lt: 49,
  ls: -35,
  rt: 36,
  rs: -27,
  spread: 0.29,
});
const straight = pose({
  lean: 10,
  twist: 22,
  la: 32,
  lf: 127,
  ra: 94,
  rf: 93,
  latR: -0.04,
  lt: 42,
  ls: -8,
  rt: -33,
  rs: -6,
  forward: 0.36,
});
const leftStraight = pose({
  lean: 11,
  twist: -22,
  ra: 30,
  rf: 131,
  la: 94,
  lf: 93,
  latL: 0.04,
  lt: 37,
  ls: -8,
  rt: -28,
  rs: -5,
  forward: 0.26,
});
const load = pose({
  lean: 14,
  twist: -26,
  la: 42,
  lf: 135,
  ra: -22,
  rf: 75,
  lt: 32,
  ls: -18,
  rt: -26,
  rs: -8,
  forward: 0.03,
});
const upper = pose({
  lean: -13,
  twist: 20,
  la: 30,
  lf: 143,
  ra: 61,
  rf: 159,
  lt: 16,
  ls: -4,
  rt: -23,
  rs: -4,
  forward: 0.26,
});
const bodyShot = pose({
  lean: 24,
  twist: 23,
  la: 50,
  lf: 135,
  ra: 67,
  rf: 78,
  latR: -0.02,
  lt: 47,
  ls: -25,
  rt: 10,
  rs: -17,
  forward: 0.27,
});
const elbow = pose({
  lean: 9,
  twist: -22,
  la: 90,
  lf: 156,
  latL: 0.04,
  ra: 45,
  rf: 135,
  lt: 29,
  rt: -25,
  forward: 0.29,
});
const knee = pose({
  lean: -10,
  la: 60,
  lf: 114,
  ra: 58,
  rf: 128,
  lt: 102,
  ls: -26,
  rt: -5,
  rs: -3,
  forward: 0.25,
  spread: 0.07,
});
const kneeR = pose({ ...knee, lt: -6, ls: -3, rt: 105, rs: -26 });
const kick = pose({
  lean: -24,
  turn: -15,
  la: 25,
  lf: 116,
  ra: -28,
  rf: 65,
  lt: -4,
  ls: -3,
  rt: 99,
  rs: 93,
  forward: 0.16,
  spread: 0.06,
});
const calf = pose({ ...kick, lean: -13, rt: 57, rs: 51 });
const wind = pose({
  turn: -95,
  twist: -18,
  lean: 12,
  la: 68,
  lf: 99,
  latL: 0.72,
  ra: -20,
  rf: 75,
  lt: 31,
  rt: -27,
});
const spinArm = pose({
  turn: 265,
  twist: -12,
  lean: 4,
  ra: 91,
  rf: 92,
  latR: -0.45,
  la: 34,
  lf: 114,
  lt: 31,
  rt: -21,
  forward: 0.29,
});
const backKick = pose({
  lean: 33,
  turn: 180,
  la: 50,
  lf: 130,
  ra: 28,
  rf: 120,
  lt: -4,
  ls: -7,
  rt: -99,
  rs: -95,
  forward: 0.12,
});
const grab = pose({
  lean: 28,
  la: 85,
  lf: 98,
  ra: 85,
  rf: 98,
  latL: 0.16,
  latR: -0.16,
  lt: 39,
  ls: -25,
  rt: 3,
  rs: -14,
  forward: 0.48,
});
const shoot = pose({
  lean: 55,
  la: 70,
  lf: 90,
  ra: 70,
  rf: 90,
  lt: 72,
  ls: -78,
  rt: 32,
  rs: -55,
  forward: 0.78,
  spread: 0.11,
});
const kneel = pose({
  lean: 17,
  la: 50,
  lf: 102,
  ra: 45,
  rf: 90,
  lt: 79,
  ls: -85,
  rt: 42,
  rs: -65,
  spread: 0.18,
});
const down = pose({
  lean: -90,
  la: 80,
  lf: 120,
  ra: 60,
  rf: 140,
  lt: 112,
  ls: -37,
  rt: 80,
  rs: -15,
  spread: 0.22,
  forward: -0.32,
});
const flat = pose({
  lean: -92,
  la: 0,
  lf: 0,
  ra: 0,
  rf: 0,
  lt: 90,
  ls: 90,
  rt: 90,
  rs: 90,
  spread: 0.13,
  forward: -0.5,
});
const prone = pose({
  lean: 89,
  la: 85,
  lf: 5,
  ra: 80,
  rf: 7,
  lt: 86,
  ls: 90,
  rt: 92,
  rs: 85,
  spread: 0.18,
});
const sprawl = pose({
  lean: 79,
  la: 68,
  lf: 20,
  ra: 67,
  rf: 20,
  lt: -82,
  ls: -85,
  rt: -78,
  rs: -82,
  spread: 0.19,
  forward: 0.23,
});
const standup = pose({
  lean: 31,
  la: 50,
  lf: 115,
  ra: 46,
  rf: 122,
  lt: 76,
  ls: -58,
  rt: 51,
  rs: -39,
  forward: -0.14,
});
const clinched = pose({
  lean: 43,
  la: 59,
  lf: 106,
  ra: 55,
  rf: 105,
  lt: 35,
  ls: -27,
  rt: -3,
  rs: -12,
  forward: 0.27,
});
const lunge = pose({
  lean: 32,
  la: 80,
  lf: 104,
  ra: 78,
  rf: 103,
  lt: 66,
  ls: -42,
  rt: -37,
  rs: -24,
  forward: 0.52,
});
const fly = pose({
  lean: 12,
  la: 70,
  lf: 145,
  ra: 24,
  rf: 80,
  lt: 105,
  ls: -34,
  rt: -45,
  rs: -22,
  forward: 0.52,
  lift: 0.63,
});
const jumpPunch = pose({
  lean: 23,
  twist: 34,
  ra: 95,
  rf: 96,
  la: 27,
  lf: 126,
  lt: -14,
  ls: -55,
  rt: -29,
  rs: -39,
  forward: 0.48,
  lift: 0.48,
});
const spread = pose({
  lean: 14,
  la: 67,
  lf: 110,
  ra: 45,
  rf: 119,
  latL: 0.7,
  latR: -0.4,
  lt: 37,
  ls: -22,
  rt: 7,
  rs: -21,
  spread: 0.46,
});
const silat = pose({
  lean: 7,
  twist: -10,
  la: 83,
  lf: 160,
  latL: 0.32,
  ra: 50,
  rf: 104,
  latR: -0.34,
  lt: 52,
  ls: -42,
  rt: 47,
  rs: -39,
  spread: 0.51,
});
const silatPunch = pose({
  ...silat,
  lean: 13,
  twist: 26,
  ra: 96,
  rf: 94,
  latR: -0.06,
  la: 27,
  lf: 126,
  lt: 49,
  ls: -15,
  rt: -32,
  rs: -7,
  forward: 0.36,
  spread: 0.25,
});
const recover = pose({ forward: 0.08 });
const withTurn = (p: MartialPose, turn: number) => ({ ...p, turn });
const withOffset = (p: MartialPose, forward: number) => ({ ...p, forward });
const cues = (rows: [number, MartialPose, MartialPose?][]): Cue[] =>
  rows.map(([t, a, b]) => [t, a, b ?? guard]);
const combo = (
  rows: [number, MartialPose, MartialPose?][],
  endA = guard,
  endB = guard,
) => cues([[0, guard, guard], ...rows, [1, endA, endB]]);
const sketch = new Set([
  4, 5, 6, 9, 10, 12, 13, 14, 15, 17, 19, 21, 22, 23, 25, 27, 28, 29,
]);
const make = (
  id: number,
  title: string,
  style: string,
  seconds: number,
  poses: Cue[],
  impacts: number[],
  gap = 1.5,
  duel = false,
  paired = true,
): Routine => ({
  id,
  title,
  style,
  seconds,
  cues: poses,
  impacts,
  gap,
  duel,
  paired,
  source: sketch.has(id) ? "sketch" : "list",
});
const endSpin = withTurn(guard, 360);
export const routines: readonly Routine[] = [
  make(
    1,
    "Tendangan putar + tendangan rendah",
    "Kickboxing",
    2.5,
    combo(
      [
        [0.14, wind],
        [0.33, backKick, reel],
        [0.51, withTurn(low, 350), cover],
        [0.72, withTurn(calf, 360), reel],
      ],
      endSpin,
    ),
    [0.33, 0.72],
    1.57,
    true,
  ),
  make(
    2,
    "Serangan lutut lurus",
    "Muay Thai",
    1.5,
    combo(
      [
        [0.19, low],
        [0.48, knee, clinched],
        [0.64, knee, reel],
        [0.84, recover],
      ],
      guard,
    ),
    [0.48],
    1.14,
    true,
  ),
  make(
    3,
    "Uppercut + dua pukulan badan",
    "Tinju",
    2.35,
    combo([
      [0.16, load],
      [0.31, upper, reel],
      [0.47, low, cover],
      [0.59, bodyShot, clinched],
      [0.69, load, cover],
      [
        0.83,
        { ...bodyShot, ra: 38, rf: 128, la: 67, lf: 80, twist: -23 },
        reel,
      ],
    ]),
    [0.31, 0.59, 0.83],
    1.18,
    true,
  ),
  make(
    4,
    "Armbar dari guard",
    "Grappling",
    3.4,
    cues([
      [0, down, kneel],
      [0.18, { ...down, lt: 140, ls: 50, rt: 78, rs: 36 }, grab],
      [
        0.43,
        {
          ...down,
          lt: 153,
          ls: 108,
          rt: 125,
          rs: 72,
          la: 104,
          lf: 115,
          ra: 102,
          rf: 116,
          turn: 20,
        },
        { ...kneel, lean: 48, ra: 32, rf: 19, forward: 0.28 },
      ],
      [
        0.69,
        {
          ...down,
          lt: 148,
          ls: 104,
          rt: 131,
          rs: 75,
          la: 110,
          lf: 127,
          ra: 110,
          rf: 130,
        },
        { ...kneel, lean: 51, forward: 0.31, turn: -19 },
      ],
      [1, down, kneel],
    ]),
    [],
    0.97,
    false,
  ),
  make(
    5,
    "Bantingan + side control",
    "Gulat",
    3.5,
    combo([
      [0.18, grab, grab],
      [
        0.36,
        { ...lunge, turn: -42, forward: 0.63 },
        { ...reel, lean: -53, turn: 35, lift: 0.36, forward: 0.13 },
      ],
      [
        0.53,
        { ...kneel, turn: -66, forward: 0.82 },
        { ...flat, turn: 70, forward: 0.16 },
      ],
      [
        0.75,
        {
          ...prone,
          lean: 63,
          turn: -83,
          forward: 0.56,
          lt: 48,
          ls: -71,
          rt: -57,
          rs: -75,
        },
        { ...flat, turn: 70, forward: 0.16 },
      ],
      [0.85, kneel, standup],
    ]),
    [0.53],
    1.1,
  ),
  make(
    6,
    "Pukulan kanan + spinning backfist",
    "Striking",
    2.15,
    combo(
      [
        [0.14, load],
        [0.28, straight, reel],
        [0.42, withTurn(wind, 70), cover],
        [0.61, withTurn(spinArm, 275), reel],
        [0.78, withTurn(recover, 360), cover],
      ],
      endSpin,
    ),
    [0.28, 0.61],
    1.25,
    true,
  ),
  make(
    7,
    "Double leg takedown",
    "Gulat",
    2.6,
    combo([
      [0.17, low],
      [0.37, shoot, clinched],
      [
        0.55,
        { ...shoot, lean: 60, forward: 0.99 },
        { ...down, turn: 12, lift: 0.14, forward: -0.16 },
      ],
      [0.71, { ...kneel, forward: 0.99 }, { ...flat, forward: -0.39 }],
      [0.88, standup, standup],
    ]),
    [0.55],
    1.38,
  ),
  make(
    8,
    "Kontrol punggung",
    "Grappling",
    3.1,
    combo([
      [0.22, { ...grab, turn: -45, lateral: 0.55 }, { ...low, turn: 70 }],
      [
        0.48,
        {
          ...kneel,
          turn: 178,
          forward: 1.25,
          lateral: 0.11,
          la: 85,
          lf: 142,
          ra: 74,
          rf: 130,
        },
        { ...kneel, turn: 0, forward: 0.08 },
      ],
      [
        0.73,
        {
          ...kneel,
          turn: 180,
          forward: 1.22,
          la: 74,
          lf: 144,
          ra: 76,
          rf: 138,
        },
        { ...kneel, lean: 32 },
      ],
      [0.9, standup, standup],
    ]),
    [],
    1.1,
  ),
  make(
    9,
    "Knee + uppercut",
    "Muay Thai & tinju",
    2.0,
    combo([
      [0.16, low],
      [0.36, knee, clinched],
      [0.5, load, cover],
      [0.68, upper, reel],
      [0.87, recover, cover],
    ]),
    [0.36, 0.68],
    1.18,
    true,
  ),
  make(
    10,
    "Lutut beruntun dari clinch",
    "Muay Thai",
    2.5,
    combo([
      [0.16, grab, clinched],
      [0.32, knee, clinched],
      [0.46, grab, clinched],
      [0.61, kneeR, clinched],
      [0.75, grab, clinched],
      [0.89, knee, reel],
    ]),
    [0.32, 0.61, 0.89],
    0.96,
    true,
  ),
  make(
    11,
    "Rangkaian kontrol ground",
    "Grappling",
    3.8,
    cues([
      [0, kneel, down],
      [
        0.23,
        {
          ...kneel,
          forward: 0.46,
          spread: 0.36,
          la: 73,
          lf: 114,
          ra: 73,
          rf: 114,
        },
        down,
      ],
      [
        0.46,
        { ...kneel, forward: 0.46, lean: 43, ra: 80, rf: 36, la: 70, lf: 121 },
        flat,
      ],
      [0.64, { ...kneel, forward: 0.44, lean: 13, ra: 141, rf: 125 }, cover],
      [
        0.8,
        {
          ...down,
          turn: 90,
          lateral: 0.39,
          forward: 0.43,
          la: 105,
          lf: 110,
          lt: 132,
          ls: 68,
        },
        down,
      ],
      [1, kneel, down],
    ]),
    [0.64],
    0.85,
  ),
  make(
    12,
    "Double leg ke single leg",
    "Gulat",
    2.8,
    combo([
      [0.19, low],
      [0.37, shoot, { ...low, lean: 27 }],
      [
        0.55,
        {
          ...shoot,
          turn: -15,
          lateral: 0.18,
          la: 62,
          lf: 143,
          ra: 83,
          rf: 116,
        },
        { ...low, rt: 82, rs: -28, lean: 14 },
      ],
      [0.77, { ...kneel, forward: 0.54 }, cover],
      [0.89, standup, guard],
    ]),
    [],
    1.27,
  ),
  make(
    13,
    "Lead elbow",
    "Muay Thai",
    1.45,
    combo([
      [0.21, low, { ...grab, forward: 0.26 }],
      [0.49, elbow, reel],
      [0.72, withOffset(cover, 0.16), cover],
    ]),
    [0.49],
    1.2,
    true,
  ),
  make(
    14,
    "Sprawl",
    "Gulat",
    2.5,
    combo([
      [0.23, low, shoot],
      [0.45, sprawl, { ...kneel, lean: 49, forward: 0.55 }],
      [0.69, { ...sprawl, lean: 67 }, { ...kneel, lean: 25, forward: 0.4 }],
      [0.85, standup, standup],
    ]),
    [],
    1.42,
  ),
  make(
    15,
    "Spinning backfist + body kick",
    "Kickstriking",
    2.5,
    combo(
      [
        [0.16, wind],
        [0.39, spinArm, reel],
        [0.54, withTurn(low, 360), cover],
        [0.74, withTurn(kick, 360), reel],
      ],
      endSpin,
    ),
    [0.39, 0.74],
    1.45,
    true,
  ),
  make(
    16,
    "Spinning elbow + roundhouse",
    "Kickstriking",
    2.55,
    combo(
      [
        [0.15, wind],
        [0.36, withTurn({ ...elbow, twist: 25 }, 270), reel],
        [0.54, withTurn(low, 360), cover],
        [0.76, withTurn({ ...kick, turn: 65, latR: -0.22 }, 425), reel],
        [0.91, withTurn(recover, 360), cover],
      ],
      endSpin,
    ),
    [0.36, 0.76],
    1.44,
    true,
  ),
  make(
    17,
    "Flying knee",
    "Kickboxing",
    1.9,
    combo([
      [0.18, low],
      [0.44, fly, clinched],
      [0.59, { ...fly, lift: 0.38, forward: 0.61 }, reel],
      [0.77, standup, { ...down, forward: -0.4 }],
      [0.89, recover, standup],
    ]),
    [0.53],
    1.55,
    true,
  ),
  make(
    18,
    "Tendangan putar",
    "Kickboxing",
    1.9,
    combo(
      [
        [0.18, wind],
        [0.46, backKick, reel],
        [0.72, withTurn(standup, 320), cover],
      ],
      endSpin,
    ),
    [0.46],
    1.46,
    true,
  ),
  make(
    19,
    "Moonsault roh",
    "Gulat pertunjukan",
    3.0,
    cues([
      [0, guard, flat],
      [0.17, { ...low, turn: 180 }, flat],
      [
        0.36,
        {
          ...pose({
            turn: 180,
            lean: -85,
            lift: 0.92,
            la: 138,
            lf: 160,
            ra: 138,
            rf: 160,
            lt: 130,
            ls: 30,
            rt: 125,
            rs: 30,
          }),
          forward: 0.32,
        },
        flat,
      ],
      [
        0.55,
        {
          ...pose({
            turn: 180,
            lean: -230,
            lift: 0.97,
            la: 135,
            lf: 105,
            ra: 135,
            rf: 105,
            lt: 100,
            ls: 35,
            rt: 100,
            rs: 40,
          }),
          forward: 0.77,
        },
        flat,
      ],
      [
        0.7,
        { ...prone, lean: -280, turn: 180, forward: 0.97, lift: 0.1 },
        down,
      ],
      [0.85, standup, standup],
      [1, guard, guard],
    ]),
    [0.7],
    1.5,
  ),
  make(
    20,
    "Putaran terbang roh",
    "Gulat pertunjukan",
    2.7,
    combo(
      [
        [0.18, { ...low, turn: 45 }, kneel],
        [
          0.36,
          { ...kick, turn: 155, lift: 0.61, lt: 90, ls: 85, forward: 0.5 },
          kneel,
        ],
        [
          0.56,
          { ...kick, turn: 310, lift: 0.37, lt: 83, ls: 90, forward: 0.72 },
          down,
        ],
        [0.78, withTurn(standup, 360), standup],
      ],
      endSpin,
    ),
    [0.56],
    1.4,
  ),
  make(
    21,
    "Angkat + jatuhkan",
    "Gulat pertunjukan",
    3.2,
    combo([
      [0.19, grab, clinched],
      [
        0.4,
        { ...grab, lean: -6, forward: 0.53, la: 100, lf: 110, ra: 85, rf: 115 },
        { ...prone, lean: 85, turn: 80, lift: 0.64, forward: 0.3 },
      ],
      [
        0.63,
        { ...knee, forward: 0.55 },
        { ...down, turn: 30, lift: 0.22, forward: 0.03 },
      ],
      [0.78, recover, flat],
      [0.88, recover, standup],
    ]),
    [0.66],
    1.12,
  ),
  make(
    22,
    "Superman punch",
    "Gulat pertunjukan",
    1.85,
    combo([
      [0.18, low],
      [0.45, jumpPunch, reel],
      [0.59, { ...jumpPunch, lift: 0.25, forward: 0.57 }, reel],
      [0.79, standup, cover],
    ]),
    [0.49],
    1.43,
    true,
  ),
  make(
    23,
    "Spear roh",
    "Gulat pertunjukan",
    2.7,
    combo([
      [0.18, low],
      [
        0.41,
        { ...shoot, lean: 74, lift: 0.15, forward: 0.86 },
        { ...reel, lean: -48, forward: -0.24 },
      ],
      [0.61, { ...prone, forward: 1.08 }, { ...flat, forward: -0.33 }],
      [0.81, standup, standup],
    ]),
    [0.55],
    1.58,
  ),
  make(
    24,
    "Tangkis & kontrol",
    "Silat Melayu",
    2.1,
    combo([
      [0.24, cover, straight],
      [
        0.47,
        { ...silat, turn: 30, la: 98, lf: 103, ra: 78, rf: 118, forward: 0.42 },
        { ...grab, turn: -34 },
      ],
      [
        0.71,
        { ...silat, turn: 45, la: 58, lf: 126, ra: 70, rf: 82, forward: 0.4 },
        { ...low, lean: 30, turn: -60 },
      ],
      [0.88, silat, guard],
    ]),
    [],
    1.29,
  ),
  make(
    25,
    "Jatuhan depan",
    "Silat Melayu",
    2.8,
    combo([
      [0.22, silat, straight],
      [
        0.43,
        { ...lunge, la: 90, lf: 110, ra: 93, rf: 104, turn: 16, forward: 0.54 },
        { ...reel, lean: -33, rt: 87, rs: -15, lift: 0.09 },
      ],
      [
        0.63,
        { ...silat, forward: 0.49 },
        { ...down, turn: 29, forward: -0.24 },
      ],
      [0.88, silat, standup],
    ]),
    [0.63],
    1.32,
  ),
  make(
    26,
    "Sabetan balik roh",
    "Kali",
    1.7,
    combo([
      [0.23, spread, straight],
      [
        0.44,
        { ...straight, twist: 46, turn: 24, ra: 88, rf: 99, latR: 0.45 },
        reel,
      ],
      [0.72, { ...silat, turn: -15 }, cover],
    ]),
    [0.44],
    1.32,
    true,
  ),
  make(
    27,
    "Elbow drop",
    "Kali",
    2.0,
    combo([
      [0.18, silat, clinched],
      [
        0.42,
        { ...lunge, lean: 44, ra: 92, rf: 148, latR: -0.11, forward: 0.54 },
        { ...clinched, lean: 52, turn: -28 },
      ],
      [0.63, { ...silat, lean: 25, forward: 0.42 }, reel],
      [0.87, silat, cover],
    ]),
    [0.42],
    1.08,
    true,
  ),
  make(
    28,
    "Kuda-kuda depan + pukulan lurus",
    "Pencak silat",
    2.0,
    cues([
      [0, silat, guard],
      [0.22, { ...silat, twist: -24 }, guard],
      [0.48, silatPunch, reel],
      [0.72, { ...silat, forward: 0.22 }, cover],
      [1, silat, guard],
    ]),
    [0.48],
    1.31,
    true,
    false,
  ),
  make(
    29,
    "Sikap pasang rendah",
    "Pencak silat",
    2.8,
    cues([
      [0, guard, guard],
      [0.25, spread, guard],
      [0.53, silat, guard],
      [0.78, { ...silat, twist: 14, la: 46, lf: 120, ra: 82, rf: 158 }, guard],
      [1, guard, guard],
    ]),
    [],
    1.4,
    false,
    false,
  ),
  make(
    30,
    "Jurus seni tunggal",
    "Pencak silat",
    3.15,
    cues([
      [0, silat, guard],
      [0.2, { ...spread, turn: -36 }, guard],
      [0.43, { ...silat, turn: 45, la: 106, lf: 144, ra: 46, rf: 106 }, guard],
      [0.62, { ...silatPunch, turn: 10 }, guard],
      [0.82, { ...silat, turn: -14 }, guard],
      [1, silat, guard],
    ]),
    [],
    1.4,
    false,
    false,
  ),
];
export function routineById(id: number): Routine {
  return routines.find((r) => r.id === id) ?? routines[27];
}
export function sampleRoutine(
  r: Routine,
  phase: number,
): [MartialPose, MartialPose] {
  const t = Math.max(0, Math.min(1, phase));
  const i = r.cues.findIndex((c) => c[0] >= t);
  if (i <= 0) return [r.cues[0][1], r.cues[0][2]];
  const [a, b] = [r.cues[i - 1], r.cues[i]];
  const dt = b[0] - a[0],
    f = (t - a[0]) / dt;
  // Monotone cubic Hermite: continuous velocity without overshooting
  // authored silhouettes. Reversals have a genuine zero-velocity apex,
  // but advancing keyframes no longer introduce a stop at every cue.
  const slope = (j: number, side: 1 | 2, k: keyof MartialPose) => {
    if (j <= 0 || j >= r.cues.length - 1) return 0;
    const [l, m, n] = [r.cues[j - 1], r.cues[j], r.cues[j + 1]];
    const h0 = m[0] - l[0],
      h1 = n[0] - m[0],
      d0 = (m[side][k] - l[side][k]) / h0,
      d1 = (n[side][k] - m[side][k]) / h1;
    if (d0 * d1 <= 0) return 0;
    const w0 = 2 * h1 + h0,
      w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  };
  const blend = (side: 1 | 2) => {
    const p = a[side],
      q = b[side],
      result = { ...p };
    for (const k of Object.keys(p) as (keyof MartialPose)[]) {
      result[k] =
        (2 * f * f * f - 3 * f * f + 1) * p[k] +
        (f * f * f - 2 * f * f + f) * dt * slope(i - 1, side, k) +
        (-2 * f * f * f + 3 * f * f) * q[k] +
        (f * f * f - f * f) * dt * slope(i, side, k);
    }
    return result;
  };
  return [blend(1), blend(2)];
}
export function crossedImpact(r: Routine, from: number, to: number) {
  return r.impacts.some((t) => from < t && to >= t);
}

/** Offset the kinetic chain in seconds, independently of animation length.
 * Keep the original contact keys and footwork, including the throws. */
export function performancePose(
  r: Routine,
  phase: number,
): [MartialPose, MartialPose] {
  const t = Math.min(1, Math.max(0, phase)),
    raw = sampleRoutine(r, t);
  const since = (f: number) => (t - f) * r.seconds;
  const distance = Math.min(
    since(0),
    -since(1),
    ...r.impacts.map((f) => Math.abs(since(f))),
  );
  if (distance < 1e-6) return raw;
  const envelope = Math.sin(Math.PI * 0.5 * Math.min(1, distance / 0.132)) ** 2;
  const lead = sampleRoutine(r, t + (envelope * 0.049) / r.seconds);
  const trail = sampleRoutine(r, t - (envelope * 0.052) / r.seconds);
  const changed = raw.map((a, i) => {
    const b = { ...a },
      standing = Math.max(0, 1 - Math.abs(a.lean) / 68);
    const breath = Math.sin(t * 2 * Math.PI + i * 1.3) * standing * envelope;
    b.twist = lead[i].twist;
    b.lean += (lead[i].lean - a.lean) * 0.63 + breath * 1.7;
    b.side += breath * 2.2;
    b.la += (lead[i].la - a.la) * 0.35 + breath * 2;
    b.ra += (lead[i].ra - a.ra) * 0.35 - breath * 2;
    b.lf = trail[i].lf + breath * 3.3;
    b.rf = trail[i].rf - breath * 2.6;
    b.latL += breath * 0.056;
    b.latR += breath * 0.036;
    if (r.duel)
      for (const key of r.impacts) {
        const s = since(key),
          load = Math.exp(-(((s + 0.155) / 0.092) ** 2)) * standing * envelope;
        const rebound =
          s <= 0 ? 0 : Math.sin(s * 17) * Math.exp(-s * 6) * envelope;
        if (!i) {
          b.lean -= 4 * load;
          b.lt += 6 * load;
          b.ls -= 5 * load;
          b.rt += 4 * load;
          b.rs -= 4 * load;
          b.twist += 9 * rebound;
        } else {
          b.lean -= 14 * rebound;
          b.side += 6 * rebound;
          b.la += 11 * rebound;
        }
      }
    return b;
  });
  return [changed[0], changed[1]];
}
