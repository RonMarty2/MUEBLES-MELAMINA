import os, shutil
from pathlib import Path
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
CSV = Path("C:/Users/lmigu/SynologyDrive/OneDrive/UNIFRANZ/1.MATERIAS/_AGENTES/REGISTRO_MEJORAS_AGENTES.csv")


def suma(p, texto, marca):
    b = p.read_bytes(); t = b.decode("utf-8")
    if marca in t: print("ya estaba", p.name); return
    shutil.copy2(p, str(p) + ".bak_2812d")
    nl = "\r\n" if "\r\n" in t else "\n"
    t = t.rstrip("\r\n") + nl + texto.replace("\n", nl) + nl
    tmp = Path(str(p) + ".tmp"); tmp.write_bytes(t.encode("utf-8")); os.replace(tmp, p); print("puesto en", p.name)


suma(C / "skills/verificar-mueble/SKILL.md", '''- 28-12 · Cada paso dice su broca, o dice «ninguna», y esa broca está en la compra. Los tornillos que se cruzan dentro de la tabla se calculan: el del fondo sube 32 mm y no puede tocar el de la esquina. frase_control: «NINGÚN PASO SIN SU BROCA».
- 28-12 · La cabeza de un tornillo también ocupa lugar: la del tirador sobresalía detrás del frente y no dejaba apoyar la caja del cajón.
- 28-12 · Si quien arma cree que dos piezas chocan, aunque no choquen, falta un dibujo: el corte de costado que muestra qué va delante del marco.''', "NINGÚN PASO SIN SU BROCA")
suma(CSV, '''2026-12-28;verificar-mueble;control;barrido de agy en los demás muebles y persona simulada armando el ropero;"Los pasos no decían la broca y dos muebles pedían brocas que nadie compraba; ahora lo comprueban test_ropero_dibujos, test_fabricacion y test_sistema";NINGÚN PASO SIN SU BROCA''', "NINGÚN PASO SIN SU BROCA")
suma(C / "relevos/punto_d05769b1.md", '''
## 28-12 17:40 · Segundo encargo de PADRE: 5 puntos INSTALADOS (sesión 27062971)
- 14 de 14 pruebas, también test_cuarto (el tiempo ya no falla). Respaldo: C:/Users/lmigu/respaldos_muebles/2812_antes_tarde. Medidas y fuentes: MUEBLES-MELAMINA/AI_OPERATING_SYSTEM/15.
- Barra 20 mm más abajo (52 libres): hoja del ropero versión 5. Hoja de ferretería del escritorio de metal, versión 3.
- Nora (persona nueva): 6 pasos sin dudas, 10 a medias. Se agregaron los datos que pidió; NADIE volvió a repasar.
- Escritorio y ropero antiguos de melamina: aviso NO PERFORAR TODAVÍA. Falta la broca del confirmat con hoja de fabricante, y tiradores, corte uñero, barral, rinconeras y rieles.
- BARRIDO, SIN CORREGIR (menores): diámetro del agujero de las tapas de pata en la hoja del escritorio de metal (compras.js); generador_instrucciones.py: pasacables del escritorio antiguo, casquillos del de metal, y su guía de armado no lleva el aviso.
- Se marca con la pieza en la mano: tirador, corredera, ajuste de la bisagra. La corredera de fábrica pide cabeza redonda y aquí va plana: comprobar que no roce.
- Cadena: Temp/muebles_cuarto/p2c.py, los construir_*.py, y luego instala2.py.
- Espera a Ronald: Me interesa, precio del soldador, tres monitores. Nada se compra ni se suelda.''', "28-12 17:40 · Segundo encargo")
suma(C / "copiloto/NOTAS.md", '''
- 28-12 17:40 · MUEBLES (portátil, 27062971) · Hecho: 5 puntos de PADRE instalados (brocas, tornillos, barra más baja, aviso en los antiguos, pruebas del barrido). PENDIENTE: otro repaso de los dibujos, tres detalles menores del barrido y lo que espera a Ronald. Relevo: relevos/punto_d05769b1.md''', "5 puntos de PADRE instalados")
(C / "relevos/punto_27062971.md").write_text('''# MUEBLES (27062971, portátil RON) · 28-12 17:40
Todo lo pedido por PADRE está INSTALADO. Detalle y pendientes: última sección de relevos/punto_d05769b1.md.
agy en curso: nada. Las dos entregas de agy de hoy, revisadas y registradas.
Siguiente, si se pide: otro repaso de los dibujos con una persona nueva y los tres detalles menores del barrido.
''', encoding="utf-8")
