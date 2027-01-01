# Repisas de pared: diseño (medidas en mm; calculado, no probado; todavía NO es para comprar)

**En corto:** postes de acero verticales con 3 brazos soldados (no escuadras sueltas), 3 tablas, **máximo 25 kg por tabla** en los tres anchos. No van en panel de yeso ni en adobe.

## 1. Escuadra: un poste con 3 brazos
**Elegido: poste vertical con brazos.** El tornillo de arriba queda a 640 del apoyo de abajo (una escuadra suelta tendría unos 170), así que con las 3 tablas cargadas el tirón en la pared es un 20 % menor (cuenta: 3/640 contra 1/170). Además las tres tablas salen alineadas.

| Pieza | Material | Medida | Por poste |
|---|---|---|---|
| Poste | Tubo 40×40×2 (software/app/fabricacion.js:11) | 702 de largo | 1 |
| Brazo | Tubo 20×20×1,6 (software/app/fabricacion.js:13) | 230, sin diagonal | 3 |
| Oreja | Planchuela de 3 (software/app/motor_metal.js:11) | 40×40, agujero de 6 | 3 |
| Tapones | Plástico, a presión | de 40×40 y 20×20 | 2 y 3 |

| Ancho de tabla | Postes (centro, desde la punta izquierda de la tabla) | Brazos | Orejas |
|---|---|---|---|
| 1200 | 3: a 100, 600 y 1100 | 9 | 9 |
| 900 | 2: a 170 y 730 | 6 | 6 |
| 600 | 2: a 120 y 480 | 6 | 6 |

- El 1200 lleva 3 postes: con 2, la tabla se hundiría unos 20 con libros (sección 3).
- Desde el piso: el poste va de 1390 a 2092. Cara de abajo de los brazos: **1400, 1731 y 2062**. Cara de arriba de las tablas: 1438, 1769 y 2100 (700 desde 1400).
- Para el soldador, desde la punta de abajo del poste: la cara de abajo de los brazos va a 10, 341 y 672.
- Brazo a 90°, centrado en la cara del poste, soldado por los 4 lados. Oreja soldada al costado del brazo, **al ras por arriba**, con su centro a 150 del poste. En los postes de las puntas la oreja mira hacia adentro.
- Los postes se sueldan iguales, sobre la misma plantilla. Luego anticorrosivo y esmalte (AI_OPERATING_SYSTEM/14_RESPUESTAS_DEL_EXPERTO.md, fila «Pintura»).
- No se reutiliza la escuadra de 160×150 de la repisa del escritorio (software/app/estilo_x.js, sección «Repisa de pared»): lo que aguanta es un supuesto (software/app/compras.js:534).

## 2. Tabla
- 3 tablas de melamina de 18, medida **final** 1200, 900 o 600 × 250, veta a lo largo.
- Canto PVC de 2 en los **4 lados**. A la maderera: «medida final, con el canto ya incluido». Esquinas redondeadas.
- **5 de separación entre la tabla y el poste** (ahí está el cordón de soldadura). La tabla queda de 45 a 295 de la pared; el brazo termina 25 antes del borde de adelante, escondido.
- Se sujeta **desde abajo, por la oreja**: tornillo para aglomerado 5×16, uno por brazo. Quedan 3 en la oreja y 13 en la tabla: faltan 5 para atravesarla (cuenta: 18 − 13). El brazo no se perfora.
- Antes de atornillar, marca el punto y haz un agujero guía de 3 y 10 de hondo, con cinta en la broca como tope (criterio general, SIN COMPROBAR).

## 3. Cuentas
**Datos:** aglomerado E = 1600 MPa, rotura 11 MPa, 630 a 680 kg/m³, para 13 a 20 de grueso ([ficha Swiss Krono P2](https://www.swisskrono.com/fileadmin/esign/SWISSSPAN-P2_ProductDatasheet_10173_EN_352799.pdf), leída). Que tu melamina sea igual está SIN COMPROBAR. Peso usado: 680 (software/app/motor_metal.js:6). I = 250 × 18³ / 12 = 121500 mm⁴.

**Libros:** se calcula con **30 kg por metro**, más 3 kg/m de la tabla (criterio general, SIN COMPROBAR: pesa una pila en la balanza). Con los años la madera cede más: la flecha se multiplica por 3,25 (criterio general, SIN COMPROBAR). Límite: separación entre postes / 150.

**Flecha** (viga E·I·y'''' = w con sus apoyos y puntas voladas, resuelta por tramos; cuenta):

| Ancho | Entre postes | Al cargar | Con los años | Límite |
|---|---|---|---|---|
| 1200, 3 postes | 500 | 0,5 | 1,6 | 3,3 |
| 900 | 560 | 1,2 | 3,9 (a 30 kg/m) | 3,7 |
| 600 | 360 | 0,2 | 0,6 | 2,4 |
| 1200 con 2 postes (descartado) | 800 | 6,2 | 20 | 5,3 |

El 900 pasa apenas el límite a 30 kg/m; con los 25 kg por tabla que se permiten queda en 3,6.
Resultado de `viga.py` (tramo suelto sin puntas voladas, 5wL⁴/384EI; da más flecha que la real):
`L500: dobla_mm 1.36, limite_mm 1.7, esfuerzo_MPa 0.8` y `L560: dobla_mm 2.14, limite_mm 1.9, esfuerzo_MPa 0.9`.
La tabla no se rompe: trabaja a menos de 1 MPa contra 11.

**Brazo** (`viga.py`, acero E = 200000): con 21 kg a 125, `dobla_mm 0.1, esfuerzo_MPa 38.5, veces_antes_de_deformarse 6.0`; con 20 kg en la punta (230), `dobla_mm 0.59, esfuerzo_MPa 67.4, veces_antes_de_deformarse 3.4`.
Lo débil no es el tubo sino la **pared del poste donde se suelda el brazo** (2 de grueso): aguanta unos 89 N·m (fórmula de unión de tubos del Eurocódigo 3, de memoria, SIN COMPROBAR). Con margen de 2: 44 N·m ÷ 130 = **35 kg por brazo**, y solo 20 kg si se cargan en la punta.

**CORRECCIÓN DE LA REVISIÓN (manda sobre la cuenta de abajo): van 5 tacos por poste, no 3.** Con 3, el taco de arriba recibe 12 kg hacia afuera y 15 hacia abajo: juntos 19 kg, más que los 12,5 permitidos.
Con 5, a 80, 300, 450, 570 y 640 desde abajo del poste, tiran los dos de arriba y bajan los cinco (cuenta, tacos.py):

| Ancho | Hacia afuera | Hacia abajo | Juntos | Permitido |
|---|---|---|---|---|
| 1200 | 6.7 | 9.0 | **11.2** | 12,5 |
| 900 | 6.5 | 8.8 | **11.0** | 12,5 |
| 600 | 6.4 | 8.6 | **10.7** | 12,5 |

Que los tacos a 70 uno de otro no rompan el ladrillo hueco está SIN COMPROBAR: se prueba en la pared.

**Cuenta original, con 3 tacos (reemplazada).** Fuerza que arranca el tornillo de arriba: T = P × a / h
- P = peso total sobre ese poste; a = 170 (40 de poste + 5 + 125 hasta el medio de la tabla); h = 640 (del apoyo de abajo, a 1390, al tornillo, a 2030). Se supone que solo trabaja ese tornillo.
- Ladrillo hueco: el fabricante da 25 kg para el taco 8×40 (sección 4); se usa la mitad, 12,5. Entonces P máximo = 12,5 × 640 / 170 = **47 kg por poste**.
- Con 25 kg en cada tabla (el poste del medio del 1200 recibe el 50 %):

| Ancho | P en el poste más cargado | T arriba | Permitido |
|---|---|---|---|
| 1200 | 45 kg | 12,0 kg | 12,5 |
| 900 | 44 kg | 11,7 kg | 12,5 |
| 600 | 43 kg | 11,3 kg | 12,5 |

Además, los 3 tornillos de un poste se reparten el peso hacia abajo (unos 15 kg cada uno). Ese esfuerzo de costado junto con el tirón está SIN COMPROBAR.

**Carga máxima que se le dice a Ronald** (libros y cosas, sin contar la tabla; las 3 tablas llenas a la vez):

| Ancho | Por tabla | Las 3 | Lo limita | En libros |
|---|---|---|---|---|
| 1200 | **25 kg** | 75 kg | taco (poste del medio) | unos 80 cm de fila, no toda |
| 900 | **25 kg** | 75 kg | taco y flecha de la tabla | unos 80 cm de fila, no toda |
| 600 | **25 kg** | 75 kg | taco | la fila entera |

En ladrillo macizo el taco aguanta más (62 kg), pero **se mantienen los 25 kg**: una sola regla. No sirven para apoyarse, colgarse ni subirse.

## 4. Pared
**Cómo saber cuál es** (criterio general, SIN COMPROBAR). Golpea con los nudillos: hueco como tambor en toda la zona hace pensar en yeso. Luego, en un sitio que tape el poste, taladra con broca de 6 **sin percusión**:

| Lo que ves | Pared | ¿Van? |
|---|---|---|
| Polvo rojizo; la broca «cae» de golpe en vacíos | Ladrillo hueco | Sí |
| Polvo rojizo o gris, firme todo el tiempo | Ladrillo macizo u hormigón | Sí |
| Polvo blanco; a los 10-15 pasa al aire | Panel de yeso | **NO** |
| Tierra café que se desmorona | Adobe | **NO** |
| No sabes | Que la vea un albañil | No colgar todavía |

No taladres encima ni debajo de enchufes e interruptores, ni cerca de llaves de agua: pueden pasar cables o caños (criterio general, SIN COMPROBAR).

**Taco y tornillo** (5 por poste: 15 en el 1200, 10 en 900 y 600):
- Ladrillo (hueco o macizo): taco universal de nylon 8×40 como el fischer DuoPower, tornillo **6×70** cabeza Phillips o Torx con **arandela de 12**. El fabricante da como máximo: hormigón 110 kg, ladrillo macizo 62, ladrillo perforado vertical 25, hormigón celular 10, placa de yeso de 12,5 mm 15; tornillos de 4,5 a 6; agujero de 8 ([fischer 8×40](https://www.fischer-international.com/en/products/standard-fixings/plastic-fixings/duopower/535455-duopower-8-x-40), página abierta).
- La página no dice con qué margen ni en qué dirección se midieron: por eso se usa la mitad. Tu ladrillo hueco puede tener los huecos de otra forma: SIN COMPROBAR. Con otra marca de taco, esos números no valen.
- Ladrillo hueco: **sin percusión**, para no romperlo. Macizo u hormigón: con percusión (criterio general, SIN COMPROBAR).
- Si el revoque pasa de 20, tornillo 6×80 y empuja el taco hasta el ladrillo (criterio general, SIN COMPROBAR). Un taco que solo agarra en el revoque se sale.
- Panel de yeso: el taco da 15 kg (la mitad, 7,5) y no alcanza para libros. Atornillar a los perfiles de adentro sería otro diseño, no calculado.

## 5. Golpes
- Lo más bajo es el brazo de abajo, a **1400**; la tabla de abajo va de 1420 a 1438. Sobresale **295** de la pared. Queda más bajo que la cabeza de un adulto parado (criterio general): se puede golpear al levantarse o al pasar.
- **No ponerlas** sobre la cabecera de la cama, junto a la puerta, en un paso ni detrás de una silla donde te levantes de golpe. Lo mejor: sobre un escritorio o mueble que impida pararse debajo.
- La punta del brazo queda 25 adentro del borde, con tapón. Tabla con canto y esquinas redondeadas. En la de arriba, nada pesado ni suelto.
- Espacio libre entre tablas: 313; en los brazos, 293 (cuenta).

## 6. Lo que choca y orden de armado
| Tornillo | Cómo se llega | Ojo |
|---|---|---|
| Pared, 5 por poste | Cara de adelante del poste: agujero de **14**; cara de atrás: de **7**. Cabeza y arandela quedan dentro, contra la cara de atrás | Punta con extensión de 60 o más |
| Alturas de esos agujeros | A 1470, 1690, 1840, 1960 y 2030 del piso (80, 300, 450, 570 y 640 desde abajo del poste) | No coinciden con ningún brazo (cuenta) |
| Oreja a tabla, 1 por brazo | Desde abajo, a 150 del poste | Poner las tablas **de arriba hacia abajo**: así debajo no estorba nada |

1. Con nivel, marca en la pared la línea de 1390 y los centros de los postes.
2. Presenta cada poste, marca por los agujeros y retíralo (la broca de 8 no pasa por el agujero de 7).
3. Taladra 70 de hondo (cinta en la broca) y mete los tacos.
4. Pon el tornillo de arriba sin apretar, aploma y aprieta los cinco. El poste no se debe mover.
5. Atornilla la tabla de arriba, después la del medio, después la de abajo. Comprueba con nivel.
6. Carga de a poco; a la semana mira que el poste siga pegado a la pared y reaprieta.

## 7. Dudas y lo que falta antes de gastar
0. **El fondo real es 295, no 250** (la tabla empieza a 45 de la pared): «Mi cuarto» tiene que contar 295 al ver si entra.
1. **De qué es tu pared** y cuánto revoque tiene: decide todo (prueba de la sección 4).
2. **Dónde van** en tu cuarto y si hay cables o caños ahí.
3. La unión brazo-poste está SIN COMPROBAR: que el soldador arme **un brazo de prueba** y le cuelgue 40 kg a 130 del poste (criterio general). Si cede o hunde la pared del poste, se agrega una diagonal.
4. El taco: **probarlo en tu pared** antes de cargar, porque la página no dice el margen.
5. Falta que el soldador mire la hoja y que un revisor aparte busque fallas (skills/verificar-mueble: controles `oficio`, `retazo`, `cuarto`, `critico`).
6. El dibujo actual de la app (software/app/cuarto_pantalla.js:127, `piezasRepisas`) no es este diseño: pone 2 escuadras fijas y las tablas a otras alturas. Habrá que cambiarlo cuando se apruebe, igual que las compras R-01 a R-03 (software/app/compras.js:533).
