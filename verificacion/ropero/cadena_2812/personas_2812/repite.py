import sys, os, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
P = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "pagina"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 390, "height": 844}); g.set_default_timeout(8000); g.set_default_navigation_timeout(40000)
    g.on("pageerror", lambda x: print("ERROR", x))
    g.goto((P / "MI_CUARTO.html").as_uri()); time.sleep(1)
    c = g.locator('input[aria-label^="Largo (paredes B y D)"]').first
    print("largo al abrir", c.input_value())
    c.fill("320"); time.sleep(.8); print("largo tras escribir sin salir", c.input_value(), "| foco", g.evaluate("document.activeElement.getAttribute('aria-label')"))
    g.locator('input[aria-label^="Ancho (paredes A y C)"]').first.fill("300"); time.sleep(.8)
    print("largo tras pasar a otro campo", c.input_value(), "| ancho", g.locator('input[aria-label^="Ancho (paredes A y C)"]').first.input_value())
    g.click("#nav-propuestas"); time.sleep(.5); g.click("#nav-cuarto"); time.sleep(.5)
    print("al volver:", g.locator('input[aria-label^="Ancho (paredes A y C)"]').first.input_value(), c.input_value())
    g.goto((P / "MI_MUEBLE.html").as_uri() + "?m=1400x600"); time.sleep(1.5)
    t = g.locator("body").text_content()
    for q in ("achícalo", "otra propuesta allá", "NAS", "soldador"):
        i = t.find(q); print(q, t.count(q), "…" + " ".join(t[max(0, i - 160):i + 120].split()) + "…" if i >= 0 else "")
    b.close()
