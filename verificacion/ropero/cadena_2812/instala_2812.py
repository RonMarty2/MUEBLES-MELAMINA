"""python instala_2812.py  -> acorta el aviso, reconstruye y prueba la copia; si todo pasa, instala con respaldo y vuelve a probar."""
import filecmp, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).parent; N = D / "diseno"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); R = Path("C:/Users/lmigu/respaldos_muebles/2812_antes_simulados")
a = D / "avisos.py"; t = a.read_text(encoding="utf-8")
t = t.replace("(un pedazo sobrante) y que un soldador revise su hoja. El marco de acero lo hace el soldador; las tablas se atornillan después.", "(pedazo sobrante) y que un soldador revise su hoja: él hace el marco de acero.")
assert "él hace el marco" in t; a.write_text(t, encoding="utf-8")
x = subprocess.run([sys.executable, "-X", "utf8", str(D / "todo.py")], capture_output=True, text=True, encoding="utf-8")
print(x.stdout.strip().splitlines()[-1])
if "PRUEBAS MAL: 0 de 13" not in x.stdout: print(x.stdout[-2500:], x.stderr[-800:]); sys.exit(1)
ap = "software/app/"
conorig = ["cuarto_pantalla.js", "plano_pantalla.js", "ropero_metal.js", "plano_fuente.html", "construir_mueble.py"]
for n in conorig:   # nadie cambió lo instalado mientras tanto
    assert filecmp.cmp(D / (n + ".antes_2812"), P / ap / n, False), n
F = ["MI_CUARTO.html", "MI_MUEBLE.html", "MI_PLANO.html"] + [ap + n for n in conorig] + ["software/tests/test_ropero_metal.js", "software/tests/test_plano_pantalla.js", "verificacion/ropero/VERIFICACION.json"]
for n in F:
    (R / n).parent.mkdir(parents=True, exist_ok=True)
    if not (R / n).exists(): shutil.copy2(P / n, R / n)
for n in F[:-1]:
    shutil.copy2(N / n, P / n); assert filecmp.cmp(N / n, P / n, False), n
shutil.copy2(D.parent / "prueba_muebles_2812/campos_prueba.py", P / "software/tests/ver_campos_cuarto.py")
v = P / F[-1]; j = json.loads(v.read_text(encoding="utf-8")); u = j["controles"]["uniones"]
f = "definir agujeros de los ángulos de apoyo y de las horquillas, asiento en U, agujero de las tapas y lugar de los de 5 mm de los ángulos a la pared"
if f not in u["falta"]: u["falta"] += "; " + f
v.with_suffix(".tmp").write_text(json.dumps(j, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(v.with_suffix(".tmp"), v)


def corre(p):
    c = ["node", str(p)] if p.suffix == ".js" else [sys.executable, "-X", "utf8", str(p)]
    r = subprocess.run(c, capture_output=True, text=True, encoding="utf-8", cwd=P); return p.name, r.returncode, (r.stdout + r.stderr)[-300:]


with ThreadPoolExecutor(5) as e: rs = list(e.map(corre, sorted((P / "software/tests").glob("test_*.*"))))
print("INSTALADO. Pruebas en la carpeta real:", len(rs), "· mal:", [r for r in rs if r[1]]); print("respaldo", R)
