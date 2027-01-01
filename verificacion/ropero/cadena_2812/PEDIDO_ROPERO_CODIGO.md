# Pasar un diseño ya revisado a código (motor puro, sin pantalla)

La carpeta copiada ES software: código en app/, pruebas en tests/, diseño en DISENO_ROPERO.md (su «SEGUNDA REVISIÓN» manda sobre todo, después «CORRECCIONES DE LA REVISIÓN»). app/repisas_metal.js es un módulo hermano ya hecho con este mismo formato: úsalo de modelo. No inventes medidas: si falta una, anótala en faltan y dilo.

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

## Este encargo
Escribe app/ropero_metal.js (módulo RoperoMetal) y tests/test_ropero_metal.js. Tamaños: anchos 2400, 1800, 1500, 1200, 900 y 800; fondo 600; altos 2100, 1980 y 1870 (18 casos). Exporta también altoMaximo(techo) según la corrección 3.
Dibuja los cajones completos, correderas, bisagras, barra con horquillas, tubos y ángulos de apoyo, pernos y tuercas entre módulos, patas y ángulos a la pared. Todo lo que un paso nombra está comprado, y al revés: compruébalo en la prueba.
Escribe primero el módulo y guarda; después la prueba. Los controles los corre el sistema al final: si no puedes ejecutar node, dilo y no afirmes que pasa.
Respuesta final corta: qué hiciste, qué no cierra con sus números, excepciones de la prueba y por qué, y qué quedó en faltan.
