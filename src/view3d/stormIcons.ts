import { icons } from "./controls";
import { elements, hues, elementNames } from "./elementFx";
export function glyph(path: string) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}
export const ui = {
  arrow: glyph("M3 12h17m-6-6 6 6-6 6"),
  sound: glyph("M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"),
  silent: glyph("M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"),
  play: glyph("M7 4v16l13-8z"),
  pause: glyph("M8 5v14m8-14v14"),
  close: glyph("M6 6l12 12M6 18 18 6"),
  blades: glyph(
    "m3 3 5 1 11 11-4 4L4 8zM14 20l6-6m-3 3 5 5M14 7l3-3 4-1-1 5-3 3M9 15l-5 5m-1-6 7 7",
  ),
  portal: glyph(
    "M2 4q10 2 20 0M3 9h18M8 5 6 21m10-16 2 16M5 21h3m8 0h3M12 6v3",
  ),
  wheel: glyph(
    "M12 2 16 7 22 9 18 15 18 21 12 19 6 21 6 15 2 9 8 7ZM12 8l3 4-3 4-3-4Z",
  ),
  guard: glyph("m12 2 8 4v5q0 7-8 11-8-4-8-11V6zM12 6v11"),
  roll: glyph("m3 13 7-7 6 6-7 7m7-13 6 6-6 6"),
  tech: glyph(
    "m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8ZM4 4l3 3m10 10 3 3",
  ),
  seal: `<svg aria-hidden="true" viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="30" cy="30" r="27"/><circle cx="30" cy="30" r="23"/><path d="M11 42 30 21 49 42 M17 35 23 42 30 34 37 42 43 35"/><circle cx="30" cy="17" r="4" fill="currentColor"/></svg>`,
};
export const signs = [...elements, null].map((id, i) => ({
  id,
  name: id ? elementNames[id] : "Roh",
  colour: id ? hues[id] : "#c5b5ff",
  icon: glyph(icons[i]),
  key: (i + 1) % 5,
  hint: [
    "Nyala jingga",
    "Kilat hijau",
    "Kristal biru",
    "Kilau emas",
    "Pedang tanpa aura",
  ][i],
}));
export const slotOf = (element: string | null) =>
  signs.findIndex((s) => s.id === element);
export function discs() {
  return signs
    .map(
      (s) =>
        `<button class="disc" style="--tone:${s.colour}" aria-label="${s.name}" title="${s.name} · ${s.key}">${s.icon}<span>${s.name}</span></button>`,
    )
    .join("");
}
export function impulse(el: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const halo = document.createElement("i");
  halo.className = "echo-wave";
  el.append(halo);
  halo.animate(
    [
      { opacity: 0.88, transform: "scale(.7)" },
      { opacity: 0, transform: "scale(1.7)" },
    ],
    { duration: 490, easing: "ease-out" },
  ).onfinish = () => halo.remove();
}
