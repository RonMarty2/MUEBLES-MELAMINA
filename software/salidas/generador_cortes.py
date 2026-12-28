"""Genera la lista de cortes en CSV y la lista de perforaciones en Markdown.

Frontera de módulo (02_ARQUITECTURA.md): solo formatea lo que el motor ya
calculó. El CSV sirve para llevar a la tienda que corta placas (D-005); el
diagrama optimizado lo da OpenCutList dentro de SketchUp.
"""

import csv


def _es_pieza_metalica(pieza):
    """Distingue tubos y planchuelas de las piezas cortadas de placa."""
    m = pieza.material.lower()
    return "acero" in m  # el barral del ropero también es un tubo, pero se compra hecho


def _agrupar_piezas(piezas):
    grupos = {}
    for p in piezas:
        clave = (p.largo, p.ancho, p.espesor, p.material, p.nombre.rstrip("0123456789 ()izqder"))
        if clave in grupos:
            grupos[clave]["cantidad"] += 1
            grupos[clave]["nombres"].append(p.nombre)
        else:
            grupos[clave] = {"pieza": p, "cantidad": 1, "nombres": [p.nombre]}
    return grupos


def _escribir_grupos(w, grupos):
    for g in grupos.values():
        p = g["pieza"]
        nombre = g["nombres"][0] if g["cantidad"] == 1 else \
            p.nombre.split(" cajón")[0].split(" (")[0] + f" (×{g['cantidad']})"
        w.writerow([nombre, g["cantidad"], p.largo, p.ancho,
                    p.espesor, p.material, p.cantos, p.notas])


def generar_lista_cortes(mueble, ruta_csv):
    """CSV: una fila por pieza, agrupando piezas idénticas.
    Separa tubos y planchuelas de las placas."""
    piezas_placa = [p for p in mueble.piezas if not _es_pieza_metalica(p)]
    piezas_metal = [p for p in mueble.piezas if _es_pieza_metalica(p)]

    with open(ruta_csv, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["Pieza", "Cantidad", "Largo (mm)", "Ancho (mm)",
                    "Espesor (mm)", "Material", "Tapacanto", "Notas"])
        _escribir_grupos(w, _agrupar_piezas(piezas_placa))
        if piezas_metal:
            w.writerow([])
            w.writerow(["Piezas metálicas (no son placas: llevar al soldador)",
                        "", "", "", "", "", "", ""])
            _escribir_grupos(w, _agrupar_piezas(piezas_metal))
    return ruta_csv


def generar_perforaciones(mueble, ruta_md):
    """Markdown con las perforaciones/marcados para el taller."""
    metal = mueble.receta.get("tipo_mueble") == "escritorio_metal"
    piezas = {p.nombre: p for p in mueble.piezas}

    def en_la_pieza(pf):
        """El motor de metal ubica en el mueble entero; en la mesa se mide desde la pieza."""
        p = (piezas.get(pf.pieza) or next((q for n, q in piezas.items() if n.startswith(pf.pieza + " capa")), None)) if metal else None
        if p is None:
            return pf.x, pf.y
        return pf.x - p.pos[0], pf.y - p.pos[2 if pf.cara.startswith("frente") else 1]

    lineas = [
        f"# Perforaciones y marcado — {mueble.nombre}",
        "",
        f"Mueble de {mueble.dimensiones_texto()}.",
        "",
        *([] if metal else ["> **NO PERFORAR TODAVÍA.** No compres, no cortes y no perfores todavía. Es un diseño antiguo: falta confirmar la broca del tornillo confirmat y nadie tiene encargados algunos agujeros (tiradores, corte uñero, barral, rinconeras y rieles de puertas corredizas).", ""]),
        *(["X desde la punta izquierda de la pieza; Y desde su borde de adelante o,",
           "en los tubos vistos de frente, desde su cara de abajo. Siempre vista desde arriba. Convenciones P-xx en"] if metal else
          ["Coordenadas medidas desde la esquina inferior-izquierda de la cara",
           "indicada de cada pieza. Convenciones P-xx en"]),
        "`AI_OPERATING_SYSTEM/07_HERRAJES_Y_TORNILLERIA.md`.",
        "",
        "| Pieza | Cara | X (mm) | Y (mm) | Broca Ø | Profundidad | Para qué |",
        "|---|---|---|---|---|---|---|",
    ]
    for pf in mueble.perforaciones:
        x, y = en_la_pieza(pf)
        lineas.append(
            f"| {pf.pieza} | {pf.cara} | {x} | {y} | {pf.diametro} mm "
            f"| {pf.profundidad} | {pf.para_que} |"
        )
    lineas += [
        "",
        "> Regla de oro: **pre-perforar SIEMPRE** antes de atornillar melamina",
        "> (R-09). Confirmat: broca escalonada del mismo tornillo; medida sin confirmar.",
        "",
    ]
    with open(ruta_md, "w", encoding="utf-8") as f:
        f.write("\n".join(lineas))
    return ruta_md
