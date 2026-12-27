"""El escritorio de metal da las MISMAS cifras en Python y en la app (JavaScript).

Uso: cd software && python tests/test_motor_metal.py   (necesita node)
"""

import json
import subprocess
import sys
from pathlib import Path

SOFT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SOFT))
from nucleo.despiece_escritorio_metal import MATERIAL_TUBO, TUBO, despiece_escritorio_metal  # noqa: E402
from nucleo.validador_escritorio_metal import normalizar, validar  # noqa: E402


def se_meten(a, b):
    """Dos cajas (pos, dim) se penetran si se solapan con volumen > 0 (tocarse vale)."""
    (ax, ay, az), (adx, ady, adz) = a.pos, a.dim
    (bx, by, bz), (bdx, bdy, bdz) = b.pos, b.dim
    return (ax < bx + bdx and bx < ax + adx
            and ay < by + bdy and by < ay + ady
            and az < bz + bdz and bz < az + adz)


recetas = []
for ancho in range(900, 2001, 50):
    for fondo in (500, 650, 700, 900):
        for alto in (700, 750, 800):
            for tapa in ("doble_18", "simple_18"):
                for cantidad in (0, 1, 2, 3, 4):
                    r, _ = normalizar({
                        "tipo_mueble": "escritorio_metal",
                        "dimensiones": {"ancho": ancho, "profundidad": fondo, "alto": alto},
                        "tapa": {"tipo": tapa}, "pasacables": {"cantidad": cantidad}})
                    validar(r)
                    recetas.append(r)

n_rectos = len(recetas)
for lado in ("der", "izq"):
    for ancho in (1600, 1750, 1800, 2000):
        for fondo in (650, 800):
            for alto in (700, 750):
                for blargo in (900, 1100, 1200, 1400):
                    for bfondo in (500, 600, 700):
                        for tapa in ("doble_18", "simple_18"):
                            for bandeja in (False, True):
                                r, _ = normalizar({
                                    "tipo_mueble": "escritorio_metal",
                                    "dimensiones": {"ancho": ancho, "profundidad": fondo, "alto": alto},
                                    "tapa": {"tipo": tapa},
                                    "brazo": {"lado": lado, "largo": blargo, "fondo": bfondo},
                                    "bandeja": bandeja})
                                validar(r)
                                recetas.append(r)

guion = ("const M=require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d)"
         ".on('end',()=>console.log(JSON.stringify(JSON.parse(s).map(M.despiece))))")
r = subprocess.run(["node", "-e", guion, str(SOFT / "app" / "motor_metal.js")],
                   input=json.dumps(recetas), capture_output=True, text=True, encoding="utf-8")
if r.returncode:
    sys.exit(r.stderr)

fallos = []
fallos_geom = []
medidas_por_clave = {}
for receta, js in zip(recetas, json.loads(r.stdout)):
    m = despiece_escritorio_metal(receta)
    her = {h.codigo if hasattr(h, "codigo") else list(vars(h).values())[0]:
           h.cantidad if hasattr(h, "cantidad") else list(vars(h).values())[2] for h in m.herrajes}
    py_piezas = [[p.nombre, p.largo, p.ancho, p.espesor, p.material, *vars(p)["posicion"], *vars(p)["dimension"]]
                 if "posicion" in vars(p) else [v for v in list(vars(p).values())[:5]]
                 + [x for v in list(vars(p).values())[5:7] for x in v] for p in m.piezas]
    js_piezas = [[p["nombre"], p["largo"], p["ancho"], p["espesor"], p["material"], *p["pos"], *p["dim"]]
                 for p in js["piezas"]]
    py_perf = [list(vars(p).values()) for p in m.perforaciones]
    py_perf = [(f[0], f[2], f[3], f[4]) for f in py_perf]
    js_perf = [(p["pieza"], p["x"], p["y"], p["diametro"]) for p in js["perforaciones"]]
    con_bandeja = bool(receta.get("bandeja", False))
    con_brazo = receta.get("brazo") is not None
    if con_bandeja:
        peso = (f"({js['kgMarco']} kg el marco, {js['kgTapa']} kg la tapa "
                f"y {js['kgBandeja']} kg la bandeja)")
    else:
        peso = f"({js['kgMarco']} kg el marco y {js['kgTapa']} kg la tapa)"
    py_uniones = [{"x": pf.x, "z": pf.y} for pf in m.perforaciones
                  if pf.pieza == "Brazo: travesaño de unión" and pf.diametro == 13]
    esp_h24 = 6 if con_brazo else 4
    esp_h25 = 8 if con_brazo else 4
    iguales = (py_piezas == js_piezas and py_perf == js_perf and her["H-20"] == js["barras"]
               and her["H-21"] == js["orejas"] and her["H-24"] == esp_h24 and her["H-25"] == esp_h25
               and her == js["compras"] and py_uniones == js["uniones"] and any(peso in a for a in m.avisos))
    if not iguales:
        fallos.append((receta["dimensiones"], receta.get("brazo"), receta.get("bandeja")))

    if con_brazo:
        d = receta["dimensiones"]
        b = receta["brazo"]
        caso = f"{b['lado']} {d['ancho']}x{d['profundidad']}x{d['alto']} B={b['largo']} F={b['fondo']} {receta['tapa']['tipo']} bandeja={con_bandeja}"
        tubos = [p for p in m.piezas if p.material == MATERIAL_TUBO]
        # a) Ningún par de tubos se mete uno dentro del otro
        for i in range(len(tubos)):
            for j in range(i + 1, len(tubos)):
                if se_meten(tubos[i], tubos[j]):
                    fallos_geom.append(f"[a] {caso}: {tubos[i].nombre} choca con {tubos[j].nombre}")
                    break
        # b) El travesaño de unión toca el larguero delantero (y máx = 20)
        trav_union = next(p for p in tubos if p.nombre == "Brazo: travesaño de unión")
        if trav_union.pos[1] + trav_union.dim[1] != 20:
            fallos_geom.append(f"[b] {caso}: travesaño de unión y_max={trav_union.pos[1] + trav_union.dim[1]}")
        # c) Entre travesaños del brazo hay como mucho 600 libres
        trav_b = sorted([p for p in tubos if p.nombre.startswith("Brazo: travesaño")],
                        key=lambda p: p.pos[1])
        for p1, p2 in zip(trav_b, trav_b[1:]):
            luz = p2.pos[1] - (p1.pos[1] + p1.dim[1])
            if luz > 600:
                fallos_geom.append(f"[c] {caso}: luz {luz} > 600 entre {p1.nombre} y {p2.nombre}")
        # d) Ningún pasacables cae sobre un tubo de arriba; bandeja no choca con ningún tubo
        z_sup_tubo = next(p for p in tubos if p.nombre == "Larguero superior delantero").pos[2]
        tubos_sup = [p for p in tubos if p.pos[2] == z_sup_tubo]
        for pf in m.perforaciones:
            if "pasacables" in pf.para_que:
                r_pas = pf.diametro / 2
                if pf.pieza.startswith("Brazo:"):
                    for tb in [p for p in tubos_sup if p.nombre.startswith("Brazo:")]:
                        bx, by, _ = tb.pos
                        bdx, bdy, _ = tb.dim
                        if (pf.x + r_pas > bx and pf.x - r_pas < bx + bdx
                                and pf.y + r_pas > by and pf.y - r_pas < by + bdy):
                            fallos_geom.append(f"[d] {caso}: pasacables brazo sobre {tb.nombre}")
                else:
                    for tb in [p for p in tubos_sup if not p.nombre.startswith("Brazo:")]:
                        bx, by, _ = tb.pos
                        bdx, bdy, _ = tb.dim
                        if (pf.x + r_pas > bx and pf.x - r_pas < bx + bdx
                                and pf.y + r_pas > by and pf.y - r_pas < by + bdy):
                            fallos_geom.append(f"[d] {caso}: pasacables ppal sobre {tb.nombre}")
        if con_bandeja:
            band = next(p for p in m.piezas if p.nombre == "Bandeja de cables")
            for tb in tubos:
                if se_meten(band, tb):
                    fallos_geom.append(f"[d] {caso}: bandeja choca con {tb.nombre}")
        # e) Pernos >= 45 del centro de todo travesaño del marco principal y dentro del travesaño de unión
        trav_ppal = [p for p in tubos if p.nombre.startswith("Travesaño superior")
                     or p.nombre.startswith("Travesaño intermedio")]
        tx0, _, _ = trav_union.pos
        tdx, _, _ = trav_union.dim
        for u in py_uniones:
            if not (tx0 <= u["x"] <= tx0 + tdx):
                fallos_geom.append(f"[e] {caso}: perno x={u['x']} fuera de [{tx0}, {tx0 + tdx}]")
            for tp in trav_ppal:
                centro = tp.pos[0] + TUBO // 2
                if abs(u["x"] - centro) < 45:
                    fallos_geom.append(f"[e] {caso}: perno x={u['x']} a {abs(u['x'] - centro)} de {tp.nombre} (centro {centro})")
        # f) Guardar medidas para comparar izq vs der
        clave = (d["ancho"], d["profundidad"], d["alto"], b["largo"], b["fondo"],
                 receta["tapa"]["tipo"], con_bandeja)
        medidas = [(p.nombre, p.largo, p.ancho, p.espesor, p.dim) for p in m.piezas]
        if clave in medidas_por_clave:
            if medidas_por_clave[clave] != medidas:
                fallos_geom.append(f"[f] {caso}: medidas distintas entre izq y der")
        else:
            medidas_por_clave[clave] = medidas

print(f"{len(recetas) - len(fallos)} de {len(recetas)} muebles con cifras idénticas en Python y JavaScript "
      f"({n_rectos} rectos + {len(recetas) - n_rectos} con brazo)")
if fallos:
    print("Distintos:", fallos[:5])
    sys.exit(1)
if fallos_geom:
    print(f"Fallos geométricos ({len(fallos_geom)}):")
    for fg in fallos_geom[:15]:
        print(" ", fg)
    sys.exit(1)
