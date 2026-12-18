"""Offline smoke checks for the WebGL 2 showcase. Requires Python Playwright."""

from argparse import ArgumentParser
from itertools import combinations
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "dist" / "Forsaken-World-Dua-Mode.html"


def check_buttons(page):
    buttons = page.locator(".hud button:visible").evaluate_all(
        """nodes => nodes.map(b => {
          const {left, top, width, height} = b.getBoundingClientRect();
          return [b.innerText, left, top, width, height]
        })"""
    )
    viewport = page.viewport_size
    for label, x, y, w, h in buttons:
        assert w >= 43.9 and h >= 43.9, (label, w, h)
        assert 0 <= x and x + w <= viewport["width"] + 0.1, label
        assert 0 <= y and y + h <= viewport["height"] + 0.1, label
    for a, b in combinations(buttons, 2):
        _, x, y, w, h = a
        _, u, v, r, s = b
        separated = x + w <= u or u + r <= x or y + h <= v or v + s <= y
        assert separated, (viewport, a, b)


def check(page, captures):
    # Never depend on a network fetch, including fonts and external GLB files.
    problems = []
    page.on("pageerror", lambda e: problems.append(str(e)))
    page.on("console", lambda m: problems.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: problems.append(r.url)
            if r.url.startswith(("http:", "https:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(120_000)
    page.goto(HTML.as_uri())
    page.wait_for_function("window.__fw?.ready && !document.querySelector('#loading')")
    state = lambda: page.evaluate("__fw.state()")
    press = page.keyboard.press
    assert state()["lake"] and state()["ascii"] and state()["element"] == "api"
    check_buttons(page)
    press("c")
    press("t")
    assert state()["tour"] and not state()["ascii"]
    page.locator(".release").tap()
    assert not state()["tour"] and state()["release"] < 2.68
    press("p")
    assert not state()["lake"]
    check_buttons(page)
    z = state()["z"]
    page.keyboard.down("w")
    page.wait_for_function("z => __fw.state().z < z - .06", arg=z)
    page.keyboard.up("w")
    press("j")
    press("p")
    before = state()
    press("e")
    press("t")
    for n, element in enumerate([None, "api", "petir", "es", "cahaya"]):
        press(str(n))
        assert state()["element"] == element
    after = state()
    assert before["lake"] and after["lake"]
    assert all(after[k] == before[k] for k in ["clock", "x", "z", "hits"])
    # The still entry exposes deterministic poses and exact renderer counters.
    page.goto(HTML.as_uri() + "?still&hint")
    page.wait_for_function("window.__fw?.ready && document.fonts.status==='loaded'")
    for width, height in [(320, 568), (390, 844), (844, 390), (1280, 720)]:
        page.set_viewport_size({"width": width, "height": height})
        check_buttons(page)
    for mode in ("3d", "ascii"):
        for view, t in [("echo", 1), ("tour", 7.2), ("release", 1.1)]:
            stats = page.evaluate(
                """([mode,view,t])=>{
                    __fw.mode(mode);
                    __fw.set(t,view);
                    return __fw.stats()
                }""",
                [mode, view, t],
            )
            print(mode, view, stats["calls"], stats["triangles"])
            assert 0 < stats["calls"] <= 150 and 0 < stats["triangles"] <= 300_000
            if captures:
                page.screenshot(path=str(captures / f"{view}-{mode}.png"))
    assert not problems, problems


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Optional Chromium executable path")
    parser.add_argument("--captures", type=Path, help="Optional screenshot directory")
    args = parser.parse_args()
    if args.captures:
        args.captures.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium,
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        try:
            check(browser.new_page(viewport={"width": 840, "height": 540},
                                   has_touch=True), args.captures)
        finally:
            browser.close()
