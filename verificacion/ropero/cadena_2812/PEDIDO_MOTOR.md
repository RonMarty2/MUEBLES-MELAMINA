# Pasar un diseño ya revisado a código (motor puro, sin pantalla)

Copia de trabajo: C:\Users\lmigu\AppData\Local\Temp\muebles_cuarto\diseno (código en software/app, pruebas en software/tests). El diseño manda; si trae «CORRECCIÓN DE LA REVISIÓN», eso manda sobre el resto. No inventes medidas: si falta una, anótala en `faltan` y dilo.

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
