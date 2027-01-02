"""Construye MI_PLANO.html incrustando three.js, ropero_metal, repisas_metal, la pantalla y la letra Atkinson.

Uso:  python software/app/construir_plano.py

Toma software/app/plano_fuente.html, reemplaza los marcadores __THREE_JS__,
__ROPERO_METAL__, __REPISAS_METAL__, __PLANO_PASOS__, __PLANO_PANTALLA_JS__,
__PLANO_CSS__, __LETRA_400__ y __LETRA_700__ (como data:font/woff2;base64) y genera
MI_PLANO.html en la carpeta que contiene a software. Si un marcador no aparece
exactamente una vez, termina con error.
"""

import base64
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
APP = RAIZ / "software" / "app"
FUENTE = APP / "plano_fuente.html"
THREE = RAIZ / "software" / "salidas" / "recursos" / "three.min.js"
ROPERO_METAL = APP / "ropero_metal.js"
REPISAS_METAL = APP / "repisas_metal.js"
ARMADO = APP / "armado.js"
ROPERO_DIBUJOS = APP / "ropero_dibujos.js"
PLANO_PASOS = APP / "plano_pasos.js"
PLANO_PANTALLA_JS = APP / "plano_pantalla.js"
PLANO_CSS = APP / "plano.css"
LETRA_400 = APP / "letra" / "atkinson-hyperlegible-400-latin.woff2"
LETRA_700 = APP / "letra" / "atkinson-hyperlegible-700-latin.woff2"
SALIDA = RAIZ / "MI_PLANO.html"


def fuente_a_data_uri(ruta):
    datos = base64.b64encode(ruta.read_bytes()).decode("ascii")
    return f"data:font/woff2;base64,{datos}"


def construir():
    src = FUENTE.read_text(encoding="utf-8")
    reemplazos = {
        "__THREE_JS__": THREE.read_text(encoding="utf-8"),
        "__ROPERO_METAL__": ROPERO_METAL.read_text(encoding="utf-8"),
        "__REPISAS_METAL__": REPISAS_METAL.read_text(encoding="utf-8"),
        "__ARMADO__": ARMADO.read_text(encoding="utf-8"),
        "__ROPERO_DIBUJOS__": ROPERO_DIBUJOS.read_text(encoding="utf-8"),
        "__PLANO_PASOS__": PLANO_PASOS.read_text(encoding="utf-8"),
        "__PLANO_PANTALLA_JS__": PLANO_PANTALLA_JS.read_text(encoding="utf-8"),
        "__PLANO_CSS__": PLANO_CSS.read_text(encoding="utf-8"),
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
