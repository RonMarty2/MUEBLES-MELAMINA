"""Construye MI_ESCRITORIO.html incrustando three.js, motor_metal.js y la letra Atkinson.

Uso:  python software/app/construir_guia.py

Toma software/app/guia_fuente.html, reemplaza los marcadores __THREE_JS__,
__MOTOR_METAL__, __ESTILO_X__, __FABRICACION__, __COMPRAS_JS__, __COMPRAS_CSS__, __ARMADO_JS__,
__ARMADO_PANTALLA_JS__, __ARMADO_CSS__, __PASOS3D_JS__, __PASOS3D_CSS__,
__LETRA_400__ y __LETRA_700__ (como data:font/woff2;base64) y
genera MI_ESCRITORIO.html en la raíz del repo. Si un marcador no aparece
exactamente una vez, termina con error.
"""

import base64
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
APP = RAIZ / "software" / "app"
FUENTE = APP / "guia_fuente.html"
THREE = RAIZ / "software" / "salidas" / "recursos" / "three.min.js"
MOTOR = APP / "motor_metal.js"
ESTILO_X = APP / "estilo_x.js"
FABRICACION = APP / "fabricacion.js"
COMPRAS_JS = APP / "compras.js"
COMPRAS_CSS = APP / "compras.css"
ARMADO_JS = APP / "armado.js"
ARMADO_PANTALLA_JS = APP / "armado_pantalla.js"
ARMADO_CSS = APP / "armado.css"
PASOS3D_JS = APP / "pasos3d.js"
PASOS3D_CSS = APP / "pasos3d.css"
LETRA_400 = APP / "letra" / "atkinson-hyperlegible-400-latin.woff2"
LETRA_700 = APP / "letra" / "atkinson-hyperlegible-700-latin.woff2"
SALIDA = RAIZ / "MI_ESCRITORIO.html"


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
        "__COMPRAS_JS__": COMPRAS_JS.read_text(encoding="utf-8"),
        "__COMPRAS_CSS__": COMPRAS_CSS.read_text(encoding="utf-8"),
        "__ARMADO_JS__": ARMADO_JS.read_text(encoding="utf-8"),
        "__ARMADO_PANTALLA_JS__": ARMADO_PANTALLA_JS.read_text(encoding="utf-8"),
        "__ARMADO_CSS__": ARMADO_CSS.read_text(encoding="utf-8"),
        "__PASOS3D_JS__": PASOS3D_JS.read_text(encoding="utf-8"),
        "__PASOS3D_CSS__": PASOS3D_CSS.read_text(encoding="utf-8"),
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
