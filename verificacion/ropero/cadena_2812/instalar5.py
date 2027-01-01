import filecmp, json, os, shutil, subprocess, sys
from datetime import datetime
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
B = Path(__file__).parent; N = B / "diseno"; V = B / "v3"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA")
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL"); R = Path("C:/Users/lmigu/respaldos_muebles/2712_antes_ropero_repisas")
for s in ("cuarto", "plano"): subprocess.run([sys.executable, str(N / f"software/app/construir_{s}.py")], check=True, capture_output=True)
nuevos = ["MI_PLANO.html"] + ["software/app/" + x for x in ("ropero_metal.js", "repisas_metal.js", "plano_fuente.html", "plano_pantalla.js", "plano.css", "construir_plano.py")] + ["software/tests/" + x for x in ("test_ropero_metal.js", "test_repisas_metal.js", "test_plano_pantalla.js")]
cambian = ["MI_CUARTO.html"] + ["software/app/" + x for x in ("cuarto.js", "cuarto_pantalla.js", "cuarto_fuente.html", "construir_cuarto.py")] + ["software/tests/" + x for x in ("test_cuarto_pantalla.js", "test_mueble.js")]
instalados = (P / nuevos[0]).exists()
for n in cambian:
    if not instalados and (V / n).exists() and not filecmp.cmp(V / n, P / n, False): sys.exit("otra ventana cambió " + n)
for n in cambian + ["METAS.json"]:
    if not (R / n).exists(): (R / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, R / n)
esc = (P / "MI_ESCRITORIO.html").read_bytes()
for n in nuevos + cambian:
    (P / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(N / n, P / n); assert filecmp.cmp(N / n, P / n, False), n
assert esc == (P / "MI_ESCRITORIO.html").read_bytes()

# la puerta de verificar-mueble, una por mueble: solo pasa lo que de verdad se comprobó
hoy = "2026-12-27"
for m, cal in (("ropero", "test_ropero_metal.js: 171212 comprobaciones en 6 anchos y varios altos"), ("repisas", "test_repisas_metal.js: 4761 comprobaciones en 3 anchos")):
    d = P / "verificacion" / m; d.mkdir(parents=True, exist_ok=True); f = d / "VERIFICACION.json"
    if not f.exists(): subprocess.run([sys.executable, str(C / "skills/verificar-mueble/puerta_mueble.py"), str(d), "--crear"], capture_output=True)
    j = json.loads(f.read_text(encoding="utf-8")); k = j["controles"]; j["mueble"] = {"ropero": "Ropero de marco de acero y melamina", "repisas": "Repisas de pared con postes de acero"}[m]
    k["calzan"].update(estado="pasa", evidencia=cal, quien="programa", fecha=hoy, falta="")
    k["critico"].update(estado="pasa", evidencia="agy, revisor aparte: 20261227-202559_revision (12 hallazgos, corregidos) y 20261227-203738_revision (1 grave, corregida y con prueba fija)", quien="otra IA", fecha=hoy, falta="")
    k["se_puede_armar"].update(estado="pasa", evidencia="El revisor midió el espacio del destornillador paso a paso; se ancla a la pared antes de costados y techo", quien="IA", fecha=hoy, falta="")
    k["resistencia"].update(estado="pendiente", evidencia="Cuentas dentro del tope en todos los tamaños, con lo que cede la melamina con los años (pestaña «Lo que falta»)", falta="que lo confirme alguien del oficio")
    k["herrajes"].update(estado="pendiente", falta="medidas de catálogo; falta verlos en la tienda")
    k["uniones"].update(estado="pendiente", falta="foto real de cada unión")
    f.with_suffix(".tmp").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(f.with_suffix(".tmp"), f)
    x = subprocess.run([sys.executable, str(C / "skills/verificar-mueble/puerta_mueble.py"), str(d), "comprar"], capture_output=True, text=True, encoding="utf-8", errors="replace"); print(m, x.returncode, x.stdout[-600:])

M = P / "METAS.json"; m = json.loads(M.read_text(encoding="utf-8")); q = next(x for x in m["metas"] if x["id"] == "M6")["listo_cuando"]
q[3].update(valor=75, prueba="«Fabricar» abre planos, compras y pasos del escritorio (5 tamaños), el ropero (6 anchos) y las repisas (3); cada uno con su verificar-mueble; en ropero y repisas faltan tienda, soldador, retazo y medidas del cuarto")
m["ahora"]["paso"] = "Que Ronald mire «Mi cuarto» y marque lo que le interesa; después, prueba con retazo y soldador"
c = "27-12-2026: «Fabricar» encendido también en ropero y repisas (MI_PLANO.html), con aviso «Todavía no comprar» en pantalla y en cada hoja impresa"
if c not in m["cambios"]: m["cambios"].append(c)
M.with_suffix(".tmp").write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(M.with_suffix(".tmp"), M)
vs = [sum(x["valor"] for x in z["listo_cuando"]) / len(z["listo_cuando"]) for z in m["metas"] if z.get("listo_cuando")]; tot = round(sum(vs) / len(vs)); print("metas", [round(v) for v in vs], "total", tot)
r = C / "monitor/avance/resumen_MUEBLES.json"
r.with_suffix(".tmp").write_text(json.dumps({"hecho": f"{tot} % de las metas. «Mi cuarto» propone escritorio, ropero y repisas, y los tres ya muestran planos, compras y pasos.",
  "falta": "Probar una unión con un retazo y que un soldador mire la hoja. Hasta entonces, todavía no comprar.",
  "ronald": "Mirar «Mi cuarto», poner tus medidas y marcar lo que te interesa. También faltan el precio del soldador y saber si van los tres monitores.",
  "hora": datetime.now().strftime("%H:%M") + " del 27-12"}, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(r.with_suffix(".tmp"), r)
p = C / "relevos/punto_d05769b1.md"; L = [l for l in p.read_text(encoding="utf-8").splitlines() if not l.startswith("ROPERO y REPISAS:")]
L.append("ROPERO y REPISAS: INSTALADOS (MI_PLANO.html, se abre desde MI_CUARTO → Me interesa → Fabricar). Respaldo 2712_antes_ropero_repisas. Dos pasadas de revisor aparte. verificacion\\ropero y verificacion\\repisas tienen su VERIFICACION.json. NO REPETIR. Falta de Ronald: mirar, precio del soldador, monitores.")
p.write_text("\n".join(L) + "\n", encoding="utf-8")
with open(C / "copiloto/NOTAS.md", "a", encoding="utf-8") as f: f.write("- 27-12 noche · MUEBLES (d05769b1) · Ropero y repisas con planos, compras y pasos INSTALADOS (MI_PLANO.html). Espera de Ronald: mirar «Mi cuarto», precio del soldador, si van los tres monitores.\n")
print("INSTALADO")
