"""Foto de cada paso de «Armar» en celular, tal como se ve al entrar. python pantallas_armar.py <carpeta> <salida>"""
import sys, os, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
P, S = Path(sys.argv[1]), Path(sys.argv[2]); S.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    g = b.new_page(viewport={"width": 390, "height": 844}); g.set_default_navigation_timeout(40000)
    g.goto((P / "MI_PLANO.html").as_uri() + "?t=ropero&m=1800x600x2100"); time.sleep(1); g.click("#nav-armar")
    n = int(g.locator(".paso-contador").inner_text().split()[-1])
    for i in range(n):
        g.locator("#vista-armar").screenshot(path=str(S / f"paso_{i+1:02d}.png"))
        if i < n - 1: g.locator("#vista-armar button", has_text="Siguiente").click()
    b.close()
print(n, "pantallas")
