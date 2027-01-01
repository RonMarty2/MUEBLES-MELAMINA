p = "C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/relevos/punto_d05769b1.md"
t = open(p, encoding="utf-8").read()
a = t.index("1. agy (cuenta A)"); b = t.index("3. Pantalla:")
t = t[:a] + ("1-2. HECHO: cálculo cuarto.js revisado con 61 casos propios y 116 de prueba (20261227-120758 CORREGIDO). Está en Temp\\muebles_cuarto\\v1, casos en mis_casos.js; sin instalar.\n"
    "EN CURSO 17:45: agy arma la pantalla (última carpeta *_codigo; pedido PEDIDO_PANTALLA.md; origen Temp\\muebles_cuarto\\p2). Si no hay cuota: subagente sonnet.\n") + t[b:]
v = "Pesado: no lanzar navegadores ni tandas largas hasta que avise ron-glittery-gray. Avisar"
assert v in t
t = t.replace(v, "Navegador: vía libre (con el regulador, nunca 4 a la vez). «Fabricar» de ropero y repisas APAGADO con una frase simple hasta tener su marco comprobado; 75 cm es «paso cómodo», no norma. La portátil se duerme con batería y corta a agy. Avisar")
open(p, "w", encoding="utf-8").write(t)
