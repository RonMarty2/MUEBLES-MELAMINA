"""python mirar3.py <1366|390> : marca un escritorio, abre Fabricar y recorre las 5 pantallas"""
import os, re, sys, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
D = Path(__file__).parent; S = D / "f6"; S.mkdir(exist_ok=True); w = int(sys.argv[1])
RARO = re.compile(r"undefined|NaN|200 cm|200 ×|2000|1200|parte corta|en L\b|versión 2|\bL\b.{0,20}escritorio", re.I)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": w, "height": 768}); err = []
    g.on("pageerror", lambda e: err.append(str(e)[:300]))
    g.goto((D / "v3/MI_CUARTO.html").resolve().as_uri()); time.sleep(1.5)
    g.evaluate("localStorage.setItem('mi_escritorio', 'TESTIGO')")
    g.click("#nav-propuestas"); time.sleep(.5)
    print(w, "propuestas:", [x.inner_text() for x in g.locator(".tarjeta-medidas").all()])
    for i in range(g.locator("button.btn-marca.si").count()): g.locator("button.btn-marca.si").nth(i).click(); time.sleep(.3)
    g.click("#nav-interesa"); time.sleep(.6)
    for c in g.locator("#vista-interesa .tarjeta").all():
        print(" ", c.locator(".tarjeta-medidas").inner_text(), "| activo:", c.locator(".btn-principal").is_enabled(), "|", c.locator(".nota-fabricar").inner_text())
    g.screenshot(path=str(S / f"{w}_interesa.png"))
    g.goto((D / "v3/MI_MUEBLE.html").resolve().as_uri() + "?m=" + (sys.argv[2] if len(sys.argv) > 2 else "1800x700")); time.sleep(3); print("abrió", g.url[-30:])
    for n in ("mueble", "comprar", "preparar", "armar", "terminado"):
        g.click("#paso-" + n); time.sleep(1.2)
        if n == "comprar":
            t = g.evaluate("[...document.querySelectorAll('#pantalla-compras .hoja')].map(x=>x.textContent).join('\\n')")
            print("hoja:", re.findall(r"Hoja del [^.]*\.", t)); print("raro en compras:", [t[max(0, m.start() - 40):m.end() + 40].replace("\n", " ") for m in RARO.finditer(t)][:8])
        else:
            t = g.locator("body").inner_text(); print(n, "raro:", [t[max(0, m.start() - 40):m.end() + 40].replace("\n", " ") for m in RARO.finditer(t)][:6])
        print("  ancho sobra:", g.evaluate("document.documentElement.scrollWidth-innerWidth"), "| aviso:", "Todavía no comprar" in g.locator("body").inner_text())
        g.screenshot(path=str(S / f"{w}_{n}.png"))
    print("guardado:", g.evaluate("Object.keys(localStorage)"), g.evaluate("localStorage.getItem('mi_escritorio')"))
    g.goto((D / "v3/MI_MUEBLE.html").resolve().as_uri() + "?m=1300x600"); time.sleep(1.5); print("sin tamaño válido ->", g.url[-16:])
    print("errores", err); b.close()
