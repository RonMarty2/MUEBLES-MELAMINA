"""python p2c.py -> cadena entera con la vuelta 3 de agy, lo que dijeron Ramiro y Lucía, la lista «Ten a mano» y la nota del confirmat."""
import re, shutil
from pathlib import Path
D = Path(__file__).parent
# p2b retocaba los dibujos de la vuelta 2; la vuelta 3 ya partió de esos retoques
t = (D / "p2b.py").read_text(encoding="utf-8")
i, j = t.index('cambia("app/ropero_dibujos.js", ['), t.index('print("cadena completa puesta")')
exec(compile(t[:i] + t[j:], "p2b_sin_retoques", "exec"))
from p1p3 import cambia, N
cambia("app/ropero_metal.js", [
    ('por cajón) con perforación previa.",', 'por cajón). Antes, haz cada agujero con la broca escalonada para confirmat 7 × 50 y pruébala en un retazo.",'),
    ('"u", "Cajas de cajón (esquinas y fondo)."', '"u", "Cajas de cajón (esquinas y fondo). Pide también su broca escalonada para 7 × 50: con una broca común la tabla se revienta."'),
    ('una horquilla, un ángulo de apoyo y una tapa. Pruébalas', 'una horquilla, un ángulo de apoyo de 460 mm y una tapa. Pruébalas'),
    ('pieza: "Ángulos a la pared, en la mesa"', 'pieza: "Ángulos a la pared, cómo se hacen"'),
])
p = N / "software/app/plano_pantalla.js"
cambia("app/plano_pantalla.js", [
    ('startsWith("Ángulos a la pared, en")', 'startsWith("Ángulos a la pared, cómo")'),
    ('Quién compra el material: ______________________', 'Quién compra el material y la pintura: __________'),
    ('    // Primero el dibujo con sus milímetros;', '''    const aMano = (p.usa || []).map(k => ((despiece.compras || {}).ferreteria || []).find(x => x.clave === k)).filter(Boolean);
    if (aMano.length) {
      const pMano = document.createElement("p");
      pMano.className = "paso-mano";
      pMano.innerHTML = `<strong>Ten a mano:</strong> ${esc(aMano.map(x => limpiarTexto(x.nombre)).join(" · "))}`;
      card.appendChild(pMano);
    }

    // Primero el dibujo con sus milímetros;'''),
])
cambia("app/repisas_metal.js", [('"Color a tu gusto."', '"El color lo elige el cliente."')])
s = (N / "software/app/repisas_metal.js").read_text(encoding="utf-8")
s2 = re.sub(r": de ahí sale la prueba del brazo", "", s); assert s2 != s
(N / "software/app/repisas_metal.js").write_text(s2, encoding="utf-8", newline="")
with open(N / "software/app/plano.css", "a", encoding="utf-8") as f:
    f.write(".paso-mano { margin: 0 0 14px; font-size: 15px; }\n")
with open(N / "AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md", "a", encoding="utf-8") as f:
    f.write('''
## Medidas del armado (28-12)
- Bisagras, ángulos y horquillas se miden desde el **borde de adelante de la tabla**, no desde el frente del ropero: ese borde queda 20 mm más atrás. Las piezas no cambiaron; el texto estaba mal medido.
- **Confirmat 7 × 50:** broca escalonada propia. Una fuente abierta explica los pasos (guía en el canto que recibe, más ancho en la tabla que se atraviesa: furnitureNews, «What are confirmat screws») y otra da 7 mm para tabla de 3/4 de pulgada (ehow). Ninguna da la distancia al borde: **no hallado**, se prueba en un retazo.
- Ojo: `07_HERRAJES_Y_TORNILLERIA.md` (P-01) y el escritorio de melamina antiguo dicen broca de 4,5 y 3 para el confirmat. Eso sirve para el tornillo común 4 × 50, no se halló respaldo para el de 7. No se cambió: falta revisarlo antes de fabricar ese escritorio.
''')
print("vuelta 3 puesta")
q = N / "software/app/ropero_dibujos.js"; b = q.read_bytes().rstrip(b"\x00")   # bytes vacios al final del archivo de agy
assert b"\x00" not in b and b.rstrip().endswith(b"RoperoDibujos;")
q.write_bytes(b)
import p2d_espejo
import p2e_omar
import q1_ropero
import q2_otros
import q2_hoja
import q2_mueble
import q3_nora
import q4_ines
