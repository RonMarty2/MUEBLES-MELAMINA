import os, shutil
from pathlib import Path
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
CSV = Path("C:/Users/lmigu/SynologyDrive/OneDrive/UNIFRANZ/1.MATERIAS/_AGENTES/REGISTRO_MEJORAS_AGENTES.csv")


def suma(p, texto, marca):
    b = p.read_bytes(); t = b.decode("utf-8")
    if marca in t: print("ya estaba", p.name); return
    shutil.copy2(p, str(p) + ".bak_2812c")
    nl = "\r\n" if "\r\n" in t else "\n"
    t = t.rstrip("\r\n") + nl + texto.replace("\n", nl) + nl
    tmp = Path(str(p) + ".tmp"); tmp.write_bytes(t.encode("utf-8")); os.replace(tmp, p); print("puesto en", p.name)


suma(C / "skills/verificar-mueble/SKILL.md", '''- 28-12 · Toda medida dice desde qué pieza EN LA MANO se mide y a qué punto llega. Las bisagras estaban «de 25 a 85 desde el frente» del ropero armado; en la mesa solo está la tabla, que empieza 20 mm más atrás: habrían quedado corridas 2 cm. frase_control: «SE MIDE DESDE LO QUE HAY EN LA MESA».
- 28-12 · Cada agujero y cada hueco tiene quién lo hace y está pedido en su lista. Los 12 huecos de 35 mm de las bisagras no estaban pedidos a nadie, y ninguna prueba lo veía. frase_control: «CADA HUECO TIENE DUEÑO Y ESTÁ PEDIDO».
- 28-12 · Lo que se cuelga o se saca también ocupa lugar: medir la percha contra la repisa Y contra el tubo de abajo de la repisa.''', "SE MIDE DESDE LO QUE HAY EN LA MESA")
suma(CSV, '''2026-12-28;verificar-mueble;regla;personas simuladas armando el ropero solo con dibujos;"Las bisagras se medían desde el frente del ropero armado y no desde la tabla: 2 cm de error al armar";SE MIDE DESDE LO QUE HAY EN LA MESA
2026-12-28;verificar-mueble;regla;personas simuladas armando el ropero solo con dibujos;"Los 12 huecos de 35 mm de las bisagras no estaban pedidos a nadie; ahora van en la lista de la maderera, con prueba";CADA HUECO TIENE DUEÑO Y ESTÁ PEDIDO''', "SE MIDE DESDE LO QUE HAY EN LA MESA")
suma(C / "relevos/punto_d05769b1.md", '''
## 28-12 11:00 · Los 4 puntos de PADRE, INSTALADOS (sesión 27062971)
- 1 agujeros, U y tapas: hoja del ropero versión 4; cuentas y fuentes en MUEBLES-MELAMINA/AI_OPERATING_SYSTEM/15_AGUJEROS_DEL_SOLDADOR.md. 2 dibujos por paso (agy, 3 vueltas): software/app/ropero_dibujos.js. 3 hoja de repisas versión 3. 4 elegir mueble en Mi cuarto.
- Repasaron 5 personas simuladas nuevas (Julio, Teo, Ramiro, Lucía, Omar). Los tres soldadores dan precio. Omar: 5 pasos solo, 11 a medias.
- Fallas reales encontradas y corregidas: bisagras medidas desde el frente equivocado; 12 huecos de 35 sin pedir. Las últimas correcciones (huecos, percha, rótulos) NO las repasó otra persona.
- FALTA DEFINIR, sin inventar: lugar de los confirmat, de los 6 tornillos del frente de cajón, de los 3 del techo y de los agujeros del tirador; cómo se separa y encaja la corredera; broca por paso.
- FALTA COMPROBAR de verdad: percha bajo el tubo de la repisa (32 mm); muestra del soldador; regla vieja P-01 del confirmat (broca 4,5) en el escritorio de melamina antiguo.
- REPETIR con la PC libre: tests/test_cuarto.js (tiempo 1,0 a 1,2 s, tope 1 s; el archivo no cambió).
- Respaldo: C:/Users/lmigu/respaldos_muebles/2812_antes_punto1. Cadena: Temp/muebles_cuarto/p2c.py y luego instala2.py.
- Sigue esperando a Ronald (no insistir): marcar Me interesa, precio del soldador, si van tres monitores. Nada se compra ni se suelda.''', "28-12 11:00 · Los 4 puntos")
suma(C / "copiloto/NOTAS.md", '''
- 28-12 11:00 · MUEBLES (portátil, 27062971) · Hecho: los 4 puntos de PADRE instalados (hoja del ropero v4, repisas v3, dibujos por paso, elegir mueble). PENDIENTE: ubicar tornillos de cajones y techo, probar una percha, y lo que ya espera a Ronald. Relevo: relevos/punto_d05769b1.md''', "los 4 puntos de PADRE instalados")
