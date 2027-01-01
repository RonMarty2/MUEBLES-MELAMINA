from pathlib import Path
p = Path(__file__).parent / "diseno/software/tests/ver_campos_cuarto.py"
s = p.read_text(encoding="utf-8")
a = '        ver(f"{w}: sin errores", not err, err); c.close()\n'
assert s.count(a) == 1
s = s.replace(a, '''        for boton, dice in (("Ropero", "Ver roperos"), ("Repisas", "Ver repisas")):   # elegir el mueble antes de las propuestas
            g.click("#nav-cuarto"); g.locator("#vista-cuarto .btn-tipo", has_text=boton).click()
            if len(sys.argv) > 2 and boton == "Ropero": g.screenshot(path=f"{sys.argv[2]}/cuarto_{w}.png")
            texto = g.locator("#btn-necesito").inner_text(); g.click("#btn-necesito"); time.sleep(.3)
            puesto = g.locator('#vista-propuestas .btn-tipo[aria-pressed="true"]').inner_text()
            g.click("#nav-cuarto"); sigue = g.locator('#vista-cuarto .btn-tipo[aria-pressed="true"]').inner_text()
            ver(f"{w}: elegir {boton} primero", (texto, puesto, sigue) == (dice, boton, boton), (texto, puesto, sigue))
''' + a)
p.write_text(s, encoding="utf-8")
