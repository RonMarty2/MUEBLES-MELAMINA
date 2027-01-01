import subprocess, sys, shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).parent; S = D / "diseno/software"
# el texto «achícalo» sigue en tu escritorio (ahí sí se puede achicar); solo cambia en la página del mueble elegido
c = D / "campos.py"; t = c.read_text(encoding="utf-8")
i = t.find('cambia("armado.js"')
if i > 0:
    c.write_text(t[:i] + 'print("campos puestos")\n', encoding="utf-8")
    shutil.copy2(D / "armado.js.antes_2812", S / "app/armado.js")
a = D / "avisos.py"; t = a.read_text(encoding="utf-8")
if "achícalo" not in t:
    t = t.replace('soldador revise la hoja.", NUEVO)], True)\nprint', '''soldador revise la hoja.", NUEVO),
    ("CAMBIOS = [\\n", 'CAMBIOS = [\\n    ("vuelve a «Mi mueble» y achícalo ANTES de comprar o soldar.", "vuelve a «Mi cuarto» y elige una propuesta más chica ANTES de comprar o soldar."),\\n')], True)\nprint''')
    assert "achícalo" in t
    a.write_text(t, encoding="utf-8")


def corre(x):
    r = subprocess.run(x, capture_output=True, text=True, encoding="utf-8", cwd=S.parent)
    return Path(x[-1]).name, r.returncode, (r.stdout + r.stderr).strip()[-(130 if not r.returncode else 900):]


py = [sys.executable, "-X", "utf8"]
for x in [str(a)] + [str(S / "app" / f"construir_{n}.py") for n in ("cuarto", "plano", "mueble")]:
    r = corre(py + [x]); print(*r)
    if r[1]: sys.exit(1)
js = [["node", str(p)] for p in sorted((S / "tests").glob("test_*.js"))] + [py + [str(p)] for p in sorted((S / "tests").glob("test_*.py"))]
with ThreadPoolExecutor(5) as e:
    rs = list(e.map(corre, js))
for r in rs: print(*r)
print("PRUEBAS MAL:", sum(1 for r in rs if r[1]), "de", len(rs))
