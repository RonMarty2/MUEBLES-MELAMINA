/* Despiece completo del estilo y extras elegidos. Una sola fuente: las piezas salen de MotorMetal (sencillo)
   y de EstiloX (X, malla y extras). Con «Sencillo» sin extras devuelve las mismas cantidades del motor.
   Fabricacion.despiece(receta, extras) devuelve un «d» como el del motor, con más piezas y compras.
   Lo usan Qué comprar, la hoja del soldador, Preparar, Armar y los pasos 3D. */
const Fabricacion = (() => {
  "use strict";
  const motor = () => (typeof MotorMetal !== "undefined" ? MotorMetal : require("./motor_metal.js"));
  const estiloX = () => (typeof EstiloX !== "undefined" ? EstiloX : require("./estilo_x.js"));

  const TUBOS = {
    "40x40": { material: "Tubo de acero 40×40×2 mm", nombre: "40 × 40 × 2 mm", kg: 2.39, codigo: "H-20" },
    "80x40": { material: "Tubo de acero 80×40×2 mm", nombre: "80 × 40 × 2 mm", kg: 3.6, codigo: "T-80" },
    "20x20": { material: "Tubo de acero 20×20×1,6 mm", nombre: "20 × 20 × 1,6 mm", kg: 0.92, codigo: "T-20" },
  };
  const BARRA = 6000, SIERRA = 3;
  const esTubo = p => p.material.startsWith("Tubo");
  const ejeLargo = p => p.dim.indexOf(Math.max(...p.dim));
  const seccion = p => (p.diagonal ? [p.grosor, p.grosor] : p.dim.filter((_, i) => i !== ejeLargo(p)).sort((a, b) => a - b));
  const tipoTubo = p => Object.keys(TUBOS).find(k => TUBOS[k].material === p.material);
  const redondear = x => Math.floor(x + 0.5);

  function barras(largos) {
    const libres = [];
    for (const largo of [...largos].sort((a, b) => b - a)) {
      const i = libres.findIndex(l => largo + SIERRA <= l);
      if (i >= 0) libres[i] -= largo + SIERRA;
      else libres.push(BARRA - largo - SIERRA);
    }
    return libres.length;
  }

  const comun = (a, b, k) => Math.min(a.pos[k] + a.dim[k], b.pos[k] + b.dim[k]) - Math.max(a.pos[k], b.pos[k]);
  // Dos tubos se tocan por una cara: se enciman en dos ejes y en el tercero quedan justo pegados.
  const seApoyan = (a, b) => {
    const c = [0, 1, 2].map(k => comun(a, b, k));
    return c.filter(v => v > 1).length === 2 && c.filter(v => Math.abs(v) < 0.5).length === 1;
  };
  const grupoDe = p => (p.extra === "malla" ? "malla" : /^Brazo: /.test(p.nombre) ? "corta" : "marco");

  // Puntas de tubo que quedan abiertas (llevan tapón). La de abajo de las patas lleva su base soldada.
  function puntas(d) {
    if (d.puntas) return d.puntas;
    const tubos = d.piezas.filter(p => esTubo(p) && !p.diagonal);
    const salida = [];
    tubos.forEach(p => {
      const k = ejeLargo(p);
      [-1, 1].forEach(dir => {
        if (k === 2 && dir < 0) return;
        const plano = dir > 0 ? p.pos[k] + p.dim[k] : p.pos[k];
        const [i, j] = [0, 1, 2].filter(n => n !== k);
        const tapada = tubos.some(o => o !== p && Math.abs((dir > 0 ? o.pos[k] : o.pos[k] + o.dim[k]) - plano) < 0.5 &&
          comun(p, o, i) > 1 && comun(p, o, j) > 1);
        if (tapada) return;
        const pos = [0, 1, 2].map(n => p.pos[n] + p.dim[n] / 2);
        pos[k] = plano;
        salida.push({ tubo: p.nombre, eje: k, dir, pos, tipo: tipoTubo(p) });
      });
    });
    return salida;
  }

  // La lista completa (lo que se dibuja) convertida en piezas que se compran o se fabrican.
  function convertir(lista, color) {
    const E = estiloX(), M = motor();
    const piezas = [];
    lista.forEach(p => {
      if (p.cosa || p.material === "goma") return;
      const q = { ...p };
      delete q.nuevo;
      if (p.puntos) {
        const [a, b] = p.puntos, r = p.grosor / 2;
        q.pos = [0, 1, 2].map(i => Math.min(a[i], b[i]) - (a[0] === b[0] && i === 0 || a[1] === b[1] && i === 1 ? r : 0));
        q.dim = [0, 1, 2].map(i => Math.abs(b[i] - a[i]) || p.grosor);
        q.diagonal = true;
        q.material = TUBOS["20x20"].material;
        q.largo = redondear(Math.hypot(...[0, 1, 2].map(i => b[i] - a[i])));
        q.angulo = Math.round(Math.atan2(Math.abs(b[2] - a[2]), Math.hypot(b[0] - a[0], b[1] - a[1])) * 1800 / Math.PI) / 10;
        q.ancho = q.espesor = p.grosor;
      } else if (p.material === "metal") {
        const s = seccion(p);
        q.material = TUBOS[s[1] >= 80 ? "80x40" : s[1] >= 40 ? "40x40" : "20x20"].material;
        q.largo = redondear(Math.max(...p.dim));
        q.ancho = s[1]; q.espesor = s[0];
      } else if (p.material === "planchuela") {
        q.material = M.MATERIAL_OREJA; q.largo = 40; q.ancho = Math.min(...[...p.dim].sort((a, b) => b - a).slice(0, 2)); q.espesor = 3;
      } else if (["melamina", "malla", "escuadrita", "escuadra", "luz"].includes(p.material)) {
        const m = [...p.dim].sort((a, b) => b - a);
        q.largo = redondear(m[0]); q.ancho = redondear(m[1]); q.espesor = m[2];
        if (p.material === "melamina") q.material = `Melamina 18mm ${color}`;
        if (p.material === "malla") q.material = "Malla de metal con rombos";
        if (p.material === "escuadrita") q.material = "Escuadra chica";
        if (p.material === "escuadra") q.material = "Escuadra de repisa";
        if (p.material === "luz") { q.material = "Tira LED"; q.largo = redondear(p.dim[0]); }
      }
      piezas.push(q);
    });
    return piezas;
  }

  // ancha: lado mayor del tubo de los costados (80; 40 = la alternativa si no se consigue)
  function despiece(receta, extras, ancha) {
    const M = motor();
    const base = M.despiece(receta);
    const ex = extras || {};
    const elegidos = ["estiloX", "estante", "elevador", "led", "repisaPared"].filter(k => ex[k]);
    const d = { ...base, compras: { ...base.compras }, cantos: { ...base.cantos }, perforaciones: [...base.perforaciones] };
    d.estilo = ex.estiloX ? "x" : "sencillo";
    d.extras = Object.fromEntries(["estante", "elevador", "led", "repisaPared"].map(k => [k, Boolean(ex[k])]));
    d.ancha = ancha || 80;
    if (elegidos.length) d.piezas = convertir(estiloX().piezas(receta, base, ex, { ancha: d.ancha }), receta.material.color);

    const tubos = d.piezas.filter(esTubo);
    d.tubos = {};
    for (const [k, t] of Object.entries(TUBOS)) {
      const largos = tubos.filter(p => p.material === t.material).map(p => p.largo);
      if (!largos.length) continue;
      const mm = largos.reduce((s, l) => s + l, 0);
      d.tubos[k] = { piezas: largos.length, mm, metros: Math.round(mm / 100) / 10, barras: barras(largos), kg: mm / 1000 * t.kg };
    }
    d.kgMarco = redondear(Object.values(d.tubos).reduce((s, t) => s + t.kg, 0));
    d.puntas = null;
    d.puntas = puntas(d);

    const planchas = d.piezas.filter(p => /^Oreja/.test(p.nombre));
    const pestanas = d.piezas.filter(p => /^Malla: pestaña/.test(p.nombre));
    const patas = tubos.filter(p => !p.diagonal && /[Pp]ata/.test(p.nombre));
    d.patas = { marco: patas.filter(p => grupoDe(p) === "marco").length, corta: patas.filter(p => grupoDe(p) === "corta").length };
    let contactos = 0;
    tubos.forEach((a, i) => tubos.slice(i + 1).forEach(b => {
      if (!a.diagonal && !b.diagonal && grupoDe(a) === grupoDe(b) && seApoyan(a, b)) contactos++;
    }));
    const diagonales = tubos.filter(p => p.diagonal).length;
    d.soldaduras = contactos + 2 * diagonales + planchas.length + pestanas.length + patas.length;
    if (!elegidos.length) return d;

    const c = d.compras;
    Object.entries(d.tubos).forEach(([k, t]) => { c[TUBOS[k].codigo] = t.barras; });
    c["H-21"] = c["H-22"] = planchas.length;
    const cortos = planchas.length - (c["H-23"] || 0);
    if (cortos) c["H-33"] = cortos;
    c["H-24"] = c["H-35"] = patas.length;
    c["H-25"] = d.puntas.filter(q => q.tipo === "40x40").length;
    const anchos = d.puntas.filter(q => q.tipo === "80x40").length;
    if (anchos) c["T-25"] = anchos;
    const chicos = d.puntas.filter(q => q.tipo === "20x20").length;
    if (chicos) c["T-22"] = chicos;

    const tabla = d.piezas.find(p => p.nombre === "Estante de la CPU");
    if (tabla) {
      planchas.filter(p => p.estante).forEach(p =>
        d.perforaciones.push({ pieza: tabla.nombre, x: p.pos[0] + 20, y: p.pos[1] + 20, diametro: 3 }));
    }
    const tablasExtra = d.piezas.filter(p => p.extra && /^Melamina/.test(p.material));
    if (tablasExtra.length) {
      const mm = tablasExtra.reduce((s, p) => s + 2 * (p.largo + p.ancho), 0);
      d.cantos.extras = mm;
      c["H-09"] = Math.ceil((d.cantos.tapa + d.cantos.repisa + mm) * 1.1 / 1000 * 10) / 10;
      d.kgExtras = redondear(tablasExtra.reduce((s, p) => s + p.largo * p.ancho * 18, 0) / 1e9 * 680);
      d.kgTapa += d.kgExtras;
    }
    const mallas = d.piezas.filter(p => p.extra === "malla" && p.material === "Malla de metal con rombos");
    if (mallas.length) {
      const marco = d.piezas.find(p => p.nombre === "Malla: marco (abajo)");
      const paño = d.piezas.find(p => p.nombre === "Malla: marco (parante 1)").largo + 40;
      d.malla = { largo: marco.largo, alto: paño, partes: mallas.map(p => ({ largo: p.largo, alto: p.ancho })) };
      c["M-01"] = Math.ceil(marco.largo / 100) / 10;
      c["P-01"] = pestanas.length;
      c["H-30"] = (c["H-30"] || 0) + pestanas.length;
    }
    if (ex.elevador) {
      const n = d.piezas.filter(p => p.material === "Escuadra chica").length;
      c["E-01"] = n; c["E-02"] = 4 * n; c["E-03"] = 8;
    }
    if (ex.repisaPared) {
      const n = d.piezas.filter(p => p.material === "Escuadra de repisa").length;
      c["R-01"] = n; c["R-02"] = 2 * n; c["R-03"] = 2 * n;
    }
    const led = d.piezas.find(p => p.material === "Tira LED");
    if (led) {
      const metros = Math.ceil(led.largo / 100) / 10;
      d.led = { metros, amperios: 2 };   // 12 V, hasta 10 W por metro y 1,5 m: fuente de 2 A
      c["L-01"] = metros; c["L-02"] = 1;
    }
    return d;
  }

  // Los dos estilos con los mismos extras, para pedir precio por los dos.
  function comparar(receta, extras) {
    const uno = x => {
      const d = despiece(receta, { ...extras, estiloX: x });
      const t = d.piezas.filter(esTubo);
      return {
        d, tubos: d.tubos,
        metros: Math.round(Object.values(d.tubos).reduce((s, q) => s + q.mm, 0) / 100) / 10,
        piezas: t.length, plaquitas: d.compras["H-21"], uniones: d.soldaduras, kg: d.kgMarco, malla: d.malla || null,
      };
    };
    return { sencillo: uno(false), x: uno(true) };
  }

  return { despiece, comparar, puntas, barras, seccion, tipoTubo, grupoDe, seApoyan, TUBOS };
})();
if (typeof module !== "undefined") module.exports = Fabricacion;
