from math import pi, ceil, hypot
import json, subprocess
g = 9.81
# horquilla: módulo de 1200 (el peor): 25 kg/m de ropa + 0,92 kg/m del tubo
kg = (25 + .92) * 1.076 / 2
M = kg * g * 10                                  # carga al medio de un asiento de 20 de hondo
print("carga por horquilla kg", round(kg, 1), "| asiento doblado MPa", round(M / (26.5 * 9 / 6), 1), "tope 115")
a = .707 * 3; t = (M / 3) / (26.5 * a); s = kg * g / (2 * 26.5 * a)
print("cordón MPa", round(hypot(t, s), 1), "tope 124")
CORTE, TIRON = 153, 115
n = kg * g
print("tornillos 4x16 de la horquilla, los 2 arriba a 50 del borde de abajo, %:", round(100 * hypot(n / 2 / CORTE, n * 13 / 50 / 2 / TIRON)))
ba = pi / 2 * (3 + .4 * 3)
print("L de 43 + 60 por fuera necesita plano", round(43 + 60 - (12 - ba), 1), "y se corta de 103")
P = 10 * g; m = P * 30
print("ángulo a pared: doblez MPa", round(m / (40 * 9 / 6), 1), "| tirón por tornillo N", round(m / 28 / 2))
for mod in (1200, 900, 800, 750):
    L = mod - 160; k = max(2, ceil((L - 80) / 250) + 1); print(mod, L, k, [round(40 + i * (L - 80) / (k - 1)) for i in range(k)])
js = """const R=require('./diseno/software/app/ropero_metal.js');for(const a of [2400,1800,1500,1200,900,800]){const d=R.despiece({ancho:a,fondo:600,alto:2100});const p=i=>{const q=d.piezas.find(x=>x.id===i);return [q.pos,q.dim]};console.log(a,JSON.stringify({barra:p('barra_1'),horq:p('horquilla_1_1'),asiento:p('horquillaAsiento_1_1'),angRep:p('angRep_1_1_1'),costado:p('costado_1_1'),angPared:p('anguloParedH_1_1'),v:p('anguloParedV_1_1'),riel:p('rielLargo_1_4')}))}"""
print(subprocess.run(["node", "-e", js], capture_output=True, text=True, stdin=subprocess.DEVNULL).stdout)
