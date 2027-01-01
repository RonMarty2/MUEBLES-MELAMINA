"""Desliza con un dedo (toque real de Chrome) en la ficha del ropero: cuánto espacio hay y si baja."""
import sys, os, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
MIDE = """() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
 const caja = [...document.querySelectorAll('.app,.contenido,.panel,.panel-cuerpo,html')].filter(e => e.scrollHeight > e.clientHeight + 9 && (e.tagName === 'HTML' || /auto|scroll/.test(getComputedStyle(e).overflowY))).map(e => [e.className || 'pagina', e.scrollTop, e.scrollHeight - e.clientHeight]);
 return {aviso: r('.barra-superior'), visor: r('.visor'), panel: r('.panel'), caja}; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for carpeta in sys.argv[1:]:
        for w, h in ((390, 844), (360, 640)):
            c = b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True); g = c.new_page(); g.set_default_timeout(8000); g.set_default_navigation_timeout(40000)
            g.goto((Path(carpeta) / "MI_PLANO.html").as_uri() + "?t=ropero&m=1800x600x2100"); time.sleep(1)
            g.tap("#nav-comprar"); time.sleep(.3); g.locator("#vista-comprar button:visible", has_text="Soldador").first.tap(); time.sleep(.3)
            m = g.evaluate(MIDE); print(Path(carpeta).name, w, m)
            d = c.new_cdp_session(g)
            for donde, y in (("panel", min(m["panel"][1], h) - 15), ("dibujo", sum(m["visor"]) // 2)):
                d.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": w // 2, "y": y}]})
                for k in range(1, 11):
                    d.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": w // 2, "y": y - 20 * k}]}); time.sleep(.02)
                d.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); time.sleep(.7)
                print("   dedo en", donde, "->", g.evaluate(MIDE)["caja"])
            g.screenshot(path=str(Path(__file__).parent / f"dedo_{Path(carpeta).name}_{w}.png")); c.close()
    b.close()
