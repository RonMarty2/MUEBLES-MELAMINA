"""Motor de despiece del escritorio_metal (marco de tubo soldado + tapa de melamina).

Matemática pura (02_ARQUITECTURA.md): receta normalizada -> Mueble.
Espejo en JavaScript: despieceEscritorioMetal() de software/app/app_fuente.html.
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
Z_TRAVESANO_BAJO = 100    # M-31
Z_LARGUERO_BAJO = 250     # M-31
OREJA = 40                # R-34: planchuela 40×40×3 con agujero al centro
OREJA_AL_BORDE = 150      # R-34: del borde de la tapa al centro de la oreja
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
    alto_pata = z_sup - ALTO_NIVELADOR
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
        tubo(f"Pata delantera ({lado})", alto_pata, (x, v, ALTO_NIVELADOR), (e, e, alto_pata), soldar)
        tubo(f"Pata trasera ({lado})", alto_pata, (x, y_tras, ALTO_NIVELADOR), (e, e, alto_pata), soldar)
        tubo(f"Travesaño inferior ({lado})", entre, (x, v + e, Z_TRAVESANO_BAJO), (e, entre, e), soldar)
    tubo("Larguero inferior trasero", largo - 2 * e, (v + e, y_tras, Z_LARGUERO_BAJO),
         (largo - 2 * e, e, e), soldar)

    # Orejas (R-34): dos por travesaño, a ras de la cara de arriba del marco
    base_tapa = "Tapa capa inferior (oculta)" if doble else "Tapa"
    num = 0
    for i, x in enumerate(xs):
        x_oreja = x - OREJA if i == len(xs) - 1 else x + e
        for yc in (OREJA_AL_BORDE, P - OREJA_AL_BORDE):
            num += 1
            piezas.append(Pieza(f"Oreja de fijación {num}", OREJA, OREJA, 3, MATERIAL_OREJA,
                                (x_oreja, yc - OREJA // 2, z_marco - 3), (OREJA, OREJA, 3),
                                notas="Agujero Ø7 al centro (R-34); la suelda el soldador"))
            perfs.append(Perforacion(base_tapa, "cara de abajo", x_oreja + OREJA // 2, yc, 8,
                                     "14 mm, NO pasante", "tuerca inserto M6 (R-34)"))

    pas = receta["pasacables"]
    y_pas = P - v - e - 15 - pas["diametro"] // 2                                     # R-36
    for x in posiciones_pasacables(A, pas["cantidad"], pas["diametro"], xs):
        perfs.append(Perforacion("Tapa", "cara superior", x, y_pas, pas["diametro"],
                                 "pasante", "pasacables (R-36)"))

    largos = [p.largo for p in piezas if p.material == MATERIAL_TUBO]
    metros = round(sum(largos) / 1000, 1)
    barras = barras_necesarias(largos)
    kg_marco = math.floor(sum(largos) / 1000 * KG_POR_METRO_TUBO + 0.5)
    kg_tapa = math.floor(A * P * t / 1e9 * DENSIDAD_TABLERO + 0.5)

    herrajes = [
        Herraje("H-20", "Barra de tubo de acero 40×40×2 mm (6 m)", barras, "barras",
                f"marco soldado: {metros} m de tubo en cortes (R-32)"),
        Herraje("H-21", "Oreja de planchuela 40×40×3 mm con agujero Ø7", num, "unidades",
                "soldadas al marco, sujetan la tapa desde abajo (R-34)"),
        Herraje("H-22", "Tuerca inserto M6×13 para madera", num, "unidades",
                "rosca de metal dentro de la tapa: se saca y se pone sin gastarse (R-34)"),
        Herraje("H-23", "Tornillo M6×16 con arandela", num, "unidades",
                "aprieta la tapa contra las orejas (R-34)"),
        Herraje("H-24", "Pata regulable M8 + base con tuerca para soldar", 4, "unidades",
                "una por pata: que las cuatro apoyen (R-35)"),
        Herraje("H-25", "Tapón plástico 40×40", 4, "unidades",
                "puntas abiertas de los largueros de arriba"),
        Herraje("H-26", "Pintura para el marco (anticorrosivo + esmalte)", 1, "juego",
                "que el acero no se oxide"),
        Herraje("H-27", "Mano de obra del soldador", 1, "trabajo",
                "cortar, soldar, esmerilar (pedir precio)"),
    ]
    if doble:
        herrajes.append(Herraje("H-04", "Tornillo aglomerado 4×30",
                                math.ceil(A / 300) * math.ceil(P / 300), "unidades",
                                "unir las dos capas de la tapa (EST-008)"))
    if pas["cantidad"]:
        herrajes.append(Herraje("H-06", f"Grommet Ø{pas['diametro']}", pas["cantidad"],
                                "unidades", "terminación pasacables"))
    herrajes.append(Herraje("H-09", "Tapacanto PVC 2 mm",
                            math.ceil(2 * (A + P) * 1.1 / 1000 * 10) / 10, "metros",
                            "cantos de la tapa (R-11, +10%)"))

    avisos = [
        f"Peso aproximado: {kg_marco + kg_tapa} kg ({kg_marco} kg el marco y {kg_tapa} kg la tapa). "
        "Se mueve levantándolo entre dos; para una mudanza se saca la tapa con sus "
        f"{num} tornillos (R-34).",
        f"Marco con {len(xs)} apoyos debajo de la tapa: entre uno y otro nunca quedan más de "
        f"{LUZ_MAX_TAPA} mm (R-33).",
    ]
    return Mueble(receta["nombre"], receta, piezas, herrajes, perfs, avisos)
