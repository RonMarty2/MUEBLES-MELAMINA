import os
from pathlib import Path
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
def suma(p, t):
    p = C / p; s = p.read_text(encoding="utf-8").rstrip() + "\n" + t + "\n"
    q = Path(str(p) + ".tmp"); q.write_text(s, encoding="utf-8"); os.replace(q, p)
suma("relevos/punto_d05769b1.md", '''
## 28-12 · CORTE POR CUOTA (se repone 12:40) · segundo encargo de PADRE, 5 puntos: SOLO fuentes buscadas, nada cambiado ni instalado
Respaldo de lo instalado: C:/Users/lmigu/respaldos_muebles/2812_antes_tornillos. Cambios nuevos: script propio llamado al final de Temp/muebles_cuarto/p2c.py, luego construir_plano.py, pruebas e instala2.py.
- 1 CORREDERA (hojas leídas; mandará la de la que se compre). D806 (images.homedepot-static.com a86fda49...pdf): se aprieta la palanca y se separan las dos partes; la parte del mueble al ras del borde, 3 tornillos de cabeza redonda #6 x 7/16; la del cajón al ras del frente, 3 tornillos; se mete el cajón y al cerrar traba. CSH 1170 (images.thdstatic.com e672c150...pdf): en el cajón, primero 2 tornillos en las ranuras verticales; canastilla de bolas adelante antes de meter; se prueba y al final los demás tornillos; 1/2 pulgada por lado. OJO: D806 pide cabeza redonda y el diseño usa 4x16 avellanado: revisar si la cabeza estorba.
- 1 BROCAS. Tornillo de 4 en aglomerado: 2,4 en la cara y 2,8 cerca del borde (csfasteners.com/pilot-hole-size-chart); otra dice 3. Borde: mínimo 10 a 12 mm (lizhan-hardware), 25 donde se pueda (ez-level). Acero: ST4.2 en 1,5 mm = 3,2; ST4.8 en 2 mm = 3,6 a 4,0, en 1,5 sin dato (trfastenings, columnas sin confirmar). Tirador: se marca con la pieza en la mano.
- 2 PERCHA: guías abiertas piden 51 mm sobre la barra (engineerfix, livinggeorge 51 a 76, diyproject.ai); con 38 cuesta poner la percha (woodweb). Hay 32 al tubo. PROPUESTA sin hacer: bajar barra y horquillas unos 20 mm o más. Revisar: ropero_metal.js 229-241, 494, 581, 664, 752 (H-480, H-500, H-440), dibujos, hoja del soldador, altura libre de la ropa y pruebas.
- 3 CONFIRMAT 7x50: Häfele 264.42.190 «for 5 mm drill hole» y rosca 7 (solo en resultados de búsqueda; la página no abrió con texto); ez-level (abierta): broca escalonada de 5 y 40 mm desde el extremo. La de 4,5 sigue sin respaldo. FALTA el aviso «no perforar todavía»: app_fuente.html 590, 606, 3261 y software/nucleo/despiece_escritorio.py 161-208.
- 4 BARRIDO: agy lanzado (Temp/muebles_cuarto/pedido_barrido.md); leer su RESPUESTA en _TRABAJO_AGY y revisarla antes de usarla.
- 5 PERSONA NUEVA: sin empezar.''')
suma("copiloto/NOTAS.md", "\n- 28-12 · MUEBLES (portátil, 27062971) · Corte por cuota hasta 12:40. Segundo encargo de PADRE: fuentes listas, nada instalado. PENDIENTE: bajar la barra, aviso del escritorio antiguo, tornillos y brocas, revisar barrido de agy, persona nueva. Relevo: relevos/punto_d05769b1.md")
print("guardado")
