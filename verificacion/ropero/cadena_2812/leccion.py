import re, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
f = C / "skills/verificar-mueble/SKILL.md"; t = f.read_text(encoding="utf-8")
if "27-12 · Ropero y repisas" not in t:
    resp = Path("C:/Users/lmigu/respaldos_muebles/verificar-mueble_SKILL_antes_2712.md")
    if not resp.exists(): resp.write_text(t, encoding="utf-8")
    t = t.rstrip() + """

## 27-12 · Ropero y repisas: lo que las pruebas en verde no vieron
- Un taco recibe tirón Y peso a la vez: se suman las dos fuerzas (con 3 tacos parecía bien; juntas pasaban el tope y fueron 5).
- La melamina cede con los años: la cuenta de cuánto se dobla va con carga permanente, no solo del primer día.
- El largo del perno se cuenta con tuerca y arandelas. Un tornillo de 16 no cruza un tubo de 20: se pide agujero grande abajo y chico arriba.
- Se ancla a la pared apenas está el marco, antes de costados y techo: pesa poco y entra el taladro.
- Las medidas que lee el taller salen calculadas de las piezas, nunca escritas a mano: al corregir un hueco escribí «media luna» suponiendo dónde empezaba la tabla y estaba mal.
- Después de corregir lo que dijo el revisor aparte, se le pasa OTRA vez: la segunda pasada encontró el error que metió la corrección. frase_control: «LO CORREGIDO VUELVE AL REVISOR».
"""
    f.write_text(t, encoding="utf-8")
r = next(C.parent.glob("**/_AGENTES/REGISTRO_MEJORAS_AGENTES.csv"), None) if len(sys.argv) > 1 else None
print("lección escrita", len(t.encode()))
