"""Validación del escritorio_metal: marco de tubo de acero soldado + tapa de melamina.

Reglas fuente: 13_ESCRITORIO_DE_METAL.md (R-32 a R-36, M-28 a M-31, D-046).
"""

import copy

DEFECTOS = {
    "nombre": "Escritorio de metal",
    "dimensiones": {"ancho": 1600, "profundidad": 700, "alto": 750},
    "tapa": {"tipo": "doble_18"},
    "material": {"color": "Blanco", "espesor": 18, "espesor_fondo": 3},
    "pasacables": {"cantidad": 2, "diametro": 60},
}

LIMITES = {
    ("dimensiones", "ancho"): (900, 2000, "M-28", "más ancho, el tubo de 40×40 cede en el medio"),
    ("dimensiones", "profundidad"): (500, 900, "M-02", "profundidad utilizable de escritorio"),
    ("dimensiones", "alto"): (700, 800, "M-01", "rango ergonómico de escritura"),
    ("pasacables", "cantidad"): (0, 4, "M-14", "cantidad razonable de grommets"),
}

OPCIONES = {
    ("tapa", "tipo"): (["doble_18", "simple_18"], "R-33"),
    ("material", "espesor"): ([18], "R-01"),
    ("material", "espesor_fondo"): ([3], "R-01"),
    ("pasacables", "diametro"): ([60, 80], "H-06"),
}

CAMPOS_CONOCIDOS = {
    "": ["version", "tipo_mueble", "nombre", "dimensiones", "tapa", "material", "pasacables"],
    "dimensiones": ["ancho", "profundidad", "alto"],
    "tapa": ["tipo"],
    "material": ["color", "espesor", "espesor_fondo"],
    "pasacables": ["cantidad", "diametro"],
}


def normalizar(receta_cruda):
    """Completa la receta con los valores por defecto. Devuelve (receta, avisos)."""
    receta = copy.deepcopy(receta_cruda)
    for clave, defecto in DEFECTOS.items():
        if isinstance(defecto, dict):
            seccion = receta.setdefault(clave, {})
            if isinstance(seccion, dict):
                for sub, valor in defecto.items():
                    seccion.setdefault(sub, valor)
        else:
            receta.setdefault(clave, defecto)
    return receta, []


def validar(receta):
    """Valida una receta YA normalizada. Devuelve avisos o lanza RecetaInvalida."""
    from .validador import RecetaInvalida

    errores = []
    for seccion, permitidos in CAMPOS_CONOCIDOS.items():
        objeto = receta if seccion == "" else receta.get(seccion, {})
        if not isinstance(objeto, dict):
            errores.append(f'"{seccion}" debe ser un objeto.')
            continue
        for campo in objeto:
            if campo not in permitidos:
                donde = f"{seccion}.{campo}" if seccion else campo
                errores.append(
                    f'Campo desconocido "{donde}": no existe en el esquema de '
                    "escritorio_metal (ver 13_ESCRITORIO_DE_METAL.md). No inventar campos.")
    if errores:
        raise RecetaInvalida(errores)

    for (seccion, campo), (minimo, maximo, regla, motivo) in LIMITES.items():
        valor = receta[seccion][campo]
        if not isinstance(valor, int) or isinstance(valor, bool):
            errores.append(f"{seccion}.{campo} = {valor!r}: debe ser un número entero.")
        elif not (minimo <= valor <= maximo):
            errores.append(f"{seccion}.{campo} = {valor} está fuera del rango "
                           f"{minimo}–{maximo} ({regla}: {motivo}).")
    for (seccion, campo), (opciones, regla) in OPCIONES.items():
        valor = receta[seccion][campo]
        if valor not in opciones:
            errores.append(f"{seccion}.{campo} = {valor!r} no es válido ({regla}). "
                           f"Opciones: {', '.join(map(str, opciones))}.")
    if errores:
        raise RecetaInvalida(errores)
    return []
