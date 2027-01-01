# -*- coding: utf-8 -*-
"""Navegador de UN usuario simulado: muestra solo lo que esa persona tiene a la vista y guarda cada paso como prueba.
La pagina queda abierta entre pasos (no se pierde lo respondido). Idea de synthetic-user-harness (MIT); codigo propio.
  python usuario.py <id> abrir <archivo o URL> --aparato celular|pc --salida <carpeta>
  python usuario.py <id> ver | bajar | subir | atras
  python usuario.py <id> tocar <numero de la lista>          python usuario.py <id> escribir <numero> "texto"
  python usuario.py <id> arrastrar <numero> <valor>          (deslizadores)
  python usuario.py <id> fin completo|abandono|fallo "nota"  (cierra el navegador)
Solo en paginas nuestras. Nunca compra, crea cuentas ni envia mensajes."""
import ctypes, json, os, pathlib, re, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
BASE = os.path.join(tempfile.gettempdir(), "usuarios_simulados")
APARATOS = {"celular": (390, 844), "pc": (1366, 768)}
VETADO = re.compile(r"whatsapp|pagar|(?<!qu. )comprar|enviar|eliminar|borrar cuenta|crear cuenta|suscrib", re.I)
MIRAR = r"""() => {
  const H = innerHeight, W = innerWidth, dentro = r => r.width > 1 && r.height > 1 && r.bottom > 4 && r.top < H - 4 && r.right > 4 && r.left < W - 4;
  const visto = (e, r) => { if (!dentro(r) || (e.checkVisibility && !e.checkVisibility({checkOpacity: true, checkVisibilityCSS: true}))) return false;
    const x = Math.min(W - 2, Math.max(1, (Math.max(r.left, 0) + Math.min(r.right, W)) / 2)), y = Math.min(H - 2, Math.max(1, (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2));
    const t = document.elementFromPoint(x, y); return !t || e.contains(t) || t.contains(e); };
  document.querySelectorAll('[data-us]').forEach(e => e.removeAttribute('data-us'));
  const textos = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let ultimo = null;
  while (w.nextNode()) { const n = w.currentNode, p = n.parentElement; if (!n.data.trim() || !p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.tagName)) continue;
    const g = document.createRange(); g.selectNodeContents(n); if (!visto(p, g.getBoundingClientRect())) continue;
    const b = p.closest('p,li,h1,h2,h3,h4,button,a,td,th,label,figcaption,div,section') || p;
    if (b === ultimo) textos[textos.length - 1] += n.data; else textos.push(n.data); ultimo = b; }
  const cosas = []; let i = 0;
  document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[role=tab],[role=slider],[role=radio],[role=checkbox],[onclick],[tabindex="0"]').forEach(e => {
    if (!visto(e, e.getBoundingClientRect())) return; e.setAttribute('data-us', ++i);
    const nom = (e.innerText || e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].innerText) || e.placeholder || e.title || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 90);
    cosas.push({n: i, tipo: (e.type || e.getAttribute('role') || e.tagName).toLowerCase(), nombre: nom || '(sin nombre)', apagado: !!e.disabled, marcado: !!(e.checked || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-pressed') === 'true')}); });
  const d = document.scrollingElement;
  return {texto: textos.map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'), cosas, falta: Math.max(0, Math.round(d.scrollHeight - d.scrollTop - H)), sesale: d.scrollWidth > W + 2, titulo: document.title};
}"""


CAJA = r"""() => { let m = null, a = innerWidth * innerHeight * 0.2;
  document.querySelectorAll('main,section,article,div').forEach(e => { if (e.scrollHeight < e.clientHeight + 9 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) return;
    const r = e.getBoundingClientRect(), s = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    if (s > a) { a = s; m = {x: (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2, y: (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2, falta: Math.max(0, Math.round(e.scrollHeight - e.scrollTop - e.clientHeight))}; } });
  return m; }"""


def rutas(quien):
    if not re.fullmatch(r"[\w-]{1,40}", quien):
        sys.exit("El id lleva solo letras, numeros y guiones.")
    d = os.path.join(BASE, quien)
    return d, os.path.join(d, "estado.json")


def leer(quien):
    try:
        with open(rutas(quien)[1], encoding="utf-8") as f:
            return json.load(f)
    except OSError:
        sys.exit("Ese usuario no tiene la pagina abierta: empieza con «abrir».")


def guardar(quien, e):
    with open(rutas(quien)[1], "w", encoding="utf-8") as f:
        json.dump(e, f, ensure_ascii=False)


def abrir(quien, destino, aparato, salida):
    d, est = rutas(quien)
    if os.path.exists(est):
        sys.exit("Ese usuario ya esta abierto: usa «fin» antes, u otro id.")
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    os.makedirs(os.path.join(salida, quien), exist_ok=True)
    chrome = next((c for c in (os.path.join(os.environ.get(v, ""), r"Google\Chrome\Application\chrome.exe")
                               for v in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA")) if os.path.exists(c)), None)
    if not chrome:
        sys.exit("No encontre Chrome en esta PC.")
    an, al = APARATOS[aparato]
    p = subprocess.Popen([chrome, "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run", "--mute-audio", "--remote-debugging-port=0",
                          "--user-data-dir=" + os.path.join(d, "perfil"), "--window-size=%d,%d" % (an, al), "about:blank"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=0x08000000)   # sin ventana
    marca = os.path.join(d, "perfil", "DevToolsActivePort")
    limite = time.time() + 90   # 27-12: con la PC al 100 %, en prioridad baja y con 20 s no abria nunca; se baja recien al abrir
    while time.time() < limite and p.poll() is None:
        if os.path.exists(marca) and open(marca).read().strip():
            break
        time.sleep(0.2)
    else:
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(p.pid)], capture_output=True, creationflags=0x08000000)
        sys.exit("Chrome no abrio en 90 s (la PC puede estar muy cargada). No quedo nada abierto: no hace falta «fin»; espera y repite «abrir».")
    url = destino if re.match(r"https?://", destino) else pathlib.Path(destino).resolve().as_uri()
    e = {"pid": p.pid, "puerto": open(marca).read().split()[0], "aparato": aparato, "salida": os.path.abspath(salida), "paso": 0, "url": url}
    guardar(quien, e)
    return e


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    quien, orden, a = sys.argv[1], sys.argv[2], sys.argv[3:]

    def opcion(n, por_defecto):
        return a[a.index(n) + 1] if n in a else por_defecto

    if orden == "abrir":
        if opcion("--aparato", "celular") not in APARATOS:
            sys.exit("--aparato: celular o pc")
        e = abrir(quien, a[0], opcion("--aparato", "celular"), opcion("--salida", os.path.join(BASE, "_salida")))
    else:
        e = leer(quien)
    carpeta = os.path.join(e["salida"], quien)
    nota = {"hora": time.strftime("%H:%M:%S"), "orden": orden, "datos": a[1:] if orden == "abrir" else a}
    with sync_playwright() as pw:
        nav = pw.chromium.connect_over_cdp("http://127.0.0.1:" + e["puerto"])
        ctx = nav.contexts[0]
        pag = ctx.pages[-1]
        an, al = APARATOS[e["aparato"]]
        cdp = ctx.new_cdp_session(pag)
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": an, "height": al, "deviceScaleFactor": 1, "mobile": e["aparato"] == "celular"})
        errores = []
        pag.on("pageerror", lambda x: errores.append(str(x)[:200]))
        aviso = ""
        if orden == "abrir":
            pag.goto(e["url"], wait_until="load", timeout=60000)
            k32 = ctypes.windll.kernel32
            asa = k32.OpenProcess(0x0200, False, e["pid"])
            k32.SetPriorityClass(asa, 0x00004000)
            k32.CloseHandle(asa)
        elif orden in ("tocar", "escribir", "arrastrar"):
            el = pag.locator('[data-us="%d"]' % int(a[0]))
            if el.count() != 1:
                aviso = "Ese numero ya no esta a la vista: usa «ver»."
            else:
                nombre = el.evaluate("e => (e.innerText || e.getAttribute('aria-label') || e.value || '') + ' ' + (e.href || '')")
                nota["sobre"] = nombre[:120]
                try:
                    if orden == "tocar" and VETADO.search(nombre):
                        aviso = "FRENADO: ese boton enviaria, compraria o borraria algo. Anota que harias y sigue."
                    elif orden == "tocar":
                        el.click(timeout=25000)
                    elif orden == "escribir":
                        el.fill(a[1], timeout=25000)
                    else:
                        el.evaluate("(e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }", a[1])
                except Exception as x:
                    aviso = "NO FUNCIONO: " + str(x).splitlines()[0][:160]
        elif orden in ("bajar", "subir"):
            caja = pag.evaluate(CAJA) or {"x": an / 2, "y": al / 2}
            pag.mouse.move(caja["x"], caja["y"])
            pag.mouse.wheel(0, int(al * 0.4) * (1 if orden == "bajar" else -1))
        elif orden == "atras":
            pag.go_back(timeout=10000)
        elif orden == "fin":
            nota["resultado"] = a[0] if a else ""
        elif orden != "ver":
            sys.exit("No conozco «%s».\n%s" % (orden, __doc__))
        pag.wait_for_timeout(700)
        v = pag.evaluate(MIRAR)
        v["falta"] = max(v["falta"], (pag.evaluate(CAJA) or {"falta": 0})["falta"])
        e["paso"] += 1
        foto = os.path.join(carpeta, "%03d.jpg" % e["paso"])
        pag.screenshot(path=foto, type="jpeg", quality=70)
        nota.update(paso=e["paso"], foto=os.path.basename(foto), aviso=aviso, errores=errores, texto=v["texto"], se_sale=v["sesale"])
        with open(os.path.join(carpeta, "pasos.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps(nota, ensure_ascii=False) + "\n")
        guardar(quien, e)
        if orden == "fin":
            try:
                nav.new_browser_cdp_session().send("Browser.close")
            except Exception:
                pass
    if orden == "fin":
        os.remove(rutas(quien)[1])
        print("Cerrado. Pruebas en", carpeta)
        return
    print("PASO %d · %s · foto: %s" % (e["paso"], v["titulo"], foto))
    if aviso:
        print("!!", aviso)
    if errores:
        print("!! La pagina dio un error:", errores[0])
    if v["sesale"]:
        print("!! La pagina se sale del ancho de la pantalla.")
    print("--- LO QUE SE VE\n" + v["texto"][:5000])
    print("--- LO QUE SE PUEDE TOCAR")
    for c in v["cosas"]:
        print("%d. [%s] %s%s%s" % (c["n"], c["tipo"], c["nombre"], " (apagado)" if c["apagado"] else "", " (marcado)" if c["marcado"] else ""))
    print("--- Más abajo:", "hay más (%d px)" % v["falta"] if v["falta"] > 8 else "nada")


if __name__ == "__main__":
    main()
