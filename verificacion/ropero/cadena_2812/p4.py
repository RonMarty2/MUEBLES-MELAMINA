"""Punto 4: elegir qué mueble ver primero en «Mi cuarto». Parte de lo instalado."""
import shutil
from pathlib import Path
D = Path(__file__).parent; N = D / "diseno/software"; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA/software"); B = D / "base_p1/software"
for n in ["app/cuarto_pantalla.js", "tests/ver_campos_cuarto.py"]:
    if not (B / n).exists():
        (B / n).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(P / n, B / n)
    shutil.copy2(B / n, N / n)
p = N / "app/cuarto_pantalla.js"; s = p.read_bytes().decode("utf-8"); crlf = "\r\n" in s; s = s.replace("\r\n", "\n")
a = s.index('    const selector = document.createElement("div");\n    selector.className = "selector-tipo";')
b = s.index("    cont.appendChild(selector);\n", a) + len("    cont.appendChild(selector);\n")
s = s[:a] + '''    cont.appendChild(selectorMueble(() => {
      propuestaActivaId = null;
      renderVistaPropuestas();
    }));
''' + s[b:]


def uno(x, y):
    global s
    assert s.count(x) == 1, (s.count(x), x); s = s.replace(x, y)


uno('  function renderVistaPropuestas() {\n', '''  // El mismo selector en «Tu cuarto» y en «Propuestas»: lo que se elige en una vale en la otra
  function selectorMueble(alElegir) {
    const selector = document.createElement("div");
    selector.className = "selector-tipo";
    selector.setAttribute("role", "group");
    selector.setAttribute("aria-label", "Mueble que quieres ver");
    const botones = [["escritorio", "Escritorio"], ["ropero", "Ropero"], ["repisas", "Repisas"]].map(([tipo, etiqueta]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-tipo";
      btn.textContent = etiqueta;
      btn.addEventListener("click", () => { tipoPropuesta = tipo; marcar(); alElegir(); });
      selector.appendChild(btn);
      return [tipo, btn];
    });
    const marcar = () => botones.forEach(([tipo, btn]) => btn.setAttribute("aria-pressed", tipo === tipoPropuesta ? "true" : "false"));
    marcar();
    return selector;
  }

  function nombrarBoton() {
    $("btn-necesito").textContent = { escritorio: "Ver escritorios", ropero: "Ver roperos", repisas: "Ver repisas" }[tipoPropuesta];
  }

  function renderVistaPropuestas() {
''')
uno('''    h1.textContent = "Tu cuarto";
    cont.appendChild(h1);
''', '''    h1.textContent = "Tu cuarto";
    cont.appendChild(h1);

    const quiero = document.createElement("p");
    quiero.textContent = "¿Qué mueble quieres ver primero?";
    cont.appendChild(quiero);
    cont.appendChild(selectorMueble(nombrarBoton));
    nombrarBoton();
''')
p.write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))
print("punto 4 puesto")
