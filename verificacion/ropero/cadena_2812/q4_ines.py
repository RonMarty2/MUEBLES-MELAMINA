"""Lo que frenó a Inés (28-12, repaso de los 10 pasos). Lo llama p2c.py al final."""
from p1p3 import cambia, N
cambia("app/ropero_metal.js", [
    ("y el pedazo de prueba abre 90° sin tocar el poste.", "y el retazo de puerta abre 90° sin tocar el retazo de tubo."),
    ("sobre el riel de atrás, cada uno con 2 tornillos", "sobre el riel de atrás de arriba, cada uno con 2 tornillos"),
    ("no coincidan con los pernos centrales ni", "no coincidan con los pernos que unen los módulos ni"),
    ("(2 en la cazoleta y 2 en la base).", "(2 en cada cazoleta). La base ya está en el costado desde el paso de la mesa: engancha ahí la bisagra. Si es de clic, empuja hasta que suene; si es de tornillo, deslízala y aprieta. Manda la hoja de la que compres."),
    ("Separa cada corredera: estírala", "Son dos costados por módulo, uno izquierdo y uno derecho. Separa cada bisagra de su base: la base, la placa chica, va en el costado; el resto se guarda para la puerta. Separa cada corredera: estírala"),
])
q = N / "software/app/ropero_metal.js"; s = q.read_text(encoding="utf-8")
v = 'GUIA + ", por los agujeros del tubo y del ángulo"'; assert s.count(v) == 2
s = s.replace(v, '"2,5 mm. Marca por los agujeros del tubo y del ángulo, separa la tabla y taladra la tabla 10 mm de hondo (marca el tope con cinta)"')
q.write_text(s, encoding="utf-8")
cambia("app/ropero_dibujos.js", [
    ('28, "Izquierdo", fs', '28, "Derecho", fs'),
    ("function ajustarBisagra() {\n    const W = 460, H = 236,", "function ajustarBisagra() {\n    const W = 460, H = 264,"),
    ('    return { titulo: "Cómo se ajusta la bisagra"', '    b += txt(24, 244, "Antes: engánchala en su base del costado", fs, "start", "rd-txt-b");\n    return { titulo: "Cómo se ajusta la bisagra"'),
    ("`Bisagra: ", "`Base de la bisagra: "),
    ("mm desde cada punta del marco`", "mm de cada punta del módulo`"),
    ("`2 ángulos/módulo · Parte acostada:", "`Riel de ARRIBA · Parte acostada:"),
    ('`Costado del módulo ${mNum}: el de la ${mNum === 1 ? "izquierda" : "derecha"}, visto de frente`', '`Módulo ${mNum} (${mNum === 1 ? "izquierda" : "derecha"}): sus dos costados llevan esto`'),
])
# el segundo rótulo: el que está del lado xDer
q = N / "software/app/ropero_dibujos.js"; s = q.read_text(encoding="utf-8")
import re
s, n = re.subn(r'(body \+= txt\(xDer \+ wC / 2, 28, )"Derecho"', r'\1"Izquierdo"', s); assert n == 1, n
q.write_text(s, encoding="utf-8")
t = N / "software/tests/test_ropero_dibujos.js"
t.write_text(t.read_text(encoding="utf-8") + '''
// 28-12 (Inés): parado adentro, el costado izquierdo tiene el frente a la izquierda. El espejo decía lo contrario
{
  const R = require("../app/ropero_metal.js"), B = require("../app/ropero_dibujos.js"), ok = require("assert");
  for (const ancho of [2400, 1800, 900]) {
    const d = R.despiece({ ancho, fondo: 600, alto: 2100 }), i = d.pasos.findIndex(p => p.titulo.startsWith("Preparar los costados"));
    const svg = B.paso(d, i).find(x => /espejo/.test(x.titulo)).svg, X = n => +new RegExp(`<text [^>]*\\\\bx="([-\\\\d.]+)"[^>]*>${n}<`).exec(svg)[1];
    const bis = [...svg.matchAll(/<rect ([^>]*data-espejo="baseBisagraIzq[^>]*)/g)].map(m => +/ x="([-\\d.]+)"/.exec(" " + m[1])[1]).sort((a, b) => a - b);
    ok(bis.length >= 4, "faltan bisagras en el espejo");
    ok(X("Derecho") < bis[0] && X("Izquierdo") > bis[bis.length - 1], `espejo ${ancho}: izquierdo y derecho cambiados`);
  }
  console.log("OK lados del espejo");
}
''', encoding="utf-8")
with open(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", "a", encoding="utf-8") as f:
    f.write("- **Enganche de la bisagra en su base** (de clic o de tornillo): práctica común, sin fuente abierta. Manda la hoja de la que se compre.\n")
print("lo de Inés puesto")
