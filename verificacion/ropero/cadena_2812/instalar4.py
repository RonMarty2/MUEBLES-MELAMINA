import filecmp, json, os, shutil, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; V = B / "v3"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
i = B / "igual.js"; i.write_text(i.read_text(encoding="utf-8").replace("m.A.pasos(r, d)", 'm.A.pasos(r, "Negro", d)'), encoding="utf-8")
s = subprocess.run(["node", str(i)], capture_output=True, text=True, encoding="utf-8", cwd=B).stdout; print(s)
assert s.startswith("IGUALES")
R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_chicos")
fs = ["MI_CUARTO.html", "MI_MUEBLE.html", "MI_ESCRITORIO.html", "software/app/motor_metal.js", "software/app/compras.js", "software/app/cuarto_pantalla.js",
      "software/app/construir_mueble.py", "software/nucleo/despiece_escritorio_metal.py", "software/tests/test_fabricacion.js", "software/tests/test_mueble.js",
      "software/tests/test_cuarto_pantalla.js", "software/tests/test_cuarto.js"]
for n in fs + ["METAS.json"]:
    if not (R / n).exists(): (R / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, R / n)
for n in fs: shutil.copy2(V / n, P / n); assert filecmp.cmp(V / n, P / n, False), n
m = json.loads((P / "METAS.json").read_text(encoding="utf-8"))
q = next(x for x in m["metas"] if x["id"] == "M6")["listo_cuando"][3]
q["prueba"] = "«Fabricar» abre planos, compras y pasos del escritorio marcado en sus 5 tamaños (test_mueble.js); ropero y repisas apagados; ninguno tiene aún su verificar-mueble completo"
m["ahora"]["paso"] = "Diseñar y comprobar el marco de acero del ropero (experto-fabricacion y verificar-mueble); después las repisas"
c = "27-12-2026: «Fabricar» también en 120 y 100 cm; en escritorios de menos de 140 cm la bandeja de cables es más corta y sus tornillos salen bien ubicados (desde 140 cm nada cambió)"
if c not in m["cambios"]: m["cambios"].append(c)
t = P / "METAS.json.tmp"; t.write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(t, P / "METAS.json")
C = "C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/"
r = C + "relevos/punto_d05769b1.md"; x = open(r, encoding="utf-8").read().splitlines()
x = ["HECHO también: 120×60 y 100×60 (bandeja más corta bajo 140 cm; en 100 sin estante de la CPU). MI_ESCRITORIO.html se rearmó: de 140 a 200 cm sale idéntico (Temp\\muebles_cuarto\\igual.js). Respaldo 2712_antes_chicos." if l.startswith("EN CURSO: tamaños") else l for l in x]
open(r, "w", encoding="utf-8").write("\n".join(x) + "\n")
with open(C + "copiloto/NOTAS.md", "a", encoding="utf-8") as f:
    f.write("- 27-12 noche · MUEBLES (d05769b1) · «Fabricar» ya abre los 5 tamaños de escritorio. PENDIENTE: ropero de acero (pedido a agy listo en respaldos_muebles\\pedidos\\PEDIDO_ROPERO.md, lanzar el 28-12 desde 14:38); después repisas.\n")
print("INSTALADO")
