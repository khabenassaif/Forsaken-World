"""Play a three-wave duel on the offline build with Chromium WebGL 2."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(__file__).resolve().parents[1] / "dist" / "Forsaken-World-Hujan-Bara-Interaktif.html"


def verify(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(120000)
    page.goto(html.as_uri() + "?still&hint&q=low")
    page.wait_for_function("window.__fw?.ready")

    def play(n, guard=False, cut=False):
        return page.evaluate("""([n,guard,cut])=>{
            __fw.play(n,{guard},cut);
            return __fw.state()
        }""", [n,guard,cut])

    first = play(367)
    assert first["foeMode"] == "scratch" and first["hp"] == 100, first
    timed = play(round((first["windup"]-first["foeTime"])*60)+2, True)
    assert timed["focus"] == 50 and timed["hp"] == 100, timed
    counter = play(116, cut=True)
    assert counter["hits"] == 2 and counter["focus"] == 84, counter
    print("Timed parry and counter passed.", flush=True)
    page.evaluate("__fw.mode('ascii')")
    final = play(120, cut=True)
    assert final["wins"] == 1 and final["ascii"] and final["focus"] == 100, final
    page.evaluate("__fw.mode('3d')")
    second = play(286)
    assert second["wave"] == 2 and second["foeMode"] != "gone", second
    page.keyboard.press("e")
    s = play(35)
    assert s["hits"] == 2 and s["focus"] == 0, s
    print("Wave two, Gema and mode switching passed.", flush=True)
    # Position the hero before each cut. No direct writes to simulation state.
    for i in range(64):
        if s["cleared"]:
            break
        d = ((s["foeX"] - s["x"])**2 + (s["foeZ"]-s["z"])**2)**.5
        if s["foeMode"] == "gone":
            s = play(185)
        elif d < 2.14 and s["cut"] < 0 and s["hits"] < 3:
            s = play(48, cut=True)
        else:
            s = play(44)
        print(i, s["wave"], s["foeMode"], s["hits"], s["hp"], round(d,2), flush=True)
    assert s["cleared"] and s["wins"] == 3, s
    assert play(270)["wave"] == 3
    page.keyboard.press("r")
    fresh = play(1)
    assert fresh["focus"] == fresh["wins"] == 0 and fresh["hp"] == 100, fresh
    assert not errors, errors
    print("Three waves, victory and restart passed.", flush=True)


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--chromium", required=True)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=[
            "--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
            "--disable-dev-shm-usage"])
        try:
            verify(browser.new_page(viewport={"width": 560, "height": 346}))
        finally:
            browser.close()
