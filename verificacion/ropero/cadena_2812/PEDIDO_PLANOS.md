# Página «Fabricar» del ropero y de las repisas: MI_PLANO.html

La carpeta copiada ES el proyecto: código en software/app, pruebas en software/tests. Dos módulos ya revisados devuelven todo lo que hay que mostrar: `app/ropero_metal.js` (RoperoMetal) y `app/repisas_metal.js` (RepisasMetal), ambos con `despiece({ancho, fondo, alto})` → piezas, tubos, barras, tablas, compras, marcas, pasos, cuentas, avisos, faltan. NO los cambies: si algo está mal en ellos, dilo.

Crea SOLO: `app/plano_fuente.html`, `app/plano_pantalla.js`, `app/plano.css`, `app/construir_plano.py`, `tests/test_plano_pantalla.js`. construir_plano.py genera `MI_PLANO.html` en la raíz, con todo incrustado y los mismos marcadores y controles que `construir_cuarto.py` (cada marcador exactamente una vez).

**Mismo aspecto que MI_CUARTO.html:** toma variables, letra, botones, tarjetas y el visor 3D de `cuarto.css` y `cuarto_pantalla.js` (luces, texturas, girar, acercar, encuadrar hasta que el mueble entre entero, aviso sin WebGL). Metal negro y melamina «Roble oscuro» #36302d.

**Dirección:** `MI_PLANO.html?t=ropero&m=2400x600x2100` o `?t=repisas&m=1200x295x710`. Tamaños válidos: ropero de 2400, 1800, 1500, 1200, 900, 800 × 600 × (de 1800 a 2100, de 10 en 10); repisas de 1200, 900, 600 × 295 × 710. Cualquier otra cosa: volver a MI_CUARTO.html.

**Arriba, siempre visible y también al imprimir:** «Ropero de 240 × 60 × 210 cm. Todavía no comprar: falta la prueba con un retazo y que un soldador revise la hoja.» y el enlace «Volver a mi cuarto».

**Cuatro pantallas (pestañas):**
1. **Mi mueble:** 3D a la izquierda y panel a la derecha: título, avisos en palabras simples, carga máxima, peso, y botones «Abrir puertas y cajones» (solo ropero: puertas a 90°, cajones 400 afuera), «Ver solo el acero», «De frente», «De costado». Tocar una pieza dice su nombre y medida.
2. **Qué comprar:** tres hojas (maderera, ferretería, soldador), cada una con su encabezado «Hoja del 27-12-2026, versión 1, del ropero de 240 × 60 × 210 cm», casillas para marcar, y botón Imprimir (una hoja por lugar). La del soldador suma los cortes de tubo (`tubos`), las barras y las `marcas` en tabla.
3. **Armar:** los `pasos`, uno por pantalla, con «Paso 3 de 14», anterior y siguiente, qué hacer, cómo comprobar, cuidado, casilla «Hecho» que se recuerda, y el 3D con las piezas de ese paso resaltadas si el paso las nombra (si no hay cómo saberlo, el mueble entero sin resaltar).
4. **Lo que falta:** `faltan` y `cuentas`: cada cuenta en una frase simple («La repisa se dobla 3 mm con los años; el tope es 7»), nunca una tabla de ingeniería.

**Guardado:** `localStorage` con clave propia por mueble (`mi_plano_ropero_2400x600x2100`); no toca `mi_cuarto_v1`, `mi_escritorio*` ni `mi_mueble*`. Todo sigue funcionando si el navegador no deja guardar.

**Textos:** español simple, de «tú», sin voseo, en cm al hablarle a Ronald y en mm en las medidas de corte. Nada de claves internas, guiones bajos, undefined ni NaN a la vista. Escapa todo texto que pongas con innerHTML.

**Tamaños de pantalla:** 360, 390, 1024, 1280, 1366 y 1536 sin barra horizontal; botones de 44 px o más; en celular el 3D ocupa como mucho media pantalla.

**Prueba** (node, sin dependencias): funciones puras exportadas (`leerDireccion`, `hojas`, `fraseCuenta`, `clave`); direcciones válidas e inválidas; en los 9 tamaños, cada tabla, tubo y compra del módulo aparece en su hoja y ninguna se pierde; ningún texto prohibido. Junta todas las fallas y sale con 1 si hay alguna.

Usa la skill `verificar-mueble` para revisar que las hojas sirvan en el mostrador. Lee y sigue estas reglas antes de empezar: el CLAUDE.md del proyecto: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\copiloto\CLAUDE.md; el agente «verificar-mueble»: C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\skills\verificar-mueble\SKILL.md. Solo lectura: no registres nada en esos archivos.

Si no puedes ejecutar node o python, dilo y no afirmes que pasa. Respuesta final corta: qué hiciste, qué no se pudo y qué está SIN COMPROBAR.
