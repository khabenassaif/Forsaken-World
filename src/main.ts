import { readPreferences, writePreferences } from "./preferences";
import { focus as zoom } from "./ritual";
import { view, zoomBy, panBy, reset, settle } from "./view";
import { Game, Save, Action, Boon } from "./game";
import { physics } from "./physics";
import { Scene } from "./scene";
import { Effects, map } from "./fx";
import { inscriptions } from "./world";
import {
  B,
  heroes,
  HeroId,
  elements,
  elementNames,
  type Element as Kind,
} from "./balance";
import { HomeScene } from "./home";
import { load, persist } from "./storage";
import { pos, dist, V, joystickInput } from "./world";
import { follow, lowHp, trail, type Trail } from "./hud";
const el = (id: string) => document.getElementById(id)!,
  cn = (id: string) => el(id) as HTMLCanvasElement;
let g: Game,
  sc: Scene,
  fx: Effects,
  move: Awaited<ReturnType<typeof physics>>,
  saved: Save | undefined,
  low = false,
  audio = true,
  ctx: AudioContext | undefined;
let noZoom = matchMedia("(prefers-reduced-motion: reduce)").matches;
try {
  ({ low, audio, noZoom } = readPreferences(localStorage, {
    low,
    audio,
    noZoom,
  }));
} catch {}
function savePreferences() {
  try {
    writePreferences(localStorage, { low, audio, noZoom });
  } catch {}
}
let page = "home",
  options: HTMLButtonElement[] = [],
  selected = 0,
  back = () => {},
  frozen = false,
  clock = 0,
  acc = 0,
  last = 0,
  stick = pos(0, 0),
  toastTimer = 0,
  tutorial = 0,
  loading = false;
let presentUntil = 0;
// Mode Lihat: the world holds still and the camera is free to zoom and pan.
let viewing = false,
  fps = 60,
  fpsAt = 0;
const cam = view();
// Holding 60 fps: when frames run long for a few seconds together, the world
// is drawn at a lower resolution, down to 60%. A lone hitch does not count,
// as quick frames pay it back. It never sharpens again in the session, so it
// cannot see-saw.
let slow = 0;
function govern(real: number) {
  if (real > 0.1) return; // a stall (a tab switch, a load), not a pace
  slow = Math.max(0, slow + (real > 1 / 50 ? real : -real));
  if (slow > 3 && sc.scale > 0.6) {
    sc.sharpen(Math.round((sc.scale - 0.1) * 10) / 10);
    slow = 0;
  }
}
function look(on: boolean) {
  if (on && g.mode !== "playing") return;
  viewing = on;
  if (!on) reset(cam);
  clear();
  el("play").classList.toggle("viewing", on);
  el("viewbar").hidden = !on;
  el("view").setAttribute("aria-pressed", String(on));
  el("view").blur();
}
const keys = new Set<string>(),
  radar = cn("map").getContext("2d")!;
const homeScene = new HomeScene(
  el("home"),
  el("home-painting") as HTMLImageElement,
  cn("atmosphere"),
  cn("home-fallback"),
  cn("home-depth"),
);
type Choice = [string, () => void];
function toast(msg: string) {
  clearTimeout(toastTimer);
  el("toast").textContent = msg;
  toastTimer = window.setTimeout(() => (el("toast").textContent = ""), 2800);
}
function sound(name: string) {
  if (!audio || !window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state == "suspended") void ctx.resume();
    let duration =
      (
        {
          rift: 0.3,
          surge: 0.24,
          topple: 0.2,
          rally: 0.22,
          arrive: 0.28,
          cut: 0.16,
          dissolve: 0.43,
          rise: 0.6,
          ambush: 0.22,
          hit: 0.12,
          heavy: 0.31,
          wind: 0.31,
          hurt: 0.23,
          kill: 0.24,
          dodge: 0.19,
          light: 0.155,
          impact: 0.19,
          bind: 0.45,
          zap: 0.12,
          burn: 0.08,
          aim: 0.2,
          loose: 0.09,
          pierce: 0.14,
          lunge: 0.3,
          volley: 0.36,
          seal: 0.8,
          stage: 0.5,
        } as Record<string, number>
      )[name] || 0.048;
    let buf = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * duration),
        ctx.sampleRate,
      ),
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] =
        (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI) * 0.24;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value =
      name == "hit" || name == "menu" || name === "ambush" || name === "loose"
        ? 2700
        : name === "wind" || name === "lunge" || name === "volley"
          ? 1050
          : name === "rise" || name === "seal" || name === "stage"
            ? 320
            : 560;
    source.buffer = buf;
    source.playbackRate.value = 0.92 + Math.random() * 0.16;
    source.connect(filter).connect(ctx.destination);
    source.start();
  } catch {}
}
function updateSound() {
  savePreferences();
  el("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
    (audio ? "M16 8a6 6 0 010 8m3-11a10 10 0 010 14" : "M16 9l6 6m-6 0 6-6") +
    '"/></svg>';
  el("sound").setAttribute("aria-pressed", String(audio));
}
el("sound").onclick = () => {
  audio = !audio;
  updateSound();
  sound("menu");
};
el("screen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("Gunakan F11 untuk layar penuh.");
  }
};
function select(n: number) {
  selected = (n + options.length) % options.length;
  options.forEach((b, i) => b.classList.toggle("sel", selected === i));
}
function menu(id: string, items: Choice[]) {
  let nav = el(id);
  nav.replaceChildren();
  options = items.map(([name, fn], i) => {
    let b = document.createElement("button"),
      span = document.createElement("span");
    span.textContent = name;
    b.append(span);
    b.onpointerenter = b.onfocus = () => select(i);
    b.onclick = () => {
      sound("menu");
      fn();
    };
    nav.append(b);
    return b;
  });
  select(0);
}
function clear() {
  keys.clear();
  stick = pos(0, 0);
  if (g) {
    g.queue = null;
    g.velocity = pos(0, 0);
  }
  el("stick").firstElementChild!.setAttribute("style", "");
  acc = 0;
}
function dialog(
  title: string,
  body: string,
  items: Choice[],
  exit: () => void,
) {
  page = "panel";
  clear();
  el("veil").hidden = false;
  el("heading").textContent = title;
  el("body").innerHTML = body;
  back = exit;
  menu("options", items);
  el("home").inert = el("play").inert = true;
  options[0]?.focus({ preventScroll: true });
}
function home() {
  clear();
  page = "home";
  const wasHidden = el("home").hidden;
  el("home").hidden = false;
  if (wasHidden) homeScene.resize();
  el("home").inert = false;
  el("play").hidden = true;
  el("veil").hidden = true;
  let items: Choice[] = [];
  if (saved)
    items.push([
      "Lanjutkan · " +
        (saved.quest.status === "complete"
          ? "Tamat"
          : saved.quest.status === "fortress"
            ? "Benteng Kabut · Lv. " + saved.player.level
            : saved.quest.progress + "/5 roh · Lv. " + saved.player.level),
      () => begin(saved),
    ]);
  items.push(
    [
      "Permainan Baru",
      () =>
        !saved
          ? choose()
          : dialog(
              "Mulai lagi?",
              "Checkpoint dan progres lama akan diganti.",
              [
                ["Batal", home],
                ["Mulai dari awal", choose],
              ],
              home,
            ),
    ],
    ["Latihan Gema", () => begin(undefined, true)],
    ["Cara Bermain", () => guide(home)],
    ["Pengaturan", () => settings(home)],
  );
  menu("choices", items);
}
/** A new game starts with the choice of fighter. */
function choose() {
  dialog(
    "Pilih Petarung",
    "<p><b>Ronin</b> · Katana. Seimbang: tebasan cepat, serangan berat yang jauh.</p>" +
      "<p><b>Biksu</b> · Tongkat. Jangkauan terpanjang, lebih lambat. Serangan beratnya memutar tongkat dan mengenai sekeliling.</p>" +
      "<p><b>Kunoichi</b> · Tanto kembar. Paling cepat dan gulingannya paling lama kebal, tetapi jangkauannya pendek.</p>",
    [
      ...(Object.keys(heroes) as HeroId[]).map(
        (id): Choice => [
          heroes[id].name + " · " + heroes[id].weapon,
          () => begin(undefined, false, id),
        ],
      ),
      ["Batal", home],
    ],
    home,
  );
}
function guide(exit: () => void) {
  dialog(
    "Cara Bermain",
    "<p>Bebaskan lima roh merah, lalu kalahkan Ash Guardian. Runtuhnya Guardian memecah segel jembatan utara: di seberangnya Benteng Kabut, para pemanah roh, dan Daimyo Terkutuk di halamannya. Cari tanda merah di peta. Lentera emas adalah checkpoint.</p>" +
      [
        ["WASD / Panah", "Bergerak"],
        ["J / K", "Serangan ringan / berat"],
        ["Spasi", "Menghindar"],
        ["E", "Makan ransum"],
        ["I", "Buka tas"],
        ["M", "Buka peta lembah"],
        ["Q", "Panggil dua gema"],
        ["F", "Istirahat di lentera, atau baca prasasti"],
        ["Esc", "Jeda"],
      ]
        .map(([a, b]) => "<div><strong>" + a + "</strong>" + b + "</div>")
        .join("") +
      "<p>Gema Ronin memerlukan 40 stamina dan pulih dalam 18 detik. Pohon, batu, bambu, nisan dan tiang menghalangi serangan. Sungai bisa diseberangi. Pukulan katana bertambah 4 damage tiap level. Stamina mulai pulih setelah jeda singkat seusai aksi.</p><p>Roh bisa terhuyung saat terkena hit. Ash Guardian tetap melanjutkan ancang-ancangnya. Keluar dari area merah sebelum serangan tiba. Pada setengah HP, Guardian mengamuk dan lebih sering memakai gelombang area. Saat terkena hit, Ronin mendapat perlindungan singkat untuk bereaksi.</p><p>Gerakkan joystick sedikit untuk berjalan pelan, atau tarik penuh untuk berlari. Ransum yang digunakan saat siap bergerak dapat menolong sebelum kelaparan menghabiskan HP.</p><p>Musuh yang kehilangan jejak kembali ke tempat awal dan pulih. Bertarunglah di dekat wilayahnya. Lentera dapat digunakan setelah area aman.</p><p>Ada roh yang menunggu di tempatnya sendiri. Ia baru muncul saat Ronin mendekat, dan tidak bisa dilukai sebelum benar-benar muncul. Batu bertulis bisa dibaca dari dekat dengan F.</p>",
    [["Kembali", exit]],
    exit,
  );
}
function settings(exit: () => void) {
  dialog(
    "Pengaturan",
    "Efek cahaya dan kepadatan rumput berkurang pada kualitas rendah.",
    [
      [
        "Grafis · " + (low ? "Rendah" : "Tinggi"),
        () => {
          low = !low;
          sc?.quality(low);
          savePreferences();
          settings(exit);
        },
      ],
      [
        "Suara · " + (audio ? "Aktif" : "Mati"),
        () => {
          audio = !audio;
          updateSound();
          settings(exit);
          select(1);
          options[1]?.focus({ preventScroll: true });
        },
      ],
      [
        "Gerak kamera · " + (noZoom ? "Tenang" : "Dinamis"),
        () => {
          noZoom = !noZoom;
          savePreferences();
          if (sc) sc.trauma = 0;
          settings(exit);
          select(2);
          options[2]?.focus({ preventScroll: true });
        },
      ],
      ...(location.protocol === "file:"
        ? []
        : [
            [
              "Unduh paket game",
              () => {
                const a = document.createElement("a");
                a.href = "Forsaken-World.zip";
                a.download = "Forsaken-World.zip";
                a.click();
              },
            ] as Choice,
          ]),
      ["Kembali", exit],
    ],
    exit,
  );
}
function resume() {
  if (frozen) return;
  page = "game";
  el("play").inert = false;
  el("veil").hidden = true;
  el("home").hidden = true;
  el("play").hidden = false;
  last = performance.now();
  clear();
  (document.activeElement as HTMLElement)?.blur();
}
/** The inscription being read: which stone, which page, how much has appeared. */
let reading: {
  stone: number;
  page: number;
  shown: number;
  last: number;
  opened: number;
} | null = null;
const typeRate = 40;
const still = matchMedia("(prefers-reduced-motion: reduce)");
/** F reads an inscription when one is near; anywhere else it rests at a lantern. */
function interact() {
  const stone = g.readable;
  if (stone < 0) return g.press("save");
  if (g.inCombat) return toast("Ada musuh di dekat. Baca nanti.");
  read(stone);
}
/** Open an inscription. The valley waits while the words appear. */
function read(stone: number) {
  if (page !== "game" || frozen) return;
  page = "read";
  clear();
  const now = performance.now();
  reading = { stone, page: 0, shown: 0, last: now, opened: now };
  el("play").classList.add("reading");
  el("reading").hidden = false;
  write("read-title", inscriptions[stone].title);
  turn(0);
  sound("menu");
  requestAnimationFrame(typing);
}
function turn(n: number) {
  const r = reading!,
    text = inscriptions[r.stone].pages[n];
  r.page = n;
  r.shown = still.matches ? text.length : 0;
  r.last = performance.now();
  el("read-full").textContent = text;
  typed();
}
/** Show as much of the page as has been typed, and say what a press will do. */
function typed() {
  const r = reading!,
    pages = inscriptions[r.stone].pages,
    text = pages[r.page],
    done = r.shown >= text.length;
  el("read-text").textContent = text.slice(0, Math.floor(r.shown));
  el("read-more").textContent = done
    ? r.page < pages.length - 1
      ? "Lanjut ▸"
      : "Tutup ▸"
    : "";
  el("read-more").classList.toggle("ready", done);
}
function typing(t: number) {
  if (!reading) return;
  const r = reading,
    text = inscriptions[r.stone].pages[r.page];
  if (r.shown < text.length) {
    r.shown = Math.min(text.length, r.shown + ((t - r.last) / 1000) * typeRate);
    typed();
  }
  r.last = t;
  requestAnimationFrame(typing);
}
/** A press finishes the line being typed, then turns the page, then closes. */
function advance() {
  // The tap that opened the stone must not also skip its first line.
  if (!reading || performance.now() - reading.opened < 250) return;
  const pages = inscriptions[reading.stone].pages,
    text = pages[reading.page];
  if (reading.shown < text.length) {
    reading.shown = text.length;
    typed();
  } else if (reading.page < pages.length - 1) {
    sound("menu");
    turn(reading.page + 1);
  } else stopReading();
}
function stopReading() {
  if (!reading) return;
  reading = null;
  el("reading").hidden = true;
  el("play").classList.remove("reading");
  resume();
}
// Also asked on the home menu, before any game exists.
const chartTitle = () => (g && g.p.z < -18.2 ? "Peta Benteng" : "Peta Lembah");
/** The whole valley with its places named; the game waits while it is open. */
function valleyMap() {
  if (page !== "game" || g.mode !== "playing" || g.training || frozen) return;
  dialog(
    chartTitle(),
    '<canvas id="chart" width="560" height="560" role="img" aria-label="' +
      chartTitle() +
      '"></canvas>' +
      "<p>Belah ketupat emas: lentera. Merah: musuh; yang besar adalah Ash Guardian atau Daimyo. Panah putih: kamu. Peta menampilkan wilayah tempatmu berdiri: lembah atau benteng.</p>",
    [["Kembali", resume]],
    resume,
  );
  map(cn("chart").getContext("2d")!, g, true);
}
function inventory() {
  if (page !== "game" || g.mode !== "playing" || frozen) return;
  const { xp, level, rations, souls, edge, pouch } = g.p;
  const recovering = g.state !== "idle" && g.state !== "move";
  const note = !rations
    ? "Istirahat di lentera untuk mengisi kembali ransum."
    : !g.needsRation
      ? "HP dan rasa kenyang masih penuh."
      : recovering
        ? "Lanjutkan permainan dan tunggu hingga aksi selesai untuk makan."
        : "";
  const forge = g.near >= 0 && !g.inCombat && !g.training;
  const boons: [Boon, string][] = [
    ["edge", "Asah katana"],
    ["pouch", "Perbesar kantung"],
  ];
  const items: Choice[] = [];
  if (!note)
    items.push([
      "Makan satu ransum",
      () => {
        resume();
        g.press("eat");
      },
    ]);
  for (const [kind, label] of boons) {
    const price = g.cost(kind);
    if (price === null || !forge || souls < price) continue;
    items.push([
      label + " · " + price + " souls",
      () => {
        g.offer(kind);
        inventory();
      },
    ]);
  }
  items.push(["Kembali", resume]);
  const step = (kind: Boon) => {
    const price = g.cost(kind);
    return price === null
      ? "penuh"
      : souls >= price
        ? price + " souls"
        : "perlu " + (price - souls) + " souls";
  };
  dialog(
    "Tas Ronin",
    `<div>Senjata<strong>Katana · tingkat ${edge + 1}</strong></div>
     <div>Ransum<strong>${rations} / ${g.maxRations}</strong></div>
     <p>Pulihkan hingga ${B.heal} HP dan ${B.feed} rasa kenyang per ransum.</p>
     <div>Level ${level} · ${xp} XP<strong>${souls} souls</strong></div>
     <div>Bonus damage katana<strong>+${g.damageBonus}</strong></div>
     <div>XP menuju level ${level + 1}<strong>${xp % B.xpPerLevel} / ${B.xpPerLevel}</strong></div>
     <div>Asah katana<strong>${step("edge")}</strong></div>
     <div>Perbesar kantung<strong>${step("pouch")}</strong></div>
     <p>${
       forge
         ? "Souls dapat ditempa menjadi boon permanen di lentera ini."
         : "Souls hanya dapat ditempa saat beristirahat di lentera yang aman."
     }</p>
     ${note ? `<p>${note}</p>` : ""}`,
    items,
    resume,
  );
  options[0]?.focus({ preventScroll: true });
}
function pause() {
  if (g.mode != "playing" || frozen) return;
  if (g.training)
    return dialog(
      "Jeda",
      "Latihan Gema",
      [
        ["Lanjut bermain", resume],
        ["Ulang latihan", () => begin(undefined, true)],
        ["Pengaturan", () => settings(pause)],
        ["Menu utama", home],
      ],
      resume,
    );
  dialog(
    "Jeda",
    g.sealed
      ? "Ronin Valley &nbsp; · &nbsp; " +
          g.defeated.filter((i) => i < 5).length +
          " / 5 roh"
      : "Benteng Kabut &nbsp; · &nbsp; " +
          g.defeated.filter((i) => i > 5).length +
          " / 6 musuh",
    [
      ["Lanjut bermain", resume],
      ["Cara Bermain", () => guide(pause)],
      ["Pengaturan", () => settings(pause)],
      ["Ulang checkpoint", () => confirmExit(true)],
      ["Menu utama", () => confirmExit(false)],
    ],
    resume,
  );
}
function confirmExit(retry: boolean) {
  dialog(
    retry ? "Ulang checkpoint?" : "Ke menu utama?",
    "Progres setelah checkpoint terakhir akan hilang.",
    [
      ["Batal", pause],
      [retry ? "Ulang" : "Menu utama", () => (retry ? begin(saved) : home())],
    ],
    pause,
  );
}
function save() {
  if (g.training) return;
  const cp = g.snapshot();
  saved = cp;
  persist(cp)
    .then(() => {
      if (saved === cp && page === "game") toast("Checkpoint tersimpan");
    })
    .catch(() => toast("Checkpoint hanya tersimpan di sesi ini."));
}
function ending() {
  if (g.mode == "won")
    dialog(
      "Benteng Kabut Runtuh",
      "TAMAT &nbsp; ◆ &nbsp; " +
        g.kit.name.toUpperCase() +
        "<p>Daimyo Terkutuk telah jatuh di halamannya sendiri. Kabut di atas benteng terangkat, dan lembah di bawahnya akhirnya sunyi.</p><div>Musuh dikalahkan<strong>" +
        g.defeated.length +
        " / 12</strong></div><div>Level " +
        g.p.level +
        "<strong>" +
        g.p.xp +
        " XP · " +
        g.p.souls +
        " souls</strong></div>",
      [["Menu utama", home]],
      home,
    );
  else
    dialog(
      "Ronin Gugur",
      "Kembali ke checkpoint terakhir untuk mencoba lagi.",
      [
        ["Coba lagi", () => begin(saved)],
        ["Menu utama", home],
      ],
      home,
    );
}
function event(msg: string, v: V, n?: number) {
  fx.add(msg, v, n);
  sc?.mark(msg, v, n ?? 0, g.p);
  if (!noZoom && sc)
    sc.addTrauma(
      msg === "hurt" ? 0.3 : msg === "hit" ? 0.15 : msg === "surge" ? 0.35 : 0,
    );
  sound(msg);
  if (msg == "save" || msg == "won" || msg == "boon") save();
  if (msg == "boon") toast("Boon ditempa · sisa " + g.p.souls + " souls");
  if (msg == "poor") toast("Kurang " + n + " souls lagi.");
  if (msg == "forged") toast("Boon itu sudah penuh.");
  if (msg === "won") presentUntil = performance.now() + 750;
  // Let the fall play out before the ending card covers it.
  if (msg === "death")
    presentUntil = performance.now() + B.ragdoll.fallShown * 1000;
  if (msg == "wait") toast("Gema belum siap.");
  if (msg == "unready")
    toast(g.bound > 0 ? "Elemen masih terikat." : "Elemen belum pulih.");
  if (msg == "bind")
    toast(
      [
        "Api · tebasan membakar",
        "Petir · tebasan melompat ke musuh berikutnya",
        "Es · musuh melambat",
        "Cahaya · tebasan memulihkan HP",
      ][n ?? 0],
    );
  if (msg == "rise") toast("Sesuatu bangkit dari makam.");
  if (msg == "practice") toast("Latihan tidak mengubah checkpoint.");
  if (msg == "rift") tutorial = 2;
  if (msg === "enrage")
    toast("Ash Guardian mengamuk · Waspadai gelombang beruntun!");
  if (msg == "boss") toast("Ash Guardian bangkit! Cari tanda merah besar.");
  if (msg == "seal")
    toast("Segel jembatan utara pecah · Benteng Kabut terbuka.");
  if (msg == "stage")
    toast(
      n === 1
        ? "Daimyo mengangkat panah abu · Jaga jarak dengan waspada!"
        : "Daimyo murka · Serangannya makin rapat!",
    );
  if (msg == "level")
    toast("Level " + n + " · Bonus damage senjata +" + g.damageBonus);
  const valley = g.defeated.filter((i) => i < 5).length,
    fortress = g.defeated.filter((i) => i > 5 && i < 11).length;
  if (msg == "kill" && "id" in v && (v as any).id < 5 && valley <= 5)
    toast("+25 XP  ·  +5 souls  ·  " + valley + "/5 roh");
  if (msg == "kill" && "id" in v && (v as any).id > 5 && (v as any).id < 11)
    toast("+" + n + " XP  ·  Benteng " + fortress + "/5");
  if (msg == "light" || msg == "heavy") tutorial = 2;
  if (msg == "tired") toast("Stamina habis. Tunggu sebentar.");
  if (msg == "eat") toast("Ransum dimakan · " + g.p.rations + " tersisa");
  if (msg == "full")
    toast(g.p.rations ? "Kamu masih kenyang." : "Ransum habis. Cari lentera.");
  if (msg == "far") toast("Dekati lentera emas untuk menyimpan.");
  if (msg == "unsafe") toast("Ada musuh di dekat lentera.");
}
async function begin(data?: Save, training = false, hero?: HeroId) {
  if (loading) return;
  loading = true;
  try {
    if (!move) {
      el("toast").textContent = "Memasuki Ronin Valley…";
      [move] = await Promise.all([physics(), document.fonts.load("24px Plex")]);
    }
    sc ??= new Scene(cn("world"), low);
    // With reduced motion the blow marks keep their shapes but nothing flies.
    sc.marks.still = still.matches;
    fx ??= new Effects(cn("effects"));
    fx.pool.forEach((v) => (v.t = 0));
    fx.hitTime = 0;
    fx.health.clear();
    g = new Game(move, event, data, hero);
    // The echo skill carries the chosen fighter's name.
    el("echo").querySelector(".spell")!.firstChild!.textContent =
      "Gema " + g.kit.name;
    presentUntil = 0;
    sc.trauma = 0;
    tutorial = data && data.defeatedIds.length ? 2 : 0;
    el("toast").textContent = "";
    el("play").classList.toggle("training", training);
    if (training) {
      g.practice();
      tutorial = 2;
    } else if (!data) save();
    resume();
    draw(0);
    if (g.mode == "won") ending();
  } catch (err) {
    console.error(err);
    toast("Gagal membuka lembah. Muat ulang halaman.");
  } finally {
    loading = false;
  }
}
function write(id: string, value: string) {
  let n = el(id);
  if (n.textContent !== value) n.textContent = value;
}
const lines = Array.from(document.querySelectorAll<HTMLElement>(".line"));
// HP and stamina keep a pale trail of what was just lost, and flash on a loss.
const ghosts = lines.slice(0, 2).map((line) => {
  const s = document.createElement("s");
  s.setAttribute("aria-hidden", "true");
  line.querySelector("i")!.prepend(s);
  return s;
});
let trails: Trail[] = [],
  trailsOf: Game | undefined,
  shown: string[] = [];
// Seconds of peace: no foe near, nothing hurting, the echo not walking.
let calm = 0;
function draw(dt: number) {
  const rendered = g.renderState(dt > 0 ? acc / B.step : 1);
  let p = rendered.p;
  const magnification = zoom(g, noZoom, sc.baseDepth) * cam.zoom;
  sc.render(
    p,
    rendered.enemies,
    clock,
    g.state,
    g.elapsed,
    g.dir,
    rendered,
    dt,
    magnification,
    { x: cam.x, z: cam.z },
  );
  // The flat fallback scales a bitmap, so it stops short of a blurry close-up.
  el("lens").style.transform = sc.soft
    ? "scale(" + Math.min(2.2, magnification) + ")"
    : "";
  el("play").classList.toggle("casting", g.age >= 0);
  el("play").classList.toggle("vigil", g.lens > 0.3);
  const peaceful =
    g.mode === "playing" &&
    !g.inCombat &&
    g.age < 0 &&
    g.p.hp > 40 &&
    g.hurtGrace <= 0;
  calm = peaceful ? calm + dt : 0;
  // Exploring in peace, the chrome steps back and lets the valley show.
  el("play").classList.toggle("calm", calm > 2.5 && !g.training);
  write(
    "echoState",
    g.age >= 0 && g.fade > 0
      ? "Memudar"
      : g.age >= 0 && g.settle >= 0
        ? "Berjaga"
        : g.age >= 0
          ? "Aktif · " + Math.ceil(B.echo.release - g.age) + " dtk"
          : g.cooldown > 0
            ? "Pulih · " + Math.ceil(g.cooldown) + " dtk"
            : p.stamina < B.echo.cost
              ? "Perlu 40 stamina"
              : "Siap",
  );
  el("echo").classList.toggle(
    "ready",
    g.cooldown === 0 && g.age < 0 && p.stamina >= B.echo.cost,
  );
  // On an upright phone the button sits beside the echo, so its words are short.
  const rune = g.element ?? chosen,
    short = upright.matches;
  el("rite").dataset.el = rune;
  write("riteName", (short ? "" : "Elemen · ") + elementNames[rune]);
  write(
    "riteState",
    g.bound > 0
      ? (short ? "" : "Aktif · ") + Math.ceil(g.bound) + " dtk"
      : g.rebind > 0
        ? "Pulih " +
          (short ? "" : "· ") +
          Math.ceil(g.rebind) +
          (short ? "" : " dtk")
        : p.stamina < elements.cost
          ? short
            ? "Perlu " + elements.cost
            : "Perlu " + elements.cost + " stamina"
          : "Siap",
  );
  el("rite").classList.toggle("active", g.bound > 0);
  el("rite").classList.toggle("waiting", g.bound === 0 && g.rebind > 0);
  fx.draw(rendered, sc, clock, dt);
  map(radar, g);
  // A new or loaded game starts its trails where its bars are, without a flash.
  if (trailsOf !== g) {
    trails = [trail(p.hp), trail(p.stamina)];
    trailsOf = g;
  }
  trails = trails.map((t, i) => follow(t, i ? p.stamina : p.hp, dt));
  trails.forEach((t, i) => {
    const look = t.at.toFixed(1) + "|" + t.flash.toFixed(2);
    if (shown[i] === look) return;
    shown[i] = look;
    ghosts[i].style.width = t.at + "%";
    lines[i].style.setProperty("--flash", t.flash.toFixed(2));
  });
  lines[0].classList.toggle("low", p.hp > 0 && p.hp <= lowHp);
  el("stats").classList.toggle("wounded", p.hp < 100);
  [p.hp, p.stamina, p.hunger].forEach((v, i) => {
    lines[i].querySelector("em")!.style.width = v + "%";
    let output = lines[i].querySelector("output")!;
    if (output.textContent !== String(Math.ceil(v)))
      output.textContent = String(Math.ceil(v));
  });
  write("level", "Lv. " + p.level);
  write("souls", p.souls + " souls");
  write("xp", p.xp + " XP");
  write("pack", "Tas · " + p.rations + " ransum");
  // The bar belongs to whichever great foe stands near: the Guardian or the daimyo.
  // The daimyo's bar shows once the duel is on: in his courtyard or when he moves.
  let boss = g.enemies.find(
    (e) =>
      (e.type === "boss" ||
        (e.type === "daimyo" && (p.z < -42.4 || e.phase !== "idle"))) &&
      e.hp > 0 &&
      dist(e, p) <= 11,
  );
  el("boss").hidden = !boss;
  if (boss) {
    el("boss").querySelector("em")!.style.width =
      (boss.hp / boss.max) * 100 + "%";
    write(
      "boss-name",
      boss.type === "boss"
        ? boss.enraged
          ? "ASH GUARDIAN · MENGAMUK"
          : "ASH GUARDIAN"
        : ["DAIMYO TERKUTUK", "DAIMYO · PANAH ABU", "DAIMYO · MURKA"][
            boss.stage
          ],
    );
    el("boss").classList.toggle("enraged", boss.enraged);
  }
  write("hero-name", g.kit.name.toUpperCase());
  write("region", p.z < -18.2 ? "BENTENG KABUT" : "RONIN VALLEY");
  const guide = g.guidance;
  write(
    "guidance",
    g.training || g.mode !== "playing" || !guide
      ? ""
      : // Direction and distance stay together when the line wraps.
        `${guide.label} · ${guide.direction.replace(/ /g, "\u00a0")}\u00a0·\u00a0${Math.ceil(guide.distance)}\u00a0m`,
  );
  write(
    "objective",
    g.training
      ? "Latihan · Gema Ronin"
      : g.mode == "won"
        ? "Tamat · Benteng Kabut runtuh"
        : g.enemies.some((e) => e.type === "boss" && e.hp > 0)
          ? "Kalahkan Ash Guardian"
          : !g.sealed && p.z > -18.2
            ? "Seberangi jembatan utara"
            : !g.sealed && p.z < -42.4
              ? "Kalahkan Daimyo Terkutuk"
              : !g.sealed
                ? "Taklukkan Benteng Kabut  " +
                  g.defeated.filter((i) => i > 5 && i < 11).length +
                  " / 5"
                : "Bebaskan roh  " +
                  g.defeated.filter((i) => i < 5).length +
                  " / 5",
  );
  // Near an inscription the touch save button reads it instead.
  const stone = g.readable >= 0 && !g.inCombat;
  if (el("act-save").textContent?.trim() !== (stone ? "Baca" : "Simpan")) {
    el("act-save").textContent = stone ? "Baca" : "Simpan";
    el("act-save").setAttribute(
      "aria-label",
      stone ? "Baca prasasti" : "Simpan di lentera",
    );
  }
  const touch = matchMedia("(pointer:coarse)").matches;
  write(
    "tips",
    g.training
      ? g.intro > 0
        ? "Gema bersiap"
        : g.age >= 0
          ? "Gema membantumu bertarung"
          : "Tekan Q untuk memanggil gema"
      : tutorial === 0
        ? touch
          ? "Gerakkan joystick di kiri bawah"
          : "Gunakan WASD atau panah untuk bergerak"
        : g.readable >= 0 && !g.inCombat
          ? touch
            ? "Ketuk Baca  ·  " + inscriptions[g.readable].title
            : "F  ·  Baca " + inscriptions[g.readable].title
          : g.near >= 0
            ? g.inCombat
              ? "Lentera belum aman · Jauhi atau kalahkan musuh"
              : touch
                ? "Ketuk Simpan  ·  Istirahat di lentera"
                : "F  ·  Istirahat dan simpan di lentera"
            : tutorial === 1
              ? touch
                ? "Dekati roh merah, lalu ketuk Ringan atau Berat"
                : "Dekati roh merah, lalu tekan J atau K"
              : p.hp < 48 && p.rations
                ? touch
                  ? "Ketuk Makan  ·  Pulihkan HP dengan ransum"
                  : "E  ·  Makan ransum untuk memulihkan HP"
                : "",
  );
}
function frame(t: number) {
  requestAnimationFrame(frame);
  if (!el("home").hidden && !document.hidden) homeScene.draw(t);
  if (page != "game") return;
  let real = Math.max(0, Math.min(0.18, (t - last) / 1000));
  last = t;
  fps += (1 / Math.max(real, 0.001) - fps) * 0.1;
  govern(real);
  const key = (a: string, b: string) => +(keys.has(a) || keys.has(b));
  let x = stick.x + key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
    z = stick.z + key("KeyS", "ArrowDown") - key("KeyW", "ArrowUp");
  settle(cam, real);
  if (viewing) {
    // The world holds still; wind, fire and auras keep moving.
    clock += real;
    panBy(cam, (x * 8 * real) / cam.zoom, (z * 8 * real) / cam.zoom);
    const inward = key("Equal", "NumpadAdd") - key("Minus", "NumpadSubtract");
    if (inward) zoomBy(cam, Math.exp(inward * 1.6 * real));
    if (t - fpsAt > 250) {
      fpsAt = t;
      write(
        "viewfps",
        Math.round(fps) +
          " fps" +
          (sc.scale < 1
            ? " · resolusi " + Math.round(sc.scale * 100) + "%"
            : ""),
      );
    }
    draw(real);
    return;
  }
  // Slow motion stretches the world's time, not the frame's.
  const pace = g ? g.pace() : 1,
    dt = real * pace;
  if (g) g.slowmo = Math.max(0, g.slowmo - real);
  acc += dt;
  clock += dt;
  if ((x || z) && tutorial === 0) tutorial = 1;
  // Walk by default like a ronin at rest; Shift or a full push runs.
  g.walking = !(
    keys.has("ShiftLeft") ||
    keys.has("ShiftRight") ||
    Math.hypot(stick.x, stick.z) > 0.92
  );
  while (acc >= B.step) {
    g.step(x, z);
    acc -= B.step;
  }
  draw(dt);
  if (g.mode != "playing" && performance.now() >= presentUntil) ending();
}
const upright = matchMedia(
  "((pointer: coarse) or (max-width: 700px)) and (orientation: portrait)",
);
/** The element the touch button binds next; keys 1–4 pick one directly. */
const order: Kind[] = ["api", "petir", "es", "cahaya"];
let chosen: Kind = "api";
function rite(kind: Kind = chosen) {
  chosen = kind;
  g.bind(kind);
}
const bindings: Record<string, Action> = {
  KeyQ: "echo",
  KeyJ: "light",
  KeyK: "heavy",
  KeyE: "eat",
  KeyF: "save",
  Space: "dodge",
};
onkeydown = (e) => {
  if (loading || !options.length) return;
  if (page === "read") {
    if (["KeyF", "Enter", "Space", "KeyE", "KeyJ"].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) advance();
    } else if (e.code === "Escape" && !e.repeat) stopReading();
    return;
  }
  if (page === "home" && homeScene.handleKey(e)) return;
  if (page != "game") {
    if (e.code === "Tab" && page === "panel") {
      e.preventDefault();
      select(selected + (e.shiftKey ? -1 : 1));
      options[selected]?.focus({ preventScroll: true });
      return;
    }
    if (["ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(e.code)) {
      e.preventDefault();
      select(selected + (["KeyW", "ArrowUp"].includes(e.code) ? -1 : 1));
      options[selected]?.focus({ preventScroll: page === "panel" });
    }
    if (
      e.code == "Enter" &&
      !(document.activeElement as HTMLElement)?.closest(".tools, #view-valley")
    ) {
      e.preventDefault();
      if (!e.repeat) options[selected]?.click();
    }
    if (e.code == "Escape" && page == "panel" && !e.repeat) back();
    if (
      e.code == "KeyM" &&
      page == "panel" &&
      !e.repeat &&
      el("heading").textContent === chartTitle()
    )
      back();
    return;
  }
  if (viewing) {
    if (!e.repeat && (e.code === "KeyV" || e.code === "Escape")) look(false);
    else if (!e.repeat && e.code === "KeyR") reset(cam);
    else {
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.add(e.code);
    }
    return;
  }
  if (e.code === "KeyV" && !e.repeat) {
    look(true);
    return;
  }
  if (e.code == "Escape") {
    pause();
    return;
  }
  if (e.code === "KeyI" && !e.repeat) {
    inventory();
    return;
  }
  if (e.code === "KeyM" && !e.repeat) {
    valleyMap();
    return;
  }
  if (e.code === "KeyF") {
    if (!e.repeat) interact();
    return;
  }
  if (
    e.code === "Space" &&
    (document.activeElement as HTMLElement)?.closest("#play button")
  )
    return;
  if (e.code.startsWith("Arrow") || e.code == "Space") e.preventDefault();
  keys.add(e.code);
  if (!e.repeat && bindings[e.code]) g.press(bindings[e.code]);
  const digit = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
  if (!e.repeat && digit >= 0) rite(order[digit]);
};
onkeyup = (e) => keys.delete(e.code);
el("pause").onclick = pause;
el("view").onclick = () => look(!viewing);
// In Mode Lihat the wheel or a pinch zooms, and a drag pans. The play
// section takes the events: it lies over the canvases.
el("play").addEventListener(
  "wheel",
  (e) => {
    if (!viewing) return;
    e.preventDefault();
    zoomBy(cam, Math.exp(-e.deltaY * 0.0015));
  },
  { passive: false },
);
const fingers = new Map<number, { x: number; y: number }>();
el("play").addEventListener("pointerdown", (e) => {
  if (!viewing || (e.target as HTMLElement).closest("button")) return;
  el("play").setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
el("play").addEventListener("pointermove", (e) => {
  const was = fingers.get(e.pointerId);
  if (!viewing || !was) return;
  const now = { x: e.clientX, y: e.clientY };
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()],
      [c, d] = [...fingers].map(([id, q]) => (id === e.pointerId ? now : q));
    zoomBy(
      cam,
      Math.hypot(c.x - d.x, c.y - d.y) /
        Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    );
  } else if (fingers.size === 1) {
    // Content follows the finger: world units per pixel at this zoom.
    const unit = sc.depth / innerHeight;
    panBy(cam, -(now.x - was.x) * unit, (-(now.y - was.y) * unit) / sc.sinT);
  }
  fingers.set(e.pointerId, now);
});
for (const end of ["pointerup", "pointercancel"] as const)
  el("play").addEventListener(end, (e) => fingers.delete(e.pointerId));
el("echo").onclick = () => {
  g.press("echo");
  el("echo").blur();
};
// Ready, a tap binds the chosen element; while it holds or recharges, a tap
// picks the element that comes next.
el("rite").onclick = () => {
  if (g.bound > 0 || g.rebind > 0)
    chosen = order[(order.indexOf(chosen) + 1) % order.length];
  else rite();
  el("rite").blur();
};
el("pack").onclick = inventory;
el("reading").onclick = advance;
el("radar").onclick = valleyMap;
el("radar").onkeydown = (e) => {
  if (e.code === "Enter" || e.code === "Space") {
    e.preventDefault();
    e.stopPropagation();
    valleyMap();
  }
};
onblur = () => {
  clear();
  if (page == "game") pause();
};
document.onvisibilitychange = () => {
  if (document.hidden) onblur?.call(window, new FocusEvent("blur"));
};
cn("world").addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  frozen = true;
  dialog(
    "Grafis terputus",
    "Muat ulang untuk kembali ke checkpoint.",
    [["Muat ulang", () => location.reload()]],
    () => {},
  );
});
cn("world").addEventListener("webglcontextrestored", () => {
  frozen = false;
  if (g.mode == "playing") pause();
  else ending();
});
const pad = el("stick");
function drag(e: PointerEvent) {
  if (!pad.hasPointerCapture(e.pointerId)) return;
  let b = pad.getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    z = e.clientY - b.y - b.height / 2,
    n = Math.max(1, Math.hypot(x, z) / 36);
  stick = joystickInput(x, z);
  (pad.firstElementChild as HTMLElement).style.transform =
    "translate(" + x / n + "px," + z / n + "px)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  drag(e);
};
pad.onpointermove = drag;
pad.onlostpointercapture = () => {
  stick = pos(0, 0);
  pad.firstElementChild!.setAttribute("style", "");
};
document.querySelectorAll<HTMLElement>("[data-act]").forEach((b) => {
  const act = b.dataset.act as Action;
  const release = () => b.classList.remove("down");
  // Fire on contact. Waiting for the finger to lift makes every attack feel late.
  // The save button reads an inscription when one is near.
  const use = () => (act === "save" ? interact() : g.press(act));
  b.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    b.classList.add("down");
    use();
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"])
    b.addEventListener(name, release);
  // A keyboard or assistive activation carries no pointer detail, so it is not a repeat.
  b.addEventListener("click", (event) => {
    if (event.detail === 0) use();
  });
});
onresize = () => {
  homeScene.resize();
  sc?.resize();
  fx?.resize();
  if (g) draw(0);
};
updateSound();
requestAnimationFrame(frame);
load()
  .then((data) => {
    saved = data;
  })
  .catch((e) => toast(e?.message || "Penyimpanan tidak tersedia."))
  .finally(home);
