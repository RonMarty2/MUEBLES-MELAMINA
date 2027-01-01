# Diseño del ropero de acero y melamina (solo diseño, sin código)

Ronald quiere fabricar un ropero para su cuarto: marco de tubo de acero soldado (la resistencia la da el acero) y costados, puertas, cajones y repisas de melamina de 18 mm. Se propone en 6 anchos: 2400, 1800, 1500, 1200, 900 y 800 mm; fondo 600; alto hasta 2100 (menos si el techo es bajo). Abajo 2 cajones, arriba puertas que abren hacia afuera, adentro barra para colgar y repisas. No sabe de carpintería ni de soldadura; un soldador le hace el marco y una maderera le corta la melamina.

Lee primero, en la carpeta que se te da: `software/app/motor_metal.js`, `software/app/fabricacion.js` (tubos y espesores que YA se compran y cómo se nombra cada pieza), `software/app/cuarto_pantalla.js` (función `piezasRopero`: es solo un dibujo, no está comprobado) y `AI_OPERATING_SYSTEM/14_RESPUESTAS_DEL_EXPERTO.md` (lo ya resuelto; no lo repitas).

Entrega UNA hoja con estas secciones, en este orden:

1. **Marco.** Tabla: pieza | tubo (medida y espesor) | cantidad | cómo se calcula su largo según ancho, fondo y alto. Usa los tubos que el proyecto ya compra; si propones otro, di por qué. Di desde qué ancho hacen falta patas o travesaños intermedios, con la cuenta.
2. **Melamina.** Tabla: pieza | cantidad | fórmula de largo y ancho | cómo se sujeta al acero. Incluye cajones completos (frente, costados, fondo) y repisas.
3. **Puertas.** Qué bisagra sirve para colgar una puerta de melamina de un tubo de acero, o si hace falta una tabla de melamina intermedia. Holguras en mm, ancho máximo por puerta, cantidad de bisagras según alto y peso (haz la cuenta del peso: melamina de 18 mm, unos 12 a 13 kg por m²; di tu valor).
4. **Cajones.** Tipo de corredera, holgura por lado, dónde se atornilla.
5. **Cuentas.** Flecha de la repisa y de la barra de colgar por ancho con carga de ropa (di la carga), y peso total por ancho. Muestra fórmula y números.
6. **Que no se caiga.** Cómo se ancla a la pared y por qué. Es un mueble alto: el anclaje es obligatorio.
7. **Se arma y entra.** ¿Pasa el marco por una puerta de 80 × 205 cm y se puede parar en un cuarto de 240 de alto? El marco parado mide 2100 × 600: calcula la diagonal. Si no pasa entero, di cómo se parte en módulos atornillados y desde qué ancho.
8. **Lo que choca.** Recorre: pestañas o plaquitas contra cajones, bisagras contra patas, correderas contra tubos, tornillos que atraviesan los 18 mm.
9. **Dudas.** Solo las que no pudiste resolver con cuentas.

Reglas: cada dato técnico lleva entre paréntesis (cuenta), (archivo del proyecto y línea) o (criterio general, SIN COMPROBAR). No inventes enlaces, normas, marcas ni precios. Medidas en mm. Español simple, tratando de «tú». Máximo 220 líneas. Lo que no hayas verificado, dilo.
