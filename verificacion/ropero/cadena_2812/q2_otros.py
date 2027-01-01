"""28-12 tarde: aviso en los muebles antiguos de melamina y fallas del barrido. Se corre UNA vez sobre la copia (parte de los archivos instalados)."""
import re, shutil
from pathlib import Path
from p1p3 import cambia, N
P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA/software")
F = ["app/app_fuente.html", "app/armado.js", "app/compras.js", "salidas/generador_cortes.py", "nucleo/despiece_escritorio.py", "nucleo/despiece_ropero.py", "tests/test_sistema.py", "tests/test_fabricacion.js", "tests/test_compras.js", "app/construir_mueble.py"]
B = Path(__file__).parent / "base_q2"
for f in F:                       # la base se guarda la primera vez: así se puede repetir
    b = B / f
    if not b.exists():
        b.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / f, b)
    shutil.copy2(b, N / "software" / f)

AVISO = "NO PERFORAR TODAVÍA: broca del confirmat sin confirmar"
FALTA = ("No compres, no cortes y no perfores todavía. Es un diseño antiguo: falta confirmar la broca del tornillo confirmat "
         "y nadie tiene encargados algunos agujeros (tiradores, corte uñero, barral, rinconeras y rieles de puertas corredizas).")

# ---------- escritorio y ropero antiguos de melamina ----------
q = N / "software/app/app_fuente.html"; s = q.read_bytes().decode("utf-8"); crlf = "\r\n" in s; s = s.replace("\r\n", "\n")


def uno(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)


uno("broca 4,5 pasante (P-01)", AVISO, 2)
uno('nota: "Confirmat pasante Ø4,5 (P-01)"', f'nota: "{AVISO}"')
uno('nota: "Confirmat: piloto Ø3 en el canto (pieza que recibe)"', f'nota: "{AVISO}"')
uno("el agujero pasante (4,5 mm) y el agujero guía (3 mm) en el canto", "el agujero pasante y el agujero guía en el canto (sus medidas están sin confirmar: no perfores todavía)")
s, n = re.subn(r"con broca Ø2 mm antes de atornillar", "con la broca del confirmat, que falta confirmar (no perfores todavía), antes de atornillar", s); print("broca de 2 en confirmat:", n)
uno('<div id="print-planos"></div>\n', f'''<div id="print-planos"></div>
<div id="aviso-antiguo" role="alert" style="background:#7a1f12;color:#fff;padding:12px 16px;font-size:16px;line-height:1.45"><b>NO PERFORAR TODAVÍA.</b> {FALTA}</div>
''')
uno('$("print-planos").innerHTML = construirPlanosImpresion();', f'$("print-planos").innerHTML = `<p style="border:3px solid #000;padding:8px;font-size:16px"><b>NO PERFORAR TODAVÍA.</b> {FALTA}</p>` + construirPlanosImpresion();')
# cada cajón con su altura, no siempre la del primero
uno("function datosCorredera(m) {\n  const piezas = m?.piezas || [];\n  const lateralCaja = piezas.find(", "function datosCorredera(m, num) {\n  const piezas = m?.piezas || [];\n  const lateralCaja = (num && piezas.find(p => p.nombre.startsWith(`Lateral caja cajón ${num} (izq)`))) || piezas.find(")
uno("function tarjetasColocacionHerrajes(texto, m) {", "function tarjetasColocacionHerrajes(texto, m, numCajon) {")
uno("const datos = datosCorredera(m);", "const datos = datosCorredera(m, numCajon);")
uno("tarjetasColocacionHerrajes(p.herraje, mueble)", "tarjetasColocacionHerrajes(p.herraje, mueble, +(/cajón (\\d+)/.exec(p.titulo) || [])[1] || 0)")
# pasacables: si el mueble se espeja, su marca también
uno("centrada en x=${cx} mm, a 60 mm", 'centrada en x=${caj.posicion === "izquierda" ? A - cx : cx} mm desde la izquierda, a 60 mm')
# correderas y estante: medidos desde la tabla que se tiene en la mesa
uno("mm del canto inferior de la caja y a ${ejeMueble} mm del piso del mueble (P-02); tornillos 4×16`", "mm del canto inferior de la caja; en el lateral derecho, a ${ejeMueble - ZOCALO} mm desde abajo de esa tabla, y en el divisor, a ${ejeMueble - ZOCALO - e} mm desde abajo de la suya (P-02); tornillos 4×16`")
uno('"A 250 mm del piso, para calzado (M-23)"', '"A 250 mm desde abajo del lateral, para calzado (M-23)"')
ok = '  ok("glosario: sin texto no rompe", tarjetasHerrajes("") === "");'
assert s.count(ok) == 1
q.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))

# ---------- lo mismo en Python ----------
cambia("nucleo/despiece_escritorio.py", [
    ('f"confirmat bandeja CPU al {pieza_nombre} (P-01)"', f'f"confirmat bandeja CPU al {{pieza_nombre}} (P-01). {AVISO}"'),
    ('"confirmat piso cajonera (P-01)"', f'"confirmat piso cajonera (P-01). {AVISO}"'),
    ('                "cara superior", cx, P - 60, pas["diametro"], "pasante",', '                "cara superior", (A - cx) if caj["posicion"] == "izquierda" else cx, P - 60, pas["diametro"], "pasante",'),
])
r = N / "software/nucleo/despiece_ropero.py"; s = r.read_bytes().decode("utf-8"); crlf = "\r\n" in s; s = s.replace("\r\n", "\n")
i = s.index('                perfs.append(Perforacion(\n                    f"Divisor cajones / Lateral derecho{suf}"'); j = s.index('fijar con tornillos 4×16"))', i) + len('fijar con tornillos 4×16"))')
s = s[:i] + '''                for tabla, base in (("Divisor cajones", ZOCALO + e), ("Lateral derecho", ZOCALO)):
                    perfs.append(Perforacion(
                        f"{tabla}{suf}", "cara interior", 0, eje - base, 3.0, "10 mm",
                        f"eje corredera cajón {num}: centro a {eje_relativo} mm del canto inferior de la caja "
                        f"y a {eje - base} mm desde abajo de esta tabla (P-02); fijar con tornillos 4×16"))''' + s[j:]
s, n = re.subn(r"A 250 mm del piso, para calzado", "A 250 mm desde abajo del lateral, para calzado", s); assert n == 1, n
r.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))

cambia("salidas/generador_cortes.py", [
    ('    """Markdown con las perforaciones/marcados para el taller."""\n    lineas = [', f'''    """Markdown con las perforaciones/marcados para el taller."""
    metal = mueble.receta.get("tipo_mueble") == "escritorio_metal"
    piezas = {{p.nombre: p for p in mueble.piezas}}

    def en_la_pieza(pf):
        """El motor de metal ubica en el mueble entero; en la mesa se mide desde la pieza."""
        p = (piezas.get(pf.pieza) or next((q for n, q in piezas.items() if n.startswith(pf.pieza + " capa")), None)) if metal else None
        if p is None:
            return pf.x, pf.y
        return pf.x - p.pos[0], pf.y - p.pos[2 if pf.cara.startswith("frente") else 1]

    lineas = ['''),
    ('        "Coordenadas medidas desde la esquina inferior-izquierda de la cara",\n        "indicada de cada pieza. Convenciones P-xx en",',
     f'''        *([] if metal else ["> **NO PERFORAR TODAVÍA.** {FALTA}", ""]),
        *(["X desde la punta izquierda de la pieza; Y desde su borde de adelante o,",
           "en los tubos vistos de frente, desde su cara de abajo. Siempre vista desde arriba. Convenciones P-xx en"] if metal else
          ["Coordenadas medidas desde la esquina inferior-izquierda de la cara",
           "indicada de cada pieza. Convenciones P-xx en"]),'''),
    ('    for pf in mueble.perforaciones:\n        lineas.append(\n            f"| {pf.pieza} | {pf.cara} | {pf.x} | {pf.y} |', '    for pf in mueble.perforaciones:\n        x, y = en_la_pieza(pf)\n        lineas.append(\n            f"| {pf.pieza} | {pf.cara} | {x} | {y} |'),
    ("Confirmat: broca escalonada o Ø4,5 pasante + Ø3 en el canto.", "Confirmat: broca escalonada del mismo tornillo; medida sin confirmar."),
])

# ---------- escritorio de metal: brocas que nadie pedía ----------
cambia("app/compras.js", [
    ('      { id: "her-lija", nombre: "Lija fina', '''      c["E-02"] || c["R-02"] ? { id: "her-broca-25", nombre: "Broca de 2,5 mm para madera", cantidad: 1, unidad: "broca", paraQue: "Para la guía de los tornillos cortos del elevador o de la repisa de pared.", comoPedirlo: "Pide una broca de 2,5 mm. Pruébala antes en un pedazo sobrante.", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      c["R-03"] ? { id: "her-broca-pared", nombre: "Broca de 8 mm para pared", cantidad: 1, unidad: "broca", paraQue: "Para el taco de 8 × 40 de la repisa de pared.", comoPedirlo: "Pide «de 8 para pared».", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      c["R-03"] ? { id: "her-broca-pared-3", nombre: "Broca de 3 mm para pared", cantidad: 1, unidad: "broca", paraQue: "Para el agujero de prueba que muestra de qué es tu pared.", comoPedirlo: "Pide «de 3 para pared». Lo tapa la escuadra.", dibujo: ICONOS.broca, codigo: null, piezas: [] } : null,
      { id: "her-lija", nombre: "Lija fina'''),
])
cambia("app/armado.js", [
    ('Atornilla primero a la tabla larga y después al apoyo.",', 'Atornilla primero a la tabla larga y después al apoyo. Antes de cada tornillo, haz la guía con la broca de 2,5 mm, 10 mm de hondo: marca el tope con cinta.",'),
    ('ag("Topes de fieltro", H["E-03"]),\n', 'ag("Topes de fieltro", H["E-03"]), ag("Broca de 2,5 mm para madera"),\n'),
    ('ag("Broca para pared de 3 mm"),', 'ag("Broca para pared de 3 mm"), ag("Broca de 2,5 mm para madera"),'),
    ('"Apoya la repisa encima y atorníllala desde abajo con los tornillos de 16 mm."', '"Apoya la repisa encima, haz las guías desde abajo con la broca de 2,5 mm (10 mm de hondo, con cinta como tope) y atorníllala con los tornillos de 16 mm."'),
])

# ---------- pruebas fijas ----------
import q2_pruebas
