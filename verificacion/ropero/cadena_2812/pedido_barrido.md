# Barrido de dos fallas en los muebles (SOLO LEER, no cambies nada)

Reglas que mandan: `C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/skills/verificar-mueble/SKILL.md` (léela primero, sobre todo las lecciones del 28-12: «SE MIDE DESDE LO QUE HAY EN LA MESA» y «CADA HUECO TIENE DUEÑO Y ESTÁ PEDIDO»). Responde en español simple.

La carpeta es una copia del proyecto de muebles. El ropero (`software/app/ropero_metal.js`) ya se corrigió: úsalo solo como ejemplo. Revisa TODOS los demás: repisas (`repisas_metal.js`), escritorio de metal, escritorio antiguo de melamina (`app_fuente.html` y sus documentos), y cualquier otro que genere piezas, compras o pasos.

Busca:
A. **Medida tomada desde el lugar equivocado.** Un texto, dibujo o paso da una distancia «desde el frente», «desde abajo», «desde el borde», «desde el piso», pero en ese momento la persona tiene en la mano una pieza cuyo borde no coincide con ese punto. Haz la resta con las posiciones del código y muestra los dos números.
B. **Agujero sin dueño.** Todo agujero, hueco o rebaje que haga falta para armar (tornillo, perno, bisagra, taco, pasacables) y que no esté pedido a nadie: ni en la hoja del soldador, ni en la lista de la maderera, ni como paso del armado con su broca.
C. **Brocas.** Cada lugar donde se nombra una broca o un agujero guía: archivo:línea, tornillo, broca, y si dice de dónde sale.

Entrega:
1. Lista de muebles y archivos revisados, uno por uno, también los que estén bien.
2. Tabla A, tabla B y tabla C. Cada fila: mueble, archivo:línea, cita textual corta, cuenta o prueba, qué debería decir, y SEGURO o DUDOSO.
3. Para cada fila SEGURO, cómo se podría comprobar con una prueba automática (qué campo contra qué campo).
4. Lo que no pudiste revisar.

No inventes medidas ni fuentes. Si no hay fallas en un mueble, dilo.
