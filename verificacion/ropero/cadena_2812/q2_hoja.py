"""La hoja de ferretería cambió: fecha y huella nuevas."""
import re, subprocess
from p1p3 import cambia, N
cambia("app/compras.js", [('ferreteria: "27-12-2026, versión 2"', 'ferreteria: "28-12-2026, versión 3"')])
r = subprocess.run(["node", str(N / "software/tests/test_compras.js")], capture_output=True, text=True, encoding="utf-8")
h = re.search(r"huella «(28-12-2026, versión 3 [0-9a-f]{12})»", r.stdout + r.stderr).group(1)
cambia("tests/test_compras.js", [('ferreteria: "27-12-2026, versión 2 21490f9bd924"', f'ferreteria: "{h}"')])
print("hoja de ferretería:", h)
