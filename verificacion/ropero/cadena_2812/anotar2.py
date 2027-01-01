C = "C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/"
p = C + "relevos/punto_d05769b1.md"
t = open(p, encoding="utf-8").read()
t = t.rstrip() + """

## ESTADO 27-12, tarde (manda sobre lo de arriba)
HECHO e instalado: `MUEBLES-MELAMINA\\MI_CUARTO.html` (cuarto, 3 propuestas, «Me interesa»). Fuentes en software/app: cuarto.js, cuarto_pantalla.js, cuarto.css, cuarto_fuente.html, construir_cuarto.py. 9 pruebas en verde; taller avisado. MI_ESCRITORIO.html no cambió. Respaldo: respaldos_muebles\\2712_antes_cuarto.
YA REVISADO, no repetir: cálculo (116 + 61 casos), pantalla en 6 anchos, entregas 20261227-120758 y 20261227-173734.
LO QUE SIGUE:
1. «Fabricar» del escritorio marcado, con Fabricacion/Compras/Armado que ya existen y su propio verificar-mueble; «todavía no comprar».
2. Ropero y repisas: diseñar y comprobar el marco de acero (experto-fabricacion, verificar-mueble). El despieceRopero viejo es solo melamina. Hasta entonces, Fabricar apagado.
Espera de Ronald (ya pedido): precio del soldador; si van los tres monitores.
"""
open(p, "w", encoding="utf-8").write(t)
with open(C + "copiloto/NOTAS.md", "a", encoding="utf-8") as f:
    f.write("\n- 27-12 tarde · MUEBLES (portátil, d05769b1) · Ronald pidió partir de su cuarto y fabricar solo lo que le interese. Hecho: `MUEBLES-MELAMINA\\MI_CUARTO.html` instalado, 9 pruebas en verde. PENDIENTE: encender «Fabricar» del escritorio marcado; después el marco de acero de ropero y repisas. Relevo: relevos/punto_d05769b1.md\n")
print("ok")
