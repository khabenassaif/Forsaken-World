import { discs, impulse, signs, slotOf, ui } from "./stormIcons";
import { parryHint, quickSlot, radialIndex, stickOffset } from "./stormInput";
import { chapterStyle, hudStyle, detailStyle } from "./stormStyle";
import { routineById } from "./martial";

type Status = {
  hp: number;
  focus: number;
  foeTime: number;
  windup: number;
  guard: boolean;
  action: string;
  wave: number;
  dead: boolean;
  feedback: string;
  counter: number;
};
export function stormHud(
  hud: HTMLElement,
  options: {
    canOpen: () => boolean;
    resetInput: () => void;
    getAura: () => string | null;
    choose: (i: number, commit: boolean) => void;
    moment: (t: number) => void;
  },
) {
  const style = document.createElement("style");
  style.textContent = chapterStyle + hudStyle + detailStyle;
  document.head.append(style);
  hud.classList.add("glass");
  const find = (s: string) => hud.querySelector<HTMLElement>(s)!;
  const action = find(".cast");
  action.innerHTML = `<span class="charge-ring">${signs[4].icon}</span><span class="charge-title">Gema <b></b></span><kbd>E</kbd>`;
  const charge = find(".charge-title b");
  find(".vitals").insertAdjacentHTML(
    "afterbegin",
    `<div class="wave-mark">${ui.seal}</div>`,
  );
  find(".foe").insertAdjacentHTML(
    "beforeend",
    '<div class="danger"><i></i></div>',
  );
  find(".dojo-panel").insertAdjacentHTML(
    "afterbegin",
    '<div class="impact-list"></div>',
  );
  hud.insertAdjacentHTML(
    "beforeend",
    `
 <button class="open-wheel" aria-label="Buka roda aura" title="Roda aura · B">${ui.wheel}<kbd>B</kbd></button>
 <div class="float-stick"><i></i></div>
 <div class="hit-flare"></div>
 <div role="status" class="pulse-text"></div>
 <div class="timing"><b></b><span></span></div>
 <div class="aura-tag"></div>`,
  );
  const dock = find(".affinities"),
    buttons = [...dock.querySelectorAll("button")],
    tag = find(".aura-tag");
  const jump = find(".open-wheel"),
    meter = find(".danger i"),
    timing = find(".timing"),
    prompt = find(".timing b"),
    notice = find(".pulse-text");
  const muted = matchMedia("(prefers-reduced-motion: reduce)");
  let chosen = -1,
    chargeValue = -1,
    oldHP = 100,
    prevMessage = "",
    lastRoutine = -1;
  const text = (e: HTMLElement, label: string) => {
    if (e.textContent !== label) e.textContent = label;
  };
  function flash(label: string, type = "") {
    notice.dataset.style = type;
    notice.textContent = label;
    notice.classList.add("lit");
    clearTimeout(clearMsg);
    clearMsg = window.setTimeout(() => notice.classList.remove("lit"), 1260);
    if (!muted.matches)
      notice.animate(
        [
          { opacity: 0, transform: "translate(-50%,9px) scale(.91)" },
          { opacity: 1, transform: "translate(-50%,0) scale(1)" },
        ],
        { duration: 210, easing: "ease-out" },
      );
  }
  let clearMsg = 0;
  function select(i: number, press = true) {
    options.choose(i, press);
    if (press) impulse(buttons[i]);
  }
  buttons.forEach((b, i) => {
    const s = signs[i];
    b.style.setProperty("--tone", s.colour);
    b.innerHTML = s.icon + `<sup>${s.key}</sup><span>${s.name}</span>`;
    b.onclick = () => select(i);
  });
  function sync() {
    const index = slotOf(options.getAura());
    if (index !== chosen) {
      const s = signs[index];
      hud.style.setProperty("--aura", s.colour);
      if (
        chosen >= 0 &&
        !wheel.open &&
        !hud.classList.contains("lake") &&
        !hud.classList.contains("dojo")
      ) {
        flash(s.id ? "Aura " + s.name : s.hint, "aura");
      }
      chosen = index;
    }
    text(tag, signs[index].name);
  }
  const wheel = document.createElement("dialog");
  wheel.className = "compass";
  wheel.setAttribute("aria-label", "Roda aura");
  wheel.innerHTML = `<section><div class="rim"></div><div class="axis"><i></i><b></b><small></small></div>${discs()}</section><button class="dismiss" aria-label="Tutup roda aura">${ui.close}</button><p></p>`;
  document.body.append(wheel);
  const entries = [...wheel.querySelectorAll<HTMLButtonElement>(".disc")],
    dial = wheel.querySelector("section")!;
  let viaKey = false,
    choice = 0,
    original = 0;
  function point(i: number) {
    if (choice === i) return;
    choice = i;
    entries.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    const s = signs[i];
    wheel.style.setProperty("--aura", s.colour);
    wheel.querySelector(".axis i")!.innerHTML = s.icon;
    wheel.querySelector(".axis b")!.textContent = s.name;
    wheel.querySelector(".axis small")!.textContent = s.hint;
    options.choose(i, false);
  }
  function open(held = false) {
    if (wheel.open || !options.canOpen()) return;
    original = slotOf(options.getAura());
    viaKey = held;
    options.resetInput();
    choice = -1;
    wheel.querySelector("p")!.textContent = held
      ? "Lepas B untuk memilih  ·  Esc untuk batal"
      : "Pilih aura  ·  Duel dijeda";
    wheel.showModal();
    point(original);
    entries[original].focus({ preventScroll: true });
  }
  function close(apply: boolean) {
    if (!wheel.open) return;
    viaKey = false;
    select(apply ? choice : original, apply);
    wheel.close();
    if (apply) flash("Aura " + signs[choice].name, "aura");
    if (document.activeElement === jump) jump.blur();
  }
  entries.forEach((b, i) => {
    const t = (2 * Math.PI * i) / 5;
    b.style.left = 50 + Math.sin(t) * 42 + "%";
    b.style.top = 50 - Math.cos(t) * 42 + "%";
    b.onpointerenter = () => point(i);
    b.onclick = () => {
      point(i);
      close(true);
    };
  });
  jump.onclick = () => open();
  wheel.onpointermove = (e) => {
    if (e.pointerType === "touch" || !viaKey) return;
    const rect = dial.getBoundingClientRect(),
      d = rect.width / 2;
    const n = radialIndex(
      e.clientX - rect.x - d,
      e.clientY - rect.y - d,
      d * 0.84,
    );
    if (n !== null) point(n);
  };
  wheel.onclick = (e) => {
    if (e.target === wheel) close(false);
  };
  wheel.querySelector<HTMLButtonElement>(".dismiss")!.onclick = () =>
    close(false);
  wheel.oncancel = (e) => {
    e.preventDefault();
    close(false);
  };
  addEventListener("blur", () => close(false));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) close(false);
  });
  addEventListener(
    "keydown",
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (wheel.open) {
        e.stopImmediatePropagation();
        if (e.code === "Tab") return;
        e.preventDefault();
        if (e.code === "Escape") close(false);
        else if (e.code === "Enter" || e.code === "Space")
          close(document.activeElement !== wheel.querySelector(".dismiss"));
        else if (e.code.startsWith("Arrow")) {
          point((choice + (/Left|Up/.test(e.code) ? 4 : 1)) % 5);
          entries[choice].focus({ preventScroll: true });
        } else {
          const i = quickSlot(e.code);
          if (i !== null) {
            point(i);
            close(true);
          }
        }
      } else if (e.code === "KeyB" && !e.repeat && options.canOpen()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        open(true);
      }
    },
    true,
  );
  addEventListener(
    "keyup",
    (e) => {
      if (e.code === "KeyB" && viaKey) close(true);
    },
    true,
  );
  wheel.addEventListener("focusin", (e) => {
    const i = entries.indexOf(e.target as HTMLButtonElement);
    if (i !== -1 && wheel.open && choice >= 0) point(i);
  });
  const stick = find(".float-stick");
  function joystick(x?: number, y?: number, dx = 0, dy = 0) {
    stick.classList.toggle("active", x !== undefined);
    if (x === undefined) return;
    stick.style.left = x + "px";
    stick.style.top = y + "px";
    const [u, v] = stickOffset(dx, dy);
    stick.firstElementChild!.setAttribute(
      "style",
      `transform:translate(${u}px,${v}px)`,
    );
  }
  let lastActive = "";
  function status(s: Status) {
    if (lastActive !== s.action) {
      lastActive = s.action;
      hud.querySelectorAll<HTMLElement>(".pad button").forEach((button) => {
        const on = button.dataset.action === lastActive;
        button.classList.toggle("in-use", on);
        if (on) impulse(button);
      });
    }
    if (s.hp < oldHP && !muted.matches)
      find(".hit-flare").animate([{ opacity: 0.84 }, { opacity: 0 }], {
        duration: 485,
      });
    oldHP = s.hp;
    if (s.focus !== chargeValue) {
      action.style.setProperty("--power", s.focus * 3.6 + "deg");
      text(charge, s.focus === 100 ? "Siap" : s.focus + "%");
      if (s.focus === 100 && chargeValue >= 0) {
        impulse(find(".charge-ring"));
        flash("Gema siap", "aura");
      }
      chargeValue = s.focus;
    }
    const cue = parryHint(s.foeTime, s.windup),
      ready = !!cue?.now && !s.guard;
    hud.classList.toggle("threat", !!cue);
    hud.classList.toggle("perfect", ready);
    hud.classList.toggle("defend", s.guard);
    meter.style.transform = "scaleX(" + (cue?.progress ?? 0) + ")";
    const counter = s.counter > 0;
    const touch = matchMedia("(pointer:coarse)").matches;
    timing.classList.toggle("show", !s.dead && (!!cue || counter));
    timing.classList.toggle("gold", ready || counter);
    text(
      prompt,
      counter
        ? touch
          ? "Balas!"
          : "J  ·  Balas!"
        : s.guard
          ? "Bertahan"
          : ready
            ? touch
              ? "Tangkis!"
              : "Q  ·  Tangkis!"
            : "Siap menangkis",
    );
    timing.style.setProperty(
      "--left",
      counter
        ? String(Math.min(1, s.counter / 1.5))
        : String(cue?.progress ?? 0),
    );
    if (s.feedback !== prevMessage) {
      prevMessage = s.feedback;
      if (s.feedback && !s.feedback.includes("Balas sekarang"))
        flash(s.feedback, s.feedback === "Terkena serangan" ? "hurt" : "");
    }
    text(find(".wave"), "Roh " + s.wave + " / 3");
  }
  function training(id: number, phase: number) {
    const r = routineById(id),
      box = find(".impact-list");
    if (lastRoutine !== id) {
      lastRoutine = id;
      box.replaceChildren();
      box.hidden = !r.impacts.length;
      const label = document.createElement("span");
      label.textContent = "Momen kontak";
      box.append(label);
      r.impacts.forEach((key, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.title = "Jeda saat kontak " + (i + 1);
        btn.textContent =
          (key * r.seconds).toFixed(2).replace(".", ",") + " dtk";
        btn.onclick = () => options.moment(key);
        box.append(btn);
      });
    }
    box.querySelectorAll("button").forEach((b, i) => {
      const on = Math.abs(r.impacts[i] - phase) < 0.012;
      b.classList.toggle("hot", on);
    });
  }
  return { sync, joystick, status, training, flash, opened: () => wheel.open };
}
