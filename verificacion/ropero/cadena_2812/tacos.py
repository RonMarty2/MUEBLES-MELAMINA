"""Cuenta de los tacos de las repisas y corrección del diseño. Peor caso: solo tiran los de arriba, todos bajan."""
from math import hypot
from pathlib import Path
LIM, A = 12.5, 170
def taco(P, alturas, tiran):   # alturas desde la punta de abajo del poste, kg
    arriba = sorted(alturas)[-tiran:]
    t = P * A * arriba[-1] / sum(h * h for h in arriba)
    return t, P / len(alturas), hypot(t, P / len(alturas))
w = {"1200": 45, "900": 44, "600": 43}
VIEJO, NUEVO = [80, 300, 640], [80, 300, 450, 570, 640]
for n, P in w.items():
    print(n, "3 tacos: tira %.1f baja %.1f junto %.1f" % taco(P, VIEJO, 1), "| 5 tacos: tira %.1f baja %.1f junto %.1f" % taco(P, NUEVO, 2), "límite", LIM)
BRAZOS = [(10, 30), (341, 361), (672, 692)]   # caras de abajo y arriba
assert all(h + 14 / 2 < a or h - 14 / 2 > b for h in NUEVO for a, b in BRAZOS), "agujero contra brazo"
assert all(taco(P, NUEVO, 2)[2] <= LIM for P in w.values())
f = Path(__file__).parent / "diseno/DISENO_REPISAS.md"; t = f.read_text(encoding="utf-8")
def c(v, n):
    global t
    assert t.count(v) == 1, (t.count(v), v); t = t.replace(v, n)
c("**Fuerza que arranca el tornillo de arriba:** T = P × a / h", """**CORRECCIÓN DE LA REVISIÓN (manda sobre la cuenta de abajo): van 5 tacos por poste, no 3.** Con 3, el taco de arriba recibe 12 kg hacia afuera y 15 hacia abajo: juntos 19 kg, más que los 12,5 permitidos.
Con 5, a 80, 300, 450, 570 y 640 desde abajo del poste, tiran los dos de arriba y bajan los cinco (cuenta, tacos.py):

| Ancho | Hacia afuera | Hacia abajo | Juntos | Permitido |
|---|---|---|---|---|
""" + "".join("| %s | %.1f | %.1f | **%.1f** | 12,5 |\n" % (n, *taco(P, NUEVO, 2)) for n, P in w.items()) + """
Que los tacos a 70 uno de otro no rompan el ladrillo hueco está SIN COMPROBAR: se prueba en la pared.

**Cuenta original, con 3 tacos (reemplazada).** Fuerza que arranca el tornillo de arriba: T = P × a / h""")
c("(3 por poste: 9 en el 1200, 6 en 900 y 600)", "(5 por poste: 15 en el 1200, 10 en 900 y 600)")
c("| Pared, 3 por poste |", "| Pared, 5 por poste |")
c("A 1470, 1690 y 2030 del piso (80, 300 y 640 desde abajo del poste)", "A 1470, 1690, 1840, 1960 y 2030 del piso (80, 300, 450, 570 y 640 desde abajo del poste)")
c("Además son 3 agujeros por poste en vez de 6 y las tres tablas salen alineadas.", "Además las tres tablas salen alineadas.")
c("aploma y aprieta los tres.", "aploma y aprieta los cinco.")
c("## 7. Dudas y lo que falta antes de gastar", "## 7. Dudas y lo que falta antes de gastar\n0. **El fondo real es 295, no 250** (la tabla empieza a 45 de la pared): «Mi cuarto» tiene que contar 295 al ver si entra.")
f.write_bytes(t.encode("utf-8")); print("corregido")
import shutil; shutil.copy2(f, "C:/Users/lmigu/respaldos_muebles/pedidos/DISENO_REPISAS.md")
