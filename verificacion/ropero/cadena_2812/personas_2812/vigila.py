# regula cada navegador de usuario simulado (un regulador por navegador); termina solo a los 90 min
import sys,time,json,glob,os,tempfile,threading
sys.path.insert(0,r"C:\Users\lmigu\SynologyDrive\_AGENTES_CENTRAL\herramientas"); sys.stdout.reconfigure(encoding="utf-8")
import regulador_pc
vistos=set(); fin=time.time()+5400
while time.time()<fin and not os.path.exists("PARAR"):
    for f in glob.glob(os.path.join(tempfile.gettempdir(),"usuarios_simulados","*","estado.json")):
        try: pid=json.load(open(f,encoding="utf-8"))["pid"]
        except Exception: continue
        if pid not in vistos:
            vistos.add(pid); print("regulando",pid,f,flush=True)
            threading.Thread(target=regulador_pc.regular,args=([pid],),daemon=True).start()
    time.sleep(2)
