# METAS · MUEBLES

> Lo escribe `metas.py` desde `METAS.json` (26-12-2026 11:46). No se edita a mano.

## A dónde vamos
- «mi meta final es que el programa me muestre el mueble como quedará, paso a paso, para armar, PASO A PASO NO SUPONIENDO NADA PORQUE NO SÉ NADA, MATERIALES QUE SE NECESITA, DÓNDE VA CADA COSA, CÓMO DEBERÍA QUEDAR» (Ronald, 26-12-2026)
- «debes mejorar ese programa, lo veo horrible y no se entiende» (Ronald, 26-12-2026)
- «la melamina es basura, ya tuve experiencias de mover un poco y romperse, quedar bailando tambaleando»: eligió marco y patas de acero soldado con tapa de melamina (26-12-2026)
- «tengo un monitor central de 27 pulgadas, una torre amplia, otros dos monitores y mi escritorio actual queda corto; tengo micrófono, cables, cargadores, tomacorrientes… quiero usar mi portátil también sobre el escritorio» (Ronald, 26-12-2026)

## Avance total: 60 %
Es el promedio de las metas, no el tiempo que falta.

**Ahora (M4):** Que un lector que no sabe del tema siga las 5 pantallas y diga dónde se traba

## M1 · Entiendo la pantalla apenas abro: 67 %
Ronald abre el programa y sabe qué mirar y qué tocar, sin que nadie le explique.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Hay un solo botón principal por pantalla, en las 5 partes: Mi mueble, Qué comprar, Preparar, Armar y Terminado | 75 % | las 5 pantallas tienen un solo botón principal; falta que Ronald las use |
| Ningún código ni aviso encima del mueble | 75 % | ningún código a la vista en las 5 pantallas; lo comprueba test_armado.js en los pasos |
| Nada sale cortado en 1024, 1280, 1366, 1536 ni en celular | 50 % | las 3 pantallas nuevas medidas en 1366, 1024 y 360: nada cortado; faltan 1280 y 1536 en ellas |

**No entra:** Pedir el mueble por voz o con IA

## M2 · Veo mi mueble como va a quedar: 56 %
Ronald reconoce el mueble que va a tener en su cuarto antes de gastar.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Colores y materiales parecidos a los reales | 25 % | página fotografiada y corregida; falta un crítico y que Ronald la vea |
| Medidas en cm sobre el dibujo | 75 % | ancho, fondo, alto y parte corta en cm sobre el dibujo; ninguna etiqueta tapa a otra en 390, 360, 1024 y 1366 |
| Se gira por todos lados y tiene una silla o persona al lado para notar el tamaño | 75 % | gira por todos lados, con silla y sus cosas a tamaño real, probado en esta PC |
| Los cables no se ven y todo se enchufa en un solo lugar | 50 % | «Ver los cables» muestra cada aparato con su nombre y su cable hasta la bandeja; falta que Ronald lo vea |

**No entra:** Poner una foto de su cuarto de fondo

## M3 · Sé qué comprar y qué pedir: 83 %
Ronald va a cada tienda con una hoja y vuelve con lo justo.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Cada material tiene dibujo, para qué sirve, cuántos y dónde se pide | 75 % | cada renglón de las 3 hojas tiene dibujo, para qué sirve, cantidad y cómo pedirlo; falta que un crítico y Ronald las vean |
| Hay una hoja para imprimir por lugar: maderera, ferretería y soldador | 75 % | 3 hojas en A4 revisadas en PDF; falta imprimirlas de verdad |
| Las cantidades coinciden con el dibujo | 100 % | test_compras.js y test_motor_metal.py: cantidades iguales a las del dibujo |

**No entra:** Clientes, pedidos y ganancias

## M4 · Lo armo paso a paso sin saber nada: 58 %
Ronald termina el mueble sin preguntarle a un carpintero.

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Cada paso dice qué agarro, dónde va, cómo se hace, cómo debe quedar y qué hacer si quedó mal | 75 % | 20 pasos con las 5 partes (9 de preparar y 11 de armar), con dibujo; test_armado.js con 6 muebles; falta que un crítico los siga |
| Cada pieza y cada tornillo aparece en algún paso | 100 % | test_armado.js: cada pieza sale en algún paso y cada cantidad comprada se usa entera |
| Un lector que no sabe del tema lo sigue sin trabarse y sin palabras sin explicar | 0 % | sin prueba escrita |

**No entra:** Enseñar a soldar: eso lo hace el soldador con su hoja

## M5 · Se ve bien hecho y a Ronald le gusta: 38 %
Que ya no sea «horrible y no se entiende».

| Listo cuando… | Avance | Prueba |
|---|---|---|
| Un crítico independiente la revisó y se corrigió lo grave | 75 % | crítico independiente (6 de 10): corregidos sus 3 graves (cables, cables sueltos, celular) y la silla; falta que un crítico nuevo mire la versión corregida |
| Ronald la vio y dijo que le gusta | 0 % | sin prueba escrita |

**No entra:** Aprobarla solo porque las pruebas pasan

## Lo decide Ronald, cuando toque
- ¿Te gusta cómo quedó el escritorio en L? ¿La parte corta va a la derecha o a la izquierda?

## Después (no suma)
- Pasar el escritorio común y el ropero al mismo formato
- Mueble bajo de cocina
- Publicar en internet (solo con OK de Ronald)

## Cambios de rumbo
- 26-12-2026: antes el programa solo hacía muebles de melamina; se suma el escritorio con marco de acero, primero de principio a fin
- 26-12-2026: 160 × 70 quedaba corto para sus 3 monitores y su portátil; pasa a 200 × 80. Falta sumar un lugar para cables y tomacorrientes, y ver si conviene en L
- 26-12-2026: Ronald eligió en L («A») y contó que tiene NAS, router y un lío de cables: se suma la parte corta de 120 × 60, la bandeja de cables y la repisa del NAS
- 26-12-2026: el crítico le puso 6 de 10; se corrigieron los cables, la vista en celular, la silla y los textos sin explicar
- 26-12-2026: instaladas Preparar, Armar y Terminado: 20 pasos dibujados, para imprimir y con lo hecho que se recuerda
