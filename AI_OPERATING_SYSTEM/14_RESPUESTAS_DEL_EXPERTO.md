# Respuestas del experto a las dudas del escritorio (26-12-2026)

Contestadas con el ayudante `experto-fabricacion` porque Ronald pidió que las dudas técnicas no le lleguen a él.
Niveles: **C** comprobado en la fuente · **CÁLC** calculado, no ensayado · **PC** práctica común, sin fuente propia · **NH** no hallado.

| Duda | Decisión | Nivel y fuente |
|---|---|---|
| Tubos | 40×40×2, 80×40×2 y 20×20×1,6 (no 1,5), negro estructural, barra de 6 m | C los dos primeros: catálogo Aceros Arequipa Bolivia 2023 (pesos por metro vistos). El 20×20×1,6 sale en listas de ferreterías sin fecha |
| Precio | NH vigente. En una lista vieja, la barra de 80×40×2 valía 1,5 veces la de 40×40×2 (Bs 210 contra 142). No usar como precio de hoy | scribd 415999358, sin fecha |
| ¿Aguanta? | Barra larga de 188 cm: uso normal, 3 a 4 mm de doblado (límite usado 6,3). Persona de 80 kg apoyada al centro del borde: 1 cm, sin deformarse. Estante, repisa baja, pernos y parte corta: con margen | CÁLC, `viga.py`. Supuestos: tapa 39 kg, 30 a 45 kg de cosas, puntas como apoyos sueltos |
| Si se quisiera más firme | Barra de adelante de 40×60×2 parada: baja a 4 mm | CÁLC; no está en el diseño |
| Soldadura | MIG 0,8 (70-90 A en 1,6; 90-110 A en 2) o electrodo 6013 (Ø2,0 / Ø2,5) | C: spawacz.waw.pl, tabla MIG/MAG |
| Orden | Armar plano, puntear, medir diagonales, cordones alternados, volver a medir | PC |
| Canaletas | Rellenar y rebajar solo el cordón | C en parte: ctemag.com |
| Pernos | Casquillo soldado dentro del tubo, arandela ancha, tuerca autofrenante | C: steeltubeinstitute.org |
| Tapa | Tornillo de aglomerado directo por la plaquita; sin tuerca inserto | PC. Más fácil para quien no tiene experiencia |
| Malla | Metal desplegado de unos 1,5 mm; la que haya, y se ajusta el marco | C que se vende (Monterrey, Metalmallas); medida de rombo NH |
| CPU CG530 | 44 × 28,5 × 39,9 cm, 6,4 a 7 kg vacía; dejar 10 cm libres | C medidas: deepcool.com. Espacio libre: PC |
| Repisa de pared | Taco 8×40; hasta 15 kg en total | C carga del taco: fischer DuoPower. Total: PC |
| LED | 12 V, fuente de 2 A | C: ledbox.es |
| Pintura | Anticorrosivo 2-3 manos y esmalte | C: ficha Monopol |

## Lo que solo se sabe en persona
Qué grueso y malla hay ese día y a qué precio, de qué es la pared, y que el soldador pruebe la malla en un retazo.

## Repaso del 26-12 (noche)
- Casquillo: tubo redondo de 1/2 pulgada de medida exterior (12,7 mm), pared 1,5; por dentro quedan 9,7 mm y el M8 pasa suelto (cuenta propia; no se halló el catálogo boliviano). Ojo: el «caño de 1/2» de plomería mide unos 21 mm por fuera, no sirve. Si no hay, cualquiera de 9 a 10 mm por dentro.
- Error corregido al mirar la hoja entera: los pernos decían «agujero de 9 mm» y el casquillo pide 13.
- Error corregido: en celular la tabla de tubos partía los números (1960 se leía 196 y 0).
