"""Construye MI_CUARTO.html incrustando three.js, motores, cuarto.js, la pantalla y la letra Atkinson.

Uso:  python software/app/construir_cuarto.py

Toma software/app/cuarto_fuente.html, reemplaza los marcadores __THREE_JS__,
__MOTOR_METAL__, __ESTILO_X__, __FABRICACION__, __CUARTO_JS__, __CUARTO_PANTALLA_JS__,
__CUARTO_CSS__, __LETRA_400__ y __LETRA_700__ (como data:font/woff2;base64) y
genera MI_CUARTO.html en la carpeta que contiene a software. Si un marcador no
aparece exactamente una vez, termina con error.
"""

import base64
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
APP = RAIZ / "software" / "app"
FUENTE = APP / "cuarto_fuente.html"
THREE = RAIZ / "software" / "salidas" / "recursos" / "three.min.js"
MOTOR = APP / "motor_metal.js"
ESTILO_X = APP / "estilo_x.js"
FABRICACION = APP / "fabricacion.js"
ROPERO = APP / "ropero_metal.js"
REPISAS = APP / "repisas_metal.js"
CUARTO_JS = APP / "cuarto.js"
CUARTO_PANTALLA_JS = APP / "cuarto_pantalla.js"
CUARTO_CSS = APP / "cuarto.css"
LETRA_400 = APP / "letra" / "atkinson-hyperlegible-400-latin.woff2"
LETRA_700 = APP / "letra" / "atkinson-hyperlegible-700-latin.woff2"
SALIDA = RAIZ / "MI_CUARTO.html"


def fuente_a_data_uri(ruta):
    datos = base64.b64encode(ruta.read_bytes()).decode("ascii")
    return f"data:font/woff2;base64,{datos}"


def construir():
    src = FUENTE.read_text(encoding="utf-8")
    reemplazos = {
        "__THREE_JS__": THREE.read_text(encoding="utf-8"),
        "__MOTOR_METAL__": MOTOR.read_text(encoding="utf-8"),
        "__ESTILO_X__": ESTILO_X.read_text(encoding="utf-8"),
        "__FABRICACION__": FABRICACION.read_text(encoding="utf-8"),
        "__ROPERO_METAL__": ROPERO.read_text(encoding="utf-8"),
        "__REPISAS_METAL__": REPISAS.read_text(encoding="utf-8"),
        "__CUARTO_JS__": CUARTO_JS.read_text(encoding="utf-8"),
        "__CUARTO_PANTALLA_JS__": CUARTO_PANTALLA_JS.read_text(encoding="utf-8"),
        "__CUARTO_CSS__": CUARTO_CSS.read_text(encoding="utf-8"),
        "__LETRA_400__": fuente_a_data_uri(LETRA_400),
        "__LETRA_700__": fuente_a_data_uri(LETRA_700),
    }

    for marcador in reemplazos:
        cantidad = src.count(marcador)
        if cantidad != 1:
            raise SystemExit(
                f"Error: {marcador} debe aparecer exactamente 1 vez en "
                f"{FUENTE.name} (aparece {cantidad})."
            )

    salida = src
    for marcador, valor in reemplazos.items():
        salida = salida.replace(marcador, valor, 1)

    SALIDA.write_text(salida, encoding="utf-8")
    print(f"OK {SALIDA.name} generado ({SALIDA.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    construir()
