# Agujeros y piezas chicas del soldador, ropero (28-12-2026)

Resueltos con `experto-fabricacion`. Niveles: **C** fuente abierta y leída · **CÁLC** calculado, no ensayado · **PC** práctica común sin fuente propia abierta.
Nada de esto lo aprobó un soldador real. Cargas del módulo de 120 cm, el peor.

| Pieza | Decisión | Respaldo |
|---|---|---|
| Tapa de poste | Agujero de 9 mm al centro para la rosca M8 | C: «use a 9 mm clearance hole», get-it-made.co.uk/thread/m8-metric-thread (ajuste medio de ISO 273) |
| Ángulos de apoyo | Agujeros de 5 mm para tornillo de 4, al medio del ala (a 10 del borde) | La misma holgura que ya usaban los refuerzos. A 10 del borde es el brazo con que se calculó el tornillo (86 % del tope en 120 cm). Borde mínimo usual 1,2 × agujero = 6 mm (PC: regla de EN 1993-1-8 vista en resultados de búsqueda, página no abierta) |
| Ángulos: a lo largo | 3 al costado (30, medio, 30) y 2 a la tabla (80 de cada punta) | Cantidades del diseño. Quedan 50 mm o más entre un tornillo y otro; simétrico: sirve a los dos lados |
| Horquilla: agujeros | 2 de 5 mm, a 10 del borde de arriba y de los lados | CÁLC: 13,9 kg por horquilla, tornillos al 47 % del tope. Quedan por encima de la U: entra el destornillador |
| Asiento en U | 20,5 a 22 por dentro, 20 de hondo, paredes de 15 | 20,5 y 20: diseño del ropero. Hasta 22 por la pintura (PC). Pared 15: la barra sube 15 para salir y hay 32 libres (CÁLC). Asiento 34 MPa de 115; cordón 8 MPa de 124 (CÁLC) |
| Ángulo a la pared | Ala de abajo: 2 de 5 mm a 15 del borde de adelante; ala de arriba: 1 de 9 a 30 de la punta | CÁLC: tirón de 10 kg, doblez 49 MPa de 115, 53 N por tornillo. A 15 queda más lugar para el taladro |
| Largo de 103 mm | Alcanza | CÁLC: doblado a 43 + 60 por fuera pide unos 98; por eso se corta la punta |

**Queda para el soldador real:** si haría así la U, y si la cabeza del tornillo de 4 que consiga no pasa por el agujero de 5 (no se halló una ficha abierta con el diámetro de la cabeza). Por eso la hoja pide una muestra primero.

## Medidas del armado (28-12)
- Bisagras, ángulos y horquillas se miden desde el **borde de adelante de la tabla**, no desde el frente del ropero: ese borde queda 20 mm más atrás. Las piezas no cambiaron; el texto estaba mal medido.
- **Confirmat 7 × 50:** broca escalonada propia. Una fuente abierta explica los pasos (guía en el canto que recibe, más ancho en la tabla que se atraviesa: furnitureNews, «What are confirmat screws») y otra da 7 mm para tabla de 3/4 de pulgada (ehow). Ninguna da la distancia al borde: **no hallado**, se prueba en un retazo.
- Ojo: `07_HERRAJES_Y_TORNILLERIA.md` (P-01) y el escritorio de melamina antiguo dicen broca de 4,5 y 3 para el confirmat. Eso sirve para el tornillo común 4 × 50, no se halló respaldo para el de 7. No se cambió: falta revisarlo antes de fabricar ese escritorio.
- **Huecos Ø35 de las bisagras en las puertas:** no estaban pedidos a nadie. Ahora van en la lista de la maderera, con su lugar.
- **Percha bajo la repisa:** quedan 52 mm de la barra a la repisa (guías generales piden unas 2 pulgadas, vistas en resultados de búsqueda, páginas no abiertas) y 32 mm al tubo de refuerzo, que va 20 mm más atrás de la barra. **Sin comprobar:** se prueba con una percha antes de soldar. Si no entra, se baja la barra o se corre el tubo, y se recalcula.

## 28-12 tarde: lo que hace quien arma
- **Barra 20 mm más abajo** (centro a alto − 500). Quedan 52 mm hasta el tubo de la repisa y 72 hasta la tabla. Piden 51 mm (2 pulgadas): engineerfix.com/how-much-space-between-closet-rod-and-shelf, livinggeorge.com/closet-rod-height; con 38 «cuesta» (woodweb.com, hilo 815871). No son de un fabricante: prueba con tu percha más grande.
- **Corredera.** Hoja D806 de LHMC (PDF en images.homedepot-static.com): palanca, parte del mueble al ras, 3 tornillos por parte. Hoja CSH 1170 (PDF en images.thdstatic.com): parte del cajón 1,6 a 3,2 mm detrás del frente; bolitas adelante al meter. Manda la hoja de la que se compre. La D806 usa cabeza redonda; aquí va cabeza plana: comprobar que no roce.
- **Brocas.** Tornillo de 4 en melamina: 2,5 mm (csfasteners.com da 2,4 en la cara; lizhan-hardware.net 2,5 a 3). Borde: 10 a 12 mm como mínimo (lizhan), 25 si se puede (ez-level.com). 5 mm deja pasar el 4,8, el 4 y el M4. Confirmat: broca escalonada y 40 mm hasta la punta (ez-level.com).
- **Lugar de los tornillos de cajón y techo:** calculado para que no se choquen por dentro (prueba en test_ropero_dibujos.js). No es de un fabricante.
- **Tirador:** la cabeza del M4 sobresale detrás del frente y no dejaba apoyar la caja. Se le hace lugar con agujeros de 12. Se marca con la pieza en la mano.
- **Ajuste de la bisagra** (un tornillo mueve de lado, el otro acerca o aleja): práctica común, sin fuente abierta. Manda la hoja de la que se compre.
- **Enganche de la bisagra en su base** (de clic o de tornillo): práctica común, sin fuente abierta. Manda la hoja de la que se compre.
- **Agujeros del tirador (01-01-2027):** se miden en el comprado, de centro a centro. En las fichas vistas, los de «160» tienen 160 mm entre agujeros y un largo total de 168 a 210: Hettich Pomezia 168, Aosta 176, Ogulin 184 (shop.hettich.com); Leroy Merlin 18697294, 174; Obramat 25067707, 210. Por eso el largo total no sirve para marcar. El dibujo usa 160 como largo de la pieza: es solo una figura.
