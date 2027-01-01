# Ropero de acero y melamina: diseño (nada está probado; todavía NO compres ni sueldes)

Ancho total W, fondo 600, alto H (1800 a 2100, con patas). Medidas en mm. Marcas: (cuenta), (archivo y línea, desde `software/`), (criterio general, SIN COMPROBAR). Las medidas de armado sin otra marca son decisiones de este diseño (cuenta).

**Decisión base: módulos de 1200 como máximo, cada uno completo, atornillados entre sí** (criterio general, SIN COMPROBAR).

| W total | 2400 | 1800 | 1500 | 1200 | 900 | 800 |
|---|---|---|---|---|---|---|
| Módulos (ancho M) | 1200 + 1200 | 900 + 900 | 750 + 750 | 1200 | 900 | 800 |
| Adentro | A + B | A + B | A + B | A | A | A |
| Puertas / cajones | 4 / 4 | 4 / 4 | 4 / 4 | 2 / 2 | 2 / 2 | 2 / 2 |

A = barra para colgar y 1 repisa alta. B = 3 repisas. Cada módulo lleva 2 cajones abajo y 2 puertas arriba.
Fondo 600 = puerta 18 + luz 2 + marco 577 + tapa trasera 3 (cuenta). El tirador sobresale aparte.

## CORRECCIONES DE LA REVISIÓN (mandan sobre todo lo de abajo)
1. **Tubo 20×20 bajo el piso de la ropa en TODOS los módulos, y bajo cada repisa en los de 800 o más** (no solo en 1200), al medio del fondo. Con los años la melamina cede unas 3 veces más (criterio general, SIN COMPROBAR), y sin tubo la de 900 se hundiría 8. Flecha con los años:

| M | Largo | Repisa sola | Con tubo | Piso con 40 kg | Límite L/150 |
|---|---|---|---|---|---|
| 750 | 632 | 3.4 | no lleva | 0.9 | 4.2 |
| 800 | 682 | 4.6 | 0.4 | 1.1 | 4.5 |
| 900 | 782 | 8.0 | 0.7 | 1.7 | 5.2 |
| 1200 | 1082 | 29.3 | 2.4 | 4.4 | 7.2 |

2. **Unión entre módulos: perno M8×90 con tuerca M8 común SOLDADA** en la cara del poste que mira al costado, en uno de los dos módulos; del otro lado, cabeza con UNA arandela plana de 1,6 y fijador de roscas (líquido) en vez de arandela de presión, que no entra. La autofrenante no entraba: pedía 91 de perno. El hueco Ø35 × 10 de los costados se queda igual.
3. **Alto según el techo:** el menor entre 2100 y √((techo − 30)² − 600²), bajado a la decena. Nunca menos de 1800.

## SEGUNDA REVISIÓN (manda sobre todo, también sobre la primera)
1. **Apoyos de ángulo de acero 20×20×3 en vez de escuadritas** (ya no hay escuadritas en el mueble). Bajo cada repisa y bajo el piso de la ropa va un ángulo a cada lado, atornillado al costado con 3 tornillos 4×16: así la tabla se apoya en acero y no cuelga de tornillos. Largo 460 en repisas (y de 110 a 570) y 500 en el piso (y de 60 a 560). El del piso ocupa z de 446 a 466: quedan 16 libres sobre la caja del cajón 2. La tabla se fija con 2 tornillos 4×16 por ángulo, desde abajo.
2. **Tubo de refuerzo 20×20×1,6: largo M − 160**, entre los dos ángulos, centrado en el fondo de la tabla y atornillado a ella con 4×16 cada 250 como máximo (los de las puntas, a 40). Es una costilla: no necesita apoyo propio, la tabla lleva la carga a los ángulos.
3. **Cuenta de la flecha:** luz = M − 118, suma el peso de la tabla (y del tubo) a la carga, melamina E = 1600 dividida por 3,25 por los años. Límite L/150.
4. **Los ángulos a la pared sobresalen 60 sobre H**: es la única pieza que puede pasar de `alto`. Dibújalos con ala de abajo sobre el riel trasero y ala vertical contra la pared (y = 600).
5. **Medidas para dibujar** (de catálogo, SIN COMPROBAR; van en `faltan`): cazoleta Ø35 × 13 dentro de la puerta; base de bisagra 10 × 60 × 50 en el costado, y de 25 a 85; corredera 13 × 500 × 46; horquilla planchuela 3 de 40 × 60; tirador 160 × 12 × 28 hacia afuera, 1 por puerta y 2 por cajón si M = 1200 (1 si es menor); barra con su eje en y = 300, largo M − 124.
6. **Tornillos por módulo:** costado 4,8×32: 4 alturas × 2 postes × 2 costados = 16; techo 4,8×32: 3 adelante y 3 atrás; tapa trasera 4,2×16: todo el borde cada 250 como máximo; bisagra: 2 en la base y 2 en la cazoleta; corredera: 3 en el costado y 3 en la caja, por lado; frente de cajón 4×30: 6; caja de cajón confirmat 7×50: 8 en las esquinas y 8 en el fondo; horquilla: 2. El programa los suma; no copies totales de este papel.
7. La tabla de metros de tubo 20×20 de la sección 5 quedó vieja: que la calcule el programa.

## 1. Marco (por módulo)

| Pieza | Tubo | Cant. | Largo |
|---|---|---|---|
| Poste | 40×40×2 (app/fabricacion.js:11) | 4 | H − 18 |
| Riel largo (frente y atrás, arriba y abajo) | 40×40×2 | 4 | M − 80 |
| Riel corto (costados, arriba y abajo) | 40×40×2 | 4 | 497 (= 577 − 80) |
| Barra de colgar (solo A) | 20×20×1,6 (app/fabricacion.js:13) | 1 | M − 124 |
| Refuerzo bajo tabla (solo M = 1200) | 20×20×1,6 | 1 + repisas (A: 2, B: 4) | M − 118 = 1082 |

- Poste: abajo tapa de planchuela 3 con tuerca M8 y pata regulable de 15 (app/motor_metal.js:7 y :10); arriba, tapón. El ancho W cambia los rieles largos; el alto H, los postes.
- Los rieles largos van **entre** los postes. Son 16 uniones soldadas por módulo (cuenta).
- El soldador hace además: 2 horquillas para la barra (planchuela 3 de 40×60, con asiento en U de 20,5 por dentro) y 2 ángulos de anclaje (planchuela 3, 40 de ancho, alas de 60).
- Módulos dobles: en cada par de postes pegados, 3 agujeros de 13 con casquillo soldado (AI_OPERATING_SYSTEM/14_RESPUESTAS_DEL_EXPERTO.md:22), a 250, 1000 y H − 250 del piso. Van 6 pernos M8×90 con arandelas y tuerca autofrenante.

**¿Patas o travesaños al medio? No, en ningún módulo.** Riel de arriba con una persona de 80 kg apoyada al centro (cuenta, viga.py):

| Módulo M | 750 | 800 | 900 | 1200 |
|---|---|---|---|---|
| Se dobla | 0,3 | 0,4 | 0,6 | 1,6 |

Un riel entero de 1720 bajaría 5,7 y uno de 2320 bajaría 14 (cuenta, PL³/48EI): por eso desde W = 1500 se parte en dos, con 8 patas. El peso de la ropa va por los costados a los postes.

## 2. Melamina (18 mm) por módulo

| Pieza | Cant. | Medida (largo × ancho) | Cómo se sujeta |
|---|---|---|---|
| Costado | 2 | (H − 117) × 577 | Apoya en el riel de abajo, por dentro de los postes. Autoperforante avellanado 4,8×32 desde adentro, a 80, 700, 1400 y H − 80, en poste delantero y trasero |
| Techo | 1 | (M − 82) × 577 | Sobre los costados, contra los rieles de arriba; 4,8×32 desde abajo |
| Piso de la ropa (sobre cajones, cara de arriba a 484) | 1 | (M − 118) × 577 | 4 escuadritas **encima** |
| Repisa | A: 1, B: 3 | (M − 118) × 500 | 4 escuadritas debajo; queda 70 detrás del frente |
| Puerta | 2 | (H − 496) × (M − 88)/2 | 3 bisagras al costado |
| Frente de cajón | 2 | (M − 84) × 220 | 4×30 desde adentro de la caja |
| Lado de caja | 4 | 500 × 142 | Confirmat 7×50 (app/nucleo/precios.json) |
| Frente y atrás de caja | 4 | (M − 178) × 142 | Confirmat, entre los lados |
| Fondo de cajón (18 mm) | 2 | (M − 142) × 500 | Los lados se apoyan encima; confirmat desde abajo |
| Tapa trasera (fibrofácil 3, app/nucleo/despiece_ropero.py:48) | 1 | (H − 18) × M | Autoperforante 4,2×16 a los tubos de atrás, cada 250 |

Medidas por ancho con H = 2100 (cuenta). En 2400, 1800 y 1500 son **por módulo** (pide el doble de costados, techo, piso, puertas, cajones y tapa; las repisas son 4 en total):

| W | 2400 | 1800 | 1500 | 1200 | 900 | 800 |
|---|---|---|---|---|---|---|
| Postes (×4) | 2082 | 2082 | 2082 | 2082 | 2082 | 2082 |
| Riel largo (×4) | 1120 | 820 | 670 | 1120 | 820 | 720 |
| Riel corto (×4) | 497 | 497 | 497 | 497 | 497 | 497 |
| Barra | 1076 | 776 | 626 | 1076 | 776 | 676 |
| Costado | 1983×577 | 1983×577 | 1983×577 | 1983×577 | 1983×577 | 1983×577 |
| Techo | 1118×577 | 818×577 | 668×577 | 1118×577 | 818×577 | 718×577 |
| Piso ropa | 1082×577 | 782×577 | 632×577 | 1082×577 | 782×577 | 682×577 |
| Repisa | 1082×500 | 782×500 | 632×500 | 1082×500 | 782×500 | 682×500 |
| Puerta | 1604×556 | 1604×406 | 1604×331 | 1604×556 | 1604×406 | 1604×356 |
| Frente cajón | 1116×220 | 816×220 | 666×220 | 1116×220 | 816×220 | 716×220 |
| Lado caja | 500×142 | 500×142 | 500×142 | 500×142 | 500×142 | 500×142 |
| Frente/atrás caja | 1022×142 | 722×142 | 572×142 | 1022×142 | 722×142 | 622×142 |
| Fondo caja | 1058×500 | 758×500 | 608×500 | 1058×500 | 758×500 | 658×500 |
| Tapa trasera | 2082×1200 | 2082×900 | 2082×750 | 2082×1200 | 2082×900 | 2082×800 |

**Si baja el alto:** puerta = H − 496; costado = H − 117; poste y tapa trasera = H − 18; los cajones no cambian. Cara de arriba de la repisa alta = H − 400; eje de la barra = H − 500 (28-12: bajó 20 mm para que pase la percha). En B las repisas quedan a 484 + s, 484 + 2s y H − 400, con s = (H − 884)/3. Bajo la barra cuelgas 1136 con H = 2100 y 836 con H = 1800 (camisas, no vestidos largos).

**Sumas comprobadas (cuenta corrida en Python para los 6 anchos; todas cuadran):**
- Ancho: poste 40 + costado 18 + hueco (M − 116) + 18 + 40 = M; los módulos suman W.
- Puertas: 42 + puerta + luz 4 + puerta + 42 = M. Frente de cajón: 42 + (M − 84) + 42 = M.
- Caja: 58 + holgura 13 + caja (M − 142) + 13 + 58 = M.
- Alto por fuera: piso 30 + 220 + 3 + 220 + 3 + puerta (H − 496) + 20 = H.
- Alto por dentro: patas 18 + riel 40 + costado (H − 117) + holgura 1 + techo 18 + riel 40 = H.
- Fondo: 18 + 2 + 577 + 3 = 600.

Pide canto en todo borde que se vea. Entre dos módulos quedan a la vista 84 de acero (los dos postes): es parte del diseño.

## 3. Puertas

- **La puerta no se cuelga del tubo: se cuelga del costado de melamina**, que es la tabla intermedia. Así sirve la bisagra de cazoleta de 35 de cualquier mueble, **recta (codo 0)**, con cierre suave si hay (criterio general, SIN COMPROBAR que la recta deje justo 16 de tapado sobre el costado).
- Centro de la cazoleta a 21,5 del canto (app/nucleo/herrajes_calidad.py:15), 12 a 13 de hondo (app/nucleo/despiece_ropero.py:271).
- **3 bisagras por puerta**: a 100 del borde de abajo, al medio y a 100 del de arriba (reparto de app/nucleo/herrajes_calidad.py:18). Con H = 2100 quedan a 576, 1278 y 1980 del piso.
- Holguras: 4 entre las dos puertas, 2 entre poste y canto de la puerta, 3 con el cajón, 2 entre puerta y costado (cuenta de diseño; se afina con los tornillos de la bisagra).
- Ancho máximo por puerta: 600; la mayor aquí es 556 (criterio general, SIN COMPROBAR).
- Peso: tomo **12,5 kg/m²** (el proyecto usa 680 kg/m³ = 12,2; app/motor_metal.js:6).

| Puerta (H = 2100) | 331×1604 | 356×1604 | 406×1604 | 556×1604 |
|---|---|---|---|---|
| Peso (cuenta) | 6,6 kg | 7,1 kg | 8,1 kg | 11,1 kg |

Blum indica 3 bisagras para sus puertas de 6 a 12 kg, contando el tirador ([página abierta](https://ea.blum.com/en/number-of-hinges/)); con otra marca, pregunta en la tienda. La de 556 queda cerca del tope de 12: no le cuelgues espejo ni ganchos.

## 4. Cajones

- **Corredera telescópica de bolas, extensión total, 500 de largo**, un par por cajón, atornillada **al costado de melamina** con 4×16. Nunca al tubo.
- Holgura: 13 por lado (la caja mide 26 menos que el hueco). Una ficha da 12,8 por lado, 45,7 de alto y 45 kg ([Fulterer FR 5000, PDF abierto](https://fulterer.com/sites/default/files/product-sheets/ES_USA/FR_5000_US_20220926_ES_USA.pdf)). Compra la corredera **antes** de cortar las cajas y mide su grueso: si no es 12,7 a 13, cambia el ancho de la caja.
- Ejes a 145 y 350 del piso (mitad de cada caja). Caja 1: de 65 a 225. Caja 2: de 270 a 430. Frentes: de 30 a 250 y de 253 a 473.
- La caja queda 7 sobre el riel delantero de abajo y 39 delante del riel trasero (cuenta).
- Los cajones de 1116 de frente son muy anchos: pueden trabarse si los tiras de una punta. Ponles 2 tiradores (criterio general, SIN COMPROBAR).

## 5. Cuentas

**Cargas supuestas** (criterio general, SIN COMPROBAR): barra 25 kg por metro; repisa y piso de ropa 20 kg por metro; cajón 15 kg cada uno.
Flecha = 5·q·L⁴/(384·E·I). Acero E = 200000 MPa (viga.py). Melamina E = 2000 MPa (SIN COMPROBAR; con los años se hunde más que esto). Tabla de 500×18: I = 243000 mm⁴. Tubo 20×20×1,6: I = 6695 mm⁴. Límite: L/300.

| Módulo M | 750 | 800 | 900 | 1200 |
|---|---|---|---|---|
| Largo de repisa | 632 | 682 | 782 | 1082 |
| Repisa sola | 0,8 | 1,1 | 2,0 | **7,2 (no pasa)** |
| Repisa con tubo debajo | no lleva | no lleva | no lleva | 1,9 |
| Límite | 2,1 | 2,3 | 2,6 | 3,6 |
| Barra 20×20: flecha / límite | 0,4 / 2,1 | 0,5 / 2,3 | 0,9 / 2,6 | 3,3 / 3,6 |
| Barra: esfuerzo MPa (fluencia 230) | 18 | 21 | 28 | 54 |

- Ejemplo 1082: q = 20 × 9,81/1000 = 0,196 N/mm; 5 × 0,196 × 1082⁴ / (384 × 4,86·10⁸) = 7,2. Con tubo, E·I = 4,86·10⁸ + 1,34·10⁹ = 1,83·10⁹ → 1,9 (sumando sin contar que trabajen pegados).
- **Refuerzo en M = 1200:** un tubo 20×20 bajo cada repisa y bajo el piso de la ropa, al medio del fondo. Tornillo 4×16 desde dentro del tubo (agujero de 9 en la pared de abajo, para que pase la cabeza).
- Piso de la ropa de 1082 con 40 kg repartidos y tubo: 3,5 (límite 3,6). Está justo: no lo uses de escalón ni para cajas pesadas.
- La barra de 1076 también está justa (3,3 de 3,6). El proyecto ya pone en 800 el vano máximo de un estante sin refuerzo (app/nucleo/despiece_ropero.py:35).

**Peso por ancho, H = 2100** (cuenta; herrajes 7 kg por módulo y tapa trasera 2,4 kg/m², SIN COMPROBAR):

| W | 2400 | 1800 | 1500 | 1200 | 900 | 800 |
|---|---|---|---|---|---|---|
| Tubo 40×40 (metros / barras de 6 m) | 29,6 / 6 | 27,2 / 5 | 26,0 / 5 | 14,8 / 3 | 13,6 / 3 | 13,2 / 3 |
| Tubo 20×20 (metros / barras) | 7,6 / 2 | 0,8 / 1 | 0,6 / 1 | 3,2 / 1 | 0,8 / 1 | 0,7 / 1 |
| Melamina m² | 17,7 | 14,2 | 12,5 | 8,3 | 6,7 | 6,2 |
| Vacío (kg) | 325 | 266 | 240 | 155 | 129 | 121 |
| Con ropa (kg) | 542 | 440 | 392 | 255 | 210 | 195 |

Barras contadas con 3 de sierra (app/fabricacion.js:15 y :22). La placa entera es de 2600×1830 (app/compras.js:10): el área equivale a 3,7 / 3,0 / 2,6 / 1,7 / 1,4 / 1,3 placas, **sin plano de corte**; la maderera dirá cuántas son.

## 6. Que no se caiga

**Anclarlo a la pared es obligatorio.** Con los cajones llenos abiertos y alguien tirando o trepando, el peso sale por delante de las patas y el mueble se viene encima (criterio general, SIN COMPROBAR; no hice la cuenta de vuelco).

- **2 ángulos por módulo**, sobre el riel trasero de arriba, a 150 de cada punta: 2 autoperforantes al riel y 1 tornillo con taco a la pared. Quedan escondidos arriba y hay 300 libres bajo un techo de 2400 para el taladro.
- La pared decide el taco: ladrillo macizo u hormigón, taco 8×40; ladrillo hueco, taco para hueco; panel de yeso, tornillo **al parante** de adentro, nunca solo al yeso (criterio general, SIN COMPROBAR). Una guía oficial dice que se puede anclar en cualquier pared usando lo adecuado para cada una, y en yeso enseña a buscar el parante ([anchorit.gov, abierta](https://anchorit.gov/how-to-anchor/how-to-install-a-kit)).
- Si hay zócalo, rellena el hueco detrás del ángulo con un taco de madera y usa tornillo más largo.
- Nivela con las patas antes de anclar. No abras dos cajones cargados mientras no esté anclado.

## 7. Se arma y entra

- **Se puede parar bajo techo de 2400: SÍ.** Diagonal de 2100 × 600 = √(2100² + 600²) = **2184**; sobran 216 (cuenta).
- **Levántalo siempre de espaldas o de frente, nunca de costado:** de costado la diagonal es 2247 (M 800), 2285 (M 900) y **2419 (M 1200: no pasa)** (cuenta).
- **Cabe por la puerta de 80 × 205: SÍ, por módulos, acostado y sin puertas ni cajones.** Parado no pasa (2100 > 2050). Acostado, con los 2100 hacia adelante, la cara que cruza es M × 577: 577 < 800 y M ≤ 1200 < 2050 (cuenta). Necesitas unos 2,1 m rectos antes y después de la puerta; si hay pasillo en L, mídelo (SIN COMPROBAR).
- **Se parte** desde W = 1500 en dos módulos atornillados (750, 900 o 1200 cada uno). Un marco de 2400 soldado de una pieza no pasa esa puerta así (cuenta).
- Con techo más bajo que 2400: el alto máximo para pararlo es √(techo² − 600²), menos unos 30 de margen (cuenta).

**Orden:**
1. Entra cada marco solo y páralo. Atornilla por detrás su tapa trasera.
2. Junta los módulos y pon los 6 pernos (antes que los costados).
3. Mete los costados por el frente, uno por uno, y atorníllalos. Correderas y bases de bisagra se pueden poner antes, en la mesa.
4. Techo, luego piso de la ropa (con su tubo ya puesto).
5. Arrima a la pared, nivela y ancla.
6. Horquillas y **después** la barra, que se deja caer desde arriba. Luego las repisas.
7. Cajones, puertas y tiradores.

## 8. Lo que choca (revisado en papel, no probado)

| Cruce | Cómo queda |
|---|---|
| Cabeza de perno contra costado | El costado tapa los pernos: pide a la maderera un **hueco de Ø35 y 10 de hondo** en la cara de afuera (la del poste), en los 2 costados del medio. Cabeza + arandela = 7; tuerca + arandela = 10, justo |
| Perno contra tornillos y bisagras | Pernos a 250, 1000, H − 250; tornillos de costado a 80, 700, 1400, H − 80; bisagras a 576, 1278, 1980. No coinciden. Con otro H, deja 60 entre perno y bisagra |
| Correderas contra tubos | Van en la melamina; ningún riel cruza su recorrido |
| Cajón contra tubo de refuerzo | Caja 2 termina en 430 y el tubo empieza en 446: 16 libres |
| Cajón contra escuadritas | Las del piso de la ropa van encima, no debajo |
| Bisagra contra postes | La bisagra va en el costado, 18 más adentro que el poste. Que el canto no roce el poste al abrir: probar con retazo |
| Bisagra contra repisas | Repisas 70 detrás del frente |
| Barra contra destornillador | Las horquillas se atornillan antes de poner la barra |
| Tornillos que atraviesen los 18 | Cazoleta 13 de hondo; corredera, escuadrita y horquilla con 4×16 (entran 13 a 16); frente de cajón con 4×30 pasa 18 y entra 12; 4,8×32 pasa 18 + pared de 2 y muere dentro del tubo |
| Taladro contra el costado de enfrente | Hueco mínimo 634 (M = 750): entra un taladro común con tornillo de 32 (criterio general, SIN COMPROBAR) |

## 9. Dudas (lo que las cuentas no resuelven)

1. De qué es tu pared, si tiene zócalo y cuánto miden de verdad el techo, la puerta y el pasillo. Eso te toca a ti: mídelo con cinta.
2. Que la puerta abra sin rozar el poste con la bisagra recta: se prueba con un poste, un retazo de costado y uno de puerta. Si roza, se cambia de codo y se recalcula la puerta.
3. Que la maderera haga los huecos Ø35 × 10. Si no puede, hay que rediseñar la unión entre módulos.
4. Instrucción para el soldador (no es pregunta): arma plano, puntea, mide diagonales, suelda alternado y vuelve a medir. Entre caras interiores de postes debe dar M − 80, con 1 de error como máximo, porque los costados entran justos.

**Estado según verificar-mueble:** hechas las sumas de medidas y las cuentas de flecha. Faltan: fuente con foto de cada unión, herrajes confirmados en tienda, revisor aparte, medida del cuarto, visto bueno del soldador y prueba con retazo. **Todavía no se puede comprar ni soldar.**
