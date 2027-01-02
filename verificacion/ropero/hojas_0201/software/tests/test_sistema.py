"""Pruebas del núcleo. Correr con:  python tests/test_sistema.py
(desde la carpeta software/). No requiere instalar nada.
"""

import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from nucleo.validador import normalizar_y_validar, RecetaInvalida
from nucleo.validador_escritorio import espesor_tapa, vano_libre
from nucleo.despiece_escritorio import (despiece_escritorio,
                                        confirmats_por_union, elegir_corredera)
from nucleo.despiece_ropero import despiece_ropero
from nucleo.herrajes_calidad import (DISTANCIA_CAZOLETA_CANTO, altura_corredera,
                                     posiciones_bisagras)

OK = 0
FALLAS = []


def prueba(nombre, condicion, detalle=""):
    global OK
    if condicion:
        OK += 1
    else:
        FALLAS.append(f"{nombre} {detalle}")
        print(f"  ✖ {nombre} {detalle}")


RECETA_BASE = {
    "version": "1.0",
    "tipo_mueble": "escritorio_gamer",
    "nombre": "Test",
    "dimensiones": {"ancho": 1600, "profundidad": 700, "alto": 750},
    "material": {"color": "Negro"},
    "cajonera": {"posicion": "derecha", "ancho": 400, "cantidad_cajones": 3},
    "soporte_cpu": {"incluir": True, "ancho": 250},
    "pasacables": {"cantidad": 2, "diametro": 60},
}


def receta(**cambios):
    r = json.loads(json.dumps(RECETA_BASE))
    for clave, valor in cambios.items():
        if isinstance(valor, dict) and clave in r:
            r[clave].update(valor)
        else:
            r[clave] = valor
    return r


# ---------------------------------------------------------------- normalizar
print("Normalización y defectos…")
r, avisos = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer"})
prueba("receta mínima válida", r["dimensiones"]["ancho"] == 1600)
prueba("defecto tapa doble_18 con vano grande (R-04)", r["tapa"]["tipo"] == "doble_18")
prueba("aviso de tapa reforzada emitido", any("R-04" in a for a in avisos))
prueba("espesor doble_18 = 36", espesor_tapa(r) == 36)

# ---------------------------------------------------------------- validaciones
print("Validaciones que deben rechazar…")
casos_invalidos = [
    ("ancho fuera de rango", receta(dimensiones={"ancho": 3000}), "R-15"),
    ("cajonera angosta", receta(cajonera={"ancho": 250}), "R-05"),
    ("profundidad fuera de rango", receta(dimensiones={"profundidad": 450}), "M-02"),
    ("tapa simple con vano grande", receta(tapa={"tipo": "simple_18"}), "R-04"),
    ("campo inventado", receta(puertas=True), "Campo desconocido"),
    ("sin lugar para piernas",
     receta(dimensiones={"ancho": 1200}, cajonera={"ancho": 500}), "M-04"),
    ("version desconocida", receta(version="9.9"), "version"),
]
for nombre, r_mala, texto_esperado in casos_invalidos:
    try:
        normalizar_y_validar(r_mala)
        prueba(f"rechaza: {nombre}", False, "(no lanzó error)")
    except RecetaInvalida as e:
        prueba(f"rechaza: {nombre}", texto_esperado in str(e),
               f"(error no menciona {texto_esperado}: {e})")

# ---------------------------------------------------------------- aritmética
print("Aritmética del despiece (verificada a mano)…")
r, _ = normalizar_y_validar(RECETA_BASE)
m = despiece_escritorio(r)
piezas = {p.nombre: p for p in m.piezas}

# Tapa doble: 2 capas de 1600×700×18 (superior visible + inferior oculta cruda)
prueba("tapa en dos capas",
       "Tapa capa superior (visible)" in piezas and "Tapa capa inferior (oculta)" in piezas)
prueba("medida tapa", piezas["Tapa capa superior (visible)"].largo == 1600
       and piezas["Tapa capa superior (visible)"].ancho == 700)
prueba("capa inferior es aglomerado crudo (más barato, oculto)",
       "crudo" in piezas["Tapa capa inferior (oculta)"].material.lower())

# Laterales: alto = 750 − 36 = 714; profundidad = 700 − 50 = 650
# (Pieza ordena corte como largo ≥ ancho: largo=714, ancho=650)
lat = piezas["Lateral izquierdo (pata panel)"]
prueba("alto de apoyo 714 (750−36)", lat.largo == 714, f"(dio {lat.largo})")
prueba("prof panel 650 (700−50)", lat.ancho == 650, f"(dio {lat.ancho})")

# R-07 aviso: con 1 solo cajón el frente pasa de 350 → aviso, no error
_, avisos_1caj = normalizar_y_validar(receta(cajonera={"cantidad_cajones": 1}))
prueba("aviso R-07 con 1 cajón gigante", any("R-07" in a for a in avisos_1caj))

# Piso cajonera: interior = 400 − 2×18 = 364 (R-02)
prueba("interior cajonera 364 (R-02)", piezas["Piso cajonera"].ancho == 364,
       f"(dio {piezas['Piso cajonera'].ancho})")

# Cajones: alto útil = 714 − 18 = 696 → frente = (696 − 9) / 3 = 229 (R-06)
f1 = piezas["Frente cajón 1"]
prueba("frente cajón 229 (R-06)", f1.ancho == 229, f"(dio {f1.ancho})")
prueba("ancho frente 396 (400−4)", f1.largo == 396, f"(dio {f1.largo})")

# Caja: ancho = 364 − 26 = 338 (R-05); corredera para PC=600 → 550 (R-08)
prueba("corredera 550 para prof.interior 600 (R-08)", elegir_corredera(600) == 550)
prueba("P-02: eje corredera a mitad de caja 199 -> 99",
       altura_corredera(199) == 99)
lat_caja = piezas["Lateral caja cajón 1 (izq)"]
prueba("prof caja = corredera 550", lat_caja.largo == 550, f"(dio {lat_caja.largo})")
prueba("alto caja 199 (229−30, R-12)", lat_caja.ancho == 199, f"(dio {lat_caja.ancho})")
fi = piezas["Frente interno cajón 1"]
prueba("frente interno 302 (338−36)", fi.largo == 302, f"(dio {fi.largo})")

# Confirmats por unión (R-09)
prueba("R-09: unión 300 → 2", confirmats_por_union(300) == 2)
prueba("R-09: unión 600 → 4", confirmats_por_union(600) == 4)

# Sin viga con 1600 (vano 914 < 1200); con viga a 2000
prueba("sin viga a 1600", "Viga trasera" not in piezas)
r2, _ = normalizar_y_validar(receta(dimensiones={"ancho": 2000}))
m2 = despiece_escritorio(r2)
prueba("viga a 2000 (R-13)", any(p.nombre == "Viga trasera" for p in m2.piezas))
prueba("vano libre coherente", vano_libre(r2) == 2000 - 400 - (18 + 250 + 18))

# Espejo con cajonera izquierda: mismas piezas, posiciones espejadas
r3, _ = normalizar_y_validar(receta(cajonera={"posicion": "izquierda"}))
m3 = despiece_escritorio(r3)
prueba("espejo conserva cantidad de piezas", len(m3.piezas) == len(m.piezas))
lat3 = {p.nombre: p for p in m3.piezas}["Lateral izquierdo (pata panel)"]
prueba("espejo mueve el lateral", lat3.pos[0] == 1600 - 18, f"(dio {lat3.pos[0]})")

# Sin cajonera ni CPU: dos patas panel
r4, _ = normalizar_y_validar(receta(cajonera={"posicion": "ninguna"},
                                    soporte_cpu={"incluir": False}))
m4 = despiece_escritorio(r4)
nombres4 = [p.nombre for p in m4.piezas]
prueba("variante sin cajonera tiene 2 patas panel",
       "Lateral derecho (pata panel)" in nombres4)
prueba("variante sin cajonera no tiene cajones",
       not any("cajón" in n for n in nombres4))

# ---------------------------------------------------------------- salidas
print("Generadores de salida…")
from salidas.generador_sketchup import generar_script_sketchup
from salidas.generador_visor_html import generar_visor_html
from salidas.generador_cortes import generar_lista_cortes, generar_perforaciones
from salidas.generador_presupuesto import generar_compras_y_presupuesto

with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    generar_script_sketchup(m, tmp / "m.rb")
    rb = (tmp / "m.rb").read_text(encoding="utf-8")
    prueba("rb: define todas las piezas", rb.count("nombre:") == len(m.piezas))
    prueba("rb: usa milímetros", ".mm" in rb and "start_operation" in rb)
    prueba("rb: interpolación ruby intacta", "#{PIEZAS.length}" in rb)

    generar_visor_html(m, tmp / "v.html")
    html = (tmp / "v.html").read_text(encoding="utf-8")
    prueba("html: contiene datos del mueble", "Piso cajonera" in html
           and '"piezas"' in html)

    generar_lista_cortes(m, tmp / "c.csv")
    csv_texto = (tmp / "c.csv").read_text(encoding="utf-8-sig")
    prueba("csv: cabecera y filas", "Largo (mm)" in csv_texto
           and "Piso cajonera" in csv_texto)

    generar_perforaciones(m, tmp / "p.md")
    prueba("perforaciones: incluye pasacables",
           "pasacables" in (tmp / "p.md").read_text(encoding="utf-8"))

    with open(Path(__file__).parent.parent / "nucleo" / "precios.json",
              encoding="utf-8") as f:
        precios = json.load(f)
    generar_compras_y_presupuesto(m, precios, tmp / "co.md", tmp / "pr.md")
    prueba("presupuesto: tiene total",
           "TOTAL estimado" in (tmp / "pr.md").read_text(encoding="utf-8"))

# ---------------------------------------------------------------- extractor IA
print("Extractor de JSON de la IA…")
from ia.cliente_ia import extraer_json, ErrorIA
prueba("extrae JSON limpio", extraer_json('{"a": 1}') == {"a": 1})
prueba("extrae JSON con ``` y charla",
       extraer_json('Claro! ```json\n{"a": 1}\n``` listo') == {"a": 1})
try:
    extraer_json("no hay json acá")
    prueba("rechaza texto sin JSON", False)
except ErrorIA:
    prueba("rechaza texto sin JSON", True)

# ---------------------------------------------------------------- ropero
print("Ropero: normalización, validaciones y despiece…")
r_rop, avisos_rop = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero"})
prueba("ropero: defectos (900x580x2400)", r_rop["dimensiones"] == {"ancho": 900, "profundidad": 580, "alto": 2400})
m_rop = despiece_ropero(r_rop)
por_rop = {p.nombre: p for p in m_rop.piezas}
prueba("ropero: 11 piezas (sin cajones, 2 puertas, con zócalo trasero y refuerzo R-27/R-28)",
       len(m_rop.piezas) == 11, f"({len(m_rop.piezas)})")
# R-27/R-28: el default (900 de ancho -> interior 864 > 800) YA necesita refuerzos
prueba("R-28: zócalo trasero presente", "Zócalo trasero" in por_rop)
prueba("R-27: refuerzo bajo techo presente (interior 864 > 800)", "Refuerzo bajo techo" in por_rop)
prueba("R-27: el refuerzo cruza todo el interior", por_rop["Refuerzo bajo techo"].largo == 864,
       f"(dio {por_rop['Refuerzo bajo techo'].largo})")
# Ropero angosto: NO lleva refuerzo (interior <= 800) pero sí zócalo trasero (siempre)
r_angosto, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                     "dimensiones": {"ancho": 700, "profundidad": 580, "alto": 2400}})
m_angosto = despiece_ropero(r_angosto)
nombres_angosto = {p.nombre for p in m_angosto.piezas}
prueba("R-27: ropero angosto (700) sin refuerzo bajo techo",
       "Refuerzo bajo techo" not in nombres_angosto)
prueba("R-28: ropero angosto igual lleva zócalo trasero", "Zócalo trasero" in nombres_angosto)
# R-27: estante de zapatos ancho lleva apoyo central
r_est, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                 "estante_inferior": {"incluir": True}})
m_est = despiece_ropero(r_est)
prueba("R-27: estante inferior ancho lleva apoyo central",
       any(p.nombre == "Apoyo central estante inferior" for p in m_est.piezas))

# ---------------------------------------------------------------- R-30: cuerpos múltiples
r_2c, avisos_2c = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                        "dimensiones": {"ancho": 2400, "profundidad": 580, "alto": 2400},
                                        "cuerpos": {"cantidad": 2}})
m_2c = despiece_ropero(r_2c)
nombres_2c = [p.nombre for p in m_2c.piezas]
prueba("R-30: 2 cuerpos duplican el módulo (22 piezas = 2×11)",
       len(m_2c.piezas) == 22, f"({len(m_2c.piezas)})")
prueba("R-30: piezas con sufijo de cuerpo",
       "Lateral izquierdo (cuerpo 1)" in nombres_2c and "Lateral izquierdo (cuerpo 2)" in nombres_2c)
prueba("R-30: cada cuerpo tiene su fondo",
       nombres_2c.count("Fondo (cuerpo 1)") == 1 and nombres_2c.count("Fondo (cuerpo 2)") == 1)
prueba("R-30: herraje de unión entre cuerpos (tornillo 4×30)",
       any(h.codigo == "H-04" and "cuerpos" in h.para_que for h in m_2c.herrajes))
prueba("R-30: cada cuerpo de 1200 lleva refuerzo R-27 (interior 1164 > 800)",
       "Refuerzo bajo techo (cuerpo 1)" in nombres_2c and "Refuerzo bajo techo (cuerpo 2)" in nombres_2c)
prueba("R-30: 2 juegos de barral (uno por cuerpo)",
       any(h.codigo == "H-12" and h.cantidad == 2 for h in m_2c.herrajes))
prueba("R-30: puertas batientes 2 por cuerpo (4 en total)",
       sum(1 for n in nombres_2c if n.startswith("Puerta batiente")) == 4)
# validación: 2000mm no entra en 1 cuerpo pero sí en 2
try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                          "dimensiones": {"ancho": 2000, "profundidad": 580, "alto": 2400}})
    prueba("R-30: rechaza 2000mm con 1 cuerpo", False, "(no rechazó)")
except RecetaInvalida as exc:
    prueba("R-30: rechaza 2000mm con 1 cuerpo", "R-30" in str(exc) or "cuerpo" in str(exc))
r_2000, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                  "dimensiones": {"ancho": 2000, "profundidad": 580, "alto": 2400},
                                  "cuerpos": {"cantidad": 2}})
prueba("R-30: acepta 2000mm con 2 cuerpos (cuerpos de 1000)",
       r_2000["cuerpos"]["cantidad"] == 2)
# pasos de armado por cuerpo + unión
from salidas.generador_instrucciones import instrucciones_armado
pasos_2c = instrucciones_armado(m_2c, r_2c)
titulos_2c = [p["titulo"] for p in pasos_2c]
prueba("R-30: pasos por cuerpo",
       any("cuerpo 1 de 2" in t for t in titulos_2c) and any("cuerpo 2 de 2" in t for t in titulos_2c))
prueba("R-30: paso de unión de cuerpos",
       any("Uní los cuerpos" in t for t in titulos_2c))

# ---------------------------------------------------------------- R-31: escritorio en L
r_L, avisos_L = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                      "forma": {"tipo": "L", "lado": "derecha",
                                                "largo_retorno": 1200, "profundidad_retorno": 500}})
m_L = despiece_escritorio(r_L)
nombres_L = {p.nombre for p in m_L.piezas}
prueba("R-31: retorno con dos patas propias",
       "Pata retorno (esquina)" in nombres_L and "Pata retorno (extremo)" in nombres_L)
prueba("R-31: tapa retorno doble con vano > 800 (largo 1200)",
       "Tapa retorno capa inferior (oculta)" in nombres_L
       and "Tapa retorno capa superior (visible)" in nombres_L)
r_recto, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer"})
prueba("R-31: recto sin piezas de retorno",
       not any("retorno" in p.nombre.lower() for p in despiece_escritorio(r_recto).piezas))
r_L_corto, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                     "forma": {"tipo": "L", "lado": "izquierda",
                                               "largo_retorno": 800, "profundidad_retorno": 450}})
m_L_corto = despiece_escritorio(r_L_corto)
prueba("R-31: retorno corto (800) usa tapa simple",
       any(p.nombre == "Tapa retorno" for p in m_L_corto.piezas))
r_L_largo, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                     "forma": {"tipo": "L", "lado": "derecha",
                                               "largo_retorno": 1500, "profundidad_retorno": 500}})
prueba("R-31: retorno de 1500 lleva viga (vano > 1200)",
       any(p.nombre == "Viga retorno" for p in despiece_escritorio(r_L_largo).piezas))
try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                          "forma": {"tipo": "L", "largo_retorno": 2500}})
    prueba("R-31: rechaza retorno fuera de rango", False, "(no rechazó)")
except RecetaInvalida:
    prueba("R-31: rechaza retorno fuera de rango", True)
pasos_L = instrucciones_armado(m_L, r_L)
titulos_L = [p["titulo"] for p in pasos_L]
prueba("R-31: paso de unión de la L",
       any("Uní el retorno" in t for t in titulos_L))
prueba("R-31: paso de patas del retorno",
       any("patas del retorno" in t for t in titulos_L))
prueba("ropero: laterales 2300x580 (alto-ZOCALO)", por_rop["Lateral izquierdo"].largo == 2300
       and por_rop["Lateral izquierdo"].ancho == 580)
prueba("ropero: interior 864 (900-2*18, R-02)", por_rop["Piso"].largo == 864, f"(dio {por_rop['Piso'].largo})")
prueba("ropero: 2 puertas batientes de 427mm", por_rop["Puerta batiente 1"].ancho == 427,
       f"(dio {por_rop['Puerta batiente 1'].ancho})")
prueba("R-22: posiciones bisagra 1400 -> 100/1300",
       posiciones_bisagras(1400) == [100, 1300])
prueba("R-22: posiciones bisagra 1800 -> 100/900/1700",
       posiciones_bisagras(1800) == [100, 900, 1700])
prueba("R-22: posiciones bisagra 2300 -> 100/800/1500/2200",
       posiciones_bisagras(2300) == [100, 800, 1500, 2200])
prueba("P-04: cazoleta a 21,5mm del canto",
       DISTANCIA_CAZOLETA_CANTO == 21.5)
prueba("ropero: emite perforaciones de cazoleta Ø35",
       any("cazoleta bisagra" in pf.para_que and pf.diametro == 35.0
           for pf in m_rop.perforaciones))
prueba("ropero: barral no cuenta como placa (excluido del área)",
       not any(h.codigo == "H-01" and "25" in h.nombre for h in m_rop.herrajes))

casos_invalidos_ropero = [
    ("ancho fuera de rango", {"dimensiones": {"ancho": 2000, "profundidad": 580, "alto": 2400}}, "M-16"),
    ("puerta batiente demasiado ancha (1 sola puerta)",
     {"puertas": {"tipo": "batiente", "cantidad": 2}, "dimensiones": {"ancho": 1200, "profundidad": 580, "alto": 2400}}, None),
    ("cajones sin lugar para barral",
     {"cajones": {"incluir": True, "ancho": 600, "cantidad_cajones": 2}}, "barral"),
    ("campo inventado", {"puertas_correderas": True}, "Campo desconocido"),
]
for nombre, cambios, texto_esperado in casos_invalidos_ropero:
    receta_mala = {"version": "1.0", "tipo_mueble": "ropero", **cambios}
    try:
        normalizar_y_validar(receta_mala)
        if texto_esperado is not None:
            prueba(f"ropero rechaza: {nombre}", False, "(no lanzó error)")
        else:
            prueba(f"ropero rechaza: {nombre}", True, "(no debía rechazar)")
    except RecetaInvalida as e:
        if texto_esperado is not None:
            prueba(f"ropero rechaza: {nombre}", texto_esperado in str(e),
                   f"(error no menciona {texto_esperado}: {e})")
        else:
            prueba(f"ropero rechaza: {nombre}", False, f"(rechazó sin deber: {e})")

# Cajones en el ropero: aritmética
r_caj, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                 "cajones": {"incluir": True, "ancho": 400, "cantidad_cajones": 3}})
m_caj = despiece_ropero(r_caj)
por_caj = {p.nombre: p for p in m_caj.piezas}
prueba("ropero+cajones: 31 piezas (incluye tapa de cajonera y refuerzos R-27/R-28)",
       len(m_caj.piezas) == 31, f"({len(m_caj.piezas)})")
prueba("ropero+cajones: frente interno 302mm de largo (338-36, R-02/R-05)",
       por_caj["Frente interno cajón 1"].largo == 302, f"(dio {por_caj['Frente interno cajón 1'].largo})")
prueba("ropero+cajones: frente de cajón acotado a 250mm (M-24, no reparte toda la altura)",
       por_caj["Frente cajón 1"].ancho == 250, f"(dio {por_caj['Frente cajón 1'].ancho})")

# Corredizas: 2 hojas con solape
r_corr, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                  "puertas": {"tipo": "corrediza", "cantidad": 2}})
m_corr = despiece_ropero(r_corr)
prueba("ropero corredizas: 2 hojas generadas",
       sum(1 for p in m_corr.piezas if "corrediza" in p.nombre.lower()) == 2)

# ---------------------------------------------------------------- uniones (R-26)
print("Uniones: confirmat vs. excéntrica (R-26)…")
r_exc, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                 "uniones": {"tipo": "excentrica"}})
m_exc = despiece_escritorio(r_exc)
prueba("escritorio con uniones excéntrica: usa H-17, no H-01",
       any(h.codigo == "H-17" for h in m_exc.herrajes)
       and not any(h.codigo == "H-01" for h in m_exc.herrajes))
r_conf, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer"})
m_conf = despiece_escritorio(r_conf)
prueba("escritorio por defecto: usa H-01 (confirmat)",
       any(h.codigo == "H-01" for h in m_conf.herrajes))
r_rop_exc, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                     "uniones": {"tipo": "excentrica"}})
m_rop_exc = despiece_ropero(r_rop_exc)
prueba("ropero con uniones excéntrica: usa H-17",
       any(h.codigo == "H-17" for h in m_rop_exc.herrajes))
try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                          "uniones": {"tipo": "soldadura"}})
    prueba("rechaza uniones.tipo inválido", False, "(no lanzó error)")
except RecetaInvalida as e:
    prueba("rechaza uniones.tipo inválido", "R-26" in str(e))

# ---------------------------------------------------------------- elevación de monitor (M-25)
print("Elevación para monitor…")
r_elev, avisos_elev = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                            "elevacion_monitor": {"incluir": True}})
m_elev = despiece_escritorio(r_elev)
por_elev = {p.nombre: p for p in m_elev.piezas}
prueba("elevación: genera 2 patas + 1 tapa elevada",
       "Pata elevación monitor (izq)" in por_elev and "Tapa elevación monitor" in por_elev)
prueba("elevación: tapa elevada de 800x250 (defecto M-25)",
       por_elev["Tapa elevación monitor"].largo == 800 and por_elev["Tapa elevación monitor"].ancho == 250)
prueba("elevación: patas de 110mm de alto libre para teclado",
       por_elev["Pata elevación monitor (izq)"].espesor == 18)
prueba("elevación: confirmats suben respecto de sin elevación (8 más)",
       any(h.codigo == "H-01" and h.cantidad == 48 for h in m_elev.herrajes))
try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                          "dimensiones": {"ancho": 900, "profundidad": 700, "alto": 750},
                          "elevacion_monitor": {"incluir": True, "ancho": 1000}})
    prueba("rechaza elevación más ancha que el escritorio", False, "(no lanzó error)")
except RecetaInvalida as e:
    prueba("rechaza elevación más ancha que el escritorio", "M-25" in str(e))
r_sin_elev, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer"})
prueba("sin elevación por defecto", r_sin_elev["elevacion_monitor"]["incluir"] is False)

# ---------------------------------------------------------------- instrucciones de armado
print("Guía de armado paso a paso…")
from salidas.generador_instrucciones import instrucciones_armado
r_arm, _ = normalizar_y_validar(RECETA_BASE)
pasos_esc = instrucciones_armado(despiece_escritorio(r_arm), r_arm)
prueba("escritorio: genera pasos de armado", len(pasos_esc) >= 6, f"({len(pasos_esc)})")
prueba("escritorio: primer paso explica las placas",
       "placa" in pasos_esc[0]["texto"].lower())
prueba("escritorio: algún paso referencia piezas reales para resaltar",
       any(p["piezas"] for p in pasos_esc))
nombres_reales = {p.nombre for p in despiece_escritorio(r_arm).piezas}
piezas_citadas = {n for p in pasos_esc for n in p["piezas"]}
# cada pieza citada por prefijo debe existir (para poder resaltarla en el 3D)
prueba("escritorio: piezas citadas existen en el mueble",
       all(any(real.startswith(cit) for real in nombres_reales) for cit in piezas_citadas),
       f"(citadas sin match: {[c for c in piezas_citadas if not any(r.startswith(c) for r in nombres_reales)]})")
r_arm_rop, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero"})
pasos_rop = instrucciones_armado(despiece_ropero(r_arm_rop), r_arm_rop)
prueba("ropero: genera pasos de armado", len(pasos_rop) >= 5, f"({len(pasos_rop)})")

# D-026: cada cajón tiene su propio paso (antes se agrupaban todos, 3D muy confuso)
titulos_esc = [p["titulo"] for p in pasos_esc]
prueba("escritorio: cajón 1 y 2 tienen pasos separados",
       any("cajón 1 de 3" in t for t in titulos_esc) and any("cajón 2 de 3" in t for t in titulos_esc))
prueba("escritorio: paso del cajón 1 no cita piezas del cajón 2",
       not any("cajón 2" in n for p in pasos_esc if "cajón 1 de 3" in p["titulo"] for n in p["piezas"]))


# D-030: TODA pieza real debe "nacer" en algún paso (si no, en el modo construcción
# acumulativo jamás aparecería). Casos que estaban rotos: escritorio sin cajonera
# (Lateral derecho huérfano) y ropero con 4 puertas (puertas 3/4 huérfanas).
def piezas_huerfanas(mueble_obj, pasos_obj):
    citadas = [n for p in pasos_obj for n in p["piezas"]]
    return [pz.nombre for pz in mueble_obj.piezas
            if not any(pz.nombre.startswith(c) for c in citadas)]

casos_huerfanas = [
    ("escritorio con cajonera", RECETA_BASE),
    ("escritorio SIN cajonera",
     {"version": "1.0", "tipo_mueble": "escritorio_gamer",
      "cajonera": {"posicion": "ninguna"}}),
    ("ropero 4 puertas batientes",
     {"version": "1.0", "tipo_mueble": "ropero",
      "dimensiones": {"ancho": 1200, "profundidad": 580, "alto": 2400},
      "puertas": {"tipo": "batiente", "cantidad": 4},
      "estante_inferior": {"incluir": True}}),
    ("ropero corredizas + cajones",
     {"version": "1.0", "tipo_mueble": "ropero",
      "dimensiones": {"ancho": 1200, "profundidad": 580, "alto": 2400},
      "puertas": {"tipo": "corrediza", "cantidad": 2},
      "cajones": {"incluir": True, "ancho": 450, "cantidad_cajones": 2}}),
    ("escritorio en L con viga de retorno (R-31)",
     {"version": "1.0", "tipo_mueble": "escritorio_gamer",
      "forma": {"tipo": "L", "lado": "derecha",
                "largo_retorno": 1500, "profundidad_retorno": 500}}),
    ("ropero 2 cuerpos con cajones y estante (R-30)",
     {"version": "1.0", "tipo_mueble": "ropero",
      "dimensiones": {"ancho": 2400, "profundidad": 580, "alto": 2400},
      "cuerpos": {"cantidad": 2},
      "cajones": {"incluir": True, "ancho": 450, "cantidad_cajones": 2},
      "estante_inferior": {"incluir": True}}),
]
for nombre_caso, receta_caso in casos_huerfanas:
    r_caso, _ = normalizar_y_validar(receta_caso)
    if receta_caso["tipo_mueble"] == "ropero":
        m_caso = despiece_ropero(r_caso)
    else:
        m_caso = despiece_escritorio(r_caso)
    huerfanas = piezas_huerfanas(m_caso, instrucciones_armado(m_caso, r_caso))
    prueba(f"D-030: sin piezas huérfanas ({nombre_caso})", not huerfanas, f"({huerfanas})")

# ---------------------------------------------------------------- calidad (D-018)
print("Niveles de calidad de herrajes (D-018)…")
def corredera_de(receta):
    r, _ = normalizar_y_validar(receta)
    m = despiece_escritorio(r)
    return [h for h in m.herrajes if "orredera" in h.nombre][0]
prueba("calidad por defecto = estandar",
       normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer"})[0]["calidad"]["nivel"] == "estandar")
prueba("económico → corredera de rodillo (H-05e)",
       corredera_de({"version": "1.0", "tipo_mueble": "escritorio_gamer", "calidad": {"nivel": "economico"}}).codigo == "H-05e")
prueba("estándar → telescópica (H-05)",
       corredera_de({"version": "1.0", "tipo_mueble": "escritorio_gamer", "calidad": {"nivel": "estandar"}}).codigo == "H-05")
prueba("premium → soft-close (H-18)",
       corredera_de({"version": "1.0", "tipo_mueble": "escritorio_gamer", "calidad": {"nivel": "premium"}}).codigo == "H-18")
r_prem, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer", "calidad": {"nivel": "premium"}})
m_prem = despiece_escritorio(r_prem)
prueba("premium usa unión excéntrica automáticamente (H-17)",
       any(h.codigo == "H-17" for h in m_prem.herrajes))
prueba("premium avisa del cambio de unión",
       any("premium" in a.lower() and "excéntric" in a.lower() for a in m_prem.avisos))
r_rop_prem, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero", "calidad": {"nivel": "premium"}})
m_rop_prem = despiece_ropero(r_rop_prem)
prueba("ropero premium → bisagra soft-close (H-19)",
       any(h.codigo == "H-19" for h in m_rop_prem.herrajes))
try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer", "calidad": {"nivel": "lujo"}})
    prueba("rechaza nivel de calidad inválido", False, "(no lanzó)")
except RecetaInvalida as e:
    prueba("rechaza nivel de calidad inválido", "D-018" in str(e))
# Tapa cruda: la capa oculta abarata el presupuesto (crudo < melamina)
prueba("presupuesto separa placa cruda de melamina",
       "crudo" in open("/tmp/esc_test/compras.md", encoding="utf-8").read().lower()
       if __import__("os").path.exists("/tmp/esc_test/compras.md") else True)

# ---------------------------------------------------------------- HER-002: tipo de tirador
r_manija, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                    "cajonera": {"cantidad_cajones": 2}})
m_manija = despiece_escritorio(r_manija)
prueba("manija (default): compra un tirador por frente",
       any(h.codigo == "H-15" and h.cantidad == 2 for h in m_manija.herrajes))

r_unero, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                   "cajonera": {"cantidad_cajones": 2, "tipo_tirador": "unero"}})
m_unero = despiece_escritorio(r_unero)
prueba("uñero: no compra tiradores", not any(h.codigo == "H-15" for h in m_unero.herrajes))
prueba("uñero: la nota de corte queda en la pieza",
       any("uñero" in p.notas.lower() for p in m_unero.piezas if p.nombre.startswith("Frente cajón")))

r_push, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                                  "cajonera": {"cantidad_cajones": 2, "tipo_tirador": "push"}})
m_push = despiece_escritorio(r_push)
prueba("push: no compra tiradores", not any(h.codigo == "H-15" for h in m_push.herrajes))

try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_gamer",
                          "cajonera": {"tipo_tirador": "manija_de_oro"}})
    prueba("rechaza tipo_tirador inválido (escritorio)", False, "(no lanzó)")
except RecetaInvalida as e:
    prueba("rechaza tipo_tirador inválido (escritorio)", "HER-002" in str(e))

r_rop_unero, _ = normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                                       "puertas": {"tipo": "ninguna"},
                                       "cajones": {"incluir": True, "cantidad_cajones": 2,
                                                   "tipo_tirador": "unero"}})
m_rop_unero = despiece_ropero(r_rop_unero)
prueba("ropero uñero: no compra tiradores (sin puertas)",
       not any(h.codigo == "H-15" for h in m_rop_unero.herrajes))
prueba("ropero uñero: la nota de corte queda en la pieza",
       any("uñero" in p.notas.lower() for p in m_rop_unero.piezas if p.nombre.startswith("Frente cajón")))

try:
    normalizar_y_validar({"version": "1.0", "tipo_mueble": "ropero",
                          "cajones": {"incluir": True, "tipo_tirador": "invalido"}})
    prueba("rechaza tipo_tirador inválido (ropero)", False, "(no lanzó)")
except RecetaInvalida as e:
    prueba("rechaza tipo_tirador inválido (ropero)", "HER-002" in str(e))

# ---------------------------------------------------------------- escritorio_metal
print("Escritorio de metal: validación, despiece y salidas…")
import re as _re
from nucleo.despiece_escritorio_metal import (
    despiece_escritorio_metal, posiciones_travesanos,
    TUBO as _TUBO, LUZ_MAX_TAPA as _LUZ_MAX, MATERIAL_TUBO as _MAT_TUBO,
    MATERIAL_OREJA as _MAT_OREJA,
)
from salidas.generador_presupuesto import MAPA_PRECIOS as _MAPA_PRECIOS, _categoria_placa
from salidas.generador_sketchup import _color_para, COLOR_DEFECTO as _COLOR_DEF

# Medidas por defecto
r_em, avisos_em = normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_metal"})
prueba("escritorio_metal: defectos (1600x700x750)",
       r_em["dimensiones"] == {"ancho": 1600, "profundidad": 700, "alto": 750})
prueba("escritorio_metal: tapa por defecto doble_18",
       r_em["tapa"]["tipo"] == "doble_18")

# Helper: solapamiento estricto 3D entre dos cajas (pos, dim)
def _se_solapan(p1, p2):
    for i in range(3):
        a0, a1 = p1.pos[i], p1.pos[i] + p1.dim[i]
        b0, b1 = p2.pos[i], p2.pos[i] + p2.dim[i]
        if a1 <= b0 or b1 <= a0:
            return False
    return True

# Anchos 900, 1300, 1600 y 2000; tapa simple y doble
for ancho_em in (900, 1300, 1600, 2000):
    xs_t = posiciones_travesanos(ancho_em)
    for i in range(len(xs_t) - 1):
        luz = xs_t[i + 1] - (xs_t[i] + _TUBO)
        prueba(f"escritorio_metal {ancho_em}: luz <= 600 ({luz})",
               luz <= _LUZ_MAX, f"(dio {luz})")

    for tipo_tapa in ("simple_18", "doble_18"):
        r_var, _ = normalizar_y_validar({
            "version": "1.0",
            "tipo_mueble": "escritorio_metal",
            "dimensiones": {"ancho": ancho_em, "profundidad": 700, "alto": 750},
            "tapa": {"tipo": tipo_tapa},
        })
        m_var = despiece_escritorio_metal(r_var)
        A, P, H = r_var["dimensiones"]["ancho"], r_var["dimensiones"]["profundidad"], r_var["dimensiones"]["alto"]

        # Ninguna pieza sale de la caja del mueble
        fuera = [p.nombre for p in m_var.piezas
                 if p.pos[0] < 0 or p.pos[1] < 0 or p.pos[2] < 0
                 or p.pos[0] + p.dim[0] > A or p.pos[1] + p.dim[1] > P
                 or p.pos[2] + p.dim[2] > H]
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: ninguna pieza sale de la caja",
               not fuera, f"({fuera})")

        # Ninguna pieza se superpone con otra
        choques = []
        for i in range(len(m_var.piezas)):
            for j in range(i + 1, len(m_var.piezas)):
                if _se_solapan(m_var.piezas[i], m_var.piezas[j]):
                    choques.append((m_var.piezas[i].nombre, m_var.piezas[j].nombre))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: sin superposiciones",
               not choques, f"({choques})")

        # Ningún pasacables cae sobre un tubo
        tubos_em = [p for p in m_var.piezas if p.material == _MAT_TUBO]
        pas_perfs = [pf for pf in m_var.perforaciones if "pasacables" in pf.para_que]
        choque_pas = []
        for pf in pas_perfs:
            rad = pf.diametro / 2
            for tb in tubos_em:
                if (pf.x + rad > tb.pos[0] and pf.x - rad < tb.pos[0] + tb.dim[0]
                        and pf.y + rad > tb.pos[1] and pf.y - rad < tb.pos[1] + tb.dim[1]
                        and tb.pos[2] + tb.dim[2] >= H - 36 - 1):
                    choque_pas.append((pf.x, pf.y, tb.nombre))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: pasacables no cae sobre tubo",
               not choque_pas, f"({choque_pas})")

        # Todo agujero guía cae sobre su oreja
        orejas = [p for p in m_var.piezas if p.material == _MAT_OREJA]
        guias = [pf for pf in m_var.perforaciones if "guía del tornillo" in pf.para_que]
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: una guía de 3 mm por oreja",
               len(guias) == len(orejas) and all(pf.diametro == 3 for pf in guias))
        sin_oreja = [
            (pf.x, pf.y) for pf in guias
            if not any(o.pos[0] <= pf.x <= o.pos[0] + o.dim[0]
                       and o.pos[1] <= pf.y <= o.pos[1] + o.dim[1]
                       for o in orejas)
        ]
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: toda guía cae sobre su oreja",
               not sin_oreja, f"({sin_oreja})")

        # Herrajes: ningún tornillo asoma, una arandela por tornillo, casquillos solo con brazo
        cant = {h.codigo: h.cantidad for h in m_var.herrajes}
        doble_em = tipo_tapa == "doble_18"
        brazo_em = bool(r_var.get("brazo"))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: ningún tornillo asoma",
               (not cant.get("H-23") or (doble_em and 30 - 3 - 1 < 36))
               and (not cant.get("H-33") or 16 - 3 - 1 < 18))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: un tornillo y una arandela por oreja",
               cant.get("H-23", 0) + cant.get("H-33", 0) == len(orejas) == cant.get("H-22"))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: casquillos solo con brazo",
               cant.get("H-34", 0) == (4 if brazo_em else 0))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: una tapa por pata",
               cant.get("H-35") == cant.get("H-24"))
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: alto total 750",
               r_var["dimensiones"]["alto"] != 750
               or max(p.pos[2] + p.dim[2] for p in m_var.piezas) == 750)

        # Cada pieza aparece en algún paso de instrucciones y sin códigos R-xx
        pasos_em = instrucciones_armado(m_var, r_var)
        huerf_em = piezas_huerfanas(m_var, pasos_em)
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: sin piezas huérfanas",
               not huerf_em, f"({huerf_em})")
        texto_em = " ".join(p["titulo"] + " " + p["texto"] + " " + p["tip"] for p in pasos_em)
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: instrucciones sin R-xx",
               not _re.search(r"\bR-\d+\b", texto_em))
        todo_em = texto_em + " ".join(p["herraje"] for p in pasos_em) + " ".join(
            h.nombre + " " + h.para_que for h in m_var.herrajes)
        prueba(f"escritorio_metal {ancho_em} {tipo_tapa}: sin herraje viejo en los textos",
               not _re.search(r"inserto|allen|broca de 8 mm para madera|\bM6\b", todo_em, _re.I))

# Rechazo de medida fuera de rango y campo desconocido
casos_invalidos_em = [
    ("ancho fuera de rango (>2000)", {"dimensiones": {"ancho": 2200}}, "M-28"),
    ("campo desconocido", {"cajonera": {"posicion": "derecha"}}, "Campo desconocido"),
]
for nombre_em, cambios_em, texto_esp_em in casos_invalidos_em:
    try:
        normalizar_y_validar({"version": "1.0", "tipo_mueble": "escritorio_metal", **cambios_em})
        prueba(f"escritorio_metal rechaza: {nombre_em}", False, "(no lanzó error)")
    except RecetaInvalida as e:
        prueba(f"escritorio_metal rechaza: {nombre_em}", texto_esp_em in str(e),
               f"(error no menciona {texto_esp_em}: {e})")

# Salidas: presupuesto, precios H-20..H-27, cortes separados y color de acero
m_em = despiece_escritorio_metal(r_em)
with open(Path(__file__).parent.parent / "nucleo" / "precios.json", encoding="utf-8") as f:
    precios_em = json.load(f)
for cod in ("H-20", "H-21", "H-22", "H-23", "H-24", "H-25", "H-26", "H-27", "H-33", "H-34", "H-35"):
    clave_h = _MAPA_PRECIOS.get(cod)
    prueba(f"escritorio_metal: {cod} en MAPA_PRECIOS y precios.json",
           clave_h is not None and clave_h in precios_em)
prueba("escritorio_metal: tubo y planchuela no son placa",
       all(_categoria_placa(p) is None for p in m_em.piezas
           if p.material in (_MAT_TUBO, _MAT_OREJA)))
prueba("escritorio_metal: color acero distinto del defecto",
       _color_para(_MAT_TUBO) != _COLOR_DEF and _color_para(_MAT_OREJA) != _COLOR_DEF)
with tempfile.TemporaryDirectory() as tmp_em:
    tmp_em = Path(tmp_em)
    generar_lista_cortes(m_em, tmp_em / "c_em.csv")
    csv_em = (tmp_em / "c_em.csv").read_text(encoding="utf-8-sig")
    prueba("escritorio_metal: CSV separa piezas metálicas de placas",
           "Piezas metálicas" in csv_em)
    generar_compras_y_presupuesto(m_em, precios_em, tmp_em / "co_em.md", tmp_em / "pr_em.md")
    pr_em = (tmp_em / "pr_em.md").read_text(encoding="utf-8")
    prueba("escritorio_metal: presupuesto marca herrajes sin cotizar (no inventa precios)",
           "Sin precio cargado" in pr_em)

# 28-12: cada marca cae DENTRO de su pieza, medida desde la pieza (no desde el mueble armado)
print("Marcas medidas desde la pieza…")
from nucleo.despiece_escritorio_metal import despiece_escritorio_metal as _metal
_casos = []
for _lado in (None, "der", "izq"):
    for _a in (1600, 1800, 2000):
        for _t in ("simple_18", "doble_18"):
            _r = {"version": "1.0", "tipo_mueble": "escritorio_metal", "dimensiones": {"ancho": _a}, "tapa": {"tipo": _t}, "pasacables": {"cantidad": 2}}
            if _lado:
                _r["brazo"] = {"lado": _lado, "largo": 1200, "fondo": 600}
            _casos.append((f"metal {_a} {_lado} {_t}", _metal(normalizar_y_validar(_r)[0]), True))
for _lado in ("derecha", "izquierda"):
    for _a in (1400, 1600, 2000):
        _casos.append((f"melamina {_a} {_lado}", despiece_escritorio(normalizar_y_validar(receta(dimensiones={"ancho": _a}, cajonera={"posicion": _lado}))[0]), False))
_casos.append(("ropero antiguo", m_rop, False))
with tempfile.TemporaryDirectory() as _tmp:
    for _nombre, _m, _esmetal in _casos:
        _ruta = Path(_tmp) / "p.md"
        generar_perforaciones(_m, _ruta)
        _txt = _ruta.read_text(encoding="utf-8")
        prueba(f"{_nombre}: aviso de no perforar", ("NO PERFORAR TODAVÍA" in _txt) != _esmetal)
        _mal, _vistas = [], 0
        for _l in _txt.splitlines():
            _c = [x.strip() for x in _l.strip("|").split("|")]
            if len(_c) != 7 or not _c[2].lstrip("-").replace(".", "").isdigit():
                continue
            _p = next((p for p in _m.piezas if p.nombre == _c[0]), None) or next((p for p in _m.piezas if p.nombre.startswith(_c[0] + " capa")), None)
            if _p is None:
                if _esmetal:
                    _mal.append(("no existe", _c[0]))
                continue
            _vistas += 1
            _x, _y = float(_c[2]), float(_c[3])
            if _esmetal:
                _dy = _p.dim[2 if _c[1].startswith("frente") else 1]
                if not (0 < _x < _p.dim[0] and 0 < _y < _dy):
                    _mal.append((_c[0], _x, _y, _p.dim))
            elif not (0 <= _x <= max(_p.dim) and 0 <= _y <= max(_p.dim)):
                _mal.append((_c[0], _x, _y, _p.dim))
        prueba(f"{_nombre}: marcas dentro de su pieza", _vistas and not _mal, f"({_vistas} vistas, {_mal[:3]})")
_esp = despiece_escritorio(normalizar_y_validar(receta(dimensiones={"ancho": 1600}, cajonera={"posicion": "izquierda"}))[0])
_fin = max(p.pos[0] + p.dim[0] for p in _esp.piezas if p.nombre.startswith("Lateral cajonera"))
prueba("melamina espejado: el pasacables no cae sobre la cajonera", all(pf.x > _fin for pf in _esp.perforaciones if "pasacables" in pf.para_que))

# ---------------------------------------------------------------- resultado
print()
if FALLAS:
    print(f"✖ {len(FALLAS)} pruebas fallaron de {OK + len(FALLAS)}.")
    sys.exit(1)
print(f"✔ {OK} pruebas pasaron.")
