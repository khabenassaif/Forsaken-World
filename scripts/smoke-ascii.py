"""Render a matched combat frame, atmosphere, and a two-mode camera round trip."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "dist" / "Forsaken-World-Hujan-Bara-ASCII.html"


def verify(page, captures):
    problems = []
    page.on("pageerror", lambda err: problems.append(str(err)))
    page.on("console", lambda msg: problems.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: problems.append(req.url)
            if req.url.startswith(("https:", "http:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(180000)
    page.goto(HTML.as_uri() + "?still")
    page.wait_for_function("window.__fw?.ready")
    state = lambda: page.evaluate("__fw.state()")
    assert state()["ascii"]

    def capture(name, code):
        page.evaluate(code)
        data = page.screenshot()
        assert not problems, problems
        stats = page.evaluate("__fw.stats()")
        assert stats["calls"] > 5 and stats["triangles"] > 10000, stats
        assert len(data) > 16000, "Empty frame"
        print(name, stats["calls"], stats["triangles"], flush=True)
        if captures:
            (captures / (name + ".png")).write_bytes(data)
        return data

    capture("far", "__fw.play(1)")
    capture("mid", "__fw.play(111,{up:true})")
    capture("cut", "__fw.play(27,{},true)")
    hero = capture("hero", "__fw.set(2,'hero')")
    solid = capture("solid", "__fw.mode('3d');__fw.redraw()")
    assert hero != solid and not state()["ascii"]
    pond = capture("pond", "__fw.mode('ascii');__fw.set(1,'pond')")
    next_frame = capture("flow", "__fw.set(1.25,'pond')")
    assert pond != next_frame
    assert state()["lake"] and state()["ascii"]
    before = state()
    capture("pond3d", "__fw.mode('3d');__fw.redraw()")
    capture("return", "__fw.mode('ascii');__fw.redraw()")
    after = state()
    assert all(before[k] == after[k] for k in ("x", "z", "hp", "clock", "hits", "wave", "lake", "ascii"))
    assert page.evaluate("__fw.glyphs().filter(x=>x[2]>=3).length") > 200
    capture("dojo", "__fw.practice(15,.74)")
    assert not problems, problems
    print("Offline ASCII and 3D checks passed.", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--captures", type=Path)
    args = parser.parse_args()
    if args.captures:
        args.captures.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=[
            "--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
            "--disable-dev-shm-usage"])
        try:
            verify(browser.new_page(viewport={"width": 1152, "height": 648}), args.captures)
        finally:
            browser.close()
