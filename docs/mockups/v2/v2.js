// Mockup v2 view mode: ?mode=3d or ?mode=ascii (ASCII is the game's
// default, PRD M-3). The 3D | ASCII switch and the T key swap every scene
// picture, as the game will, without reloading the page.
(() => {
  const q = new URLSearchParams(location.search).get("mode");
  let mode = q === "3d" ? "3d" : "ascii";
  // Phones get their own portrait render where a page names one.
  const phone = matchMedia("(max-width: 600px)");
  const apply = () => {
    document.documentElement.dataset.mode = mode;
    for (const img of document.querySelectorAll("img[data-scene]")) {
      const name =
        (phone.matches && img.dataset.scenePhone) || img.dataset.scene;
      img.src = `img/${name}-${mode}.webp`;
    }
    for (const b of document.querySelectorAll("[data-set-mode]"))
      b.setAttribute("aria-pressed", String(b.dataset.setMode === mode));
  };
  addEventListener("click", (e) => {
    const b = e.target.closest("[data-set-mode]");
    if (b) {
      mode = b.dataset.setMode;
      apply();
    }
  });
  addEventListener("keydown", (e) => {
    if (e.code === "KeyT" && !e.repeat) {
      mode = mode === "3d" ? "ascii" : "3d";
      apply();
    }
  });
  phone.addEventListener("change", apply);
  apply();
})();
