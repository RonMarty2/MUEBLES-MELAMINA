import re, shutil
from pathlib import Path
B = Path(__file__).parent; S = B / "diseno/software"
def c(ruta, *pares):
    f = S / ruta; t = f.read_bytes().decode("utf-8").replace("\r\n", "\n")
    for v, n in pares:
        assert t.count(v) == 1, (ruta, t.count(v), v[:70]); t = t.replace(v, n)
    f.write_bytes(t.encode("utf-8"))
c("app/repisas_metal.js", ('"Cuelguen 40 kg a 13 cm del poste."', '"Cuelga 40 kg a 13 cm del poste."'))
pares = []
for k, d in (("taco", "heads"), ("tornillo 6×70", "heads"), ("arandela", "heads"), ("tornillo 5×16", "tornillosTabla")):
    # se compran 2 más de repuesto y para la prueba: «van» es lo que se pone
    pares.append((f'chequea(cantidad("{k}") === {d}.length,', f'chequea((compra("{k}") || {{}}).van === {d}.length && cantidad("{k}") === {d}.length + 2,'))
c("tests/test_repisas_metal.js", *pares)
c("app/cuarto.js",
  ("      const alto = Math.min(2100, cuarto.alto - 100);", "      // Lo más alto que se puede parar bajo ese techo (fondo 600, 30 de margen); con menos de 1800 no hay ropero.\n      const alto = Math.min(2100, Math.floor(Math.sqrt((cuarto.alto - 30) ** 2 - 600 ** 2) / 10) * 10);"),
  ("        desdePiso: 1400,", "        desdePiso: 1390,"),
  ("[1200, 250, 700]", "[1200, 295, 710]"), ("[900, 250, 700]", "[900, 295, 710]"), ("[600, 250, 700]", "[600, 295, 710]"))
p = B / "CORRECCION_ROPERO.md"; t = p.read_text(encoding="utf-8")
if "Lee y sigue estas reglas" not in t:
    t += "\nUsa la skill `verificar-mueble` para revisar que lo escrito se pueda armar de verdad. Lee y sigue estas reglas antes de empezar: el CLAUDE.md del proyecto: C:\\Users\\lmigu\\SynologyDrive\\_AGENTES_CENTRAL\\copiloto\\CLAUDE.md; el agente «verificar-mueble»: C:\\Users\\lmigu\\SynologyDrive\\_AGENTES_CENTRAL\\skills\\verificar-mueble\\SKILL.md. Solo lectura: no registres nada en esos archivos.\n"
    p.write_text(t, encoding="utf-8")
