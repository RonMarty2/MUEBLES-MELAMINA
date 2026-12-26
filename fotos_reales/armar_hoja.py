"""Arma FOTOS_REALES.html (raiz del proyecto) con las fotos de esta carpeta. Uso: python fotos_reales/armar_hoja.py
Cada foto lleva autor, licencia y enlace. Varias son de uso NO comercial: sirven para uso propio, no para vender ni publicar."""
import html
import json
from pathlib import Path

AQUI = Path(__file__).resolve().parent
# archivo, titulo, que mirar, en que se diferencia del escritorio
HOJA = [
    ("Cómo se suelda el marco", [
        ("soldadura-marco_1.jpg", "Los tubos llegan cortados y se unen por partes", "Arriba, los tubos sueltos. Abajo, dos partes ya soldadas.", "Es de un banquito; tu escritorio es más grande."),
        ("soldando_1.jpg", "El soldador une la esquina", "La escuadra (el triángulo) cuida que la esquina quede recta.", "El tubo es más delgado que el tuyo."),
        ("perno-tubos_1.jpg", "Así se ve la soldadura de cerca", "Es la línea plateada, con forma de escamas, que une los dos metales.", "Es el soporte de una máquina."),
        ("cordon-esmerilado_1.jpg", "Después se lija", "Con un disco se alisa la soldadura para que no raspe.", "El tubo es más delgado que el tuyo."),
        ("pintura-metal_1.jpg", "Al final se pinta", "Un marco de escritorio ya soldado, mientras lo pintan.", "Es recto, sin la parte corta."),
    ]),
    ("Las piezas que no conocías", [
        ("plaquita_1.jpg", "La plaquita", "Mira las chapitas con agujero en las puntas de los tubos. Por ese agujero pasa el tornillo que sujeta la tapa.", "Las tuyas miden 4 × 4 cm y tienen un solo agujero."),
        ("tapon-puesto_1.jpg", "El tapón", "Son las piezas negras de plástico sobre la mesa. La mano está metiendo una. Cierran la punta hueca del tubo.", "Estos son alargados; los tuyos son cuadrados."),
        ("tuerca-inserto_1.jpg", "La tuerca que va dentro de la tapa", "Por fuera se agarra a la madera. Por dentro entra el tornillo.", "Muy ampliada: la real mide poco más de 1 cm."),
        ("pata-regulable_1.jpg", "La pata regulable", "Se enrosca debajo de cada pata. Girándola, sube o baja y el escritorio deja de bailar.", "Estas son hechas en casa; las tuyas se compran."),
    ]),
    ("La tapa y los adornos", [
        ("canto_1.jpg", "El tapacanto", "La tira blanca que tapa el borde de la melamina.", "Tu borde es más ancho, porque la tapa es doble."),
        ("elevador-monitor_1.jpg", "El elevador de monitores", "La tabla levantada, con espacio abajo para guardar cosas.", "Este es de madera; el tuyo sería de melamina."),
    ]),
]
datos = {f["archivo"].split("/")[-1]: f for f in json.loads((AQUI / "FOTOS.json").read_text(encoding="utf-8"))["fotos"]}
e = html.escape
cuerpo = ""
for titulo, fotos in HOJA:
    cuerpo += f"<h2>{e(titulo)}</h2>\n<div class='fotos'>\n"
    for arch, nombre, mira, dif in fotos:
        assert (AQUI / arch).exists(), arch
        f = datos[arch]
        cuerpo += (f"<figure><img src='fotos_reales/{arch}' alt='{e(f['que_se_ve'], True)}'><figcaption><h3>{e(nombre)}</h3><p>{e(mira)}</p>"
                   f"<p class='dif'><strong>En qué se diferencia:</strong> {e(dif)}</p>"
                   f"<p class='de'><a href='{e(f['pagina'], True)}' target='_blank' rel='noopener'>Ver de dónde salió</a> · {e(str(f['autor']))} · {e(str(f['licencia']))}</p></figcaption></figure>\n")
    cuerpo += "</div>\n"
(AQUI.parent / "FOTOS_REALES.html").write_text(f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fotos reales de las piezas</title>
<style>
body {{ margin: 0 auto; max-width: 1100px; padding: 24px; background: #fbfcfb; color: #1c2b2d; font: 17px/1.5 system-ui, sans-serif; }}
h1 {{ margin: 0 0 4px; font-size: 28px; }} h2 {{ margin: 36px 0 12px; font-size: 23px; }} h3 {{ margin: 0 0 4px; font-size: 19px; }} p {{ margin: 0 0 6px; }}
.fotos {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); gap: 24px; }}
figure {{ margin: 0; }} img {{ display: block; width: 100%; height: 320px; object-fit: contain; background: #e6ebe9; border-radius: 6px; }}
figcaption {{ padding-top: 10px; }} .dif {{ color: #4d5f61; }} .de {{ font-size: 14px; color: #4d5f61; }} a {{ color: #0d5b58; }}
</style></head><body>
<h1>Fotos reales de las piezas</h1>
<p>Las tomaron personas que hicieron muebles o piezas parecidas. Ninguna es de tu escritorio: debajo de cada una dice en qué se diferencia y de dónde salió.</p>
{cuerpo}<h2>Lo que no encontré</h2>
<p>Una buena foto de la tuerca ya metida en la tapa, ni de la pata regulable puesta en un tubo. Eso lo verás en el dibujo en 3D, no en foto.</p>
</body></html>
""", encoding="utf-8")
print("OK", sum(len(f) for _, f in HOJA), "fotos")
