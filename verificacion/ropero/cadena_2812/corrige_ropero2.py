import shutil
from pathlib import Path
f = Path(__file__).parent / "diseno/DISENO_ROPERO.md"; t = f.read_text(encoding="utf-8")
corte = "## 1. Marco (por módulo)"; assert t.count(corte) == 1 and "SEGUNDA REVISIÓN" not in t
v = "cabeza con arandela plana y arandela de presión de 1,6 como máximo en total."
assert t.count(v) == 1
t = t.replace(v, "cabeza con UNA arandela plana de 1,6 y fijador de roscas (líquido) en vez de arandela de presión, que no entra.")
# cuentas
largo = 80 + 1.6 + 6.5; assert 90 - largo >= 1.5 and 6.5 + 90 - largo <= 10
for M in (750, 800, 900, 1200): assert 71 + 0 >= 58 + 13 and 446 - 430 >= 10   # apoyo 20×20 sobre la caja 2: 16 libres
t = t.replace(corte, """## SEGUNDA REVISIÓN (manda sobre todo, también sobre la primera)
1. **Apoyos de ángulo de acero 20×20×3 en vez de escuadritas** (ya no hay escuadritas en el mueble). Bajo cada repisa y bajo el piso de la ropa va un ángulo a cada lado, atornillado al costado con 3 tornillos 4×16: así la tabla se apoya en acero y no cuelga de tornillos. Largo 460 en repisas (y de 110 a 570) y 500 en el piso (y de 60 a 560). El del piso ocupa z de 446 a 466: quedan 16 libres sobre la caja del cajón 2. La tabla se fija con 2 tornillos 4×16 por ángulo, desde abajo.
2. **Tubo de refuerzo 20×20×1,6: largo M − 160**, entre los dos ángulos, centrado en el fondo de la tabla y atornillado a ella con 4×16 cada 250 como máximo (los de las puntas, a 40). Es una costilla: no necesita apoyo propio, la tabla lleva la carga a los ángulos.
3. **Cuenta de la flecha:** luz = M − 118, suma el peso de la tabla (y del tubo) a la carga, melamina E = 1600 dividida por 3,25 por los años. Límite L/150.
4. **Los ángulos a la pared sobresalen 60 sobre H**: es la única pieza que puede pasar de `alto`. Dibújalos con ala de abajo sobre el riel trasero y ala vertical contra la pared (y = 600).
5. **Medidas para dibujar** (de catálogo, SIN COMPROBAR; van en `faltan`): cazoleta Ø35 × 13 dentro de la puerta; base de bisagra 10 × 60 × 50 en el costado, y de 25 a 85; corredera 13 × 500 × 46; horquilla planchuela 3 de 40 × 60; tirador 160 × 12 × 28 hacia afuera, 1 por puerta y 2 por cajón si M = 1200 (1 si es menor); barra con su eje en y = 300, largo M − 124.
6. **Tornillos por módulo:** costado 4,8×32: 4 alturas × 2 postes × 2 costados = 16; techo 4,8×32: 3 adelante y 3 atrás; tapa trasera 4,2×16: todo el borde cada 250 como máximo; bisagra: 2 en la base y 2 en la cazoleta; corredera: 3 en el costado y 3 en la caja, por lado; frente de cajón 4×30: 6; caja de cajón confirmat 7×50: 8 en las esquinas y 8 en el fondo; horquilla: 2. El programa los suma; no copies totales de este papel.
7. La tabla de metros de tubo 20×20 de la sección 5 quedó vieja: que la calcule el programa.

""" + corte)
f.write_bytes(t.encode("utf-8")); shutil.copy2(f, "C:/Users/lmigu/respaldos_muebles/pedidos/DISENO_ROPERO.md"); print("ok")
