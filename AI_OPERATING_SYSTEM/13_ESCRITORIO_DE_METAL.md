# 13 — ESCRITORIO DE METAL (marco soldado + tapa de melamina)

## Objetivo de este documento

Reglas y medidas del tipo `escritorio_metal`. Es la fuente que citan
`nucleo/validador_escritorio_metal.py`, `nucleo/despiece_escritorio_metal.py` y su espejo
`app/motor_metal.js`. Por qué existe este mueble: D-046 en `09_DECISIONES_TECNICAS.md`.
Lo común (espesores, tapacanto, pasacables) sigue en 05, 06 y 07.

## Qué es

Un marco de tubo de acero que corta y suelda un soldador, con una tapa de melamina atornillada
desde abajo. La melamina no sostiene nada: solo es la superficie. Puede ser recto o en L.

## Medidas (M-xx)

| Código | Medida | Por defecto | Rango | Por qué |
|---|---|---|---|---|
| M-28 | Ancho | 1600 | 900–2000 (mínimo 1600 si es en L) | Más ancho, el tubo de 40×40 cede en el medio; con menos de 1600 en L no entra la silla |
| M-29 | Vuelo de la tapa sobre el marco | 20 por lado | fijo | El tubo no se ve ni golpea las piernas |
| M-30 | Alto de la pata regulable | 15 | fijo | Compensa pisos desparejos |
| M-31 | Altura de las barras bajas | costados 100; atrás 250 | fijo | Traban las patas y dejan libres los pies |

Profundidad 500–900 (defecto 700) y alto 700–800 (defecto 750): M-02 y M-01.
Parte corta de la L (`brazo` en la receta): largo 900–1400 (defecto 1200) y fondo 500–700 (defecto 600).

## Reglas (R-xx)

- **R-32 — Marco.** Tubo cuadrado de 40×40 con pared de 2 mm (2,39 kg por metro); el estilo con X
  suma 80×40×2 en los costados y 20×20×1,6 en las X y la malla. Se
  compra en barras de 6 m; el motor acomoda los cortes de mayor a menor con 3 mm de sierra.
- **R-33 — Apoyos de la tapa.** Entre dos travesaños nunca quedan más de 600 mm libres. La tapa
  por defecto es doble (18 + 18): aglomerado crudo abajo y melamina arriba.
- **R-34 — Sujeción de la tapa.** Orejas de planchuela 40×40×3 con agujero de 7 mm, soldadas al
  ras de la cara de arriba del marco, con el centro a 150 mm del borde de la tapa; si ahí está la
  bandeja de cables, se corre hacia adelante hasta dejar 30 mm libres delante de ella (27-12: si no,
  el destornillador no entra). Tornillo de aglomerado directo, con guía de 3 mm y arandela ancha.
- **R-35 — Apoyo en el piso.** Una pata regulable M8 por pata, con su base de tuerca soldada.
- **R-36 — Pasacables.** El agujero queda como mínimo a 15 mm de cualquier tubo; si cae encima de
  uno, se corre.

## Parte corta (escritorio en L)

- Es un segundo marco con 2 patas en la punta. Del otro lado se une al escritorio con
  **2 pernos M8×100**, por agujeros de 13 mm con un casquillo soldado que atraviesan los dos tubos. Se desarma para mudarlo.
- Cada perno queda a 45 mm o más del centro de cualquier travesaño del marco principal.
- Lleva una repisa baja de 300 mm de fondo, abierta, para el NAS.
- `lado` es `der` o `izq`: uno es el espejo del otro, con las mismas piezas.

## Bandeja de cables

Chapa de 1,5 mm doblada, colgada debajo del larguero superior trasero con 4 tornillos
autoperforantes. Perfil de adelante hacia atrás: labio de 40 hacia arriba, fondo de 150, pared de
80 hacia arriba y pestaña de 40 hacia atrás (310 de desarrollo). Largo: hasta 1100.
Adentro va una regleta de 8 tomas; a la pared sale un solo cable. El router no va adentro: la
chapa le tapa la señal.

## Tapacanto

El de la tapa doble cubre las dos capas (36 mm), así que se compra más ancho (45 mm) y se pega
**después** de unirlas. El de la repisa es el común, para 18 mm.

## Herrajes nuevos

H-20 a H-32 (nombres y cantidades en el despiece). No tienen precio cargado: ninguno se cotizó
todavía y no se muestran precios inventados.

## Lo que falta confirmar

- Medida real de paredes, puertas y ventanas: se pide antes de comprar o soldar.
- El cálculo de resistencia es por regla práctica, no por ensayo. El soldador debe dar su visto bueno.
- Tamaño del NAS, del router y de los monitores laterales: supuestos.

## Cómo se comprueba

`python tests/test_motor_metal.py` (Python y JavaScript dan lo mismo, piezas que no chocan y
cantidades de compra) y `python tests/test_sistema.py`, las dos desde `software/`.
