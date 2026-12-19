"""Verify combat resources, defeat/retry, and offline view switching."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from argparse import ArgumentParser
HTML=Path(__file__).resolve().parents[1]/"dist"/"Forsaken-World-Sanggar-Roh.html"
def verify(p):
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    p.context.set_offline(True)
    p.goto(HTML.as_uri()+"?still&hint&q=low")
    p.wait_for_function("window.__fw?.ready",timeout=120000)
    state=lambda:p.evaluate("__fw.state()")
    p.evaluate("__fw.play(1,{},true)")
    assert 84<=state()["stamina"]<=85,state()
    p.evaluate("__fw.play(150,{})")
    assert state()["stamina"]>85,state()
    p.evaluate("__fw.play(15,{guard:true})")
    assert state()["guard"]>.8,state()
    p.evaluate("__fw.mode('ascii')")
    assert state()["ascii"] and state()["hp"]==100
    p.evaluate("__fw.mode('3d')")
    # Wait in the arena with no input for the foe to inflict damage.
    for _ in range(12):
        p.evaluate("__fw.play(180,{})")
        if state()["hp"]<=0: break
    assert state()["hp"]==0,state()
    assert p.locator(".retry").is_visible()
    p.keyboard.press("r")
    assert state()["hp"]==100 and state()["stamina"]==100,state()
    for i in [4,5,6,9,12,14,15,17,19,21,25,28,29]:
        for t in [.22,.48,.76]:
            p.evaluate("([i,t])=>__fw.practice(i,t)",[i,t])
    assert not errors,errors
if __name__=="__main__":
    a=ArgumentParser();a.add_argument("--chromium",required=True);args=a.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium,args=["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--disable-dev-shm-usage"])
        try:verify(b.new_page(viewport={"width":900,"height":560}))
        finally:b.close()
    print("Offline flow: stamina, regeneration, guard, defeat/retry and representative routines passed.")
