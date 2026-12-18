import { routines, type Routine } from "./martial";

const css = `
.hud .dojo-entry{position:absolute;top:calc(max(22px,env(safe-area-inset-top)) + 54px);left:var(--pad);padding:0 12px;font-size:12px;background:#181d25e8;border-color:#c5ab77;color:#ffe7b6}
.hud .dojo-entry.on{background:#e8cea0;color:#17191d}
.hud.dojo .actions,.hud.dojo .affinities,.hud.dojo .foe,.hud.dojo .guide,.hud.dojo .tour{display:none!important}
.hud .dojo-panel{position:absolute;bottom:var(--floor);left:50%;transform:translateX(-50%);width:min(630px,calc(100% - 28px));padding:8px 12px;box-sizing:border-box;pointer-events:auto;background:linear-gradient(135deg,#141b25ed,#090d13ee);border:1px solid #b99d696e;box-shadow:0 12px 50px #0008;text-shadow:none;display:grid;gap:4px;border-radius:3px}
.hud .dojo-panel[hidden]{display:none}
.dojo-panel .dojo-heading{display:none;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:#dcc18b;letter-spacing:.08em}
.dojo-panel select{width:100%;padding:10px;background:#10151d;border:1px solid #a38b5a85;color:#fff0d4;font:inherit;font-size:14px;min-height:44px;border-radius:2px;box-sizing:border-box}
.dojo-panel .dojo-meta{font-size:11px;color:#c3c9cb;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}
.dojo-panel .dojo-timeline{width:100%;margin:0;accent-color:#e5c98e;height:22px}
.dojo-panel .dojo-buttons{display:flex;gap:6px;align-items:stretch}
.dojo-panel .dojo-buttons button{padding:0 12px;min-height:44px;flex:1;white-space:nowrap}
.dojo-panel .dojo-buttons .dojo-duel{background:#e8cea0;color:#17191d}
.dojo-panel button:disabled{opacity:.42;cursor:default}
@media(max-width:600px){.hud .dojo-entry{top:66px;font-size:11px;min-height:44px}.hud .dojo-panel{padding:10px;gap:5px}.dojo-panel select{font-size:12px}.dojo-panel .dojo-buttons button{padding:0 5px;font-size:10px}.dojo-panel .dojo-meta{font-size:10px}}
@media(max-height:525px){.hud .dojo-entry{top:55px}.hud .dojo-panel{width:min(580px,calc(100% - 28px));padding:6px 10px;gap:3px}.dojo-panel .dojo-buttons button{min-height:44px}.dojo-panel .dojo-heading{font-size:10px}}
`;

export function martialControls(
  hud: HTMLElement,
  callbacks: {
    toggle: () => void;
    choose: (id: number) => void;
    previous: () => void;
    next: () => void;
    pause: () => void;
    slow: () => void;
    seek: (phase: number) => void;
    duel: () => void;
  },
) {
  const sheet = document.createElement("style");
  sheet.textContent = css;
  document.head.append(sheet);
  const entry = document.createElement("button");
  entry.className = "dojo-entry";
  entry.textContent = "Sanggar jurus · M";
  entry.onclick = callbacks.toggle;
  const p = document.createElement("section");
  p.className = "dojo-panel";
  p.hidden = true;
  p.setAttribute("aria-label", "Pustaka gerakan");
  p.innerHTML =
    '<div class="dojo-heading"><span>PUSTAKA GERAKAN</span><span class="dojo-count"></span></div><select aria-label="Pilih gerakan"></select><div class="dojo-meta"><span class="dojo-style"></span><span class="dojo-source"></span></div><input class="dojo-timeline" aria-label="Posisi animasi" type="range" min="0" max="1000" step="1" value="0"><div class="dojo-buttons"><button class="dojo-prev" aria-label="Gerakan sebelumnya">‹</button><button class="dojo-pause">Jeda</button><button class="dojo-slow">1×</button><button class="dojo-next" aria-label="Gerakan berikutnya">›</button><button class="dojo-duel">Pakai duel</button></div>';
  hud.append(entry, p);
  const sel = p.querySelector("select")!,
    style = p.querySelector(".dojo-style")!,
    source = p.querySelector(".dojo-source")!,
    count = p.querySelector(".dojo-count")!,
    timeline = p.querySelector("input")!,
    pause = p.querySelector<HTMLButtonElement>(".dojo-pause")!,
    slow = p.querySelector<HTMLButtonElement>(".dojo-slow")!,
    duel = p.querySelector<HTMLButtonElement>(".dojo-duel")!;
  for (const r of routines) {
    const option = document.createElement("option");
    option.value = String(r.id);
    option.textContent = String(r.id).padStart(2, "0") + " · " + r.title;
    sel.append(option);
  }
  sel.onchange = () => callbacks.choose(+sel.value);
  timeline.oninput = () => callbacks.seek(+timeline.value / 1000);
  p.querySelector<HTMLButtonElement>(".dojo-prev")!.onclick =
    callbacks.previous;
  p.querySelector<HTMLButtonElement>(".dojo-next")!.onclick = callbacks.next;
  pause.onclick = callbacks.pause;
  slow.onclick = callbacks.slow;
  duel.onclick = callbacks.duel;
  let prev = 0;
  return (
    open: boolean,
    r: Routine,
    phase: number,
    paused: boolean,
    halfspeed: boolean,
  ) => {
    hud.classList.toggle("dojo", open);
    entry.classList.toggle("on", open);
    entry.textContent = open ? "Kembali · M" : "Sanggar jurus · M";
    entry.setAttribute("aria-pressed", String(open));
    p.hidden = !open;
    if (!open) return;
    hud.querySelector(".name")!.textContent = "Sanggar Roh";
    if (prev !== r.id) {
      prev = r.id;
      sel.value = String(r.id);
      style.textContent =
        r.id + "/30 · " + r.style + " · " + r.seconds.toFixed(1) + " dtk";
      source.textContent =
        r.source === "sketch" ? "Dari sketsa pose" : "Interpretasi daftar";
      count.textContent = r.id + " / " + routines.length;
      duel.disabled = !r.duel;
      duel.title = r.duel
        ? "Pilih jurus dan kembali ke duel (K)"
        : "Animasi latihan berpasangan";
    }
    timeline.value = String(Math.round(phase * 1000));
    pause.textContent = paused ? "Putar" : "Jeda";
    slow.textContent = halfspeed ? "0,5×" : "1×";
  };
}
