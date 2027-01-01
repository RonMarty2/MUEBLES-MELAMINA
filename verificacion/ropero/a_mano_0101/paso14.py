"""Paso 14: lo del tirador, también en el dibujo. Luego deja la propuesta junta, sin instalar."""
import shutil
from pathlib import Path
W = Path(__file__).parent; N = W / "diseno"
def cambia(f, pares):
    q = N / f; s = q.read_bytes().decode("utf-8"); nl = "\r\n" if "\r\n" in s else "\n"; s = s.replace("\r\n", "\n")
    for a, b in pares:
        assert s.count(a) == 1, (f, s.count(a), a); s = s.replace(a, b)
    q.write_bytes(s.replace("\n", nl).encode("utf-8"))
L = '    d3 += txt(W3 / 2, 188, `Primero el tirador, atornillado desde atrás`, fs3, "middle", "rd-txt-sub");\n'
cambia("software/app/ropero_dibujos.js", [("W3 = 400, H3 = 200, fs3 = 15;\n    let d3 = \"\";\n    d3 += rect(108, 26, 36, 114", "W3 = 400, H3 = 248, fs3 = 15;\n    let d3 = \"\";\n    d3 += rect(108, 26, 36, 114"),
 (L, L + '    d3 += txt(W3 / 2, 212, "Sus agujeros: mide en el que compraste,", fs3, "middle", "rd-txt");\n    d3 += txt(W3 / 2, 234, "de centro a centro de sus dos tornillos", fs3, "middle", "rd-txt");\n')])
