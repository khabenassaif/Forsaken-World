import { type Element, elementNames } from "../balance";
import { elements, hues } from "./elementFx";

// Same actions for tap, keyboard and mouse. The icons remain distinguishable
// when the hue of an elemental effect is hard to perceive.
export const icons = [
  "M12 2C12 8 5 9 5 15a7 7 0 0 0 14 0c0-4-2-6-3-7 0 3-2 4-3 4C15 8 14 5 12 2ZM9 17c0-2 2-3 2-3-1 4 3 3 3 6",
  "M14 2 4.5 14H11l-1 8 10-13h-7z",
  "M12 2v20M3.34 7l17.32 10m0-10L3.34 17M9 4l3 3 3-3M9 20l3-3 3 3M3.4 10.4l4.2-1.1-1-4.2m10.8 13.8-1-4.2 4.2-1.1M6.6 18.9l1-4.2-4.2-1.1m17.2-3.2-4.2-1.1 1-4.2",
  "M12 1c1 8 2 9 10 11-8 1-9 3-10 11C10 15 9 14 2 12c7-2 9-3 10-11ZM5 3v4M3 5h4m12 11v5m-2.5-2.5h5",
  "M12 4C8 4 4 7 4 12s4 8 8 8 6-2 6-5c0-5-7-6-8-2 0 2 2 3 3 2M9 2C0 4-1 15 6 19M15 4c5 1 8 6 6 12M8 9c4-5 11-2 11 3",
];
const style = `
.hud{--pad:max(22px,env(safe-area-inset-left),env(safe-area-inset-right));--floor:max(22px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#06081291,transparent 18%,transparent 74%,#03060985);user-select:none}
.hud .where{left:var(--pad);top:max(22px,env(safe-area-inset-top));gap:3px}
.hud .small{font-size:11px;color:#f0e1c4;letter-spacing:.27em}
.hud .name{color:#fff2d7;font-size:clamp(21px,2.1vw,29px);line-height:1.18}
.hud button{pointer-events:auto;cursor:pointer;touch-action:manipulation;font-family:inherit;color:#fff3db;
 border:1px solid #f5ddaa5e;background:rgba(7,12,19,.86);min-height:44px;font-size:13px}
.hud button:focus-visible{outline:2px solid #ffdf92;outline-offset:3px;z-index:2}
.hud button:active{filter:brightness(1.5)}
.hud .mode{bottom:auto;top:max(22px,env(safe-area-inset-top));right:var(--pad);border:1px solid #ead6ae55}
.hud .mode button{min-width:62px;letter-spacing:.1em;border:0;padding:0 14px}
.hud .mode button.on{background:#ead4a7;color:#14171a;font-weight:bold}

.hud .affinities,.hud .actions,.hud .guide{position:absolute;display:flex;bottom:var(--floor);gap:6px}
.hud .affinities,.hud .guide{left:var(--pad)}
.hud .actions{right:var(--pad);align-items:center}
.hud .guide{bottom:calc(var(--floor) + 74px);font-size:12px;color:#ecdfcb;line-height:1.4}
.hud .affinities button{width:65px;height:61px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;position:relative;letter-spacing:.01em;font-size:12px}
.hud .affinities button[aria-pressed=true]{border:1px solid var(--h);box-shadow:0 0 18px #0008,inset 0 -13px 19px -10px color-mix(in srgb,var(--h) 48%,transparent);color:var(--h)}
.hud .affinities button[aria-pressed=true]:after{content:"";position:absolute;bottom:-1px;left:27%;width:46%;height:2px;background:var(--h);box-shadow:0 0 9px var(--h)}
.hud .affinities svg{width:23px;height:23px;color:var(--h)}
.hud .affinities sup{position:absolute;top:3px;left:5px;font-size:10px;color:#c1b8a6}
.hud .actions button{padding:0 17px;height:47px;display:flex;align-items:center;justify-content:center;gap:10px}
.hud .actions .place{background:#ebd4a7;color:#151415;font-weight:600}
.hud kbd{font:inherit;font-size:11px;border:1px solid currentColor;border-radius:2px;min-width:17px;line-height:18px;opacity:.7}
.hud.lake .foe{display:none}
.hud .touch{display:none}
@media (hover:hover){.hud button:hover{border-color:#ffe6b7;filter:brightness(1.23)}}
@media (pointer:coarse){.hud kbd,.hud sup,.hud .guide{display:none}.hud .touch{display:flex}}
@media (max-width:720px){.hud{--pad:max(12px,env(safe-area-inset-left),env(safe-area-inset-right));--floor:max(15px,env(safe-area-inset-bottom))}
.hud .where,.hud .mode{top:max(16px,env(safe-area-inset-top))}.hud .where{padding-left:9px}.hud .small{font-size:10px;letter-spacing:.15em}.hud .name{font-size:18px;letter-spacing:.02em}
.hud .mode button{min-width:48px;font-size:12px;padding:0 10px}
.hud .foe{top:max(68px,calc(52px + env(safe-area-inset-top)));right:var(--pad);left:auto;padding-right:2px;transform:none;align-items:end}
.hud .foe.on{transform:none}.hud .foe .note{display:none}
.hud .affinities,.hud .actions{left:50%;right:auto;transform:translateX(-50%);width:min(350px,100vw - 2 * var(--pad))}
.hud .affinities button{min-width:0;width:auto;flex:1;padding:0;height:55px;font-size:11px}
.hud .actions{bottom:calc(var(--floor) + 62px);white-space:nowrap}.hud .actions button{flex:1;height:44px;gap:7px;padding:0 6px;font-size:12px}
.hud .guide{bottom:calc(var(--floor) + 113px);font-size:10px;width:100%;left:0;justify-content:center}
.hud .affinities sup{display:none}}
@media(max-height:525px){.hud .guide{display:none}.hud{--floor:10px;--pad:max(12px,env(safe-area-inset-left),env(safe-area-inset-right))}.hud .where,.hud .mode{top:max(10px,env(safe-area-inset-top))}.hud .name{font-size:17px}
.hud .actions{bottom:var(--floor);left:auto;right:var(--pad);transform:none;width:auto}.hud .actions button{font-size:12px;padding:0 10px;min-width:50px}.hud kbd,.hud .affinities sup{display:none}
.hud .affinities{width:auto;left:var(--pad);transform:none;gap:3px}.hud .affinities button{height:46px;min-width:47px;font-size:10px;gap:1px}.hud .affinities svg{height:19px}}
@media(max-width:525px) and (max-height:525px){.hud .actions{bottom:calc(var(--floor) + 53px)}}
.hud .tour{display:flex;align-items:center;justify-content:center;gap:8px;position:absolute;top:calc(max(22px,env(safe-area-inset-top)) + 53px);right:var(--pad);padding:0 14px;font-size:12px}
.hud .tour[aria-pressed=true]{color:#bce8ff;border-color:#aadaff}
.hud:not(.lake) .tour,.hud:not(.lake) .release{display:none}
.hud .actions .release{color:#b5e5ff;border-color:#8fd2f799}
@media(max-width:880px){.hud .actions button{padding:0 9px}.hud .actions kbd{display:none}.hud .actions .place{flex:.7}}
@media(max-width:720px){.hud .tour{top:calc(max(16px,env(safe-area-inset-top)) + 51px);padding:0 10px;font-size:11px}.hud .actions button{padding:0 2px}.hud .actions{gap:4px}}
@media(max-height:525px){.hud .actions button{padding:0 7px;font-size:11px}.hud .tour{top:calc(max(10px,env(safe-area-inset-top)) + 50px)}}
@media(max-width:569px) and (max-height:525px){.hud .actions{bottom:calc(var(--floor) + 53px)}}
`;

export function controls(
  hud: HTMLElement,
  select: (v: string | null) => void,
  toggle: () => void,
  cast: () => void,
  release: () => void,
  tour: () => void,
) {
  const css = document.createElement("style");
  css.textContent = style;
  document.head.append(css);
  const panel = document.createElement("div");
  panel.className = "affinities";
  panel.setAttribute("role", "group");
  panel.setAttribute("aria-label", "Aura dan elemen pedang");
  const choices = [...elements, null];
  const buttons = choices.map((e, i) => {
    const b = document.createElement("button"),
      label = e ? elementNames[e] : "Roh",
      k = (i + 1) % 5;
    b.style.setProperty("--h", e ? hues[e] : "#a1dfff");
    b.title = (e ? "Pilih " + label : "Pulihkan aura roh") + " (" + k + ")";
    b.setAttribute("aria-label", label);
    b.innerHTML =
      '<sup aria-hidden="true">' +
      k +
      '</sup><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.48" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      icons[i] +
      '"/></svg>' +
      label;
    b.onclick = () => select(e);
    panel.append(b);
    return b;
  });
  hud.append(panel);
  hud.insertAdjacentHTML(
    "beforeend",
    '<div class="guide"></div><div class="guide touch"></div><button class="tour" title="Putar atau hentikan demo (C)"><kbd>C</kbd><span></span></button><div class="actions"><button class="release" title="Lepas Roh (J)"><kbd>J</kbd>Lepas Roh</button><button class="cast" title="Panggil dua bayangan (E)"><kbd>E</kbd>Panggil Gema</button><button class="place"><kbd>P</kbd><span></span></button></div>',
  );
  const place = hud.querySelector<HTMLButtonElement>(".place")!;
  place.onclick = toggle;
  hud.querySelector<HTMLButtonElement>(".release")!.onclick = release;
  const auto = hud.querySelector<HTMLButtonElement>(".tour")!;
  auto.onclick = tour;
  hud.querySelector<HTMLButtonElement>(".cast")!.onclick = cast;
  hud.addEventListener("click", (event) => {
    if (event.detail > 0 && document.activeElement instanceof HTMLButtonElement)
      document.activeElement.blur();
  });
  hud.querySelector(".small")!.textContent = "Forsaken World";
  return (
    lake: boolean,
    selected: Element | null,
    wide: boolean,
    playing: boolean,
  ) => {
    auto.setAttribute("aria-pressed", String(playing));
    auto.querySelector("span")!.textContent = playing
      ? "Hentikan"
      : "Putar demo";
    hud.classList.toggle("lake", lake);
    hud.querySelector(".name")!.textContent = lake
      ? "Telaga Gema"
      : "Gerbang Roh";
    hud.querySelector(".place span")!.textContent = lake
      ? "Duel →"
      : "← Ke telaga";
    place.title =
      (lake ? "Duel di Gerbang Roh" : "Kembali ke Telaga Gema") + " (P)";
    hud.querySelector(".guide")!.textContent = lake
      ? "Seret untuk memutar · Roda untuk zoom"
      : wide
        ? "Seret untuk geser · Roda untuk zoom · V kembali"
        : "WASD gerak · Shift lari · J tebas · K jurus · Q tahan · Spasi hindar · R ulang · V kamera";
    hud.querySelector(".touch")!.textContent = lake
      ? "Seret untuk memutar kamera"
      : "Geser kiri untuk bergerak · Ketuk kanan untuk menebas · M sanggar";
    buttons.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(choices[i] === selected)),
    );
  };
}
