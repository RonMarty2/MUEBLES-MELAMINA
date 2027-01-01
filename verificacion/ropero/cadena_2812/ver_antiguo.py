import sys, os, threading
sys.path.insert(0, "C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/herramientas")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from playwright.sync_api import sync_playwright
D = "file:///C:/Users/lmigu/AppData/Local/Temp/muebles_cuarto/diseno/"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); g = b.new_page(viewport={"width": 1366, "height": 768}); err = []
    g.on("pageerror", lambda e: err.append(str(e)[:200]))
    g.goto(D + "DISENADOR_MUEBLES.html"); g.wait_for_timeout(2500)
    print("aviso visible:", g.locator("#aviso-antiguo").is_visible(), "errores:", err)
    g.screenshot(path="C:/Users/lmigu/AppData/Local/Temp/muebles_cuarto/laminas/antiguo.png")
    r = g.evaluate("() => { const m = mueble; return [1,2,3].map(n => datosCorredera(m, n) && datosCorredera(m, n).desdePisoInterior); }")
    print("altura de cada cajon:", r)
    g.goto(D + "DISENADOR_MUEBLES.html?test=1"); g.wait_for_timeout(2500)
    t = g.locator("#resultado-tests"); print("autoprueba:", t.inner_text().splitlines()[0] if t.count() else "no salio", [l for l in (t.inner_text().splitlines() if t.count() else []) if "FALLA" in l][:5])
    b.close()
