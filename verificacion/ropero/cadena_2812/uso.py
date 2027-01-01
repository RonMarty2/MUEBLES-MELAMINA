import os, sys, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
D = Path(__file__).parent; U = (D / "v2/MI_CUARTO.html").resolve().as_uri(); S = D / "f4"; S.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 1366, "height": 768}); err = []
    g.on("pageerror", lambda e: err.append(str(e)[:300]))
    g.goto(U); time.sleep(1.5)
    txt = lambda i: g.locator("#" + i).inner_text()
    def pon(etq, v):
        c = g.locator(f'input[aria-label="{etq} en centímetros"]').first; c.fill(str(v)); c.press("Tab"); time.sleep(.5)
    print("CAMPOS", [x.get_attribute("aria-label") for x in g.locator("#vista-cuarto input, #vista-cuarto select").all()])
    print("PANEL\n", txt("vista-cuarto")[:1800])
    # marcar un ropero y luego achicar el cuarto
    g.click("#nav-propuestas"); g.locator("button:visible", has_text="Ropero").first.click(); time.sleep(.6)
    g.locator("button.btn-marca.si:visible").first.click(); time.sleep(.4); g.click("#nav-cuarto")
    pon("Ancho (paredes A y C)", 260); pon("Largo (paredes B y D)", 280); time.sleep(.6)
    print("\nCUARTO 260x280\n", txt("vista-cuarto")[:500]); g.screenshot(path=str(S / "chico.png"))
    g.click("#nav-interesa"); time.sleep(.6); print("\nME INTERESA\n", txt("vista-interesa")); g.screenshot(path=str(S / "interesa.png"))
    g.click("#nav-propuestas"); time.sleep(.6); print("\nPROPUESTAS\n", txt("vista-propuestas")[:700])
    g.click("#nav-cuarto"); pon("Ancho (paredes A y C)", 5); print("\nANCHO 5\n", txt("vista-cuarto")[:400])
    print("errores", err); b.close()
