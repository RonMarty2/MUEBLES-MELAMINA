# Diseño de las repisas de pared (solo diseño, sin código)

Ronald quiere repisas para su cuarto: escuadras de acero soldadas, atornilladas a la pared, y tablas de melamina de 18 mm. Se proponen 3 tablas, una encima de otra, en anchos de 1200, 900 y 600 mm; fondo 250; la de abajo a 1400 del piso y 700 de alto en total. No sabe de carpintería ni soldadura; un soldador hace las escuadras y una maderera corta las tablas. No se sabe de qué es su pared (ladrillo hueco, macizo o panel de yeso): el diseño tiene que decir qué cambia en cada caso.

Lee primero: `software/app/fabricacion.js` y `software/app/motor_metal.js` (tubos y planchas que YA se compran), `software/app/estilo_x.js` (repisa de pared que ya existe para el escritorio: aprovecha lo que sirva), `software/app/cuarto_pantalla.js` (función `piezasRepisas`: solo dibujo, sin comprobar) y `AI_OPERATING_SYSTEM/14_RESPUESTAS_DEL_EXPERTO.md`.

Entrega UNA hoja con estas secciones:
1. **Escuadra.** Piezas, tubo o plancha, medidas, cuántas por tabla según el ancho, dónde van. Di si conviene escuadra suelta por tabla o un parante vertical con brazos, elige UNA opción y di por qué.
2. **Tabla.** Medidas, cantos, cómo se sujeta a la escuadra sin que el tornillo atraviese los 18 mm.
3. **Cuentas con números.** Flecha de la tabla por ancho con carga de libros (di la carga en kg por metro), fuerza que arranca el tornillo de arriba de la pared, y carga máxima que se le puede decir a Ronald. Muestra la fórmula y el módulo de elasticidad que usaste.
4. **Pared.** Taco y tornillo por tipo de pared, cómo reconocer cuál tiene con una prueba simple, y en cuál NO debe ponerse.
5. **Golpes.** La punta de la escuadra y la altura de la cabeza (la más baja a 1400).
6. **Lo que choca.** Taladro, destornillador y cabezas de tornillo contra tabla, escuadra y pared.
7. **Dudas.** Solo las que no pudiste resolver.
