# Vuelta 2: corregir los dibujos por paso

Los ejecuté: la prueba pasa y las láminas se ven bien. Mirándolos como quien arma, corrige esto en `ropero_dibujos.js` y agrega en la prueba lo que se pueda comprobar. Reemplacé `app/ropero_metal.js` de la copia por la versión de hoy (trae en `d.marcas` los agujeros de horquillas, ángulos de apoyo, ángulos a la pared y refuerzos; relee esas marcas). Usa la skill `verificar-mueble`; siguen las mismas reglas del pedido anterior (el CLAUDE.md del proyecto: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\copiloto\CLAUDE.md; el agente «verificar-mueble»: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\skills\verificar-mueble\SKILL.md).

General
- Quita el encabezado escrito dentro del svg cuando repite el `titulo`: la página ya muestra el título encima. Sube el resto para no dejar hueco.
- Sin abreviaturas («Bis.3», «Corr.2», «Rep.1», «Horq»): palabra entera. Alturas al milímetro entero (793, 1199), igual que en `d.marcas`.
- Ninguna flecha ni línea cruza un texto. Hoy pasa en: paso 1 («Parado» sobre la raya punteada, «Diagonal» sobre el ropero), paso 7 (la flecha del tornillo sobre «60 mm»), paso 8 («entran por el frente» encima del dibujo) y paso 13 (la flecha junto a «160»). Agrega a la prueba el cruce de líneas y flechas con textos en las vistas planas.

Paso 1: «Techo mínimo» en mm, como el resto.

Paso 3 (costados en la mesa): máximo 3 dibujos.
 a) Costado del módulo A, alturas desde abajo, con palabras enteras. b) Costado del módulo B, igual. En los dos, abajo, cotas horizontales desde el borde del FRENTE para cada tipo de pieza: corredera, ángulo del piso, ángulo de repisa, horquilla y base de bisagra (de `d.piezas`, pos y menos la y del costado). Si no caben con las alturas, pon el módulo A y B en un solo dibujo de alturas (los dos costados lado a lado) y usa el segundo dibujo solo para las distancias al frente. c) El tornillo 4 × 16, como está.
 Di también cuáles se ponen en espejo: el costado izquierdo y el derecho de un módulo son reflejados.

Paso 5: la tapa trasera es una por módulo y se atornilla en TODO su borde, también a los postes del medio. Faltan los tornillos a los dos lados de la unión.

Paso 7: el ala de abajo lleva 2 tornillos 4,8 × 32 al riel y la de arriba 1 tornillo 6 × 70 a la pared: que se cuenten en el dibujo o en el rótulo.

Pasos 10 y 12: agrega un acercamiento de cómo se sujeta la tabla al ángulo 20×20×3: el ángulo ya está en el costado, la tabla se apoya encima y el tornillo 4 × 16 sube desde abajo, 2 por ángulo, a la distancia que dice la marca «Ángulos de apoyo». Paso 10: además, cota de la altura de la tabla.

Paso 11: la horquilla está mal dibujada. La U se abre hacia ARRIBA y se ve entera mirando de COSTADO, a lo largo de la barra: base y dos paredes, con la barra de 20 × 20 bajando entre ellas (medidas de la marca «Horquillas»). Mirando de frente, la U es solo un rectángulo de 20 de ancho pegado a la placa y la barra se apoya encima, sin tope en la punta. Dibuja la vista de costado como principal.

Paso 13: dos dibujos: (a) el corte de frente que ya está y (b) la caja vista desde arriba, con lados, frente y atrás, cuál tapa a cuál, y por dónde entran los confirmat de las esquinas (cuenta y lugar según `d.piezas` y el texto del paso). Di cuántos confirmat lleva cada caja.

Paso 15: «vista desde arriba», no «vista arriba».

Prohibido tocar otro archivo o bajar una prueba. Respuesta final corta: qué cambiaste y qué quedó flojo.
