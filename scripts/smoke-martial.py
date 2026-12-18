"""Play the offline Sanggar Roh release, using an existing Chromium."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML=Path(__file__).resolve().parents[1]/"dist"/"Forsaken-World-Sanggar-Roh.html"

def verify(page):
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.on("request",lambda r:errors.append(r.url) if r.url.startswith(("http:","https:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(120_000)
    page.goto(HTML.as_uri()+"?q=low")
    page.wait_for_function("window.__fw?.ready")
    page.locator(".dojo-panel select").select_option("9")
    page.locator(".dojo-slow").click()
    page.locator(".dojo-pause").click()
    phase=page.evaluate("__fw.state().dojoPhase")
    page.keyboard.press("t")
    assert page.evaluate("__fw.state().ascii")
    assert page.evaluate("__fw.state().dojoPhase")==phase
    page.locator(".dojo-duel").click()
    page.wait_for_function("!__fw.state().dojo && __fw.state().activeTechnique===9")
    page.keyboard.press("k")
    page.wait_for_function("__fw.state().technique>=0")
    page.wait_for_function("__fw.state().technique<0")
    page.keyboard.press("Space")
    page.wait_for_function("__fw.state().roll>=0")
    page.wait_for_function("__fw.state().roll<0")
    page.keyboard.press("p")
    page.wait_for_function("__fw.state().lake")
    page.keyboard.press("m")
    page.wait_for_function("__fw.state().dojo")
    page.keyboard.press("m")
    page.wait_for_function("__fw.state().lake && !__fw.state().dojo")
    assert not errors,errors

if __name__=="__main__":
    parser=ArgumentParser(__doc__)
    parser.add_argument("--chromium")
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,
            args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage"])
        try: verify(browser.new_page(viewport={"width":960,"height":600}))
        finally: browser.close()
    print("Sanggar Roh keyboard, timeline, rendering switch, and location transitions passed.")
