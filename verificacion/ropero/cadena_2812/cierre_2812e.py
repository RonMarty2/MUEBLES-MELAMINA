import os, shutil
from pathlib import Path
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
CSV = Path("C:/Users/lmigu/SynologyDrive/OneDrive/UNIFRANZ/1.MATERIAS/_AGENTES/REGISTRO_MEJORAS_AGENTES.csv")


def suma(p, texto, marca, cambios=()):
    t = p.read_bytes().decode("utf-8")
    if marca in t: print("ya estaba", p.name); return
    bak = Path("C:/Users/lmigu/respaldos_muebles/2812_registros"); bak.mkdir(exist_ok=True); shutil.copy2(p, bak / p.name)
    for a, b in cambios:
        assert t.count(a) == 1, a; t = t.replace(a, b)
    nl = "\r\n" if "\r\n" in t else "\n"
    t = t.rstrip("\r\n") + nl + texto.replace("\n", nl) + nl
    tmp = Path(str(p) + ".tmp"); tmp.write_bytes(t.encode("utf-8")); os.replace(tmp, p); print("puesto en", p.name)


suma(C / "skills/probar-como-usuario/pruebas_hechas/muebles.md",
     "- 28-12 noche · ropero 1800 × 600 × 2100, solo los 10 pasos de Nora (1, 3, 5, 7, 8, 9, 10, 13, 14, 15), con el texto plegado cerrado · Inés · 4 sin dudas (5, 9, 13, 14), 6 a medias (1, 3, 7, 8, 10, 15) · después se corrigieron esos 6, incluido el dibujo del espejo que tenía izquierdo y derecho cambiados: NADIE los repasó después · notas: relevos/punto_d05769b1.md",
     "Inés", [("FALTA repasar solo esos 10", "repasados por Inés, línea siguiente")])
suma(C / "skills/verificar-mueble/SKILL.md",
     "- 28-12 · Un dibujo «en espejo» se comprueba parándose adentro del mueble: el costado izquierdo tiene el frente a la izquierda. Los nombres estaban cambiados y la prueba solo miraba alturas; lo destapó una persona simulada. frase_control: «IZQUIERDO Y DERECHO SE COMPRUEBAN PARADO ADENTRO».",
     "PARADO ADENTRO")
suma(CSV, '2026-12-28;verificar-mueble;control;persona simulada (Inés) repasando 10 pasos del ropero;"El dibujo de los costados en espejo tenía izquierdo y derecho cambiados; la prueba miraba alturas y no lados. Ahora test_ropero_dibujos comprueba el lado";IZQUIERDO Y DERECHO SE COMPRUEBAN PARADO ADENTRO', "PARADO ADENTRO")
suma(C / "relevos/punto_d05769b1.md", '''
## 28-12 noche · Repaso de los 10 pasos con Inés (una sola vuelta)
- Sin dudas: 5, 9, 13, 14. A medias: 1, 3, 7, 8, 10, 15. Vio el texto plegado cerrado, como sale en el celular.
- Error real: en el paso 3, «Izquierdo» y «Derecho» estaban cambiados en el dibujo del espejo. Corregido, con prueba fija.
- Aclarado: cuántos costados y para qué módulo, qué parte de la bisagra va al costado, riel de arriba, 150 mm desde cada módulo, marcar con el tubo y taladrar aparte, enganche de la bisagra, retazo de puerta, pernos que unen los módulos.
- Sin tocar (solo incomodan): fibrofácil, un «(6)» suelto en el techo, cuántas cajas y puertas son, 110 mm al centro del tirador.
- Descartado: los 26 mm del cajón están bien (hueco 784, caja 758).
- Instalado; copia y real 14 de 14. Respaldo: respaldos_muebles/2812_antes_ines. La hoja del soldador no cambió. NADIE repasó estos 6 después.''', "Repaso de los 10 pasos con Inés")
suma(C / "copiloto/NOTAS.md", '''
- 28-12 noche · MUEBLES (portátil, 27062971) · Hecho: repaso de 10 pasos con una persona simulada, 4 sin dudas y 6 a medias; corregidos los 6 e instalado. PENDIENTE: nadie los repasó después; lo que espera a Ronald. Relevo: relevos/punto_d05769b1.md''', "repaso de 10 pasos con una persona")
(C / "relevos/punto_27062971.md").write_text('''# MUEBLES (27062971, portátil RON) · 28-12 noche
Los 5 puntos de PADRE y el repaso de los 10 pasos están INSTALADOS. Detalle: última sección de relevos/punto_d05769b1.md.
Nada corriendo. No lanzar otra persona simulada sin que PADRE o Ronald lo pidan.
''', encoding="utf-8")
