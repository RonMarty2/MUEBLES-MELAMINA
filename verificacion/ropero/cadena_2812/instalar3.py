"""python instalar3.py arma|pone"""
import filecmp, hashlib, json, os, shutil, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; V = B / "v3"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
def cambia(ruta, v, n):
    f = V / ruta; t = f.read_text(encoding="utf-8")
    if n in t: return
    assert t.count(v) == 1, (ruta, t.count(v), v); f.write_bytes(t.replace(v, n).encode("utf-8"))
if sys.argv[1] == "arma":
    cambia("software/app/cuarto_pantalla.js", "const extras = esActual ? EXTRAS_ACTUAL : {};",
           "// El mismo dibujo que abre «Fabricar»: con X y malla donde ese tamaño está comprobado.\n      const extras = esActual ? EXTRAS_ACTUAL : (enlaceFabricar(puesto) ? { estiloX: true } : {});")
    cambia("software/app/construir_mueble.py", "    ('const FECHA_HOJA = {", "    ('la tapa y la parte corta, con el color', 'la tapa, con el color'),\n    ('const FECHA_HOJA = {")
    cambia("software/tests/test_cuarto_pantalla.js", '"Todavía no se puede: falta preparar sus planos con estas medidas."',
           '"En este tamaño todavía no se puede: la bandeja de los cables choca con la malla de atrás. Desde 140 cm de ancho sí."')
    for s in ("construir_cuarto.py", "construir_mueble.py"): subprocess.run([sys.executable, str(V / "software/app" / s)], check=True)
    sys.exit()
md = lambda p: hashlib.md5(p.read_bytes()).hexdigest()
R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_fabricar")
fs = ["MI_CUARTO.html", "MI_MUEBLE.html", "software/app/cuarto_pantalla.js", "software/app/construir_mueble.py",
      "software/tests/test_cuarto_pantalla.js", "software/tests/test_fabricacion.js", "software/tests/test_mueble.js"]
antes = md(P / "MI_ESCRITORIO.html")
for n in fs + ["METAS.json"]:
    if (P / n).exists() and not (R / n).exists():
        (R / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, R / n)
for n in fs:
    shutil.copy2(V / n, P / n); assert filecmp.cmp(V / n, P / n, False), n
m = json.loads((P / "METAS.json").read_text(encoding="utf-8"))
q = next(x for x in m["metas"] if x["id"] == "M6")["listo_cuando"][3]
q.update(valor=25, prueba="«Fabricar» abre planos, compras y pasos del escritorio marcado en 180, 160 y 140 cm (test_mueble.js); apagado en 120 y 100 cm, ropero y repisas; ninguno tiene aún su verificar-mueble completo")
m["ahora"]["paso"] = "Diseñar y comprobar el marco de acero del ropero (experto-fabricacion y verificar-mueble); después las repisas y los escritorios de 120 y 100 cm"
c = "27-12-2026: «Fabricar» encendido para el escritorio marcado de 180, 160 y 140 cm (MI_MUEBLE.html, dice «todavía no comprar»)"
if c not in m["cambios"]: m["cambios"].append(c)
tmp = P / "METAS.json.tmp"; tmp.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(tmp, P / "METAS.json")
assert md(P / "MI_ESCRITORIO.html") == antes
C = "C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/"
with open(C + "relevos/punto_d05769b1.md", "a", encoding="utf-8") as f:
    f.write("\n## 27-12, después de Fabricar (manda sobre lo de arriba)\nHECHO: punto 1. `MI_MUEBLE.html?m=1400x600` (también 1600x700 y 1800x700), sale de construir_mueble.py sobre las fuentes de MI_ESCRITORIO, sin tocarlo. 120 y 100 cm apagados: la bandeja choca con la malla (en 100 además faltan rodillas con el estante de la CPU).\nLO QUE SIGUE: ropero de acero; después repisas y 120/100 cm. Nada corriendo.\n")
with open(C + "copiloto/NOTAS.md", "a", encoding="utf-8") as f:
    f.write("- 27-12 noche · MUEBLES (d05769b1) · «Fabricar» encendido para el escritorio marcado de 180, 160 y 140 cm; instalado. PENDIENTE: marco de acero del ropero y de las repisas; tamaños 120 y 100 cm.\n")
print("INSTALADO; MI_ESCRITORIO sin cambios")
