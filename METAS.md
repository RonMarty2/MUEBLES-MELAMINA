# METAS · MUEBLES

> Lo escribe `metas.py` desde `METAS.json` (02-01-2027 08:07). No se edita a mano.

## A dónde vamos
- «mi meta final es que el programa me muestre el mueble como quedará, paso a paso, para armar, PASO A PASO NO SUPONIENDO NADA PORQUE NO SÉ NADA, MATERIALES QUE SE NECESITA, DÓNDE VA CADA COSA, CÓMO DEBERÍA QUEDAR» (Ronald, 26-12-2026)
- «debes mejorar ese programa, lo veo horrible y no se entiende» (Ronald, 26-12-2026)
- «la melamina es basura, ya tuve experiencias de mover un poco y romperse, quedar bailando tambaleando»: eligió marco y patas de acero soldado con tapa de melamina (26-12-2026)
- «tengo un monitor central de 27 pulgadas, una torre amplia, otros dos monitores y mi escritorio actual queda corto; tengo micrófono, cables, cargadores, tomacorrientes… quiero usar mi portátil también sobre el escritorio» (Ronald, 26-12-2026)
- «no entiendo, no tengo experiencia, ¿puedes mostrarme realista los pasos?» (Ronald, 26-12-2026, tras abrir la guía): los pasos se muestran en 3D realista, una acción por vez y con la pieza moviéndose a su lugar
- «el de muebles no puede evolucionar a algo mas, algo que nos permita meter dimenciones del cuarto y proponer muebles y todo?» (Ronald, 27-12-2026)
- «solo aquello que me interese planiooficar su fabricacion» (Ronald, 27-12-2026): propuestas primero; planos, compras y pasos solo de lo que marque «Me interesa»

## Avance total: 69 %
Es el promedio de las metas, no el tiempo que falta.

**Ahora (M6):** Que Ronald mire «Mi cuarto» y marque lo que le interesa; después, prueba con retazo y soldador

## M1 · Entiendo la pantalla apenas abro: 75 %
Ronald abre el programa y sabe qué mirar y qué tocar, sin que nadie le explique.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Hay un solo botón principal por pantalla, en las 5 partes: Mi mueble, Qué comprar, Preparar, Armar y Terminado | 75 % | las 5 pantallas tienen un solo botón principal; falta que Ronald las use |
| Ningún código ni aviso encima del mueble | 75 % | ningún código a la vista en las 5 pantallas; lo comprueba test_armado.js en los pasos |
| Nada sale cortado en 1024, 1280, 1366, 1536 ni en celular | 75 % | Comprar, Preparar, Armar y Terminado medidas en 360, 1024, 1280, 1366 y 1536. 02-01-2027: corregidos los botones cortados de «Mi mueble», mirado instalado en 390 y 1366; falta un celular real |

**No entra:** Pedir el mueble por voz o con IA

## M2 · Veo mi mueble como va a quedar: 69 %
Ronald reconoce el mueble que va a tener en su cuarto antes de gastar.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Colores y materiales parecidos a los reales | 75 % | crítico aparte contra 9 fotos reales: nada grave (6,5 de 10); corregidos veta, canto, metal, malla, luz y sombra de las patas; falta que Ronald la vea |
| Medidas en cm sobre el dibujo | 75 % | ancho, fondo, alto y parte corta en cm sobre el dibujo; ninguna etiqueta tapa a otra en 390, 360, 1024 y 1366 |
| Se gira por todos lados y tiene una silla o persona al lado para notar el tamaño | 75 % | gira por todos lados, con silla y sus cosas a tamaño real, probado en esta PC |
| Los cables no se ven y todo se enchufa en un solo lugar | 50 % | «Ver los cables» muestra cada aparato con su nombre y su cable hasta la bandeja; falta que Ronald lo vea |

**No entra:** Poner una foto de su cuarto de fondo

## M3 · Sé qué comprar y qué pedir: 83 %
Ronald va a cada tienda con una hoja y vuelve con lo justo.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Cada material tiene dibujo, para qué sirve, cuántos y dónde se pide | 75 % | un crítico leyó las 4 hojas como quien no sabe nada; corregido lo cierto (pintura, arandela ancha, pernos, los 10 autoperforantes, luz, color de la cinta); falta que Ronald las use. 28-12: la hoja de ferretería del escritorio de metal va en versión 3; falta corregir el diámetro del agujero de las tapas de pata (compras.js) |
| Hay una hoja para imprimir por lugar: maderera, ferretería y soldador | 75 % | 3 hojas en A4 revisadas en PDF; falta imprimirlas de verdad |
| Las cantidades coinciden con el dibujo | 100 % | test_compras.js y test_motor_metal.py: cantidades iguales a las del dibujo |

**No entra:** Clientes, pedidos y ganancias

## M4 · Lo armo paso a paso sin saber nada: 62 %
Ronald termina el mueble sin preguntarle a un carpintero.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Cada paso dice qué agarro, dónde va, cómo se hace, cómo debe quedar y qué hacer si quedó mal | 75 % | 20 pasos con las 5 partes; un crítico nuevo los miró y no halló nada grave; falta que Ronald los use |
| Cada pieza y cada tornillo aparece en algún paso | 100 % | test_armado.js: cada pieza sale en algún paso y cada cantidad comprada se usa entera |
| Un lector que no sabe del tema lo sigue sin trabarse y sin palabras sin explicar | 25 % | Ronald abrió la guía el 26-12 y no entendió los pasos; los lectores de IA sí los habían seguido, así que esa prueba no bastaba |
| Pasó por usuarios simulados y se corrigió lo que encontraron, sin nada cambiado que falte repasar | 50 % | 02-01-2027: los 6 pasos del ropero que faltaban ya se repasaron (3 personas simuladas y agy) y se instalaron 6 arreglos con 13 pruebas bien. Falta que alguien lea los textos nuevos instalados ese día |

**No entra:** Enseñar a soldar: eso lo hace el soldador con su hoja

## M5 · Se ve bien hecho y a Ronald le gusta: 50 %
Que ya no sea «horrible y no se entiende».

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Un crítico independiente la revisó y se corrigió lo grave | 100 % | crítico nuevo: 7 de 10 y nada grave (antes 6 con 2 graves: agujeros que no se veían y números que tapaban el punto) |
| Ronald la vio y dijo que le gusta | 0 % | sin prueba escrita |

**No entra:** Aprobarla solo porque las pruebas pasan

## M6 · Pongo mi cuarto y me propone muebles que entran: 75 %
Ronald pone las medidas de su cuarto, ve 3 propuestas dentro de él y solo planifica fabricar la que le interesa.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Mi cuarto: ancho, largo, alto, puerta, ventana y enchufes se ponen en la pantalla, con un cuarto de ejemplo cargado y su escritorio actual adentro, sin cambios | 75 % | MI_CUARTO.html instalado y usado en 6 tamaños de pantalla. 28-12: repasado por personas simuladas; corregidos los casilleros que perdían lo escrito y el mueble que salía sin pedirlo; 14 de 14 pruebas. Falta que Ronald ponga su cuarto |
| Pido escritorio, ropero o repisas y salen 3 propuestas en 3D; cada una dice en palabras simples si entra, si la puerta y los cajones abren y si queda paso (60 cm o más) | 75 % | 116 comprobaciones de test_cuarto.js y 61 casos aparte (pasillos, puerta, ventana, techo bajo); falta que Ronald lo vea |
| Marco «Me interesa» o «No me interesa» y al volver a abrir sigue marcado; cada propuesta dice «todavía no comprar» | 100 % | marcado en navegador, página recargada y sigue marcado; aviso «Todavía no comprar» en Propuestas |
| Planos, materiales, compras y pasos salen solo de lo marcado «Me interesa», con su verificar-mueble propio; de lo demás, nada | 50 % | «Fabricar» abre planos, compras y pasos del escritorio (5 tamaños), el ropero (6 anchos) y las repisas (3). 28-12: hoja del soldador del ropero en versión 5, repisas en versión 3, dibujos por paso y 14 de 14 pruebas. Baja de 75 a 50 porque quedó a medias: textos nuevos del 02-01 sin leer por nadie, broca del confirmat sin hoja de fabricante, comprobar que el tornillo de cabeza plana no roce en la corredera, tienda, soldador, retazo y medidas del cuarto |

**No entra:** Otros muebles (cama, cocina), foto del cuarto, precios, varios cuartos a la vez

## Lo decide Ronald, cuando toque
- ¿Te gusta cómo quedó la guía? ¿Qué cambiarías?

## Después (no suma)
- Pasar el escritorio común al mismo formato (el ropero entra ahora por M6)
- Mueble bajo de cocina
- Publicar en internet (solo con OK de Ronald)

## Cambios de rumbo
- 26-12-2026: antes el programa solo hacía muebles de melamina; se suma el escritorio con marco de acero, primero de principio a fin
- 26-12-2026: 160 × 70 quedaba corto para sus 3 monitores y su portátil; pasa a 200 × 80. Falta sumar un lugar para cables y tomacorrientes, y ver si conviene en L
- 26-12-2026: Ronald eligió en L («A») y contó que tiene NAS, router y un lío de cables: se suma la parte corta de 120 × 60, la bandeja de cables y la repisa del NAS
- 26-12-2026: el crítico le puso 6 de 10; se corrigieron los cables, la vista en celular, la silla y los textos sin explicar
- 26-12-2026: instaladas Preparar, Armar y Terminado: 20 pasos dibujados, para imprimir y con lo hecho que se recuerda
- 26-12-2026: los avisos de cuidado salen antes de empezar y los dibujos muestran agujeros, paredes y el punto exacto de cada marca
- 26-12-2026: se dibujan la burbuja del nivel, el recorrido de los cables y las plaquitas tapadas; «Terminado» sale con los colores elegidos y el menú entra entero en celular
- 26-12-2026: Ronald eligió la parte corta a la DERECHA («a»), mirando desde la silla; la guía ya está así
- 26-12-2026: Ronald no entendió los pasos con dibujos planos; pasan a 3D realista, empezando por una muestra de 3
- 27-12-2026: se corrigieron 2 tornillos de la tapa que la bandeja tapaba, 2 pestañas de la malla donde no entraba el taladro, los tornillos que chocaban en el elevador y el orden de la repisa y la luz
- 27-12-2026: colores más reales y hojas de compra más claras tras dos críticos; las hojas de los tres lugares llevan fecha y dicen «versión 2»
- 27-12-2026: Ronald pidió que el programa parta del cuarto y proponga muebles, y eligió A (primera versión): se suma M6. El total baja porque la meta nueva empieza en 0; lo hecho no se perdió. Espera de Ronald en M4: recorrer los pasos
- 27-12-2026: instalado MI_CUARTO.html: cuarto, 3 propuestas y «Me interesa»; «Fabricar» sigue apagado
- 27-12-2026: «Fabricar» encendido para el escritorio marcado de 180, 160 y 140 cm (MI_MUEBLE.html, dice «todavía no comprar»)
- 27-12-2026: «Fabricar» también en 120 y 100 cm; en escritorios de menos de 140 cm la bandeja de cables es más corta y sus tornillos salen bien ubicados (desde 140 cm nada cambió)
- 27-12-2026: «Fabricar» encendido también en ropero y repisas (MI_PLANO.html), con aviso «Todavía no comprar» en pantalla y en cada hoja impresa
- 01-01-2027: se pasa aquí lo hecho el 28-12 y se suma la condición de usuarios simulados. El total baja porque se cuenta lo que faltaba repasar; no se perdió trabajo
- 02-01-2027: instalados 6 arreglos del ropero de metal (costados del medio, bisagra y enchufes en el paso 1, placas de fibrofácil, botones en celular, carga máxima y bisagra sin cifras que se contradigan)
