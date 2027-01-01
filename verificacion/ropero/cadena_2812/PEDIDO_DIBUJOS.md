# Un dibujo por paso para armar el ropero

La carpeta copiada es `ropero_paso/` con `app/` y `tests/`. Lee entero `app/ropero_metal.js` (piezas y pasos del ropero, medidas en mm) y, de `app/armado.js`, las funciones `iso`, `detalleGuia`, `detallePerno`, `detallePata` y `detalleNivel` (dibujante que ya usa el escritorio y cómo se llama en `pasos`).

## Reglas
Usa la skill `verificar-mueble` para revisar que cada paso se pueda armar tal como lo dibujas.
Lee y sigue estas reglas antes de empezar: el CLAUDE.md del proyecto: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\copiloto\CLAUDE.md (de él aplica hablar simple); el agente «verificar-mueble»: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\skills\verificar-mueble\SKILL.md.

## Qué haces
Crea SOLO dos archivos: `app/ropero_dibujos.js` y `tests/test_ropero_dibujos.js`.

`app/ropero_dibujos.js`: módulo IIFE con "use strict", sin DOM ni dependencias, y al final `if (typeof module !== "undefined") module.exports = RoperoDibujos;`. En node toma Armado con require; en la página `Armado` ya existe como global. Exporta:
- `RoperoDibujos.paso(d, i)` → arreglo de 1 a 3 `{ titulo, svg }` para el paso `d.pasos[i]`, donde `d = RoperoMetal.despiece({ancho, fondo:600, alto})`.

La persona que lo usa (38 años, profesor, nunca fabricó un mueble) mira el dibujo y casi no lee. El dibujo tiene que decir solo: QUÉ pieza se pone, DÓNDE (con su medida en mm y desde dónde se mide), CON QUÉ tornillo y desde qué lado entra (flecha). Reglas:
1. Elige el paso por el comienzo de su TÍTULO, no por el número: los roperos de 1 módulo no tienen el paso de los pernos y los números cambian. Un título sin dibujo tiene que lanzar error (así una prueba lo descubre).
2. Toda medida sale de `d.piezas` (pos y dim) o de los textos de `d.marcas`/`d.compras`. Ninguna medida del mueble escrita a mano en el código.
3. Lo que se pone en ese paso va resaltado; lo ya puesto en pasos anteriores, en gris tenue; lo que todavía no se puso NO se dibuja.
4. Vista en perspectiva solo para mostrar dónde va. Para marcar medidas usa vistas planas simples (de frente o de costado) con líneas de cota: por ejemplo, el costado acostado sobre la mesa con cada corredera, ángulo, horquilla y base de bisagra en su altura, cotas desde la punta de abajo, y una vista por módulo si A y B son distintos.
5. Acercamientos (detalle) donde hay un tornillo: tabla, tornillo, a qué se agarra, flecha.
6. Letra mínima equivalente a 13 px cuando el svg se ve a 360 px de ancho: o sea, con `viewBox` de ancho W, el tamaño de letra es por lo menos 13*W/360. Ningún texto encima de otro ni fuera del viewBox. Si hay muchas cotas, reparte en dos dibujos.
7. Textos en español simple, de «tú», sin voseo. La primera vez que un dibujo nombra una pieza rara (corredera, horquilla, cazoleta, confirmat, taco) le pone al lado para qué sirve en 3 o 4 palabras: «corredera: riel del cajón».
8. Cada svg con `viewBox`, `role="img"` y `aria-label`; sin `width` ni `height` fijos; colores sobrios, legible impreso en blanco y negro.

Contenido mínimo por paso: medir el cuarto (ropero parado y cómo se levanta de frente, con su alto y su diagonal); correderas (cómo medir su espesor); costados en la mesa (alturas y distancia al frente); entrar y parar el marco (patas abajo, tapones arriba); tapa trasera (por atrás, tornillos cada 25 cm); unir módulos (pernos, alturas); anclar a la pared (ángulo, taco, tornillo y pared, de costado); costados en el marco (entran por el frente, 4 alturas de tornillos); techo; piso de la ropa con su tubo; barra (baja desde arriba a las horquillas); repisas con su tubo; caja de cajón (qué va encima de qué, dónde van los confirmat); cajones y frentes (luces de 3 mm); puertas (bisagras, luces); cargar de a poco (kg permitidos en cada lugar).

`tests/test_ropero_dibujos.js` (node, imprime una línea OK y sale con 1 si falla), para anchos 2400, 1800, 1500, 1200, 900 y 800 y altos 2100 y 1870:
- todos los pasos tienen entre 1 y 3 dibujos, con svg bien formado, sin NaN ni undefined;
- ningún texto se sale del viewBox ni se encima con otro (estima ancho de letra 0,56 × tamaño) y todos cumplen la letra mínima;
- cada cota que muestra el dibujo coincide con las piezas: compruébalo recalculando desde `d.piezas`, al menos para correderas, ángulos, horquillas, bisagras, pernos, tornillos de costado y luces de frentes;
- no se resalta ni aparece una pieza de un paso posterior;
- un caso roto a propósito (una pieza corrida 50 mm) cambia la cota del dibujo.

Prohibido: tocar otro archivo, bajar una prueba para que pase, inventar medidas, lanzar otros agentes. Si algo no cierra, dilo.
Escribe primero el módulo y guarda; después la prueba. Si no puedes ejecutar node, dilo y no afirmes que pasa.
Respuesta final corta: qué hiciste, qué paso quedó flojo y por qué.
