# MUEBLES: cómo quiere Ronald cada mueble (se carga solo al abrir esta carpeta)

> 01-01-2027, Ronald: «¿no tenemos un agente de muebles para estas cosas? Ya se debería saber cómo quiero el sistema muebles y los muebles que estén ahí para construir».
> El modelo es el ESCRITORIO (`MI_ESCRITORIO.html`). Todo mueble nuevo sale igual, completo, desde la primera entrega.

## Todo mueble trae, en una sola pantalla
1. **Mi mueble:** 3D que se gira, con medidas, color y contenido que él cambia; todo lo demás se rehace solo.
2. **Qué comprar:** placas enteras, cortes, cantos, tornillos y herrajes contados; una hoja para cada lugar donde se pide.
3. **Preparar:** herramientas, medir el cuarto y lo que va antes de armar.
4. **Armar:** TODOS los pasos en 3D de cerca y con movimiento: qué agarro, dónde va, cómo se hace, cómo debe quedar y qué hago si quedó mal. Cada herraje tiene su paso (rieles, carros, correderas, bisagras, brazos, tapones, anclaje a la pared).
5. **Terminado:** cómo debe quedar y la prueba final. Más «Extras» y botones para imprimir.
No sabe de muebles: nada se supone, y cada palabra rara se explica con dibujo.

## Si falta un dato (su medida, la ficha del herraje)
Se entrega completo igual, con un ejemplo real nombrado, y cada hoja, también la impresa, dice «EJEMPLO: no cortes todavía». No se entrega por pedazos ni se espera su sí para hacer el resto.

## Antes de mostrárselo
- `python C:\Users\lmigu\SynologyDrive\12.NUBES\_AGENTES_CENTRAL\skills\foto-a-planos\mueble_completo.py <pantalla.html>`: si dice INCOMPLETO, no se le presenta como entrega.
- Pruebas del mueble: cada pieza y cada tornillo aparece en algún paso y las cantidades coinciden con el dibujo.
- Mirarlo a 390 y 1366 px.

## Quién hace qué
`foto-a-planos` (de una foto o video al mueble completo) → `experto-fabricacion` (dudas técnicas con cuentas y fuentes) → `verificar-mueble` (frena antes de gastar) → `probar-como-usuario`.
Metas y avance: `METAS.md`. Nunca inventar precios ni medidas de un herraje.

frase_control: «TODO MUEBLE SALE COMO EL ESCRITORIO: COMPLETO Y CON SU ARMADO».
