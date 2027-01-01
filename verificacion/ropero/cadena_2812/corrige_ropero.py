"""Cuentas de la revisión del ropero, corrección del diseño y pedidos de código."""
import shutil
from math import sqrt
from pathlib import Path
B = Path(__file__).parent; D = B / "diseno"
I_T, I_A = 500 * 18**3 / 12, 6695
def flecha(L, kg_m, tubo):   # melamina E 1600, cede 3,25 veces con los años (mismo criterio que las repisas)
    EI = 1600 * I_T / 3.25 + (200000 * I_A if tubo else 0)
    return 5 * kg_m * 9.81 / 1000 * L**4 / (384 * EI)
filas = ""
for M in (750, 800, 900, 1200):
    L = M - 118; t = M >= 800
    s, c, piso = flecha(L, 20, False), flecha(L, 20, True), flecha(L, 40000 / L, True)
    filas += f"| {M} | {L} | {s:.1f} | {'%.1f' % c if t else 'no lleva'} | {piso:.1f} | {L/150:.1f} |\n"
    assert (c if t else s) <= L / 150 and piso <= L / 150, (M, s, c, piso)
print(filas)
largo = 80 + 1.6 + 6.5
print("perno con tuerca soldada: usa", largo, "de 90; asoma", 90 - largo, "| hueco ocupado", 6.5 + 90 - largo, "de 10 | con autofrenante pedía", 80 + 3.2 + 8)
for techo in (2000, 2100, 2200, 2300, 2400): print("techo", techo, "alto máximo", int(min(2100, sqrt((techo - 30)**2 - 600**2)) // 10 * 10))
f = D / "DISENO_ROPERO.md"; t = f.read_text(encoding="utf-8")
if "CORRECCIONES DE LA REVISIÓN" not in t:
    corte = "## 1. Marco (por módulo)"; assert t.count(corte) == 1
    t = t.replace(corte, f"""## CORRECCIONES DE LA REVISIÓN (mandan sobre todo lo de abajo)
1. **Tubo 20×20 bajo el piso de la ropa en TODOS los módulos, y bajo cada repisa en los de 800 o más** (no solo en 1200), al medio del fondo. Con los años la melamina cede unas 3 veces más (criterio general, SIN COMPROBAR), y sin tubo la de 900 se hundiría 8. Flecha con los años:

| M | Largo | Repisa sola | Con tubo | Piso con 40 kg | Límite L/150 |
|---|---|---|---|---|---|
{filas}
2. **Unión entre módulos: perno M8×90 con tuerca M8 común SOLDADA** en la cara del poste que mira al costado, en uno de los dos módulos; del otro lado, cabeza con arandela plana y arandela de presión de 1,6 como máximo en total. La autofrenante no entraba: pedía 91 de perno. El hueco Ø35 × 10 de los costados se queda igual.
3. **Alto según el techo:** el menor entre 2100 y √((techo − 30)² − 600²), bajado a la decena. Nunca menos de 1800.

{corte}""")
    f.write_bytes(t.encode("utf-8"))
for n in ("DISENO_ROPERO.md", "DISENO_REPISAS.md"): shutil.copy2(D / n, "C:/Users/lmigu/respaldos_muebles/pedidos/" + n)

(B / "PEDIDO_MOTOR.md").write_text("""# Pasar un diseño ya revisado a código (motor puro, sin pantalla)

Copia de trabajo: C:\\Users\\lmigu\\AppData\\Local\\Temp\\muebles_cuarto\\diseno (código en software/app, pruebas en software/tests). El diseño manda; si trae «CORRECCIÓN DE LA REVISIÓN», eso manda sobre el resto. No inventes medidas: si falta una, anótala en `faltan` y dilo.

Módulo JS estilo del proyecto (IIFE con "use strict" y `if (typeof module !== "undefined") module.exports = X;`, sin dependencias ni DOM; mira software/app/estilo_x.js). Función pura, no cambia lo que recibe:

`X.despiece({ ancho, fondo, alto })` devuelve
{
 piezas: [{ id, nombre, grupo: "marco"|"tablas"|"puertas"|"cajones"|"herrajes", material: "metal"|"melamina"|"fibrofacil"|"herraje", pos:[x,y,z], dim:[dx,dy,dz], modulo }],
 tubos: [{ tubo: "40×40×2", largo, cantidad, para }],
 barras: [{ tubo, barras, metros }],            // barras de 6 m con 3 mm de sierra, repartidas de verdad
 tablas: [{ nombre, largo, ancho, espesor, cantidad, cantos, para }],
 compras: { maderera:[{nombre,cantidad,unidad,detalle}], ferreteria:[...], soldador:[...] },
 marcas: [{ pieza, texto }],                    // dónde se perfora o suelda cada cosa, medido desde una punta
 pasos: [{ titulo, hacer:[...], comprueba, cuidado }],   // preparar, armar, fijar a la pared
 cuentas: [{ que, valor, limite, unidad }],      // calculadas con la medida pedida, no copiadas
 pesoKg, cargaTexto, avisos: [...], faltan: [...]
}
Ejes: x a la derecha, y hacia la pared (0 = lo que más sale al cuarto), z hacia arriba (0 = piso). Todo cabe en [0,ancho] × [0,fondo] × [0,alto], salvo tiradores (y negativa, hasta −40).
Textos para Ronald: español simple, de «tú», sin voseo (nada de «poné», «tenés»), sin jerga sin explicar, medidas en mm en planos y en cm al hablarle. Siempre un aviso que empiece «Todavía no comprar».

Prueba `test_*.js` (se corre con node, imprime una línea OK y sale con 1 si falla), para TODOS los tamaños del pedido:
1. nada se mete en otra pieza (tolerancia 0,5 mm), salvo la lista corta y explicada de lo que entra a propósito (tornillos, cazoletas, huecos);
2. ninguna pieza flota: todas se tocan en cadena hasta el piso o la pared (luces de bisagra y corredera explicadas);
3. las medidas suman exactamente ancho, fondo y alto;
4. lo dibujado = lo que se corta = lo que se compra (cantidades y largos);
5. las barras de 6 m alcanzan; cada tabla entra en una placa de 2600 × 1830;
6. cada cuenta respeta su límite; todo largo y ancho es mayor que 0; sin NaN ni undefined en ningún texto;
7. las puertas (si hay) giran 90° y los cajones salen enteros sin chocar con nada del mueble;
8. un caso ROTO a propósito (una pieza corrida) hace fallar la comprobación 1 o 2: así se sabe que la prueba sirve.

Prohibido: tocar otro archivo, bajar un límite o ampliar excepciones para que pase, comprar, publicar, borrar, lanzar otros agentes. Si el diseño no cierra en algo, NO lo tapes: déjalo fallando y explícalo.
""", encoding="utf-8")
r = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/relevos/punto_d05769b1.md"); x = r.read_text(encoding="utf-8").splitlines()
x = ["ROPERO y REPISAS: los dos diseños entregados y REVISADOS, con correcciones (respaldos_muebles\\pedidos\\DISENO_*.md). EN CURSO: dos subagentes Sonnet los pasan a código en Temp\\muebles_cuarto\\diseno\\software (ropero_metal.js, repisas_metal.js y sus pruebas; pedido PEDIDO_MOTOR.md). Después: casos propios, pantalla, cuarto con fondo 295 en repisas y alto por techo en ropero." if l.startswith("REPISAS: diseño") else l for l in x if not l.startswith("EN CURSO (27-12, 19:20)")]
r.write_text("\n".join(x) + "\n", encoding="utf-8")
