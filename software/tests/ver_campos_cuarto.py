"""Escribe en los casilleros como una persona (tocar y teclear) y comprueba que nada se pierda."""
import sys, os, threading, time
sys.path.insert(0, r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
threading.Thread(target=regulador_pc.regular, args=([os.getpid()],), daemon=True).start()
from pathlib import Path
from playwright.sync_api import sync_playwright
P = Path(sys.argv[1]); mal = 0


def ver(que, ok, dato=""):
    global mal
    mal += not ok
    print("OK " if ok else "MAL", que, dato, flush=True)


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for w, h in ((390, 844), (1366, 768)):
        c = b.new_context(viewport={"width": w, "height": h}); g = c.new_page(); g.set_default_timeout(8000); g.set_default_navigation_timeout(40000)
        err = []; g.on("pageerror", lambda x: err.append(str(x)[:200]))
        g.goto((P / "MI_CUARTO.html").as_uri()); time.sleep(1)
        campo = lambda e: g.locator('input[aria-label="%s en centímetros"]' % e).first
        guardado = lambda: g.evaluate("Object.values(localStorage).map(v=>{try{return JSON.parse(v).cuarto}catch(e){}}).find(Boolean)")
        AN, LA, AL = "Ancho (paredes A y C)", "Largo (paredes B y D)", "Alto hasta el techo"
        for e, v in ((AN, "280"), (LA, "340"), (AL, "245")):   # tocar, borrar y teclear, uno tras otro
            campo(e).click(); g.keyboard.press("Control+A"); g.keyboard.type(v, delay=40)
        g.locator("h1:visible", has_text="Tu cuarto").click(); time.sleep(.4)
        r = [campo(x).input_value() for x in (AN, LA, AL)]; q = guardado()
        ver(f"{w}: tres medidas seguidas", r == ["280", "340", "245"] and (q["ancho"], q["largo"], q["alto"]) == (2800, 3400, 2450), r)
        ver(f"{w}: ya no dice «ejemplo»", g.locator(".aviso-ejemplo").count() == 0)
        campo(AN).fill("300"); campo(LA).fill("320"); g.click("#nav-propuestas"); time.sleep(.3); q = guardado()
        ver(f"{w}: escribir y pasar a Propuestas", (q["ancho"], q["largo"]) == (3000, 3200), (q["ancho"], q["largo"]))
        g.click("#nav-cuarto"); campo(AN).click(); g.keyboard.press("Control+A"); g.keyboard.type("310")
        g.get_by_label("Sumar 5 cm de " + AN.lower()).first.click(); time.sleep(.3)
        ver(f"{w}: teclear 310 y tocar +", campo(AN).input_value() == "315", campo(AN).input_value())
        campo(AL).click(); g.keyboard.press("Control+A"); g.keyboard.type("240")
        g.get_by_label("Sumar 5 cm de " + LA.lower()).first.click(); time.sleep(.3)
        ver(f"{w}: teclear en uno y tocar + de otro", (campo(AL).input_value(), campo(LA).input_value()) == ("240", "325"), (campo(AL).input_value(), campo(LA).input_value()))
        campo(AN).click(); g.keyboard.press("Control+A"); g.keyboard.type("5"); g.keyboard.press("Enter"); time.sleep(.2)
        ver(f"{w}: medida imposible avisa y frena", g.locator(".lista-errores").is_visible() and g.locator("#btn-necesito").is_disabled())
        g.keyboard.press("Control+A"); g.keyboard.type("300"); g.keyboard.press("Tab"); time.sleep(.3)
        ver(f"{w}: corregida, se quita el aviso y sigue el foco", g.locator(".lista-errores").count() == 0 and "Sumar 5 cm" in (g.evaluate("document.activeElement.getAttribute('aria-label')") or ""), g.evaluate("document.activeElement.getAttribute('aria-label')"))
        for boton, dice in (("Ropero", "Ver roperos"), ("Repisas", "Ver repisas")):   # elegir el mueble antes de las propuestas
            g.click("#nav-cuarto"); g.locator("#vista-cuarto .btn-tipo", has_text=boton).click()
            if len(sys.argv) > 2 and boton == "Ropero": g.screenshot(path=f"{sys.argv[2]}/cuarto_{w}.png")
            texto = g.locator("#btn-necesito").inner_text(); g.click("#btn-necesito"); time.sleep(.3)
            puesto = g.locator('#vista-propuestas .btn-tipo[aria-pressed="true"]').inner_text()
            g.click("#nav-cuarto"); sigue = g.locator('#vista-cuarto .btn-tipo[aria-pressed="true"]').inner_text()
            ver(f"{w}: elegir {boton} primero", (texto, puesto, sigue) == (dice, boton, boton), (texto, puesto, sigue))
        ver(f"{w}: sin errores", not err, err); c.close()
    b.close()
print("TODO BIEN" if not mal else f"{mal} MAL"); sys.exit(bool(mal))
