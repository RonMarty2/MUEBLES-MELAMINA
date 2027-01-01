"""python hojas.py <carpeta de MI_PLANO> <salida>  -> hoja impresa del soldador: ropero 180 y repisas 120, en PNG."""
import sys, os, threading, time, subprocess
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
P, S = Path(sys.argv[1]), Path(sys.argv[2]); S.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for n, q in (("ropero", "?t=ropero&m=1800x600x2100"), ("repisas", "?t=repisas&m=1200x295x710")):
        g = b.new_page(viewport={"width": 1366, "height": 768}); g.set_default_timeout(8000); g.set_default_navigation_timeout(40000)
        g.on("pageerror", lambda x: print("ERROR", x))
        g.goto((P / "MI_PLANO.html").as_uri() + q); time.sleep(1); g.click("#nav-comprar")
        g.locator("#vista-comprar button:visible", has_text="oldador").first.click(); time.sleep(.3)
        g.evaluate("document.body.classList.add('imprimiendo-soldador')")
        g.pdf(path=str(S / f"{n}.pdf"), format="Letter", print_background=True); g.close()
    b.close()
for n in ("ropero", "repisas"):
    for f in S.glob(n + "-*.png"): f.unlink()
    subprocess.run(["pdftoppm", "-r", "100", "-png", str(S / f"{n}.pdf"), str(S / n)], check=True)
print(sorted(f.name for f in S.glob("*.png")))
