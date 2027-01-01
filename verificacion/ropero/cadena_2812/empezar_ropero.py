import json, os, shutil, time
from pathlib import Path
B = Path(__file__).parent; P = Path("C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA"); C = Path("C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL")
D = B / "diseno"; D.mkdir(exist_ok=True)
shutil.copytree(P / "software", D / "software", dirs_exist_ok=True)
(D / "AI_OPERATING_SYSTEM").mkdir(exist_ok=True)
shutil.copy2(P / "AI_OPERATING_SYSTEM/14_RESPUESTAS_DEL_EXPERTO.md", D / "AI_OPERATING_SYSTEM")
shutil.copy2(B / "PEDIDO_REPISAS.md", "C:/Users/lmigu/respaldos_muebles/pedidos/PEDIDO_REPISAS.md")
f = C / "monitor/avance/resumen_MUEBLES.json"; d = json.loads(f.read_text(encoding="utf-8"))
d["falta"] = "Se está diseñando la estructura de acero del ropero y las escuadras de las repisas. Después hay que comprobarlas."
d["hora"] = time.strftime("%H:%M del %d-%m")
t = Path(str(f) + ".tmp"); t.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8"); os.replace(t, f)
r = C / "relevos/punto_d05769b1.md"; x = r.read_text(encoding="utf-8").splitlines()
x = ["EN CURSO (27-12, 19:20): Ronald autorizó ayudantes Sonnet («NO IMPORTA, QUE USE CLAUDE SONNET», por PADRE). Dos subagentes DISEÑAN, sin código: Temp\\muebles_cuarto\\diseno\\DISENO_ROPERO.md y DISENO_REPISAS.md. Falta: revisar sus cuentas, experto-fabricacion y verificar-mueble, después el código en copia. Pedidos: respaldos_muebles\\pedidos." if l.startswith("SIGUE: ropero") else l for l in x]
r.write_text("\n".join(x) + "\n", encoding="utf-8"); print("ok")
