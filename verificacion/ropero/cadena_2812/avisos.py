"""Aplica TODO lo del 28-12 desde los originales: campos.py, hoja3b.py y estos avisos."""
import runpy, shutil
from pathlib import Path
D = Path(__file__).parent
A = D / "diseno/software/app"
runpy.run_path(str(D / "campos.py"))
runpy.run_path(str(D / "hoja3b.py"))
VIEJO = "Todavía no comprar: falta la prueba con un retazo y que un soldador revise la hoja."
NUEVO = "Todavía no comprar: falta probar una unión con un retazo (pedazo sobrante) y que un soldador revise su hoja: él hace el marco de acero."


def pon(n, pares, original=False):
    r = D / (n + ".antes_2812")
    if original:
        if not r.exists():
            shutil.copy2(A / n, r)
        shutil.copy2(r, A / n)
    s = (A / n).read_bytes().decode("utf-8")
    crlf = "\r\n" in s
    s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (n, s.count(a), a[:80])
        s = s.replace(a, b)
    (A / n).write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))


ARRIBA = '    document.querySelectorAll(".panel, .panel-cuerpo").forEach(e => { e.scrollTop = 0; });   // cada pantalla empieza por arriba\n'
pon("cuarto_pantalla.js", [
    ('    pantallaActiva = pantalla;\n', '    pantallaActiva = pantalla;\n' + ARRIBA),
    ('''      acc.append(btnSi, btnNo);
      card.appendChild(acc);
''', '''      acc.append(btnSi, btnNo);
      card.appendChild(acc);
      if (marca === "si") {
        const ver = document.createElement("button");
        ver.type = "button";
        ver.className = "btn-sec";
        ver.textContent = "Guardado. Ver cómo se fabrica";
        ver.addEventListener("click", e => { e.stopPropagation(); irA("interesa"); });
        card.appendChild(ver);
      }
'''),
])
pon("plano_pantalla.js", [(VIEJO, NUEVO), ('    pantalla = destino;\n', '    pantalla = destino;\n' + ARRIBA)])
pon("plano_fuente.html", [(VIEJO, NUEVO)], True)
pon("construir_mueble.py", [("Todavía no comprar: falta la prueba con un retazo y que un soldador revise la hoja.", NUEVO),
    ("CAMBIOS = [\n", 'CAMBIOS = [\n    ("vuelve a «Mi mueble» y achícalo ANTES de comprar o soldar.", "vuelve a «Mi cuarto» y elige una propuesta más chica ANTES de comprar o soldar."),\n')], True)
print("todo puesto")
