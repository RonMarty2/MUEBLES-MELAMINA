# Vuelta 3: que una persona sin experiencia arme solo con el dibujo

La vuelta 2 pasa mi prueba (390 dibujos) con unos retoques míos que ya están en los archivos de la copia: parte de ellos y no los deshagas. Una persona nueva miró los 16 pasos y no pudo hacer varios. Corrige `ropero_dibujos.js` y su prueba. Usa la skill `verificar-mueble`; siguen las reglas de antes (el CLAUDE.md del proyecto: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\copiloto\CLAUDE.md; el agente «verificar-mueble»: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\skills\verificar-mueble\SKILL.md).

Reglas nuevas para TODOS los dibujos
- Toda medida dice desde dónde («desde el piso», «desde abajo de la tabla», «desde el borde de adelante») y a qué punto llega (centro, cara de abajo, cara de arriba). Una nota chica por dibujo basta si vale para todas sus medidas.
- Cada dibujo con tornillos dice cuántos van POR PIEZA (del texto `hacer` del paso).
- Hasta 4 dibujos por paso si hace falta (sube ese límite en la prueba: es una decisión mía, no una rebaja).
- Todo dato sale de `d.piezas`, `d.marcas` o `d.pasos[i].hacer`. Si no está ahí, NO lo inventes: no lo dibujes y dímelo.
- «Luz» → «espacio». «Ala de abajo» → «parte acostada». La primera vez en cada paso: «horquilla: sostiene la barra», «confirmat: tornillo grueso», «casquillo: tubito que ya soldó el soldador», «cazoleta: la taza de la bisagra».

Por paso
- 2: dibuja la corredera como riel largo visto de lado (500 × 46) y, aparte, el corte con su espesor. Di cuántos pares (cuenta las piezas).
- 3: rótulos con el punto: «Corredera 1, centro: 87», «Ángulo del piso, cara de abajo: 388», «Bisagra 1, centro: 518», «Horquilla, de 1542 a 1602». Tornillos: corredera 3, ángulo 3, base de bisagra 2, horquilla 2. En vez de la frase del espejo, un dibujo chico de los dos costados acostados uno al lado del otro, con los herrajes de la cara de adentro y los bordes FRENTE tocándose al medio, que muestra que son reflejados.
- 5: vuelve a decir que la tapa empieza a 18 mm del piso.
- 6: di que los agujeros ya vienen hechos por el soldador; rotula arandela, casquillo y tuerca soldada en el corte.
- 7: 2 ángulos por módulo; rotula «riel de atrás del marco». Orden: taladrar la pared por el agujero de 9 con broca de 8 y 70 mm de hondo, taco, tornillo.
- 8: alturas «desde el piso». Agrega la distancia del tornillo al borde de adelante y al de atrás de la tabla: es el centro del poste (de `d.piezas`).
- 9: de frente, 3 tornillos adelante y 3 atrás.
- 10 y 12: vista de abajo de la tabla: dónde va el tubo (centrado), a qué distancia de la punta va cada tornillo (marca «Tubos de refuerzo») y cuántos son; y los 2 agujeros de cada ángulo, medidos desde la punta del ángulo. Di que los agujeros del tubo y los ángulos los hizo el soldador. En 12, «la repisa queda 70 mm detrás del frente».
- 11: «1620 desde el piso, al centro de la barra».
- 13: agrega el largo de los lados y, en la vista desde arriba, «2 en cada esquina, uno arriba del otro».
- 14: agrega un dibujo de costado: la corredera en el lado de la caja (altura de su centro desde abajo de la caja y al ras de adelante, 3 tornillos) y el frente sobre la caja (cuánto baja, cuánto sube y cuánto sobresale a cada lado), y el tirador centrado con su altura.
- 15: agrega la puerta vista por dentro: centro de cada cazoleta desde abajo de la puerta y desde su borde, diámetro, y el tirador. En «2 mm» rotula entre qué piezas es (borde de la puerta y poste).

En la prueba: recalcula desde `d.piezas` las medidas nuevas (corredera en la caja, frente sobre la caja, cazoletas, tornillo del costado al borde) y comprueba que cada dibujo con medidas dice desde dónde se mide. Prohibido tocar otro archivo o bajar una prueba. Respuesta corta: qué cambiaste, qué dato no existe.
