import { discs, ui, signs, slotOf, impulse } from "./stormIcons";
import { quickSlot } from "./stormInput";

type Page = "intro" | "pause" | "win" | "loss" | "game";
export function stormMenu(
  hud: HTMLElement,
  options: {
    resume: (restart: boolean, practice: boolean) => void;
    pause: () => void;
    mute: () => boolean;
    action: (key: string, down: boolean) => void;
    canPause: () => boolean;
    getAura: () => string | null;
    choose: (i: number, commit: boolean) => void;
    flip: () => void;
    isAscii: () => boolean;
  },
) {
  const page = document.createElement("section");
  page.id = "chapter";
  page.hidden = true;
  page.innerHTML = `
 <div class="dust" aria-hidden="true"></div>
 <div class="mast"><div class="seal">${ui.seal} FORSAKEN WORLD</div>
 <div class="soundset"><button class="switch" title="Tukar tampilan · T"></button><button class="quiet" title="Suara" aria-label="Suara" aria-pressed="true">${ui.sound}</button></div></div>
 <div class="chapter-copy"><div class="chapter-kicker"></div>
 <h1></h1><p></p>
 <div class="loadout">
 <div class="label-aura">Aura awal <i></i> <b></b></div>
 <div class="intro-signs" role="group" aria-label="Pilih aura awal">${discs()}</div></div>
 <div class="choices"><button class="begin"><span></span>${ui.arrow}</button><button class="learn">${ui.blades} Sanggar jurus</button></div></div>
 <div class="chapter-bottom"><small></small></div>`;
  document.body.append(page);
  const find = (s: string) => page.querySelector<HTMLElement>(s)!;
  const buttons = [...page.querySelectorAll<HTMLButtonElement>(".disc")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let mode: Page = "game",
    saved = slotOf(options.getAura());
  let mouseX = 0,
    mouseY = 0,
    x = 0,
    y = 0;
  for (let i = 0; i < 19; i++) {
    const ember = document.createElement("i");
    ember.style.cssText = `left:${(i * 73) % 99}%;animation-duration:${6 + (i % 7)}s;animation-delay:-${(i * 2.7) % 12}s`;
    find(".dust").append(ember);
  }
  function paint(index: number) {
    page.style.setProperty("--aura", signs[index].colour);
    buttons.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(i === index)),
    );
    find(".label-aura b").textContent = signs[index].name;
  }
  function choose(i: number, commit: boolean) {
    if (mode !== "intro") return;
    if (commit) {
      saved = i;
      impulse(buttons[i]);
    }
    paint(i);
    options.choose(i, commit);
  }
  buttons.forEach((button, i) => {
    button.onpointerenter = (e) => {
      if (e.pointerType === "mouse") choose(i, false);
    };
    button.onclick = () => choose(i, true);
  });
  find(".intro-signs").onpointerleave = () => {
    if (mode === "intro" && slotOf(options.getAura()) !== saved)
      choose(saved, false);
  };
  page.onpointermove = (e) => {
    if (mode !== "intro" || motion.matches) return;
    mouseX = e.clientX / innerWidth - 0.5;
    mouseY = e.clientY / innerHeight - 0.5;
  };
  page.onpointerleave = () => {
    mouseX = mouseY = 0;
  };
  function tilt() {
    x += ((motion.matches ? 0 : mouseX) - x) * 0.1;
    y += ((motion.matches ? 0 : mouseY) - y) * 0.1;
    return [x, y];
  }
  const syncMode = () => {
    find(".switch").textContent = options.isAscii() ? "ASCII" : "3D";
    find(".switch").setAttribute(
      "aria-label",
      options.isAscii() ? "Beralih ke 3D" : "Beralih ke ASCII",
    );
  };
  find(".switch").onclick = () => {
    options.flip();
    syncMode();
  };
  let lastFocus: HTMLElement | null = null;
  function show(next: Page, stats = "") {
    if (mode === next) return;
    mode = next;
    page.hidden = mode === "game";
    hud.inert = !page.hidden;
    document.body.classList.toggle("storm-hidden", !page.hidden);
    if (mode === "game") {
      if (lastFocus && lastFocus.isConnected && lastFocus !== document.body)
        lastFocus.focus({ preventScroll: true });
      return;
    }
    lastFocus = document.activeElement as HTMLElement;
    page.dataset.page = mode;
    const [title, desc, btn, hint, eyebrow] = {
      intro: [
        "Hujan <em>Bara</em>",
        "Tiga roh mendekati gerbang. Tangkis serangan mereka dan temukan celah untuk membalas.",
        "Mulai duel",
        "Arahkan kursor ke simbol aura untuk mencoba",
        "Lembah Ronin",
      ],
      pause: [
        "Jeda",
        "Tangkis saat penanda berubah emas. Balas dalam 1,5 detik untuk serangan ganda.",
        "Lanjutkan",
        "Esc  ·  Kembali ke duel",
        "Hujan Bara",
      ],
      win: [
        "Gerbang Aman",
        "Ketiga roh telah terusir. Gerbang kembali sunyi.",
        "Duel lagi",
        stats,
        "Kemenangan",
      ],
      loss: [
        "Ronin Tumbang",
        "Hindari sapuan dengan berguling atau berlindung di balik pilar.",
        "Coba lagi",
        stats,
        "Duel berakhir",
      ],
    }[mode];
    find("h1").innerHTML = title;
    find("p").textContent = desc;
    find(".begin span").textContent = btn;
    find("small").textContent =
      mode === "intro" && matchMedia("(pointer:coarse)").matches
        ? "Ketuk simbol untuk mencoba aura"
        : hint;
    find(".chapter-kicker").textContent = eyebrow;
    syncMode();
    paint(saved);
    if (mode !== "intro") {
      options.pause();
      find(".begin").focus({ preventScroll: true });
    }
  }
  const resume = (practice = false) => {
    if (mode === "game") return;
    if (mode === "intro") options.choose(saved, false);
    const again = mode === "win" || mode === "loss";
    show("game");
    options.resume(again, practice);
  };
  const pause = () => {
    if (mode === "game" && options.canPause()) show("pause");
  };
  find(".begin").onclick = () => resume();
  find(".learn").onclick = () => resume(true);
  find(".quiet").onclick = () => {
    const muted = options.mute();
    find(".quiet").innerHTML = muted ? ui.silent : ui.sound;
    find(".quiet").setAttribute("aria-pressed", String(!muted));
    find(".quiet").title = muted ? "Nyalakan suara" : "Matikan suara";
  };
  hud.insertAdjacentHTML(
    "beforeend",
    `<button class="halt" title="Jeda (Esc)" aria-label="Jeda">${ui.pause}</button><div class="pad" role="group" aria-label="Aksi duel"><button data-action="cut">${ui.blades}Tebas<kbd>J</kbd></button><button data-action="tech">${ui.tech}Jurus<kbd>K</kbd></button><button data-action="guard">${ui.guard}Tahan<kbd>Q</kbd></button><button data-action="roll">${ui.roll}Hindar<kbd>Spasi</kbd></button></div>`,
  );
  hud.querySelector<HTMLButtonElement>(".halt")!.onclick = pause;
  for (const key of hud.querySelectorAll<HTMLButtonElement>(".pad button")) {
    key.onpointerdown = (e) => {
      if (!e.isPrimary && e.pointerType !== "touch") return;
      key.setPointerCapture(e.pointerId);
      options.action(key.dataset.action!, true);
    };
    key.onlostpointercapture = () => options.action(key.dataset.action!, false);
    key.onclick = (e) => {
      if (e.detail !== 0) return;
      const action = key.dataset.action!;
      if (action === "guard") {
        options.action(action, true);
        setTimeout(() => options.action(action, false), 165);
      } else options.action(action, true);
    };
  }
  addEventListener(
    "keydown",
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (mode !== "game") {
        e.stopImmediatePropagation();
        if (e.repeat) return;
        const n = quickSlot(e.code);
        if (n !== null && mode === "intro") {
          choose(n, true);
          return;
        }
        if (e.code === "KeyT" && mode === "intro") {
          options.flip();
          syncMode();
          return;
        }
        if (e.code === "Enter" && e.target instanceof HTMLButtonElement) return;
        if (
          e.code === "Enter" ||
          (e.code === "Escape" && mode === "pause") ||
          (e.code === "KeyR" && (mode === "win" || mode === "loss"))
        )
          resume();
        if (e.code === "KeyM") resume(true);
      } else if (e.code === "Escape" && !e.repeat && options.canPause()) {
        e.stopImmediatePropagation();
        pause();
      }
    },
    true,
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  show("intro");
  return { show, current: () => mode, tilt };
}
