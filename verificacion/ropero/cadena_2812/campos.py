import shutil
from pathlib import Path
D = Path(__file__).parent
A = D / "diseno/software/app"


def cambia(n, pares):
    r = D / (n + ".antes_2812")
    if not r.exists():
        shutil.copy2(A / n, r)
    s = r.read_bytes().decode("utf-8")
    crlf = "\r\n" in s
    s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (n, s.count(a), a[:80])
        s = s.replace(a, b)
    (A / n).write_bytes((s.replace("\n", "\r\n") if crlf else s).encode("utf-8"))


cambia("cuarto_pantalla.js", [
    ('  function crearCampoCm(', '''  // 28-12: al pasar de un casillero a otro, el redibujado borraba lo que se escribía en el segundo.
  // La medida se guarda al instante; los casilleros se redibujan cuando ya no se escribe en ninguno.
  let escribiendo = false, punteroAbajo = false, faltaRedibujar = false;
  document.addEventListener("pointerdown", () => { punteroAbajo = true; }, true);
  ["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { punteroAbajo = false; }, true));
  $("vista-cuarto").addEventListener("focusout", () => { if (faltaRedibujar) redibujarAlSalir(); });

  function redibujarAlSalir() {
    faltaRedibujar = true;
    setTimeout(() => {
      if (!faltaRedibujar) return;
      if (punteroAbajo) { redibujarAlSalir(); return; }
      const cont = $("vista-cuarto"), foco = document.activeElement;
      if (cont.contains(foco) && foco.classList.contains("input-cm")) return;   // al salir de ese casillero, focusout vuelve a llamar
      if (pantallaActiva !== "cuarto") { faltaRedibujar = false; return; }
      const controles = () => [...cont.querySelectorAll("input, select, button")];
      const i = controles().indexOf(foco);
      renderVistaCuarto();
      if (i >= 0 && controles()[i]) controles()[i].focus({ preventScroll: true });
    }, 30);
  }

  function crearCampoCm('''),
    ('aplicar(cm(valorMm) - 5)', 'aplicar(Number(input.value) - 5)'),
    ('aplicar(cm(valorMm) + 5)', 'aplicar(Number(input.value) + 5)'),
    ('input.addEventListener("change", () => aplicar(input.value));', '''input.addEventListener("change", () => {
      escribiendo = true;
      try { aplicar(input.value); } finally { escribiendo = false; }
    });'''),
    ('''    const cont = $("vista-cuarto");
    cont.innerHTML = "";
''', '''    const cont = $("vista-cuarto");
    faltaRedibujar = false;
    cont.innerHTML = "";
'''),
    ('''    if (estado.esEjemplo) {
      const av = document.createElement("p");''', '''    const avisos = document.createElement("div");
    cont.appendChild(avisos);
    const pintarAvisos = () => {
    avisos.innerHTML = "";
    if (estado.esEjemplo) {
      const av = document.createElement("p");'''),
    ('      cont.appendChild(av);\n', '      avisos.appendChild(av);\n'),
    ('      cont.appendChild(cajaErr);\n    }\n    $("btn-necesito").disabled = errores.length > 0;\n', '      avisos.appendChild(cajaErr);\n    }\n    $("btn-necesito").disabled = errores.length > 0;\n    };\n    pintarAvisos();\n'),
    ('''      marcarCambio();
      renderVistaCuarto();
      reconstruirEscena(null);
    };''', '''      marcarCambio();
      if (escribiendo) { pintarAvisos(); redibujarAlSalir(); }
      else renderVistaCuarto();
      reconstruirEscena(null);
    };'''),
])
print("campos puestos")
