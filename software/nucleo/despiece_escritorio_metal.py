"""Motor de despiece del escritorio_metal (marco de tubo soldado + tapa de melamina).

Matemática pura (02_ARQUITECTURA.md): receta normalizada -> Mueble.
Espejo en JavaScript: software/app/motor_metal.js (lo usa la guía MI_ESCRITORIO.html).
Si cambia una fórmula acá, cambiarla allá en el mismo commit.
Reglas: 13_ESCRITORIO_DE_METAL.md.
"""

import math

from .modelos import Herraje, Mueble, Perforacion, Pieza

TUBO = 40                 # R-32: tubo cuadrado 40×40, pared 2 mm
KG_POR_METRO_TUBO = 2.39  # sección 304 mm² × 7,85 g/cm³
DENSIDAD_TABLERO = 680    # kg/m³, aproximada
VUELO_TAPA = 20           # M-29: la tapa sobresale del marco por los 4 lados
LUZ_MAX_TAPA = 600        # R-33: separación máxima entre apoyos de la tapa
ALTO_NIVELADOR = 15       # M-30
TAPA_PATA = 3             # planchuela con tuerca que cierra la pata
BASE_TUBO = ALTO_NIVELADOR + TAPA_PATA
AGUJERO_GUIA = 3          # guía del tornillo para aglomerado
Z_TRAVESANO_BAJO = 100    # M-31
Z_LARGUERO_BAJO = 250     # M-31
OREJA = 40                # R-34: planchuela 40×40×3 con agujero al centro
OREJA_AL_BORDE = 150      # R-34: del borde de la tapa al centro de la oreja
LIBRE_BANDEJA = 30
LARGO_BARRA = 6000        # H-20
CORTE_SIERRA = 3
MATERIAL_TUBO = "Tubo de acero 40×40×2 mm"
MATERIAL_OREJA = "Planchuela de acero 3 mm"


def espesor_tapa_metal(tipo):
    return {"simple_18": 18, "doble_18": 36}[tipo]


def posiciones_travesanos(ancho):
    """x (esquina izquierda) de TODOS los travesaños superiores, incluidos los dos
    de los extremos, dejando como mucho LUZ_MAX_TAPA libre entre ellos (R-33)."""
    largo = ancho - 2 * VUELO_TAPA
    n = 0
    while (largo - (n + 2) * TUBO) / (n + 1) > LUZ_MAX_TAPA:
        n += 1
    paso = (largo - TUBO) / (n + 1)
    return [VUELO_TAPA + math.floor(paso * i + 0.5) for i in range(n + 2)]


def barras_necesarias(largos):
    """Barras de 6 m, acomodando los cortes de mayor a menor (H-20)."""
    libres = []
    for largo in sorted(largos, reverse=True):
        for i, libre in enumerate(libres):
            if largo <= libre:
                libres[i] = libre - largo - CORTE_SIERRA
                break
        else:
            libres.append(LARGO_BARRA - largo - CORTE_SIERRA)
    return len(libres)


def posiciones_pasacables(ancho, cantidad, diametro, travesanos):
    """x de cada pasacables: repartidos, corridos si caen sobre un tubo (R-36)."""
    paso = ancho // (cantidad + 1)
    margen = TUBO // 2 + diametro // 2 + 15
    salida = []
    for k in range(1, cantidad + 1):
        cx = paso * k
        for x in travesanos:
            centro = x + TUBO // 2
            if abs(cx - centro) < margen:
                cx = centro - margen if cx < centro else centro + margen
                break
        salida.append(cx)
    return salida


def despiece_escritorio_metal(receta):
    d = receta["dimensiones"]
    A, P, H = d["ancho"], d["profundidad"], d["alto"]
    doble = receta["tapa"]["tipo"] == "doble_18"
    t = espesor_tapa_metal(receta["tapa"]["tipo"])
    z_marco = H - t                    # cara de arriba del marco
    v, e = VUELO_TAPA, TUBO
    largo, prof = A - 2 * v, P - 2 * v
    entre = prof - 2 * e               # entre larguero delantero y trasero
    y_tras = P - v - e
    x_der = A - v - e
    z_sup = z_marco - e
    alto_pata = z_sup - BASE_TUBO
    mat = f"Melamina 18mm {receta['material']['color']}"

    piezas, perfs = [], []

    def tubo(nombre, largo_corte, pos, dim, notas=""):
        piezas.append(Pieza(nombre, largo_corte, e, e, MATERIAL_TUBO, pos, dim, notas=notas))

    if doble:
        piezas.append(Pieza("Tapa capa inferior (oculta)", A, P, 18, "Aglomerado crudo 18mm",
                            (0, 0, H - 36), (A, P, 18),
                            notas="Aglomerado crudo: va escondida abajo"))
        piezas.append(Pieza("Tapa capa superior (visible)", A, P, 18, mat,
                            (0, 0, H - 18), (A, P, 18), cantos="4 cantos (banda 2 mm)"))
    else:
        piezas.append(Pieza("Tapa", A, P, 18, mat, (0, 0, H - 18), (A, P, 18),
                            cantos="4 cantos (banda 2 mm)"))

    soldar = "La corta y suelda el soldador"
    tubo("Larguero superior delantero", largo, (v, v, z_sup), (largo, e, e), soldar)
    tubo("Larguero superior trasero", largo, (v, y_tras, z_sup), (largo, e, e), soldar)
    xs = posiciones_travesanos(A)
    for i, x in enumerate(xs):
        nombre = ("Travesaño superior (izq)" if i == 0 else
                  "Travesaño superior (der)" if i == len(xs) - 1 else f"Travesaño intermedio {i}")
        tubo(nombre, entre, (x, v + e, z_sup), (e, entre, e), soldar)
    for lado, x in (("izq", v), ("der", x_der)):
        tubo(f"Pata delantera ({lado})", alto_pata, (x, v, BASE_TUBO), (e, e, alto_pata), soldar)
        tubo(f"Pata trasera ({lado})", alto_pata, (x, y_tras, BASE_TUBO), (e, e, alto_pata), soldar)
        tubo(f"Travesaño inferior ({lado})", entre, (x, v + e, Z_TRAVESANO_BAJO), (e, entre, e), soldar)
    tubo("Larguero inferior trasero", largo - 2 * e, (v + e, y_tras, Z_LARGUERO_BAJO),
         (largo - 2 * e, e, e), soldar)

    con_bandeja = bool(receta.get("bandeja", False))
    lb = 0
    if con_bandeja:
        lb = min(1100, (A - 2 * v - 2 * e) - 180)  # 90 mm por lado: pestañas de la malla y taladro
        xb = math.floor((A - lb) / 2 + 0.5)
        piezas.append(Pieza("Bandeja de cables", lb, 310, 1.5, "Chapa de acero 1,5 mm",
                            (xb, y_tras - 150, z_sup - 80), (lb, 190, 80)))

    # Orejas (R-34): dos por travesaño, a ras de la cara de arriba del marco
    base_tapa = "Tapa capa inferior (oculta)" if doble else "Tapa"
    num = 0
    pas = receta["pasacables"]
    y_pas = P - v - e - 15 - pas["diametro"] // 2                                     # R-36
    x_pas = posiciones_pasacables(A, pas["cantidad"], pas["diametro"], xs)
    for i, x in enumerate(xs):
        x_oreja = x - OREJA if i == len(xs) - 1 else x + e
        for yc in (OREJA_AL_BORDE, P - OREJA_AL_BORDE):
            # Si la plaquita quedaría debajo de un agujero de cables, se corre hacia adelante
            if any(math.hypot(cx - max(x_oreja, min(cx, x_oreja + OREJA)),
                              y_pas - max(yc - OREJA / 2, min(y_pas, yc + OREJA / 2))) < pas["diametro"] / 2
                   for cx in x_pas):
                yc = math.floor(y_pas - pas["diametro"] / 2 - OREJA / 2 - 5)
            # Sobre la bandeja no entra el destornillador: la plaquita se corre hacia adelante
            if con_bandeja and x_oreja + OREJA > xb - LIBRE_BANDEJA and x_oreja < xb + lb + LIBRE_BANDEJA:
                yc = min(yc, y_tras - 150 - LIBRE_BANDEJA - OREJA // 2)
            num += 1
            piezas.append(Pieza(f"Oreja de fijación {num}", OREJA, OREJA, 3, MATERIAL_OREJA,
                                (x_oreja, yc - OREJA // 2, z_marco - 3), (OREJA, OREJA, 3),
                                notas="Agujero Ø7 al centro (R-34); la suelda el soldador"))
            perfs.append(Perforacion(base_tapa, "cara de abajo", x_oreja + OREJA // 2, yc, AGUJERO_GUIA,
                                     "25 mm, NO pasante" if doble else "12 mm, NO pasante",
                                     "guía del tornillo (R-34)"))

    for x in x_pas:
        perfs.append(Perforacion("Tapa", "cara superior", x, y_pas, pas["diametro"],
                                 "pasante", "pasacables (R-36)"))

    brazo = receta.get("brazo")
    con_brazo = brazo is not None
    B = F = 0
    if con_brazo:
        B, F = brazo["largo"], brazo["fondo"]
        es_izq = brazo["lado"] == "izq"
        x1, x2, y_f = A - F + v, A - v - e, -B + v
        entre_b = F - 2 * v - 2 * e
        ini_piezas_b, ini_perfs_b = len(piezas), len(perfs)

        # 1. Tapa del brazo
        if doble:
            piezas.append(Pieza("Brazo: tapa capa inferior (oculta)", B, F, 18,
                                "Aglomerado crudo 18mm", (A - F, -B, H - 36), (F, B, 18),
                                notas="Aglomerado crudo: va escondida abajo"))
            piezas.append(Pieza("Brazo: tapa capa superior (visible)", B, F, 18, mat,
                                (A - F, -B, H - 18), (F, B, 18), cantos="4 cantos (banda 2 mm)"))
        else:
            piezas.append(Pieza("Brazo: tapa", B, F, 18, mat, (A - F, -B, H - 18), (F, B, 18),
                                cantos="4 cantos (banda 2 mm)"))

        # 2. Tubos del brazo (40×40)
        tubo("Brazo: barra larga (lado silla)", B, (x1, y_f, z_sup), (e, B, e), soldar)
        tubo("Brazo: barra larga (lado pared)", B, (x2, y_f, z_sup), (e, B, e), soldar)
        ys = [y - v + y_f for y in posiciones_travesanos(B + 2 * v)]
        ultimo_b = len(ys) - 1
        for i, y in enumerate(ys):
            nombre = ("Brazo: travesaño de la punta" if i == 0 else
                      "Brazo: travesaño de unión" if i == ultimo_b else
                      f"Brazo: travesaño intermedio {i}")
            tubo(nombre, entre_b, (x1 + e, y, z_sup), (entre_b, e, e), soldar)
        tubo("Brazo: pata (lado silla)", alto_pata, (x1, y_f, BASE_TUBO), (e, e, alto_pata), soldar)
        tubo("Brazo: pata (lado pared)", alto_pata, (x2, y_f, BASE_TUBO), (e, e, alto_pata), soldar)
        tubo("Brazo: barra baja de la punta", entre_b, (x1 + e, y_f, 250), (entre_b, e, e), soldar)
        tubo("Brazo: soporte de la repisa (lado silla)", 300, (x1, y_f + e, 250), (e, 300, e), soldar)
        tubo("Brazo: soporte de la repisa (lado pared)", 300, (x2, y_f + e, 250), (e, 300, e), soldar)
        tubo("Brazo: frente de la repisa", entre_b, (x1 + e, y_f + e + 300 - e, 250),
             (entre_b, e, e), soldar)

        # 3. Repisa
        piezas.append(Pieza("Brazo: repisa", F - 2 * v, 300, 18, mat, (x1, y_f + e, 290),
                            (F - 2 * v, 300, 18), cantos="4 cantos (banda 2 mm)"))

        # 4. Orejas del brazo y la repisa
        base_tapa_b = "Brazo: tapa capa inferior (oculta)" if doble else "Brazo: tapa"
        for i, y in enumerate(ys):
            y_oreja = y - OREJA if i == ultimo_b else y + e
            for xc in (A - F + 150, A - 150):
                num += 1
                piezas.append(Pieza(f"Oreja de fijación {num}", OREJA, OREJA, 3, MATERIAL_OREJA,
                                    (xc - OREJA // 2, y_oreja, z_marco - 3), (OREJA, OREJA, 3),
                                    notas="Agujero Ø7 al centro (R-34); la suelda el soldador"))
                perfs.append(Perforacion(base_tapa_b, "cara de abajo", xc, y_oreja + OREJA // 2, AGUJERO_GUIA,
                                         "25 mm, NO pasante" if doble else "12 mm, NO pasante",
                                         "guía del tornillo (R-34)"))
        for ox in (x1 + e, x2 - 40):
            num += 1
            piezas.append(Pieza(f"Oreja de fijación {num}", OREJA, OREJA, 3, MATERIAL_OREJA,
                                (ox, y_f + e + 110, 287), (40, 40, 3),
                                notas="Agujero Ø7 al centro (R-34); la suelda el soldador"))
            perfs.append(Perforacion("Brazo: repisa", "cara de abajo", ox + 20, y_f + e + 110 + 20,
                                     AGUJERO_GUIA, "12 mm, NO pasante", "guía del tornillo (R-34)"))

        # 5. Pasacables del brazo
        if pas["cantidad"] > 0:
            tapa_vis_b = "Brazo: tapa capa superior (visible)" if doble else "Brazo: tapa"
            diam = pas["diametro"]
            xp_b = x2 - 15 - diam // 2
            yp_b = math.floor(-B / 2 + 0.5)
            margen = e // 2 + diam // 2 + 15
            for yb in ys:
                centro = yb + e // 2
                if abs(yp_b - centro) < margen:
                    yp_b = centro + margen if yp_b >= centro else centro - margen
                    break
            perfs.append(Perforacion(tapa_vis_b, "cara superior", xp_b, yp_b, diam,
                                     "pasante", "pasacables (R-36)"))

        # 6. Uniones (pernos M8)
        centros_ppal = [A - (tx + e // 2) if es_izq else tx + e // 2 for tx in xs]
        uz = z_sup + 20
        for ux in (A - F + 100, A - 100):
            for c in centros_ppal:
                if abs(ux - c) < 45:
                    ux = c - 45 if c - 45 >= A - F + 75 else c + 45
                    break
            perfs.append(Perforacion("Larguero superior delantero",
                                     "frente (atraviesa los dos tubos)", ux, uz, 13,
                                     "pasante", "perno de unión M8 del brazo"))
            perfs.append(Perforacion("Brazo: travesaño de unión",
                                     "frente (atraviesa los dos tubos)", ux, uz, 13,
                                     "pasante", "perno de unión M8 del brazo"))

        if es_izq:
            for p in piezas[ini_piezas_b:]:
                px, py, pz = p.pos
                dx, _, _ = p.dim
                p.pos = (A - px - dx, py, pz)
            for pf in perfs[ini_perfs_b:]:
                pf.x = A - pf.x

    largos = [p.largo for p in piezas if p.material == MATERIAL_TUBO]
    metros = round(sum(largos) / 1000, 1)
    barras = barras_necesarias(largos)
    kg_marco = math.floor(sum(largos) / 1000 * KG_POR_METRO_TUBO + 0.5)
    vol_tapa = A * P * t
    if con_brazo:
        vol_tapa += B * F * t + (F - 2 * v) * 300 * 18
    kg_tapa = math.floor(vol_tapa / 1e9 * DENSIDAD_TABLERO + 0.5)
    kg_bandeja = math.floor(lb * 310 * 1.5 / 1e9 * 7850 + 0.5) if con_bandeja else 0

    herrajes = [
        Herraje("H-20", "Barra de tubo de acero 40×40×2 mm (6 m)", barras, "barras",
                f"marco soldado: {metros} m de tubo en cortes (R-32)"),
        Herraje("H-21", "Oreja de planchuela 40×40×3 mm con agujero Ø7", num, "unidades",
                "soldadas al marco, sujetan la tapa desde abajo (R-34)"),
        Herraje("H-22", "Arandela para tornillo de 5 mm", num, "unidades",
                "una por plaquita (R-34)"),
        Herraje("H-24", "Pata regulable M8",
                4 + (2 if con_brazo else 0), "unidades",
                "una por pata: que las cuatro apoyen (R-35)"),
        Herraje("H-25", "Tapón plástico 40×40, pared 2 mm", 4 + (4 if con_brazo else 0), "unidades",
                "puntas abiertas de los largueros de arriba"),
        Herraje("H-26", "Pintura para el marco (anticorrosivo 2-3 manos + esmalte sintético 2 manos)", 1, "juego",
                "que el acero no se oxide"),
        Herraje("H-27", "Mano de obra del soldador", 1, "trabajo",
                "cortar, soldar, esmerilar (pedir precio)"),
        Herraje("H-35", "Tapa de pata: planchuela 3 mm con tuerca M8 soldada por dentro",
                4 + (2 if con_brazo else 0), "unidades", "cierra la pata y recibe la pata regulable"),
    ]
    largos_36 = num - (2 if con_brazo else 0) if doble else 0
    if largos_36:
        herrajes.append(Herraje("H-23", "Tornillo para aglomerado 5×30 mm", largos_36, "unidades",
                                "sujeta la tapa de 36 mm por las plaquitas (R-34)"))
    if num - largos_36:
        herrajes.append(Herraje("H-33", "Tornillo para aglomerado 5×16 mm", num - largos_36, "unidades",
                                "sujeta las tablas de 18 mm por las plaquitas (R-34)"))
    if con_brazo:
        herrajes.append(Herraje("H-34", "Casquillo: tubito de acero 12,7 mm por fuera, pared 1,5 mm, largo 40 mm", 4, "unidades",
                                "soldado dentro de los tubos que atraviesan los pernos"))
    if doble:
        cant_h04 = math.ceil(A / 300) * math.ceil(P / 300)
        if con_brazo:
            cant_h04 += math.ceil(B / 300) * math.ceil(F / 300)
        herrajes.append(Herraje("H-04", "Tornillo aglomerado 4×30", cant_h04, "unidades",
                                "unir las dos capas de la tapa (EST-008)"))
    if pas["cantidad"]:
        herrajes.append(Herraje("H-06", f"Grommet Ø{pas['diametro']}",
                                pas["cantidad"] + (1 if con_brazo else 0),
                                "unidades", "terminación pasacables"))
    perimetro = 2 * (A + P)
    if con_brazo:
        perimetro += 2 * (B + F) + 2 * ((F - 2 * v) + 300)
    herrajes.append(Herraje("H-09", "Tapacanto PVC 2 mm",
                            math.ceil(perimetro * 1.1 / 1000 * 10) / 10, "metros",
                            "cantos de la tapa (R-11, +10%)"))
    if con_brazo:
        herrajes.append(Herraje("H-28", "Perno M8×100 con 2 arandelas anchas y tuerca autofrenante",
                                2, "unidades", "unen el brazo al escritorio; se sacan para mudarlo"))
    if con_bandeja:
        herrajes.extend([
            Herraje("H-29", f"Bandeja de chapa doblada de 1,5 mm ({lb} mm de largo)", 1, "unidad",
                    "cables, cargadores y tomacorrientes, colgada bajo la tapa"),
            Herraje("H-30", "Tornillo autoperforante para metal 4,8×16", 4, "unidades",
                    "cuelgan la bandeja del marco"),
            Herraje("H-31", "Regleta de 8 tomacorrientes con protector y cable de 3 m", 1, "unidad",
                    "todo se enchufa aquí; un solo cable va a la pared"),
            Herraje("H-32", "Base adhesiva con precinto para cable", 10, "unidades",
                    "llevan los cables pegados al marco"),
        ])

    if con_bandeja:
        texto_peso = (f"Peso aproximado: {kg_marco + kg_tapa + kg_bandeja} kg "
                      f"({kg_marco} kg el marco, {kg_tapa} kg la tapa y {kg_bandeja} kg la bandeja). ")
    else:
        texto_peso = (f"Peso aproximado: {kg_marco + kg_tapa} kg "
                      f"({kg_marco} kg el marco y {kg_tapa} kg la tapa). ")
    avisos = [
        texto_peso + "Se mueve levantándolo entre dos; para una mudanza se saca la tapa con sus "
        f"{num} tornillos (R-34).",
        f"Marco con {len(xs)} apoyos debajo de la tapa: entre uno y otro nunca quedan más de "
        f"{LUZ_MAX_TAPA} mm (R-33).",
    ]
    if con_brazo:
        avisos.append(f"El brazo se une con 2 pernos y se desarma para mudarlo. "
                      f"Ocupa {P + B} mm de la segunda pared.")
    return Mueble(receta["nombre"], receta, piezas, herrajes, perfs, avisos)
