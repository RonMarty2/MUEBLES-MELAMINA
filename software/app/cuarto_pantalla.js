const CuartoPantalla = (() => {
  "use strict";

  const CLAVE_STORAGE = "mi_cuarto_v1";
  const PARED_A_LETRA = { norte: "A", este: "B", sur: "C", oeste: "D" };
  const LETRA_A_PARED = { A: "norte", B: "este", C: "sur", D: "oeste" };
  const PAREDES = ["norte", "este", "sur", "oeste"];

  const RECETA_BASE = {
    dimensiones: { ancho: 2000, profundidad: 800, alto: 750 },
    tapa: { tipo: "doble_18" },
    material: { color: "Roble" },
    pasacables: { cantidad: 2, diametro: 60 },
    bandeja: true,
    brazo: { lado: "der", largo: 1200, fondo: 600 },
  };

  const EXTRAS_ACTUAL = { estiloX: true, estante: true, elevador: true, led: true };

  function obtenerCuartoMod() {
    return typeof Cuarto !== "undefined" ? Cuarto : require("./cuarto.js");
  }

  function obtenerFabricacionMod() {
    return typeof Fabricacion !== "undefined" ? Fabricacion : require("./fabricacion.js");
  }

  // La marca va con ESE mueble en ESE lugar: si cambia el cuarto, no pasa a otro.
  function conMarcaPropia(res) {
    return { ...res, propuestas: res.propuestas.map(p => ({ ...p, id: [p.tipo, p.ancho, p.fondo, p.alto, p.pared, p.desde].join("-") })) };
  }

  function clonar(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function piezasEscritorioSimple(ancho, fondo, alto) {
    const piezas = [
      { nombre: "Tapa", material: "melamina", pos: [0, 0, alto - 36], dim: [ancho, fondo, 36] },
    ];
    const hPata = Math.max(100, alto - 36);
    const coords = [
      [0, 0],
      [ancho - 40, 0],
      [0, fondo - 40],
      [ancho - 40, fondo - 40],
    ];
    coords.forEach(([x, y], idx) => {
      piezas.push({
        nombre: `Pata ${idx + 1}`,
        material: "metal",
        pos: [x, y, 0],
        dim: [40, 40, hPata],
      });
    });
    return piezas;
  }

  function piezasDe(puesto) {
    if (!puesto || typeof puesto !== "object") return [];
    const ancho = puesto.ancho || 1200;
    const fondo = puesto.fondo || 600;
    const alto = puesto.alto || 750;

    // El mismo mueble que se fabrica: sale de sus motores.
    const motor = puesto.tipo === "ropero" ? (typeof RoperoMetal !== "undefined" ? RoperoMetal : require("./ropero_metal.js"))
      : puesto.tipo === "repisas" ? (typeof RepisasMetal !== "undefined" ? RepisasMetal : require("./repisas_metal.js")) : null;
    if (motor) return motor.despiece({ ancho, fondo, alto }).piezas.filter(p => p.pos && p.dim);

    const esActual = puesto.id === "actual" || Boolean(puesto.brazo);
    const receta = {
      dimensiones: { ancho, profundidad: fondo, alto },
      tapa: { ...RECETA_BASE.tapa },
      material: { ...RECETA_BASE.material },
      pasacables: { cantidad: puesto.brazo ? 3 : 2, diametro: 60 },
      bandeja: true,
      brazo: puesto.brazo ? { ...puesto.brazo } : null,
    };

    try {
      const fab = obtenerFabricacionMod();
      // El mismo dibujo que abre «Fabricar»: con X y malla donde ese tamaño está comprobado.
      const extras = esActual ? EXTRAS_ACTUAL : (enlaceFabricar(puesto) ? { estiloX: true } : {});
      const d = fab.despiece(receta, extras);
      if (d && Array.isArray(d.piezas) && d.piezas.length > 0) {
        return d.piezas.filter(p => p && (p.puntos || (p.pos && p.dim)));
      }
    } catch (_) {
      // Si el motor falla con medidas fuera de rango, se usan cajas simples.
    }
    return piezasEscritorioSimple(ancho, fondo, alto);
  }

  function transformarPunto(pt, puesto, cuarto) {
    const [lx, ly, lz] = pt;
    const pBase = Number.isFinite(puesto.desdePiso) ? puesto.desdePiso : 0;
    const u0 = puesto.desde;
    const w = puesto.ancho;
    const f = puesto.fondo;
    const A = cuarto.ancho;
    const L = cuarto.largo;
    const rz = pBase + lz;
    if (puesto.pared === "norte") return [u0 + lx, L - f + ly, rz];
    if (puesto.pared === "sur") return [u0 + w - lx, f - ly, rz];
    if (puesto.pared === "este") return [A - f + ly, u0 + w - lx, rz];
    return [f - ly, u0 + lx, rz];
  }

  function colocar(puesto, cuarto) {
    const locales = piezasDe(puesto);
    const piezas = [];
    let x0 = Infinity, y0 = Infinity, z0 = Infinity;
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;

    function incluir(p) {
      if (p[0] < x0) x0 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[2] < z0) z0 = p[2];
      if (p[0] > x1) x1 = p[0];
      if (p[1] > y1) y1 = p[1];
      if (p[2] > z1) z1 = p[2];
    }

    for (let i = 0; i < locales.length; i++) {
      const p = locales[i];
      if (p.puntos) {
        const pa = transformarPunto(p.puntos[0], puesto, cuarto);
        const pb = transformarPunto(p.puntos[1], puesto, cuarto);
        const r = (p.grosor || 20) / 2;
        incluir([pa[0] - r, pa[1] - r, pa[2] - r]);
        incluir([pa[0] + r, pa[1] + r, pa[2] + r]);
        incluir([pb[0] - r, pb[1] - r, pb[2] - r]);
        incluir([pb[0] + r, pb[1] + r, pb[2] + r]);
        piezas.push({ ...p, puntos: [pa, pb] });
      } else if (p.pos && p.dim) {
        const pa = transformarPunto(p.pos, puesto, cuarto);
        const pb = transformarPunto(
          [p.pos[0] + p.dim[0], p.pos[1] + p.dim[1], p.pos[2] + p.dim[2]],
          puesto,
          cuarto
        );
        const minP = [Math.min(pa[0], pb[0]), Math.min(pa[1], pb[1]), Math.min(pa[2], pb[2])];
        const dimP = [Math.abs(pb[0] - pa[0]), Math.abs(pb[1] - pa[1]), Math.abs(pb[2] - pa[2])];
        incluir(minP);
        incluir([minP[0] + dimP[0], minP[1] + dimP[1], minP[2] + dimP[2]]);
        piezas.push({ ...p, pos: minP, dim: dimP });
      }
    }

    if (!Number.isFinite(x0)) {
      x0 = y0 = z0 = x1 = y1 = z1 = 0;
    }
    return { piezas, caja: { x0, y0, x1, y1, z0, z1 } };
  }

  function estadoEjemplo() {
    const CuartoMod = obtenerCuartoMod();
    const ej = CuartoMod.ejemplo();
    const esc = ej.muebles && ej.muebles[0] ? ej.muebles[0] : { pared: "norte", desde: 1600 };
    return {
      cuarto: {
        ancho: ej.ancho,
        largo: ej.largo,
        alto: ej.alto,
        puerta: clonar(ej.puerta),
        ventanas: clonar(ej.ventanas || []),
        enchufes: clonar(ej.enchufes || []),
      },
      escritorio: { pared: esc.pared, desde: esc.desde },
      marcas: {},
      esEjemplo: true,
    };
  }

  function leerGuardado(texto) {
    const def = estadoEjemplo();
    if (!texto || typeof texto !== "string") return def;
    let datos;
    try {
      datos = JSON.parse(texto);
    } catch (_) {
      return def;
    }
    if (!datos || typeof datos !== "object" || !datos.cuarto || typeof datos.cuarto !== "object") {
      return def;
    }
    const CuartoMod = obtenerCuartoMod();
    const rev = CuartoMod.revisarCuarto(datos.cuarto);
    if (!rev || rev.errores.length > 0) return def;

    const esc = datos.escritorio && typeof datos.escritorio === "object"
      ? {
          pared: PAREDES.indexOf(datos.escritorio.pared) !== -1 ? datos.escritorio.pared : def.escritorio.pared,
          desde: Number.isFinite(datos.escritorio.desde) ? datos.escritorio.desde : def.escritorio.desde,
        }
      : def.escritorio;

    const marcas = {};
    if (datos.marcas && typeof datos.marcas === "object") {
      Object.keys(datos.marcas).forEach(k => {
        const m = datos.marcas[k];
        if (m && (m.estado === "si" || m.estado === "no") && m.puesto && typeof m.puesto === "object") {
          marcas[k] = { estado: m.estado, puesto: m.puesto };
        }
      });
    }

    return {
      cuarto: {
        ancho: datos.cuarto.ancho,
        largo: datos.cuarto.largo,
        alto: datos.cuarto.alto,
        puerta: clonar(datos.cuarto.puerta),
        ventanas: Array.isArray(datos.cuarto.ventanas) ? clonar(datos.cuarto.ventanas) : [],
        enchufes: Array.isArray(datos.cuarto.enchufes) ? clonar(datos.cuarto.enchufes) : [],
      },
      escritorio: esc,
      marcas,
      esEjemplo: Boolean(datos.esEjemplo),
    };
  }

  function comprobaciones(revision, tipo) {
    const rev = revision || { entra: false, problemas: [], avisos: [] };
    const probs = Array.isArray(rev.problemas) ? rev.problemas : [];
    const tiene = clave => probs.some(p => p && p.clave === clave);
    const checks = [];

    if (!tiene("fuera") && !tiene("choca") && !tiene("ventana") && !tiene("cuarto")) {
      checks.push("Entra en tu cuarto");
    }
    if (!tiene("puerta")) {
      checks.push("La puerta de tu cuarto abre bien");
    }
    if (tipo === "ropero" && !tiene("uso")) {
      checks.push("Sus puertas y cajones abren");
    } else if (tipo === "escritorio" && !tiene("uso")) {
      checks.push("Cabe la silla");
    }
    if (!tiene("paso")) {
      checks.push("Queda paso para caminar");
    }

    const avisos = (Array.isArray(rev.avisos) ? rev.avisos : []).map(a => {
      if (a && a.clave === "justo") {
        return "El paso queda justo, entre 60 y 75 cm. 75 cm es el paso cómodo; es una recomendación, no una norma.";
      }
      return a && a.texto ? a.texto : "";
    }).filter(Boolean);

    return { checks, avisos };
  }

  // Tamaños con planos comprobados (los mismos de construir_mueble.py y test_mueble.js).
  const TALLAS_FABRICAR = ["1800x700", "1600x700", "1400x600", "1200x600", "1000x600"];
  function enlaceFabricar(p) {
    const talla = `${p.ancho}x${p.fondo}`;
    if (p.tipo === "ropero" && [2400, 1800, 1500, 1200, 900, 800].includes(p.ancho) && p.fondo === 600 && p.alto >= 1800 && p.alto <= 2100 && p.alto % 10 === 0) return `MI_PLANO.html?t=ropero&m=${talla}x${p.alto}`;
    if (p.tipo === "repisas" && [1200, 900, 600].includes(p.ancho) && p.fondo === 295 && p.alto === 710) return `MI_PLANO.html?t=repisas&m=${talla}x${p.alto}`;
    return p.tipo === "escritorio" && p.alto === 750 && !p.brazo && TALLAS_FABRICAR.includes(talla)
      ? `MI_MUEBLE.html?m=${talla}` : null;
  }

  function fraseFabricar(tipo) {
    if (tipo === "escritorio") {
      return "En este tamaño todavía no se puede: sus planos no están comprobados.";
    }
    return "Esta propuesta es de antes y ya no vale. Quítala y elige otra en Propuestas.";
  }

  const puro = {
    piezasDe,
    colocar,
    leerGuardado,
    comprobaciones,
    fraseFabricar,
    enlaceFabricar,
  };

  if (typeof document === "undefined" || typeof window === "undefined") {
    return { puro };
  }

  // --- Navegador: estado, 3D y las 3 pantallas ---
  const $ = id => document.getElementById(id);
  const cm = mmVal => Math.round(mmVal / 10);
  const mm = cmVal => Math.round(Number(cmVal) * 10);

  let estado;
  try {
    estado = leerGuardado(localStorage.getItem(CLAVE_STORAGE));
  } catch (_) {
    estado = estadoEjemplo();
  }

  let pantallaActiva = "cuarto";
  let tipoPropuesta = "escritorio";
  let propuestaActivaId = null;
  let marcadaActivaId = null;

  function puestoEscritorioActual() {
    return {
      id: "actual",
      tipo: "escritorio",
      nombre: "Tu escritorio",
      pared: estado.escritorio.pared,
      desde: estado.escritorio.desde,
      ancho: RECETA_BASE.dimensiones.ancho,
      fondo: RECETA_BASE.dimensiones.profundidad,
      alto: RECETA_BASE.dimensiones.alto,
      desdePiso: 0,
      brazo: { ...RECETA_BASE.brazo },
      frenteLibre: 700,
    };
  }

  function cuartoConActual() {
    return {
      ...estado.cuarto,
      muebles: [puestoEscritorioActual()],
    };
  }

  function guardar() {
    try {
      localStorage.setItem(CLAVE_STORAGE, JSON.stringify(estado));
    } catch (_) {
      // Si el navegador no deja guardar, sigue funcionando en memoria.
    }
  }

  function marcarCambio() {
    estado.esEjemplo = false;
    guardar();
  }

  // --- Motor 3D ---
  let renderer = null;
  let scene = null;
  let camera = null;
  let webglOk = false;
  let grupoParedes = {};
  let grupoAberturas = null;
  let grupoMuebles = null;
  let grupoPiso = null;
  let texPiso = null;
  let texTapa = null;
  let camTheta = 0.65;
  let camPhi = 1.05;
  let camDist = 6.2;
  let texParada = null, encuadre = "";
  let camTarget = null;
  let dibujoPendiente = false;

  const colorLineal = hex => new THREE.Color(hex).convertSRGBToLinear();

  function crearEntorno(r, s) {
    const pmrem = new THREE.PMREMGenerator(r);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = colorLineal("#d8e0dd");
    const cuartoBox = new THREE.Mesh(
      new THREE.BoxGeometry(10, 6, 10),
      new THREE.MeshBasicMaterial({ color: colorLineal("#d7dedb"), side: THREE.BackSide })
    );
    cuartoBox.position.set(0, 3, 0);
    envScene.add(cuartoBox);
    const pisoEnv = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshBasicMaterial({ color: colorLineal("#b89c7e") })
    );
    pisoEnv.rotation.x = -Math.PI / 2;
    pisoEnv.position.y = 0.01;
    envScene.add(pisoEnv);
    const ventana = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.15, 2.0) })
    );
    ventana.position.set(-4.9, 2.4, 1.5);
    ventana.lookAt(0, 0.8, 0);
    envScene.add(ventana);
    const techo = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.4, 1.38) })
    );
    techo.rotation.x = Math.PI / 2;
    techo.position.set(0.5, 5.9, 0.5);
    envScene.add(techo);
    const envRT = pmrem.fromScene(envScene, 0.04);
    s.environment = envRT.texture;
    pmrem.dispose();
  }

  function semillaAzar(s) {
    let n = s % 2147483647;
    if (n <= 0) n += 2147483646;
    return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
  }

  function configurarTextura(canvas, repX, repY) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

  function crearTexturaPiso() {
    const c = document.createElement("canvas");
    c.width = 512; c.height = 512;
    const ctx = c.getContext("2d");
    const rnd = semillaAzar(42);
    const filas = 8, alto = c.height / filas;
    for (let f = 0; f < filas; f++) {
      const baseL = 165 + Math.floor(rnd() * 24);
      const baseR = baseL + 22, baseG = baseL - 2, baseB = baseL - 32;
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(0, f * alto, c.width, alto);
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = rnd() > 0.5 ? "rgba(80,55,30,0.06)" : "rgba(255,240,210,0.06)";
        const y = f * alto + rnd() * alto;
        ctx.fillRect(0, y, c.width, 1 + rnd() * 2);
      }
      ctx.fillStyle = "rgba(65,45,25,0.22)";
      ctx.fillRect(0, f * alto, c.width, 2);
      const corte = Math.floor(((f % 2) * 0.45 + 0.2 + rnd() * 0.2) * c.width);
      ctx.fillRect(corte, f * alto, 2, alto);
    }
    return configurarTextura(c, 5, 5);
  }

  function crearTexturaTapa(infoColor) {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = infoColor.hex;
    ctx.fillRect(0, 0, c.width, c.height);
    const rnd = semillaAzar(infoColor.veta ? 137 : 91);
    if (infoColor.veta) {
      for (let i = 0; i < 620; i++) {
        const y = rnd() * c.height;
        const h = 0.6 + rnd() * 1.3;
        const oscuro = rnd() > 0.35;
        ctx.fillStyle = oscuro
          ? `rgba(48,28,12,${(0.03 + rnd() * 0.08).toFixed(3)})`
          : `rgba(255,235,205,${(0.015 + rnd() * 0.03).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        const amp = 0.6 + rnd() * 1.4;
        const freq = 0.008 + rnd() * 0.015;
        const fase = rnd() * Math.PI * 2;
        for (let x = 0; x <= c.width; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * freq + fase) * amp);
        }
        ctx.lineTo(c.width, y + h);
        ctx.lineTo(0, y + h);
        ctx.closePath();
        ctx.fill();
      }
    }
    return configurarTextura(c, 1, 1);
  }

  function crearTexturaLetra(letra) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(13, 91, 88, 0.14)";
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(13, 91, 88, 0.65)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#0d5b58";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letra, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function limpiarGrupo(grupo) {
    if (!grupo) return;
    while (grupo.children.length > 0) {
      const h = grupo.children.pop();
      if (h.children && h.children.length) limpiarGrupo(h);
      if (h.geometry) h.geometry.dispose();
      if (h.material) {
        const mats = Array.isArray(h.material) ? h.material : [h.material];
        mats.forEach(m => {
          if (m.map && m.map !== texPiso && m.map !== texTapa) m.map.dispose();
          m.dispose();
        });
      }
    }
  }

  function iniciar3D() {
    if (typeof THREE === "undefined") {
      $("sin-webgl").hidden = false;
      return;
    }
    try {
      renderer = new THREE.WebGLRenderer({ canvas: $("lienzo"), antialias: true });
    } catch (_) {
      $("sin-webgl").hidden = false;
      return;
    }
    webglOk = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = colorLineal("#c3cec9");
    crearEntorno(renderer, scene);

    const sol = new THREE.DirectionalLight(0xfff1dc, 1.35);
    sol.position.set(-2.6, 3.8, 2.8);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.camera.near = 0.5;
    sol.shadow.camera.far = 14;
    sol.shadow.camera.left = -4;
    sol.shadow.camera.right = 4;
    sol.shadow.camera.top = 4;
    sol.shadow.camera.bottom = -4;
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.015;
    scene.add(sol);

    scene.add(new THREE.HemisphereLight(0xeaf2f0, 0x9b8265, 0.12));
    const relleno = new THREE.DirectionalLight(0xd9e8ee, 0.15);
    relleno.position.set(3.2, 2.2, 1.6);
    scene.add(relleno);

    camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    texPiso = crearTexturaPiso();
    texTapa = crearTexturaTapa({ hex: "#36302d", veta: true });   // Roble oscuro, el de «Tu escritorio»
    texParada = crearTexturaTapa({ hex: "#36302d", veta: true });  // la misma con la veta parada: puertas y costados
    texParada.center.set(0.5, 0.5);
    texParada.rotation = Math.PI / 2;

    grupoPiso = new THREE.Group();
    grupoAberturas = new THREE.Group();
    grupoMuebles = new THREE.Group();
    PAREDES.forEach(p => {
      grupoParedes[p] = new THREE.Group();
      scene.add(grupoParedes[p]);
    });
    scene.add(grupoPiso, grupoAberturas, grupoMuebles);
    camTarget = new THREE.Vector3(1.8, 0.6, -2.1);
  }

  function crearBarraInclinada(a, b, grosorM, mat) {
    const va = new THREE.Vector3(a[0] / 1000, a[2] / 1000, -a[1] / 1000);
    const vb = new THREE.Vector3(b[0] / 1000, b[2] / 1000, -b[1] / 1000);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const geom = new THREE.BoxGeometry(grosorM, len, grosorM);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function agregarMueble3D(puesto, cuarto, resaltado) {
    const { piezas } = colocar(puesto, cuarto);
    const matMetal = new THREE.MeshStandardMaterial({
      color: colorLineal("#1d1f21"),
      roughness: 0.34,
      metalness: 0.4,
    });
    const matMelamina = new THREE.MeshStandardMaterial({
      map: texTapa,
      roughness: 0.7,
      metalness: 0,
    });
    const matParada = matMelamina.clone();
    matParada.map = texParada;
    const matLed = new THREE.MeshBasicMaterial({ color: colorLineal("#ffdfaa") });

    for (let i = 0; i < piezas.length; i++) {
      const p = piezas[i];
      if (p.puntos) {
        grupoMuebles.add(crearBarraInclinada(p.puntos[0], p.puntos[1], (p.grosor || 20) / 1000, matMetal));
        continue;
      }
      const dx = Math.max(0.004, p.dim[0] / 1000);
      const dy = Math.max(0.004, p.dim[2] / 1000);
      const dz = Math.max(0.004, p.dim[1] / 1000);
      const matStr = String(p.material || "").toLowerCase();
      const esMelamina = matStr.indexOf("melamina") !== -1;
      const esLed = matStr.indexOf("led") !== -1 || matStr.indexOf("luz") !== -1;
      const mat = esLed ? matLed : (esMelamina ? (dy > 0.5 ? matParada : matMelamina) : matMetal);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(dx, dy, dz), mat.clone());
      mesh.position.set(
        (p.pos[0] + p.dim[0] / 2) / 1000,
        (p.pos[2] + p.dim[2] / 2) / 1000,
        -(p.pos[1] + p.dim[1] / 2) / 1000
      );
      mesh.castShadow = !esLed;
      mesh.receiveShadow = true;
      grupoMuebles.add(mesh);
    }
  }

  function agregarPuerta3D(c, A, L, H) {
    const p = c.puerta;
    if (!p) return;
    const d0 = p.desde / 1000;
    const w = p.ancho / 1000;
    const hPuerta = Math.min(H - 0.05, 2.05);
    const matMarco = new THREE.MeshStandardMaterial({ color: colorLineal("#5a4431"), roughness: 0.65 });
    const matHoja = new THREE.MeshStandardMaterial({ color: colorLineal("#8d6b4c"), roughness: 0.55 });
    const matArco = new THREE.MeshBasicMaterial({
      color: colorLineal("#0d5b58"),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });

    const inicio = p.bisagra === "inicio";
    const adentro = p.abre === "adentro";
    const uBisagra = inicio ? d0 : d0 + w;

    // Bisagra en coordenadas 3D (bx, bz) y ángulo de la hoja abierta 90 grados
    let bx = 0, bz = 0, dirHojaX = 0, dirHojaZ = 0, angInicio = 0;
    if (p.pared === "sur") {
      bx = uBisagra; bz = 0;
      dirHojaZ = adentro ? -1 : 1;
      angInicio = inicio ? 0 : Math.PI;
    } else if (p.pared === "norte") {
      bx = uBisagra; bz = -L;
      dirHojaZ = adentro ? 1 : -1;
      angInicio = inicio ? 0 : Math.PI;
    } else if (p.pared === "oeste") {
      bx = 0; bz = -uBisagra;
      dirHojaX = adentro ? 1 : -1;
      angInicio = inicio ? -Math.PI / 2 : Math.PI / 2;
    } else {
      bx = A; bz = -uBisagra;
      dirHojaX = adentro ? -1 : 1;
      angInicio = inicio ? -Math.PI / 2 : Math.PI / 2;
    }

    const hoja = new THREE.Mesh(
      new THREE.BoxGeometry(dirHojaX ? w : 0.04, hPuerta, dirHojaZ ? w : 0.04),
      matHoja
    );
    hoja.position.set(bx + dirHojaX * (w / 2), hPuerta / 2, bz + dirHojaZ * (w / 2));
    hoja.castShadow = true;
    matHoja.transparent = true;
    hoja.userData.paredHoja = p.pared;
    grupoAberturas.add(hoja);

    // Arco suave en el piso
    const arcoGeom = new THREE.RingGeometry(0.04, w, 28, 1, 0, Math.PI / 2);
    arcoGeom.rotateX(-Math.PI / 2);
    const arco = new THREE.Mesh(arcoGeom, matArco);
    arco.position.set(bx, 0.003, bz);
    let rotY = 0;
    if (p.pared === "sur") rotY = adentro ? (inicio ? 0 : Math.PI / 2) : (inicio ? -Math.PI / 2 : Math.PI);
    if (p.pared === "norte") rotY = adentro ? (inicio ? -Math.PI / 2 : Math.PI) : (inicio ? 0 : Math.PI / 2);
    if (p.pared === "oeste") rotY = adentro ? (inicio ? 0 : -Math.PI / 2) : (inicio ? Math.PI / 2 : Math.PI);
    if (p.pared === "este") rotY = adentro ? (inicio ? Math.PI / 2 : Math.PI) : (inicio ? 0 : -Math.PI / 2);
    arco.rotation.y = rotY;
    grupoAberturas.add(arco);

    // Dintel y jambas simples
    const marco = new THREE.Mesh(
      new THREE.BoxGeometry(
        p.pared === "sur" || p.pared === "norte" ? w : 0.06,
        0.05,
        p.pared === "sur" || p.pared === "norte" ? 0.06 : w
      ),
      matMarco
    );
    if (p.pared === "sur") marco.position.set(d0 + w / 2, hPuerta, 0);
    if (p.pared === "norte") marco.position.set(d0 + w / 2, hPuerta, -L);
    if (p.pared === "oeste") marco.position.set(0, hPuerta, -(d0 + w / 2));
    if (p.pared === "este") marco.position.set(A, hPuerta, -(d0 + w / 2));
    grupoParedes[p.pared].add(marco);
  }

  function agregarVentanasYEnchufes3D(c, A, L) {
    const matMarco = new THREE.MeshStandardMaterial({ color: colorLineal("#4d5f61"), roughness: 0.5 });
    const matVidrio = new THREE.MeshStandardMaterial({
      color: colorLineal("#8fc3dc"),
      transparent: true,
      opacity: 0.9,
      roughness: 0.15,
    });
    const matEnchufe = new THREE.MeshStandardMaterial({ color: colorLineal("#f7f8f7"), roughness: 0.4 });

    (c.ventanas || []).forEach(v => {
      const u = (v.desde + v.ancho / 2) / 1000;
      const w = v.ancho / 1000;
      const y = (v.antepecho + v.alto / 2) / 1000;
      const h = v.alto / 1000;
      const esH = v.pared === "norte" || v.pared === "sur";
      const vidrio = new THREE.Mesh(new THREE.BoxGeometry(esH ? w : 0.03, h, esH ? 0.03 : w), matVidrio);
      const marco = new THREE.Mesh(new THREE.BoxGeometry(esH ? w + 0.04 : 0.05, 0.04, esH ? 0.05 : w + 0.04), matMarco);
      const marcoInf = marco.clone();
      const px = v.pared === "oeste" ? 0 : (v.pared === "este" ? A : u);
      const pz = v.pared === "sur" ? 0 : (v.pared === "norte" ? -L : -u);
      vidrio.position.set(px, y, pz);
      marco.position.set(px, y + h / 2, pz);
      marcoInf.position.set(px, y - h / 2, pz);
      const lado1 = new THREE.Mesh(new THREE.BoxGeometry(esH ? 0.04 : 0.05, h, esH ? 0.05 : 0.04), matMarco);
      const lado2 = lado1.clone();
      lado1.position.set(px - (esH ? w / 2 : 0), y, pz - (esH ? 0 : w / 2));
      lado2.position.set(px + (esH ? w / 2 : 0), y, pz + (esH ? 0 : w / 2));
      grupoParedes[v.pared].add(vidrio, marco, marcoInf, lado1, lado2);
    });

    (c.enchufes || []).forEach(e => {
      const u = e.desde / 1000;
      const esH = e.pared === "norte" || e.pared === "sur";
      const box = new THREE.Mesh(new THREE.BoxGeometry(esH ? 0.11 : 0.025, 0.07, esH ? 0.025 : 0.11), matEnchufe);
      const px = e.pared === "oeste" ? 0.015 : (e.pared === "este" ? A - 0.015 : u);
      const pz = e.pared === "sur" ? -0.015 : (e.pared === "norte" ? -L + 0.015 : -u);
      box.position.set(px, 0.35, pz);
      grupoParedes[e.pared].add(box);
    });
  }

  function reconstruirEscena(propuestaExtra) {
    if (!webglOk) return;
    limpiarGrupo(grupoPiso);
    PAREDES.forEach(p => limpiarGrupo(grupoParedes[p]));
    limpiarGrupo(grupoAberturas);
    limpiarGrupo(grupoMuebles);

    const c = estado.cuarto;
    const A = Math.max(1.5, (c.ancho || 3600) / 1000);
    const L = Math.max(1.5, (c.largo || 4200) / 1000);
    const H = Math.max(2.0, (c.alto || 2400) / 1000);

    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(A, L),
      new THREE.MeshStandardMaterial({ map: texPiso, roughness: 0.72, metalness: 0.04 })
    );
    piso.rotation.x = -Math.PI / 2;
    piso.position.set(A / 2, 0, -L / 2);
    piso.receiveShadow = true;
    grupoPiso.add(piso);

    const letrasPos = {
      norte: [A / 2, -L + 0.35],
      este: [A - 0.35, -L / 2],
      sur: [A / 2, -0.35],
      oeste: [0.35, -L / 2],
    };
    PAREDES.forEach(p => {
      const matLetra = new THREE.MeshBasicMaterial({
        map: crearTexturaLetra(PARED_A_LETRA[p]),
        transparent: true,
        depthWrite: false,
      });
      const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), matLetra);
      placa.rotation.x = -Math.PI / 2;
      placa.userData.letra = true;
      placa.position.set(letrasPos[p][0], 0.004, letrasPos[p][1]);
      grupoPiso.add(placa);
    });

    const matPared = new THREE.MeshStandardMaterial({
      color: colorLineal("#dfe6e3"),
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    const specsPared = {
      norte: { w: A, pos: [A / 2, H / 2, -L], rotY: 0 },
      sur: { w: A, pos: [A / 2, H / 2, 0], rotY: Math.PI },
      oeste: { w: L, pos: [0, H / 2, -L / 2], rotY: Math.PI / 2 },
      este: { w: L, pos: [A, H / 2, -L / 2], rotY: -Math.PI / 2 },
    };
    PAREDES.forEach(p => {
      const s = specsPared[p];
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, H), matPared.clone());
      m.position.set(s.pos[0], s.pos[1], s.pos[2]);
      m.rotation.y = s.rotY;
      m.receiveShadow = true;
      grupoParedes[p].add(m);
    });

    agregarPuerta3D(c, A, L, H);
    agregarVentanasYEnchufes3D(c, A, L);

    agregarMueble3D(puestoEscritorioActual(), c, false);
    if (propuestaExtra) {
      agregarMueble3D(propuestaExtra, c, true);
    }

    // Solo se vuelve a encuadrar si cambió el cuarto o lo que se mira; si no, queda como él lo giró.
    const mira = propuestaExtra || puestoEscritorioActual();
    const clave = [A, L, H, mira.id, mira.pared].join();
    if (clave !== encuadre) {
      encuadre = clave;
      mirarA(mira.pared);
    }
    solicitarDibujo();
  }

  function encuadrar(theta, phi) {
    camTheta = theta;
    camPhi = phi;
    const c = estado.cuarto, A = c.ancho / 1000, L = c.largo / 1000, H = c.alto / 1000;
    const puntos = [];
    [0, A].forEach(x => [0, -L].forEach(z => [0, H].forEach(y => puntos.push(new THREE.Vector3(x, y, z)))));
    camTarget.set(A / 2, H * 0.36, -L / 2);
    for (camDist = 3; camDist < 30; camDist += 0.25) {
      actualizarCamara();
      camera.updateMatrixWorld(true);
      if (puntos.every(q => { const n = q.clone().project(camera); return n.z < 1 && Math.abs(n.x) < 0.96 && Math.abs(n.y) < 0.9; })) break;
    }
    solicitarDibujo();
  }

  // Se mira desde el lado opuesto a la pared del mueble, así se ve su frente.
  function mirarA(pared) {
    const angs = { norte: 0, este: -Math.PI / 2, sur: Math.PI, oeste: Math.PI / 2 };
    encuadrar(angs[pared] - 0.5, 0.95);
  }

  function actualizarParedesVisibles() {
    if (!webglOk) return;
    const c = estado.cuarto;
    const A = (c.ancho || 3600) / 1000;
    const L = (c.largo || 4200) / 1000;
    const cx = camera.position.x;
    const cz = camera.position.z;
    // Si la cámara está mirando desde afuera de una pared, se oculta esa pared.
    grupoParedes.norte.visible = cz > -L - 0.05;
    grupoParedes.sur.visible = cz < 0.05;
    grupoParedes.oeste.visible = cx > -0.05;
    grupoParedes.este.visible = cx < A + 0.05;
    grupoAberturas.children.forEach(m => {
      if (m.userData.paredHoja) {
        m.material.opacity = grupoParedes[m.userData.paredHoja].visible ? 1 : 0.28;
        m.castShadow = grupoParedes[m.userData.paredHoja].visible;
      }
    });
  }

  function actualizarCamara() {
    if (!webglOk) return;
    const sinP = Math.sin(camPhi);
    camera.position.set(
      camTarget.x + camDist * sinP * Math.sin(camTheta),
      camTarget.y + camDist * Math.cos(camPhi),
      camTarget.z + camDist * sinP * Math.cos(camTheta)
    );
    camera.lookAt(camTarget);
    grupoPiso.children.forEach(m => { if (m.userData.letra) m.rotation.z = camTheta; });  // las letras siempre se leen
    actualizarParedesVisibles();
  }

  function ajustarTamano3D() {
    if (!webglOk) return;
    const cont = $("visor");
    const w = cont.clientWidth || 300;
    const h = cont.clientHeight || 300;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    solicitarDibujo();
  }

  function solicitarDibujo() {
    if (!webglOk || dibujoPendiente) return;
    dibujoPendiente = true;
    requestAnimationFrame(() => {
      dibujoPendiente = false;
      if (!webglOk) return;
      actualizarCamara();
      renderer.render(scene, camera);
    });
  }

  function conectarControles3D() {
    const lienzo = $("lienzo");
    let arrastrando = false;
    let ultX = 0, ultY = 0;
    let distPinch = 0;

    lienzo.addEventListener("pointerdown", e => {
      arrastrando = true;
      ultX = e.clientX;
      ultY = e.clientY;
      lienzo.setPointerCapture(e.pointerId);
    });
    lienzo.addEventListener("pointermove", e => {
      if (!arrastrando) return;
      const dx = e.clientX - ultX;
      const dy = e.clientY - ultY;
      ultX = e.clientX;
      ultY = e.clientY;
      camTheta -= dx * 0.008;
      camPhi = Math.max(0.15, Math.min(1.48, camPhi - dy * 0.008));
      solicitarDibujo();
    });
    const soltar = () => { arrastrando = false; };
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);

    lienzo.addEventListener("wheel", e => {
      e.preventDefault();
      camDist = Math.max(2.2, Math.min(30, camDist + e.deltaY * 0.004));
      solicitarDibujo();
    }, { passive: false });

    lienzo.addEventListener("touchstart", e => {
      if (e.touches.length === 2) {
        arrastrando = false;
        distPinch = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });
    lienzo.addEventListener("touchmove", e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (distPinch > 0) {
          camDist = Math.max(2.2, Math.min(30, camDist - (d - distPinch) * 0.015));
          solicitarDibujo();
        }
        distPinch = d;
      }
    }, { passive: true });

    $("btn-arriba").addEventListener("click", () => {
      encuadrar(0, 0.02);
    });

    $("btn-puerta").addEventListener("click", () => {
      const p = estado.cuarto.puerta ? estado.cuarto.puerta.pared : "sur";
      const angs = { sur: 0, norte: Math.PI, este: Math.PI / 2, oeste: -Math.PI / 2 };
      encuadrar(angs[p] || 0, 1.12);
    });

    window.addEventListener("resize", ajustarTamano3D);
  }

  // 28-12: al pasar de un casillero a otro, el redibujado borraba lo que se escribía en el segundo.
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

  function crearCampoCm(etiqueta, valorMm, minCm, maxCm, alCambiar) {
    const fila = document.createElement("div");
    fila.className = "fila-medida";
    const span = document.createElement("span");
    span.textContent = etiqueta;

    const grupo = document.createElement("div");
    grupo.className = "paso-grupo";

    const btnMenos = document.createElement("button");
    btnMenos.type = "button";
    btnMenos.className = "btn-paso";
    btnMenos.textContent = "−";
    btnMenos.setAttribute("aria-label", `Quitar 5 cm de ${etiqueta.toLowerCase()}`);

    const input = document.createElement("input");
    input.type = "number";
    input.className = "input-cm";
    input.value = String(cm(valorMm));
    input.min = String(minCm);
    input.max = String(maxCm);
    input.step = "5";
    input.setAttribute("aria-label", `${etiqueta} en centímetros`);

    const unit = document.createElement("span");
    unit.className = "unidad-cm";
    unit.textContent = "cm";

    const btnMas = document.createElement("button");
    btnMas.type = "button";
    btnMas.className = "btn-paso";
    btnMas.textContent = "+";
    btnMas.setAttribute("aria-label", `Sumar 5 cm de ${etiqueta.toLowerCase()}`);

    const aplicar = nuevoCm => {
      const n = Math.round(Number(nuevoCm));
      if (!Number.isFinite(n)) return;
      alCambiar(mm(Math.max(0, n)));
    };
    btnMenos.addEventListener("click", () => aplicar(Number(input.value) - 5));
    btnMas.addEventListener("click", () => aplicar(Number(input.value) + 5));
    input.addEventListener("change", () => {
      escribiendo = true;
      try { aplicar(input.value); } finally { escribiendo = false; }
    });

    grupo.append(btnMenos, input, unit, btnMas);
    fila.append(span, grupo);
    return fila;
  }

  function crearSelector(etiqueta, opcionesLista, valorActual, alCambiar) {
    const fila = document.createElement("div");
    fila.className = "fila-medida";
    const span = document.createElement("span");
    span.textContent = etiqueta;
    const sel = document.createElement("select");
    sel.className = "select-campo";
    sel.setAttribute("aria-label", etiqueta);
    opcionesLista.forEach(([val, txt]) => {
      const op = document.createElement("option");
      op.value = val;
      op.textContent = txt;
      if (val === valorActual) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener("change", () => alCambiar(sel.value));
    fila.append(span, sel);
    return fila;
  }

  const OPCIONES_PARED = [
    ["norte", "Pared A"],
    ["este", "Pared B"],
    ["sur", "Pared C"],
    ["oeste", "Pared D"],
  ];

  function evaluarEstadoCuarto() {
    const rev = Cuarto.revisarCuarto(estado.cuarto);
    const errores = rev.errores.slice();
    if (errores.length === 0) {
      const ev = Cuarto.evaluar(estado.cuarto, puestoEscritorioActual());
      if (!ev.entra) {
        ev.problemas.forEach(p => {
          errores.push(`Tu escritorio: ${p.texto}`);
        });
      }
    }
    return errores;
  }

  // Si el cuarto se achica, lo que quedó fuera de su pared se corre hasta donde entra.
  function acomodarEnParedes() {
    const c = estado.cuarto;
    const correr = (x, ancho) => {
      const largo = x.pared === "norte" || x.pared === "sur" ? c.ancho : c.largo;
      x.desde = Math.max(0, Math.min(x.desde, largo - ancho));
    };
    if (c.ancho < 1500 || c.largo < 1500) return;
    if (c.puerta) correr(c.puerta, c.puerta.ancho);
    (c.ventanas || []).forEach(v => correr(v, v.ancho));
    (c.enchufes || []).forEach(e => correr(e, 50));
    correr(estado.escritorio, RECETA_BASE.dimensiones.ancho);
  }

  function renderVistaCuarto() {
    const cont = $("vista-cuarto");
    faltaRedibujar = false;
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = "Tu cuarto";
    cont.appendChild(h1);

    const quiero = document.createElement("p");
    quiero.textContent = "¿Qué mueble quieres ver primero?";
    cont.appendChild(quiero);
    cont.appendChild(selectorMueble(nombrarBoton));
    nombrarBoton();

    const avisos = document.createElement("div");
    cont.appendChild(avisos);
    const pintarAvisos = () => {
    avisos.innerHTML = "";
    if (estado.esEjemplo) {
      const av = document.createElement("p");
      av.className = "aviso-ejemplo";
      av.textContent = "Este es un cuarto de ejemplo. Cambia las medidas por las tuyas.";
      avisos.appendChild(av);
    }

    const errores = evaluarEstadoCuarto();
    if (errores.length > 0) {
      const cajaErr = document.createElement("div");
      cajaErr.className = "lista-errores";
      cajaErr.setAttribute("role", "alert");
      errores.forEach(err => {
        const p = document.createElement("p");
        p.textContent = err;
        cajaErr.appendChild(p);
      });
      avisos.appendChild(cajaErr);
    }
    $("btn-necesito").disabled = errores.length > 0;
    };
    pintarAvisos();

    const alEditar = () => {
      marcarCambio();
      if (escribiendo) { pintarAvisos(); redibujarAlSalir(); }
      else renderVistaCuarto();
      reconstruirEscena(null);
    };

    const secMed = document.createElement("section");
    secMed.className = "seccion";
    secMed.innerHTML = `<h2 class="seccion-titulo">Medidas del cuarto</h2>`;
    secMed.appendChild(crearCampoCm("Ancho (paredes A y C)", estado.cuarto.ancho, 150, 1000, v => { estado.cuarto.ancho = v; acomodarEnParedes(); alEditar(); }));
    secMed.appendChild(crearCampoCm("Largo (paredes B y D)", estado.cuarto.largo, 150, 1000, v => { estado.cuarto.largo = v; acomodarEnParedes(); alEditar(); }));
    secMed.appendChild(crearCampoCm("Alto hasta el techo", estado.cuarto.alto, 200, 400, v => { estado.cuarto.alto = v; alEditar(); }));
    cont.appendChild(secMed);

    const p = estado.cuarto.puerta;
    const secPuerta = document.createElement("section");
    secPuerta.className = "seccion";
    secPuerta.innerHTML = `<h2 class="seccion-titulo">Puerta</h2>`;
    secPuerta.appendChild(crearSelector("Pared", OPCIONES_PARED, p.pared, v => { p.pared = v; alEditar(); }));
    secPuerta.appendChild(crearCampoCm("Distancia desde la esquina", p.desde, 0, 900, v => { p.desde = v; alEditar(); }));
    secPuerta.appendChild(crearCampoCm("Ancho de la puerta", p.ancho, 60, 120, v => { p.ancho = v; alEditar(); }));
    secPuerta.appendChild(crearSelector("Abre hacia", [["adentro", "Adentro"], ["afuera", "Afuera"]], p.abre, v => { p.abre = v; alEditar(); }));
    secPuerta.appendChild(crearSelector("Gira desde", [["inicio", "El inicio"], ["fin", "El otro lado"]], p.bisagra, v => { p.bisagra = v; alEditar(); }));
    cont.appendChild(secPuerta);

    const secVent = document.createElement("section");
    secVent.className = "seccion";
    secVent.innerHTML = `<h2 class="seccion-titulo">Ventana</h2>`;
    if (estado.cuarto.ventanas.length > 0) {
      const v = estado.cuarto.ventanas[0];
      const bloque = document.createElement("div");
      bloque.className = "fila-bloque";
      const cab = document.createElement("div");
      cab.className = "cabecera-bloque";
      cab.innerHTML = `<strong>Ventana</strong>`;
      const btnQ = document.createElement("button");
      btnQ.type = "button";
      btnQ.className = "btn-sec";
      btnQ.textContent = "Quitar ventana";
      btnQ.addEventListener("click", () => { estado.cuarto.ventanas = []; alEditar(); });
      cab.appendChild(btnQ);
      bloque.appendChild(cab);
      bloque.appendChild(crearSelector("Pared", OPCIONES_PARED, v.pared, val => { v.pared = val; alEditar(); }));
      bloque.appendChild(crearCampoCm("Distancia desde la esquina", v.desde, 0, 900, val => { v.desde = val; alEditar(); }));
      bloque.appendChild(crearCampoCm("Ancho", v.ancho, 30, 400, val => { v.ancho = val; alEditar(); }));
      bloque.appendChild(crearCampoCm("Altura desde el piso", v.antepecho, 0, 250, val => { v.antepecho = val; alEditar(); }));
      bloque.appendChild(crearCampoCm("Alto", v.alto, 30, 250, val => { v.alto = val; alEditar(); }));
      secVent.appendChild(bloque);
    } else {
      const btnAddV = document.createElement("button");
      btnAddV.type = "button";
      btnAddV.className = "btn-sec";
      btnAddV.textContent = "Agregar ventana";
      btnAddV.addEventListener("click", () => {
        estado.cuarto.ventanas = [{ pared: "norte", desde: 1000, ancho: 1200, antepecho: 1000, alto: 1100 }];
        alEditar();
      });
      secVent.appendChild(btnAddV);
    }
    cont.appendChild(secVent);

    const secEnch = document.createElement("section");
    secEnch.className = "seccion";
    secEnch.innerHTML = `<h2 class="seccion-titulo">Enchufes (hasta 4)</h2>`;
    estado.cuarto.enchufes.forEach((e, idx) => {
      const bloque = document.createElement("div");
      bloque.className = "fila-bloque";
      const cab = document.createElement("div");
      cab.className = "cabecera-bloque";
      cab.innerHTML = `<strong>Enchufe ${idx + 1}</strong>`;
      const btnQ = document.createElement("button");
      btnQ.type = "button";
      btnQ.className = "btn-sec";
      btnQ.textContent = "Quitar";
      btnQ.addEventListener("click", () => {
        estado.cuarto.enchufes.splice(idx, 1);
        alEditar();
      });
      cab.appendChild(btnQ);
      bloque.appendChild(cab);
      bloque.appendChild(crearSelector("Pared", OPCIONES_PARED, e.pared, val => { e.pared = val; alEditar(); }));
      bloque.appendChild(crearCampoCm("Distancia desde la esquina", e.desde, 0, 900, val => { e.desde = val; alEditar(); }));
      secEnch.appendChild(bloque);
    });
    if (estado.cuarto.enchufes.length < 4) {
      const btnAddE = document.createElement("button");
      btnAddE.type = "button";
      btnAddE.className = "btn-sec";
      btnAddE.textContent = "Agregar";
      btnAddE.addEventListener("click", () => {
        estado.cuarto.enchufes.push({ pared: "norte", desde: 500 });
        alEditar();
      });
      secEnch.appendChild(btnAddE);
    }
    cont.appendChild(secEnch);

    const secEsc = document.createElement("section");
    secEsc.className = "seccion";
    secEsc.innerHTML = `<h2 class="seccion-titulo">Tu escritorio</h2>`;
    secEsc.appendChild(crearSelector("Pared", OPCIONES_PARED, estado.escritorio.pared, val => {
      estado.escritorio.pared = val;
      alEditar();
    }));
    secEsc.appendChild(crearCampoCm("Distancia desde la esquina", estado.escritorio.desde, 0, 900, val => {
      estado.escritorio.desde = val;
      alEditar();
    }));
    cont.appendChild(secEsc);
  }

  // El mismo selector en «Tu cuarto» y en «Propuestas»: lo que se elige en una vale en la otra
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
    const cont = $("vista-propuestas");
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = "Propuestas";
    cont.appendChild(h1);

    const aviso = document.createElement("p");
    aviso.className = "aviso-previa";
    aviso.textContent = "Es un dibujo para elegir. Todavía no comprar.";
    cont.appendChild(aviso);

    cont.appendChild(selectorMueble(() => {
      propuestaActivaId = null;
      renderVistaPropuestas();
    }));

    const res = conMarcaPropia(Cuarto.proponer(cuartoConActual(), tipoPropuesta));
    const lista = res.propuestas || [];
    let activa = lista.find(p => p.id === propuestaActivaId) || lista[0] || null;
    propuestaActivaId = activa ? activa.id : null;
    reconstruirEscena(activa);

    lista.forEach(p => {
      const card = document.createElement("article");
      card.className = "tarjeta" + (activa && activa.id === p.id ? " activa" : "");
      card.tabIndex = 0;
      const seleccionar = () => {
        propuestaActivaId = p.id;
        reconstruirEscena(p);
        cont.querySelectorAll(".tarjeta").forEach(el => el.classList.remove("activa"));
        card.classList.add("activa");
      };
      card.addEventListener("click", seleccionar);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          seleccionar();
        }
      });

      const cab = document.createElement("div");
      cab.className = "tarjeta-cabecera";
      const tit = document.createElement("h2");
      tit.className = "tarjeta-titulo";
      tit.textContent = p.titulo;
      const med = document.createElement("span");
      med.className = "tarjeta-medidas";
      med.textContent = `${cm(p.ancho)} × ${cm(p.fondo)} × ${cm(p.alto)} cm`;
      cab.append(tit, med);
      card.appendChild(cab);

      const pq = document.createElement("p");
      pq.className = "tarjeta-texto";
      pq.textContent = p.porque;
      card.appendChild(pq);

      const est = document.createElement("p");
      est.className = "tarjeta-estructura";
      est.textContent = p.estructura;
      card.appendChild(est);

      const info = comprobaciones(p.revision, p.tipo);
      const ul = document.createElement("ul");
      ul.className = "comprobaciones";
      info.checks.forEach(txt => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="ok" aria-hidden="true">✓</span>`;
        li.appendChild(document.createTextNode(txt));
        ul.appendChild(li);
      });
      card.appendChild(ul);

      info.avisos.forEach(txt => {
        const av = document.createElement("p");
        av.className = "aviso-ambar";
        av.textContent = txt;
        card.appendChild(av);
      });

      const marca = estado.marcas[p.id] ? estado.marcas[p.id].estado : null;
      const acc = document.createElement("div");
      acc.className = "tarjeta-acciones";

      const btnSi = document.createElement("button");
      btnSi.type = "button";
      btnSi.className = "btn-marca si";
      btnSi.textContent = "Me interesa";
      btnSi.setAttribute("aria-pressed", marca === "si" ? "true" : "false");
      btnSi.addEventListener("click", e => {
        e.stopPropagation();
        if (marca === "si") delete estado.marcas[p.id];
        else estado.marcas[p.id] = { estado: "si", puesto: clonar(p) };
        guardar();
        renderVistaPropuestas();
      });

      const btnNo = document.createElement("button");
      btnNo.type = "button";
      btnNo.className = "btn-marca no";
      btnNo.textContent = "No me interesa";
      btnNo.setAttribute("aria-pressed", marca === "no" ? "true" : "false");
      btnNo.addEventListener("click", e => {
        e.stopPropagation();
        if (marca === "no") delete estado.marcas[p.id];
        else estado.marcas[p.id] = { estado: "no", puesto: clonar(p) };
        guardar();
        renderVistaPropuestas();
      });

      acc.append(btnSi, btnNo);
      card.appendChild(acc);
      if (marca === "si") {
        const ver = document.createElement("button");
        ver.type = "button";
        ver.className = "btn-sec";
        ver.textContent = "Guardado. Ver cómo se fabrica";
        ver.addEventListener("click", e => { e.stopPropagation(); irA("interesa"); });
        card.appendChild(ver);
      }
      cont.appendChild(card);
    });

    if (lista.length < 3 && res.motivo) {
      const mot = document.createElement("p");
      mot.className = "motivo-menos";
      mot.textContent = res.motivo;
      cont.appendChild(mot);
    }
  }

  function renderVistaInteresa() {
    const cont = $("vista-interesa");
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = "Me interesa";
    cont.appendChild(h1);

    const marcadas = Object.keys(estado.marcas)
      .map(k => estado.marcas[k])
      .filter(m => m && m.estado === "si" && m.puesto && m.puesto.id !== "actual");

    if (marcadas.length === 0) {
      const vacio = document.createElement("p");
      vacio.className = "intro";
      vacio.textContent = "Todavía no marcaste ninguna. Ve a Propuestas.";
      cont.appendChild(vacio);
      reconstruirEscena(null);
      return;
    }

    let activa = marcadas.find(m => m.puesto.id === marcadaActivaId) || marcadas[0];
    marcadaActivaId = activa ? activa.puesto.id : null;
    reconstruirEscena(activa ? activa.puesto : null);

    const baseCuarto = cuartoConActual();
    marcadas.forEach(item => {
      const p = item.puesto;
      const card = document.createElement("article");
      card.className = "tarjeta" + (activa && activa.puesto.id === p.id ? " activa" : "");
      card.tabIndex = 0;
      const seleccionar = () => {
        marcadaActivaId = p.id;
        reconstruirEscena(p);
        cont.querySelectorAll(".tarjeta").forEach(el => el.classList.remove("activa"));
        card.classList.add("activa");
      };
      card.addEventListener("click", seleccionar);
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          seleccionar();
        }
      });

      const cab = document.createElement("div");
      cab.className = "tarjeta-cabecera";
      const tit = document.createElement("h2");
      tit.className = "tarjeta-titulo";
      tit.textContent = `${p.nombre || p.tipo} — ${p.titulo || ""}`.trim();
      const med = document.createElement("span");
      med.className = "tarjeta-medidas";
      med.textContent = `${cm(p.ancho)} × ${cm(p.fondo)} × ${cm(p.alto)} cm`;
      cab.append(tit, med);
      card.appendChild(cab);

      if (p.estructura) {
        const est = document.createElement("p");
        est.className = "tarjeta-estructura";
        est.textContent = p.estructura;
        card.appendChild(est);
      }

      const ev = Cuarto.evaluar(baseCuarto, p);
      if (!ev.entra) {
        const err = document.createElement("p");
        err.className = "aviso-rojo";
        const detalle = ev.problemas.map(x => x.texto).join(" ");
        err.textContent = `Ya no entra en tu cuarto con las medidas actuales. ${detalle}`;
        card.appendChild(err);
      }

      const btnFab = document.createElement("button");
      btnFab.type = "button";
      btnFab.className = "btn-principal";
      btnFab.textContent = "Fabricar";
      const enlace = ev.entra ? enlaceFabricar(p) : null;
      btnFab.disabled = !enlace;
      if (enlace) btnFab.addEventListener("click", e => { e.stopPropagation(); location.href = enlace; });
      card.appendChild(btnFab);

      const nota = document.createElement("p");
      nota.className = "nota-fabricar";
      nota.textContent = enlace ? "Verás sus planos, materiales y pasos. Todavía no comprar."
        : enlaceFabricar(p) ? "Primero tiene que entrar en tu cuarto." : fraseFabricar(p.tipo);
      card.appendChild(nota);

      cont.appendChild(card);
    });
  }

  function irA(pantalla) {
    pantallaActiva = pantalla;
    document.querySelectorAll(".panel, .panel-cuerpo").forEach(e => { e.scrollTop = 0; });   // cada pantalla empieza por arriba
    $("vista-cuarto").hidden = pantalla !== "cuarto";
    $("vista-propuestas").hidden = pantalla !== "propuestas";
    $("vista-interesa").hidden = pantalla !== "interesa";
    $("pie-cuarto").hidden = pantalla !== "cuarto";

    [
      ["cuarto", "nav-cuarto"],
      ["propuestas", "nav-propuestas"],
      ["interesa", "nav-interesa"],
    ].forEach(([clave, id]) => {
      const btn = $(id);
      const li = btn.parentElement;
      const activo = clave === pantalla;
      li.classList.toggle("activo", activo);
      if (activo) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });

    if (pantalla === "cuarto") {
      renderVistaCuarto();
      reconstruirEscena(null);
    } else if (pantalla === "propuestas") {
      renderVistaPropuestas();
    } else {
      renderVistaInteresa();
    }
  }

  $("nav-cuarto").addEventListener("click", () => irA("cuarto"));
  $("nav-propuestas").addEventListener("click", () => irA("propuestas"));
  $("nav-interesa").addEventListener("click", () => irA("interesa"));
  $("btn-necesito").addEventListener("click", () => {
    if (!$("btn-necesito").disabled) irA("propuestas");
  });

  iniciar3D();
  conectarControles3D();
  ajustarTamano3D();
  irA("cuarto");

  return { puro };
})();

if (typeof module !== "undefined") module.exports = CuartoPantalla;
