# Pedido: «Ver el movimiento», hojas para imprimir y piezas marcadas en la parte Armar de MI_PLANO.html

Lee y sigue estas reglas antes de empezar: el CLAUDE.md del proyecto: C:\SynologyDrive\SynologyDrive\MUEBLES-MELAMINA\CLAUDE.md. Usa la skill `verificar-mueble`.

Trabajas SOLO en la copia que tienes en tu carpeta (ropero de metal y repisas). Está el mapa exacto de pasos y piezas en `MAPA.md` (tabla «PASO → PIEZAS», sección 4): síguelo. No cambies `ropero_metal.js`, `repisas_metal.js`, `ropero_dibujos.js` ni `armado.js`.

## 1. Archivo NUEVO `plano_pasos.js` (sin DOM ni THREE, sirve en navegador y en node)
Global `PlanoPasos` con el mismo patrón UMD que `ropero_metal.js`. Función `PlanoPasos.paso(tipo, despiece, idx)` → `{ tandas: [{ ids: [..], desde: [dx, dy, dz], frase: "…" }], estan: [ids], enMesa: true|false, nota: "" }`.
- Busca el paso por su `titulo` (no por número: con dos módulos hay un paso más). Si un título no se reconoce: lanza Error con ese título.
- `tandas`: lo que se pone en ESE paso, en el orden del texto `hacer`, por prefijo de id según MAPA.md. `desde` = de dónde viene, en mm y en ejes de los datos (x derecha, y hacia la pared, z arriba), por donde cabe de verdad: nada atraviesa lo ya puesto. Costados: entran de frente (y negativa). Techo: desde arriba. Tapa trasera: desde ATRÁS (y positiva; todavía no está arrimado). Cajones, frentes y puertas: de frente. Patas: desde abajo. Tapones de poste: desde arriba. Barra: de frente o de arriba, según cómo entra en su horquilla en `U`. Tablas de repisa: de arriba hacia abajo, primero la más alta si el texto lo dice así. Distancias de 250 a 600 mm (herrajes chicos, 80 a 150).
- `frase`: una línea corta, de tú, en palabras de todos los días, que diga qué se mueve y a dónde va. Sin inventar medidas: solo números que ya estén en el texto del paso o en los datos.
- `estan`: ids ya puestos en pasos anteriores (acumulados). Lo que todavía no se puso NO está ni en `tandas` ni en `estan`.
- `enMesa: true` cuando el paso se trabaja fuera del mueble (preparar costados, armar cajas de cajones).
- Paso «Preparar los costados en la mesa»: mueve correderas, bases de bisagra, ángulos y horquillas hacia su `costado_`. En «Colocar y atornillar los costados», el costado viaja con sus herrajes puestos.
- Cajones: las cajas se arman en su paso (enMesa) y en el siguiente entran con su frente y su tirador.
- Puertas: la puerta viaja con sus cazoletas y su tirador; las bases ya están en el costado.
- Tapa soldada `tapaPata_` va con el marco. Pasos sin piezas (medir, comprar, probar, taladrar, cargar): `tandas: []` y en `nota` una frase de qué se hace.
- Tornillos sin posición en los datos: NO los inventes ni los dibujes. La frase puede decir cuántos van, solo si el número sale del texto del paso.

## 2. `plano_pantalla.js`, `plano.css`, `plano_fuente.html`, `construir_plano.py`
- En Armar, botón «Ver el movimiento» (clase `.btn-sec`, id `btn-movimiento`) y debajo, `p#frase-movimiento` con `aria-live="polite"`. Solo si el paso tiene tandas y hay WebGL. Al tocarlo anima, tanda por tanda (unos 1200 ms cada una, suave), las MALLAS YA CREADAS en la escena que existe: no crees otro lienzo ni otro renderer. Muestra la frase de la tanda. Al terminar quedan en su lugar y el botón sirve otra vez. Con `prefers-reduced-motion` no anima: las muestra primero separadas y luego puestas, sin recorrido. Si cambia de paso, pestaña o gira el mueble a mitad, no queda nada a medio camino ni un cuadro pidiendo otro para siempre.
- En Armar, el 3D muestra solo `tandas` + `estan`: resaltado lo de este paso, gris transparente como hoy lo ya puesto, y NADA de lo que todavía no se puso. Pasos sin tandas ni `estan`: el mueble entero como hoy. Reemplaza el filtro por palabras `piezasDePaso` por `PlanoPasos`. El modo «abierto» no debe mover piezas mientras está en Armar. La cámara encuadra también de dónde vienen las piezas.
- La tapa trasera viene de atrás: en ese paso la cámara mira desde atrás. Devuelve la cámara al salir de ese paso.
- «Anterior» pasa a decir «Paso anterior» y «Siguiente», «Siguiente paso».
- Botones «Imprimir esta hoja» (el paso actual) e «Imprimir todos los pasos». Cada hoja: nombre del mueble con sus medidas, «Paso X de N», título, una imagen del 3D de ese paso con las piezas separadas (sacada con `toDataURL` justo después de dibujar, del mismo renderer), las frases numeradas, Ten a mano, Piezas, Ya está puesto, Broca, los dibujos de `RoperoDibujos.paso`, Qué hacer SIEMPRE abierto, Cómo comprobar, Cuidado. Blanco y negro legible, A4, sin texto cortado, `break-inside: avoid` en figuras, cada paso empieza en hoja nueva. El aviso «Todavía no comprar…» de `@page` se queda. Las hojas de compra siguen imprimiéndose igual que hoy.
- Después de imprimir (`afterprint`) la pantalla y el 3D quedan como estaban.
- Botones de 44 px de alto o más, y nada se sale a 390 px de ancho.
- Comentarios del código en una línea y pocos. `construir_plano.py`: agrega `plano_pasos.js` con su marcador `__PLANO_PASOS__`.

## 3. `test_plano_pasos.js` (node, sin librerías)
Ropero de anchos 800, 900, 1200, 1500, 1800, 2400 y repisas 600, 900, 1200:
- cada pieza de `despiece.piezas` se pone en algún paso, y entre todos los pasos ninguna se pone dos veces sin motivo (excepción única y explícita: lo que se preparó en mesa y luego viaja al mueble);
- `estan` nunca tiene algo que no se puso antes; ningún id inexistente;
- recorrido: en 20 puntos entre `desde` y su lugar, la caja de la pieza no atraviesa ninguna de `estan` (tolerancia 2 mm; no cuentes el choque que ya existe en su posición final ni los pasos `enMesa`). Imprime cada choque con paso y piezas. Si una pieza no puede entrar sin chocar, NO bajes la prueba: déjalo como falla y explícalo;
- imprime «N controles, M fallas».

Corre la prueba y pega su salida. Entrega los archivos completos ya cambiados. Di qué no pudiste probar (la pantalla la pruebo yo en Chrome).
