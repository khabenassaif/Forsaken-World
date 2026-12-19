"""Exercise the interactive Hujan Bara interface through Chromium while offline."""
from argparse import ArgumentParser
from itertools import combinations
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = Path(__file__).resolve().parents[1]/"dist"/"Forsaken-World-Hujan-Bara-Interaktif.html"


def check_buttons(page):
    rects = page.locator(".hud button:visible").evaluate_all(
        """buttons => buttons.map(b=>{
           const r=b.getBoundingClientRect();
           return [b.title||b.innerText||b.className,r.left,r.top,r.right,r.bottom]
        })"""
    )
    size = page.viewport_size
    for label, x, y, right, bottom in rects:
        assert x >= 0 and y >= 0 and right <= size["width"]+.1 and bottom <= size["height"]+.1, (size,label,x,y,right,bottom)
    for a, b in combinations(rects, 2):
        assert (a[3]<=b[1] or b[3]<=a[1] or a[4]<=b[2] or b[4]<=a[2]), (size,a,b)


def verify(page, touch):
    problems = []
    page.on("pageerror", lambda err: problems.append(str(err)))
    page.on("console", lambda m: problems.append(m.text) if m.type=="error" else None)
    page.on("request", lambda r: problems.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(120_000)
    # Advance the simulation explicitly to make gesture checks repeatable
    # with software WebGL. DOM events and UI state are left intact.
    page.add_init_script("""
        let frames=[];
        window.requestAnimationFrame=fn=>frames.push(fn);
        window.advanceFrame=()=>{
           const current=frames;frames=[];
           current.forEach(fn=>fn(performance.now()));
        };
    """)
    page.goto(HTML.as_uri()+"?q=low")
    page.wait_for_function("window.__fw?.ready", polling=300)
    state = lambda: page.evaluate("__fw.state()")
    tick = lambda: page.evaluate("advanceFrame()")
    press = page.keyboard.press

    def hit(selector):
        x,y = page.locator(selector).evaluate("""el=>{
            const r=el.getBoundingClientRect();
            return [r.left+r.width/2,r.top+r.height/2]
        }""")
        if touch:
            page.touchscreen.tap(x,y)
        else:
            page.mouse.click(x,y)

    assert state()["menu"]=="intro" and state()["clock"]==0
    hit('#chapter .disc[aria-label="Es"]')
    assert state()["element"]=="es"
    hit(".switch")
    assert state()["ascii"]
    hit(".switch")
    hit(".begin")
    tick()
    assert state()["menu"]=="game" and state()["element"]=="es"
    if touch:
        sizes=[(320,568),(390,844),(640,375),(844,390)]
    else:
        sizes=[(860,550),(880,610),(980,600),(1280,720)]
    for w,h in sizes:
        page.set_viewport_size({"width":w, "height":h})
        page.wait_for_timeout(320)
        check_buttons(page)
    start=state()["clock"]
    hit(".open-wheel")
    tick()
    assert state()["wheel"] and start==state()["clock"]
    hit('.compass .disc[aria-label="Petir"]')
    assert not state()["wheel"] and state()["element"]=="petir"
    if not touch:
        page.keyboard.down("b")
        press("ArrowLeft")
        assert state()["element"]=="api"
        press("Escape")
        page.keyboard.up("b")
        assert not state()["wheel"] and state()["element"]=="petir"
        page.keyboard.down("b")
        press("ArrowRight")
        page.keyboard.up("b")
        assert state()["element"]=="es"
    hit('[data-action="tech"]')
    tick()
    assert state()["technique"]>=0
    hit(".halt")
    assert state()["menu"]=="pause"
    hit(".begin")
    hit(".dojo-entry")
    hit(".impact-list button:last-child")
    assert state()["dojo"] and state()["dojoPhase"]==.74
    tick()
    assert state()["dojoPhase"]==.74
    hit(".dojo-entry")
    assert not state()["dojo"]
    assert not problems,problems
    print("Touch" if touch else "Desktop", "passed",flush=True)


if __name__=="__main__":
    parser = ArgumentParser()
    parser.add_argument("--chromium",required=True)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,args=[
            "--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
        try:
            for touch in (False,True):
                page=browser.new_page(viewport={"width":390 if touch else 960,"height":844 if touch else 580},has_touch=touch,is_mobile=touch)
                verify(page,touch)
                page.close()
        finally:
            browser.close()
