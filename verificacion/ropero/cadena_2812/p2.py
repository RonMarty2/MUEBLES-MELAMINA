"""Punto 2: los dibujos por paso dentro de «Armar». Corre toda la cadena (p1p3 -> p1p3b -> p2)."""
import shutil, p1p3b
from p1p3 import cambia, N, B, P
for n in ["software/app/plano_fuente.html", "software/app/construir_plano.py", "software/app/armado.js"]:
    if not (B / n).exists(): (B / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, B / n)
    shutil.copy2(B / n, N / n)
cambia("app/plano_fuente.html", [("__REPISAS_METAL__\n", "__REPISAS_METAL__\n__ARMADO__\n__ROPERO_DIBUJOS__\n")])
cambia("app/construir_plano.py", [
    ('REPISAS_METAL = APP / "repisas_metal.js"\n', 'REPISAS_METAL = APP / "repisas_metal.js"\nARMADO = APP / "armado.js"\nROPERO_DIBUJOS = APP / "ropero_dibujos.js"\n'),
    ('        "__PLANO_PANTALLA_JS__": PLANO', '        "__ARMADO__": ARMADO.read_text(encoding="utf-8"),\n        "__ROPERO_DIBUJOS__": ROPERO_DIBUJOS.read_text(encoding="utf-8"),\n        "__PLANO_PANTALLA_JS__": PLANO'),
])
cambia("app/plano_pantalla.js", [
    ('''    const bHacer = document.createElement("div");
    bHacer.className = "paso-bloque";
    bHacer.innerHTML = `<h3>Qué hacer</h3>`;
''', '''    // Primero el dibujo con sus milímetros; el texto queda plegado debajo (28-12)
    const dibujos = info.tipo === "ropero" && typeof RoperoDibujos !== "undefined" ? RoperoDibujos.paso(despiece, idx) : [];
    if (dibujos.length) {
      const caja = document.createElement("div");
      caja.className = "paso-dibujos";
      caja.innerHTML = dibujos.map(x => `<figure><figcaption>${esc(x.titulo)}</figcaption>${x.svg}</figure>`).join("");
      card.appendChild(caja);
    }

    const bHacer = document.createElement(dibujos.length ? "details" : "div");
    bHacer.className = "paso-bloque";
    bHacer.innerHTML = dibujos.length ? "<summary>Leer el paso con palabras</summary>" : "<h3>Qué hacer</h3>";
'''),
])
with open(N / "software/app/plano.css", "a", encoding="utf-8") as f:
    f.write('''
/* 28-12: dibujos de cada paso */
.paso-dibujos { display: grid; gap: 16px; margin: 0 0 14px; }
.paso-dibujos figure { margin: 0; }
.paso-dibujos figcaption { font-weight: 700; margin-bottom: 6px; }
.paso-dibujos svg { display: block; width: 100%; max-width: 420px; height: auto; background: #fff; border: 1px solid var(--linea); border-radius: var(--radio); }
.paso-bloque summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 700; text-decoration: underline; }
''')
print("punto 2 puesto")
