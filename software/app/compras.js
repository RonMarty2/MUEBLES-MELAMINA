/* Pantalla «Qué comprar»: tres hojas para llevar a la maderera, la ferretería y el soldador.
   Todas las cantidades y medidas salen de MotorMetal.despiece(receta); aquí no hay números de la pieza escritos a mano.
   Compras.hojas, Compras.planoPlaca y Compras.tubos son puras (sin DOM). Compras.montar dibuja la pantalla.
   Sirve en el navegador (global) y en node (module.exports), igual que motor_metal.js. */
const Compras = (() => {
  "use strict";
  const motor = () => (typeof MotorMetal !== "undefined" ? MotorMetal : require("./motor_metal.js"));

  const PLACA = { largo: 2600, ancho: 1830, separacion: 4 };
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const CLAVE_MARCAS = "mi_escritorio_compras";
  const ORDEN = ["maderera", "ferreteria", "soldador"];
  const PESTANA = { maderera: "Maderera", ferreteria: "Ferretería", soldador: "Soldador" };
  const COLORES_CON_VETA = ["Roble", "Nogal", "Roble oscuro"];   // los mismos que tienen veta en COLORES_TAPA de la guía

  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const coma = x => String(x).replace(".", ",");
  const cmTxt = mm => coma(Math.round(mm) / 10);          // 2000 -> "200", 605 -> "60,5"
  const mmTxt = mm => `${Math.round(mm)} mm`;
  const cmCm = mm => `${cmTxt(mm)} cm`;                   // para Ronald: centímetros con coma
  // Metros para el canto: +10 % y redondeo hacia arriba a 0,1 m (misma cuenta que el motor)
  const metrosDeCanto = mm => Math.ceil(+(mm * 1.1 / 100).toFixed(6)) / 10;

  const LINDO = [
    [/^Brazo: /, "Parte corta: "],
    [/Pata delantera/, "Pata de adelante"],
    [/Pata trasera/, "Pata de atrás"],
    [/Larguero superior delantero/, "Barra de arriba, de adelante"],
    [/Larguero superior trasero/, "Barra de arriba, de atrás"],
    [/Larguero inferior trasero/, "Barra baja, de atrás"],
    [/Travesaño superior/, "Travesaño de arriba"],
    [/Travesaño intermedio/, "Travesaño del medio"],
    [/Travesaño inferior/, "Travesaño bajo"],
    [/capa inferior/, "de abajo"],
    [/capa superior/, "de arriba"],
    [/\(izq\)/, "(izquierda)"],
    [/\(der\)/, "(derecha)"],
    [/Oreja de fijación/, "Plaquita"],
    [/Parte corta: repisa/, "Repisa de la parte corta"],
  ];
  const lindo = nombre => LINDO.reduce((s, [re, to]) => s.replace(re, to), nombre);
  // Nombre corto para escribir dentro de la tabla dibujada sobre la placa
  const cortoNombre = pieza => {
    if (/^Repisa/.test(pieza)) return "Repisa";
    if (/^Parte corta/.test(pieza)) return /abajo/.test(pieza) ? "Parte corta de abajo" : "Parte corta";
    return /abajo/.test(pieza) ? "Tapa de abajo" : "Tapa";
  };

  const esTapa = p => /^(Melamina|Aglomerado)/.test(p.material);
  const esTubo = p => p.material === motor().MATERIAL_TUBO;
  const esPlaquita = p => /^Oreja/.test(p.nombre);
  const ESPESOR_PLAQUITA = 3, LADO_PLAQUITA = 40;

  // Tablas de madera: una por cada tapa, repisa o parte corta. Largo = lado mayor, ancho = lado menor.
  function cortesDe(d, color) {
    return d.piezas.filter(esTapa).map(p => {
      const melamina = /^Melamina/.test(p.material);
      return {
        pieza: lindo(p.nombre),
        corto: cortoNombre(lindo(p.nombre)),
        largo: Math.max(p.dim[0], p.dim[1]),
        ancho: Math.min(p.dim[0], p.dim[1]),
        material: melamina ? `Melamina de 18 mm, color ${color}` : "Aglomerado crudo de 18 mm",
        cantidad: 1,
        veta: melamina && COLORES_CON_VETA.includes(color),
        capa: melamina ? "visible" : "oculta",
        piezas: [p.nombre],
      };
    });
  }

  // Dibujo del corte sobre una placa de 2600 x 1830: tabla acostada abajo, parte corta encima, repisa al lado.
  // Sin girar ninguna tabla: el lado largo va siempre a lo largo de la placa (la veta queda igual en todas).
  function planoPlaca(d, capa) {
    const cual = capa || "visible";
    const orden = cortesDe(d, "").filter(c => c.capa === cual)
      .sort((a, b) => b.ancho - a.ancho || b.largo - a.largo);
    const filas = [];
    return orden.map(c => {
      const fila = filas[filas.length - 1];
      let x, y;
      if (fila && fila.x + c.largo <= PLACA.largo && c.ancho <= fila.alto) {
        x = fila.x;
        y = fila.y;
        fila.x += c.largo + PLACA.separacion;
      } else {
        y = fila ? fila.y + fila.alto + PLACA.separacion : 0;
        x = 0;
        filas.push({ x: c.largo + PLACA.separacion, y, alto: c.ancho });
      }
      return {
        pieza: c.pieza, corto: c.corto, piezas: c.piezas, veta: c.veta,
        x, y, w: c.largo, h: c.ancho,
        fuera: x + c.largo > PLACA.largo || y + c.ancho > PLACA.ancho,
      };
    });
  }

  // Agujeros para pasar cables en la tapa ya unida. Medidas al centro del agujero.
  function agujerosDe(d) {
    const tapaP = d.piezas.find(p => p.nombre === "Tapa" || p.nombre === "Tapa capa superior (visible)");
    const tapaC = d.piezas.find(p => /^Brazo: tapa( capa superior \(visible\))?$/.test(p.nombre));
    const lista = [];
    d.perforaciones.filter(h => h.diametro >= 20).forEach(h => {
      if (h.pieza === "Tapa") {
        lista.push({ parte: "principal", x: h.x, y: h.y, diametro: h.diametro,
          desdeIzq: h.x - tapaP.pos[0], desdeAtras: tapaP.pos[1] + tapaP.dim[1] - h.y });
      } else if (tapaC && h.pieza === tapaC.nombre) {
        lista.push({ parte: "corta", x: h.x, y: h.y, diametro: h.diametro,
          desdeIzq: h.x - tapaC.pos[0], desdeAtras: h.y - tapaC.pos[1] });
      }
    });
    const chicos = d.perforaciones.filter(h => h.diametro < 20);
    return { agujeros: lista, chicos, tapaP, tapaC };
  }

  // Tubos agrupados por largo, de mayor a menor. Cada grupo con su letra.
  function tubos(d) {
    const grupos = new Map();
    d.piezas.filter(esTubo).forEach(p => {
      const largo = Math.round(p.largo);
      if (!grupos.has(largo)) grupos.set(largo, []);
      grupos.get(largo).push(p);
    });
    return [...grupos.keys()].sort((a, b) => b - a).map((largo, i) => {
      const ps = grupos.get(largo);
      return {
        letra: LETRAS[i], largo, cantidad: ps.length,
        piezas: ps.map(p => p.nombre),
        donde: ps.map(p => lindo(p.nombre)),
      };
    });
  }

  function letrasDeTubos(d) {
    const mapa = {};
    tubos(d).forEach(g => g.piezas.forEach(n => { mapa[n] = g.letra; }));
    return mapa;
  }

  // Dónde se suelda cada plaquita, para el soldador. Medidas al CENTRO de cada plaquita, en mm, salidas de las
  // posiciones reales de piezas (L derecha, L izquierda y recto). Devuelve [{texto, medidas}].
  function plaquitasDe(d) {
    const orejas = d.piezas.filter(esPlaquita);
    const zTope = Math.max(...orejas.map(p => p.pos[2]));                 // al ras de arriba del marco
    const esTope = p => p.pos[2] === zTope;
    const centroX = p => p.pos[0] + p.dim[0] / 2;
    const centroY = p => p.pos[1] + p.dim[1] / 2;
    const parte = (nombre) => nombre.replace(/ \d+$/, "");
    const salida = [];

    // 1. Marco principal: en cada travesaño de arriba, dos plaquitas del mismo lado (una cerca de adelante, otra de atrás)
    const adel = d.piezas.find(p => p.nombre === "Larguero superior delantero");
    const atras = d.piezas.find(p => p.nombre === "Larguero superior trasero");
    const caraAdel = adel.pos[1], caraAtras = atras.pos[1] + atras.dim[1];   // caras de afuera de los tubos de adelante y de atrás
    const travesanos = d.piezas.filter(p => esTubo(p) && /^Travesaño (superior|intermedio)/.test(p.nombre));
    travesanos.forEach(t => {
      const ps = orejas.filter(p => esTope(p) && p.pos[1] >= 0 && (
        Math.abs(p.pos[0] - (t.pos[0] + t.dim[0])) < 0.5 || Math.abs(p.pos[0] + p.dim[0] - t.pos[0]) < 0.5))
        .sort((a, b) => a.pos[1] - b.pos[1]);
      if (ps.length === 0) return;
      const lado = ps[0].pos[0] > t.pos[0] ? "a la derecha" : "a la izquierda";
      const medidas = ps.map(p => [centroY(p) - caraAdel, caraAtras - centroY(p)]).reduce((a, b) => a.concat(b), []);
      salida.push({
        texto: `${parte(lindo(t.nombre))}, ${lado} del tubo, al ras de arriba: una plaquita queda a ${Math.round(medidas[0])} mm de la cara de afuera del tubo de adelante y a ${Math.round(medidas[1])} mm de la del tubo de atrás; la otra, a ${Math.round(medidas[2])} mm de la del tubo de adelante y a ${Math.round(medidas[3])} mm de la del tubo de atrás.`,
        medidas,
      });
    });

    // 2. Parte corta: en cada travesaño de arriba de la parte corta, dos plaquitas a los lados; las medidas son a los tubos largos
    const largas = d.piezas.filter(p => esTubo(p) && /^Brazo: barra larga/.test(p.nombre));
    if (largas.length === 2) {
      const izqX = Math.min(...largas.map(p => p.pos[0]));
      const derX = Math.max(...largas.map(p => p.pos[0] + p.dim[0]));
      const travBrazo = d.piezas.filter(p => esTubo(p) && /^Brazo: travesaño/.test(p.nombre));
      travBrazo.forEach(t => {
        const ps = orejas.filter(p => esTope(p) && p.pos[1] < 0 && (
          Math.abs(p.pos[1] - (t.pos[1] + t.dim[1])) < 0.5 || Math.abs(p.pos[1] + p.dim[1] - t.pos[1]) < 0.5))
          .sort((a, b) => a.pos[0] - b.pos[0]);
        if (ps.length === 0) return;
        const lado = ps[0].pos[1] > t.pos[1] ? "del lado del escritorio" : "del lado de la punta";
        const medidas = ps.map(p => [centroX(p) - izqX, derX - centroX(p)]).reduce((a, b) => a.concat(b), []);
        salida.push({
          texto: `${parte(lindo(t.nombre))}, ${lado}, al ras de arriba: una plaquita queda a ${Math.round(medidas[0])} mm de la cara de afuera del tubo largo de la izquierda y a ${Math.round(medidas[1])} mm del de la derecha; la otra, a ${Math.round(medidas[2])} mm del de la izquierda y a ${Math.round(medidas[3])} mm del de la derecha.`,
          medidas,
        });
      });
    }

    // 3. Repisa: las 2 que van aparte, en la cara de adentro de cada soporte, al ras de arriba
    const soportes = d.piezas.filter(p => esTubo(p) && /^Brazo: soporte de la repisa/.test(p.nombre));
    const repisa = orejas.filter(p => !esTope(p) && p.pos[1] < 0);
    if (repisa.length) {
      const medidas = [];
      soportes.forEach(s => {
        const p = repisa.find(q => Math.abs(q.pos[0] - (s.pos[0] + s.dim[0])) < 0.5 || Math.abs(q.pos[0] + q.dim[0] - s.pos[0]) < 0.5);
        if (p) medidas.push(centroY(p) - s.pos[1]);   // desde el extremo de adelante del soporte
      });
      salida.push({
        texto: `Repisa (son 2, van aparte): en la cara de adentro de cada soporte de la repisa, al ras de arriba. ${medidas.every(m => Math.round(m) === Math.round(medidas[0]))
          ? `Su centro queda a ${Math.round(medidas[0])} mm del extremo que toca la pata, en cada soporte.`
          : `Su centro queda a ${medidas.map(m => Math.round(m)).join(" mm y a ")} mm del extremo que toca la pata, en cada soporte.`}`,
        medidas,
      });
    }
    return salida;
  }

  // ---------- Dibujos (SVG propio, líneas simples) ----------
  const NS = 'xmlns="http://www.w3.org/2000/svg"';
  const svg = (vb, cuerpo, etiqueta) =>
    `<svg ${NS} viewBox="${vb.map(n => Math.round(n * 10) / 10).join(" ")}" role="img" aria-label="${esc(etiqueta)}">${cuerpo}</svg>`;

  function svgPlaca(rects) {
    const L = PLACA.largo, A = PLACA.ancho, fs = 100;
    let g = `<rect x="0" y="0" width="${L}" height="${A}" class="placa"/>`;
    for (const r of rects) {
      const yS = A - (r.y + r.h);            // la placa se dibuja con la base abajo
      const cx = r.x + r.w / 2, cy = yS + r.h / 2;
      const letra = Math.min(fs, r.w / 8.5);
      g += `<rect x="${r.x}" y="${yS}" width="${r.w}" height="${r.h}" class="corte${r.fuera ? " fuera" : ""}"/>`;
      g += `<text x="${cx}" y="${cy - fs * 0.15}" font-size="${letra}" text-anchor="middle" class="txt">${esc(r.corto)}</text>`;
      g += `<text x="${cx}" y="${cy + fs * 0.95}" font-size="${letra}" text-anchor="middle" class="txt">${cmTxt(r.w)} × ${cmTxt(r.h)} cm</text>`;
    }
    return svg([0, 0, L, A], g, "Dibujo del corte sobre la placa");
  }

  const VISTAS = [
    { id: "frente", titulo: "De frente", h: 0, v: 2 },
    { id: "costado", titulo: "De costado", h: 1, v: 2 },
    { id: "arriba", titulo: "Desde arriba (adelante abajo)", h: 0, v: 1 },
  ];

  function svgVista(piezas, letras, vista) {
    const cajas = piezas.map(p => ({ p, x: p.pos[vista.h], w: p.dim[vista.h], y: p.pos[vista.v], h: p.dim[vista.v] }));
    if (vista.id === "arriba") cajas.sort((a, b) => a.p.pos[2] - b.p.pos[2]);
    const x0 = Math.min(...cajas.map(c => c.x)), x1 = Math.max(...cajas.map(c => c.x + c.w));
    const y0 = Math.min(...cajas.map(c => c.y)), y1 = Math.max(...cajas.map(c => c.y + c.h));
    const m = 120, fs = Math.max(70, (x1 - x0) / 34), fc = Math.max(60, fs * 0.85);
    let g = "";
    for (const c of cajas) {
      g += `<rect x="${c.x}" y="${-(c.y + c.h)}" width="${c.w}" height="${c.h}" class="${esTubo(c.p) ? "tubo" : "plaquita"}"/>`;
    }
    // Primero los tubos vistos de punta; los largos corren su letra a lo largo del tubo para no tapar otra
    const puestas = [], largoDe = c => Math.max(c.w, c.h);
    for (const c of cajas.filter(k => letras[k.p.nombre]).sort((a, b) => largoDe(a) - largoDe(b))) {
      const letra = letras[c.p.nombre];
      const sitios = (largoDe(c) > fs * 2 ? [0, 0.12, -0.12, 0.2, -0.2, 0.28, -0.28, 0.36, -0.36, 0.42, -0.42] : [0]).map(t =>
        [c.x + c.w / 2 + (c.w >= c.h ? t * c.w : 0), -(c.y + c.h / 2) + (c.h > c.w ? t * c.h : 0)]);
      const cerca = (s, o) => Math.hypot(s[0] - o.x, s[1] - o.y) < fs * 1.3;
      if (puestas.some(o => o.letra === letra && Math.hypot(sitios[0][0] - o.x0, sitios[0][1] - o.y0) < 1)) continue;   // un tubo igual justo detrás
      const [cx, cy] = sitios.find(s => !puestas.some(o => cerca(s, o))) || sitios[0];
      puestas.push({ letra, x: cx, y: cy, x0: sitios[0][0], y0: sitios[0][1] });
      g += `<circle cx="${cx}" cy="${cy}" r="${fs * 0.62}" class="marca"/>`;
      g += `<text x="${cx}" y="${cy + fs * 0.34}" font-size="${fs}" class="letra">${letra}</text>`;
    }
    // Cotas en mm: la horizontal bajo el dibujo, la vertical a la izquierda; fuera del dibujo, sin encimarse con las letras
    const NOMBRE_EJE = ["ancho", "fondo", "alto"];           // eje 0 = x, 1 = y, 2 = z
    const cotaH = x1 - x0, cotaV = y1 - y0;
    const lineaH = -y0 + 70, baseH = lineaH + 20 + fc * 0.8;
    const lineaV = x0 - 70, baseV = x0 - 125;
    g += `<path d="M${x0} ${lineaH}H${x1} M${x0} ${lineaH - 20}V${lineaH + 20} M${x1} ${lineaH - 20}V${lineaH + 20}" class="cota"/>`;
    g += `<text x="${(x0 + x1) / 2}" y="${baseH}" font-size="${fc}" class="cota-txt" text-anchor="middle">${NOMBRE_EJE[vista.h]} ${Math.round(cotaH)} mm</text>`;
    g += `<path d="M${lineaV} ${-y1}V${-y0} M${lineaV - 20} ${-y1}H${lineaV + 20} M${lineaV - 20} ${-y0}H${lineaV + 20}" class="cota"/>`;
    const cyV = -(y0 + y1) / 2;
    g += `<text x="${baseV}" y="${cyV}" font-size="${fc}" class="cota-txt" text-anchor="middle" transform="rotate(-90 ${baseV} ${cyV})">${NOMBRE_EJE[vista.v]} ${Math.round(cotaV)} mm</text>`;
    const izq = m + fc * 1.6 + 40, abajo = m + fc * 1.8 + 40;
    return svg([x0 - izq, -y1 - m, x1 - x0 + izq + m, y1 - y0 + m + abajo], g, vista.titulo);
  }

  // Medidas de un marco (solo tubos y plaquitas de esa parte)
  function medidasMarco(piezas, e) {
    const cajas = piezas.map(p => ({ x: p.pos[0], w: p.dim[0], y: p.pos[1], h: p.dim[1], z: p.pos[2], k: p.dim[2] }));
    const ancho = Math.max(...cajas.map(c => c.x + c.w)) - Math.min(...cajas.map(c => c.x));
    const fondo = Math.max(...cajas.map(c => c.y + c.h)) - Math.min(...cajas.map(c => c.y));
    const alto = Math.max(...cajas.map(c => c.z + c.k)) - Math.min(...cajas.map(c => c.z));
    // Altura de las barras bajas: desde la punta de abajo de la pata (el tubo nace sobre la pata regulable)
    const bajos = [...new Set(piezas.filter(p => esTubo(p) && /inferior|barra baja/i.test(p.nombre))
      .map(p => Math.round(p.pos[2] - motor().ALTO_NIVELADOR)))].sort((a, b) => a - b);
    const trav = piezas.filter(p => esTubo(p) && /travesaño/i.test(p.nombre) && !/inferior/i.test(p.nombre));
    const ejeX = new Set(trav.map(p => p.pos[0])).size > 1;
    const vals = [...new Set(trav.map(p => Math.round(ejeX ? p.pos[0] : p.pos[1])))].sort((a, b) => a - b);
    const huecos = vals.slice(1).map((v, i) => v - vals[i] - e);
    const parejos = huecos.every(h => h === huecos[0]);
    return {
      ancho, fondo, alto, bajos,
      huecos: parejos ? [huecos[0]] : huecos,
    };
  }

  // Perfil de la bandeja (chapa de 1,5 mm): labio 40, fondo 150, pared 80, pestaña 40
  function svgBandeja() {
    const pts = "0,-40 0,0 150,0 150,-80 190,-80";
    const g = `<polyline points="${pts}" class="chapa"/>`
      + `<text x="-14" y="-20" font-size="13" class="txt" text-anchor="end">labio 40</text>`
      + `<text x="75" y="16" font-size="13" class="txt" text-anchor="middle">fondo 150</text>`
      + `<text x="156" y="-44" font-size="13" class="txt">pared 80</text>`
      + `<text x="170" y="-88" font-size="13" class="txt" text-anchor="middle">pestaña 40</text>`
      + `<text x="95" y="38" font-size="13" class="txt" text-anchor="middle">desarrollo de la chapa: 310 mm</text>`;
    return svg([-70, -110, 290, 170], g, "Perfil de la bandeja de cables");
  }

  // Tapa ya unida con los agujeros para cables (vista desde arriba, adelante abajo)
  function svgTapaUnida(ags) {
    const cajas = [ags.tapaP];
    if (ags.tapaC) cajas.push(ags.tapaC);
    const x0 = Math.min(...cajas.map(p => p.pos[0])), x1 = Math.max(...cajas.map(p => p.pos[0] + p.dim[0]));
    const y0 = Math.min(...cajas.map(p => p.pos[1])), y1 = Math.max(...cajas.map(p => p.pos[1] + p.dim[1]));
    let g = "";
    for (const p of cajas) {
      g += `<rect x="${p.pos[0]}" y="${-(p.pos[1] + p.dim[1])}" width="${p.dim[0]}" height="${p.dim[1]}" class="tapa"/>`;
    }
    ags.todos.forEach(h => {
      g += `<circle cx="${h.x}" cy="${-h.y}" r="${h.diametro / 2}" class="${h.diametro >= 20 ? "agujero" : "chico"}"/>`;
    });
    ags.agujeros.forEach((h, i) => {
      g += `<text x="${h.x}" y="${-h.y + 22}" font-size="70" class="letra">${i + 1}</text>`;
    });
    g += `<text x="${x0 + 20}" y="${-y1 + 80}" font-size="60" class="txt">atrás</text>`;
    g += `<text x="${x0 + 20}" y="${-y0 - 40}" font-size="60" class="txt">adelante</text>`;
    return svg([x0 - 150, -y1 - 150, x1 - x0 + 300, y1 - y0 + 300], g, "Tapa unida con los agujeros de los cables");
  }

  // Iconos de los renglones: líneas simples de 64 × 64
  const ico = cuerpo => `<svg ${NS} viewBox="0 0 64 64" class="icono" aria-hidden="true">${cuerpo}</svg>`;
  const ICONOS = {
    placa: ico('<rect x="6" y="12" width="52" height="40"/><path d="M10 22h44M10 32h44M10 42h44" class="fino"/>'),
    aglomerado: ico('<rect x="6" y="12" width="52" height="40"/><path d="M12 18l5 5M24 18l5 5M36 18l5 5M12 30l5 5M24 30l5 5M36 30l5 5M12 42l5 5M24 42l5 5M36 42l5 5" class="fino"/>'),
    canto: ico('<rect x="6" y="26" width="52" height="12"/><circle cx="14" cy="32" r="5" class="fino"/>'),
    tornillo: ico('<rect x="4" y="27" width="12" height="10"/><path d="M16 32h42M22 27v10M30 27v10M38 27v10M46 27v10" class="fino"/>'),
    tuerca: ico('<polygon points="32,8 52,20 52,44 32,56 12,44 12,20"/><circle cx="32" cy="32" r="8"/>'),
    perno: ico('<polygon points="4,24 14,18 14,46 4,40"/><rect x="14" y="28" width="46" height="8"/><path d="M24 28v8M34 28v8M44 28v8" class="fino"/>'),
    tapon: ico('<rect x="12" y="20" width="40" height="24" rx="4"/><circle cx="32" cy="32" r="6"/>'),
    cola: ico('<rect x="20" y="22" width="24" height="34" rx="3"/><rect x="27" y="10" width="10" height="12"/><path d="M20 34h24" class="fino"/>'),
    pata: ico('<rect x="26" y="6" width="12" height="38"/><rect x="16" y="46" width="32" height="8"/><path d="M26 16h12" class="fino"/>'),
    pintura: ico('<rect x="18" y="22" width="28" height="34" rx="3"/><ellipse cx="32" cy="22" rx="14" ry="4"/><path d="M46 32l8-14" class="fino"/>'),
    regleta: ico('<rect x="6" y="24" width="52" height="16"/><path d="M12 28h5M20 28h5M28 28h5M36 28h5M44 28h5M52 28h2" class="fino"/>'),
    base: ico('<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="8" class="fino"/>'),
    barra: ico('<rect x="4" y="27" width="56" height="10"/><path d="M4 27l-2 10 2 10M60 27l2 10-2 10" class="fino"/>'),
    plaquita: ico('<rect x="16" y="16" width="32" height="32"/><circle cx="32" cy="32" r="5" class="fino"/>'),
    soldadura: ico('<path d="M6 46l10-14 10 14 10-14 10 14 10-14 10 14" class="fino"/><path d="M10 54h44" class="fino"/>'),
    bandeja: ico('<polyline points="10,16 10,50 48,50 48,34 56,34"/>'),
    lija: ico('<rect x="10" y="16" width="44" height="32"/><path d="M16 24h2M26 24h2M36 24h2M46 24h2M16 34h2M26 34h2M36 34h2M46 34h2M16 42h2M26 42h2M36 42h2M46 42h2" class="fino"/>'),
    trapo: ico('<path d="M10 20c8 8 4 16 12 20s12-6 20 0 6-10 12-14" class="fino"/><rect x="10" y="16" width="44" height="32" class="fino"/>'),
    cinta: ico('<circle cx="22" cy="32" r="14"/><circle cx="22" cy="32" r="5" class="fino"/><path d="M36 32h18" class="fino"/>'),
    broca: ico('<rect x="28" y="6" width="8" height="40"/><path d="M28 46l4 12 4-12" class="fino"/>'),
    lapiz: ico('<path d="M10 54l4-14 26-26 10 10-26 26z"/><path d="M40 16l8 8" class="fino"/>'),
    metro: ico('<rect x="6" y="24" width="52" height="16"/><path d="M12 24v6M18 24v4M24 24v6M30 24v4M36 24v6M42 24v4M48 24v6" class="fino"/>'),
    nivel: ico('<rect x="6" y="22" width="52" height="20"/><circle cx="32" cy="32" r="5"/>'),
    taladro: ico('<path d="M8 16h32v14H26l4 24H16l-3-24H8z"/><rect x="40" y="19" width="6" height="8"/><path d="M46 23h14" class="fino"/>'),
    allen: ico('<path d="M10 10h8v36h36v8H10z"/>'),
    brocha: ico('<rect x="27" y="4" width="10" height="24" rx="4"/><rect x="18" y="28" width="28" height="8"/><path d="M19 36l2 22h22l2-22"/><path d="M27 40v14M32 40v14M37 40v14" class="fino"/>'),
    lentes: ico('<rect x="6" y="24" width="22" height="16" rx="6"/><rect x="36" y="24" width="22" height="16" rx="6"/><path d="M28 30q4-4 8 0"/>'),
    manta: ico('<path d="M8 20h36l12 28H20z"/><path d="M14 34h36M26 20l12 28" class="fino"/>'),
    llave: ico('<circle cx="20" cy="26" r="10"/><path d="M26 32l24 22M44 50l6-4" class="fino"/>'),
  };

  // ---------- Las tres hojas ----------
  function hojas(receta, metal, dEntrada) {
    const d = dEntrada || motor().despiece(receta);
    const c = d.compras;
    const color = receta.material.color;
    const doble = d.espesorTapa === 36;
    const cortaSi = Boolean(receta.brazo);
    const letras = letrasDeTubos(d);
    const R = (codigo, datos) => (c[codigo] === undefined ? null : { codigo, cantidad: c[codigo], ...datos });
    const sinNulos = lista => lista.filter(Boolean);
    const cantoTapaCm = doble ? 4.5 : 2.2;
    const ags = agujerosDe(d);
    const plano = planoPlaca(d, "visible");
    const planoAbajo = doble ? planoPlaca(d, "oculta") : null;
    const cortes = cortesDe(d, color);
    const orejas = d.piezas.filter(esPlaquita);
    const bandeja = d.bandeja;

    // ----- 1. Maderera -----
    const madRen = sinNulos([
      { id: "mad-melamina", codigo: "MELAMINA", nombre: `Placa de melamina de 18 mm, color ${color}`, cantidad: 1,
        unidad: "placa entera (2,60 × 1,83 m)",
        paraQue: "Es la cara que se ve: la tapa y la parte corta, con el color que elegiste. La melamina es madera con una capa de color.",
        comoPedirlo: "Pide la placa entera y que te corten las piezas de la tabla de cortes.", dibujo: ICONOS.placa, piezas: [] },
      doble ? { id: "mad-aglo", codigo: "AGLOMERADO", nombre: "Placa de aglomerado crudo de 18 mm", cantidad: 1,
        unidad: "placa entera (2,60 × 1,83 m)",
        paraQue: "Es la capa de abajo, la que no se ve. El aglomerado es madera prensada sin color.",
        comoPedirlo: "Pide la placa entera y que te corten las piezas de la tabla de cortes.", dibujo: ICONOS.aglomerado, piezas: [] } : null,
      { id: "mad-canto-tapa", codigo: "H-09", nombre: `Cinta de PVC de 2 mm para el borde de la tapa, ${coma(cantoTapaCm)} cm de ancho`,
        cantidad: metrosDeCanto(d.cantos.tapa), unidad: "metros",
        paraQue: `El tapacanto es la cinta que tapa el borde de la tabla. Va en el borde de la tapa${doble ? ", ya con las dos capas unidas" : ""}.`,
        comoPedirlo: "Pide la cinta de PVC en el ancho que dice el nombre. Se compra por metro.", dibujo: ICONOS.canto, piezas: [] },
      cortaSi ? { id: "mad-canto-repisa", codigo: "H-09", nombre: "Cinta de PVC de 2 mm para el borde de la repisa, 2,2 cm de ancho",
        cantidad: metrosDeCanto(d.cantos.repisa), unidad: "metros",
        paraQue: "Es el borde de la repisa de la parte corta.",
        comoPedirlo: "La misma cinta que la del borde de la tapa, en el ancho de 2,2 cm.", dibujo: ICONOS.canto, piezas: [] } : null,
      R("H-04", { id: "mad-tornillos", nombre: "Tornillo para aglomerado de 4 × 30 mm", unidad: "tornillos",
        paraQue: "Une las dos capas de la tapa: se atornilla desde la cara de abajo, que no se ve, con cola de carpintero (la cola para madera) entre las dos capas.",
        comoPedirlo: "Se vende en cajas; pide esta cantidad o la caja más cercana.", dibujo: ICONOS.tornillo, piezas: [] }),
      doble ? { id: "mad-cola", codigo: null, nombre: "Cola de carpintero (cola blanca para madera)", cantidad: 1, unidad: "frasco",
        paraQue: "Pega las dos capas de la tapa antes de atornillarlas. Va entre la capa de color y la de abajo.",
        comoPedirlo: "Pregunta si la ponen ellos.", dibujo: ICONOS.cola, piezas: [] } : null,
    ]);
    const maderera = {
      id: "maderera",
      titulo: "Maderera: tablas cortadas a medida",
      frase: doble
        ? "Quiero estas tablas cortadas a medida. Las dos capas de cada tapa van pegadas y atornilladas una sobre otra, y después el canto (la cinta que tapa el borde)."
        : "Quiero estas tablas cortadas a medida, y la cinta para el borde.",
      grupos: [{ renglones: madRen }],
      secciones: [
        { tipo: "tabla", id: "cortes", titulo: "Tabla de cortes (en cm)",
          cabeza: ["Tabla", "Largo × ancho (cm)", "Material", "Cuántas"],
          filas: cortes.map(t => [t.pieza + (t.veta ? " (con la veta, las líneas de la madera, a lo largo)" : ""), `${cmTxt(t.largo)} × ${cmTxt(t.ancho)}`, t.material, String(t.cantidad)]) },
        { tipo: "placas", id: "placas", titulo: "Cómo cortar cada placa",
          figuras: [{ titulo: doble ? "Placa 1: melamina (la que se ve)" : "Placa: melamina",
              svg: svgPlaca(plano),
              notas: ["La tapa va acostada abajo; encima la parte corta, y al lado la repisa. Cada tabla lleva su nombre y su medida."] }]
            .concat(doble ? [{ titulo: "Placa 2: aglomerado (la de abajo)", svg: svgPlaca(planoAbajo),
              notas: ["Estas son las tablas que van debajo, sin color."] }] : []) },
        { tipo: "lista", id: "pasos-madera", titulo: "Pasos en la maderera", ordenada: true,
          items: sinNulos([
            doble ? "Pide que unan las dos capas: cola de carpintero entre ellas y los tornillos 4 × 30 desde la cara de abajo." : null,
            "Después de unirlas, que peguen el tapacanto en el borde: la cinta va al final, cuando la tapa ya está entera.",
            "Pide que hagan los agujeros de los cables con sierra de copa de 6 cm, en las medidas del dibujo de abajo.",
          ]) },
        { tipo: "tapaUnida", id: "agujeros", titulo: "Agujeros para los cables (tapa ya unida)",
          svg: svgTapaUnida({ ...ags, todos: d.perforaciones.filter(h => h.diametro >= 20) }),
          lineas: sinNulos([
            ...ags.agujeros.map((h, i) => {
              const donde = h.parte === "principal" ? "tapa principal" : "parte corta";
              const atras = h.parte === "principal" ? "del borde de atrás" : "de la punta de la parte corta";
              return `Agujero ${i + 1} (${donde}, de ${cmCm(h.diametro)} de diámetro): a ${cmCm(h.desdeIzq)} del borde izquierdo y a ${cmCm(h.desdeAtras)} ${atras}.`;
            }),
            ags.chicos.length ? "Los agujeros chicos de abajo no se hacen aquí: se marcan después, con el marco puesto." : null,
          ]) },
      ],
    };

    // ----- 2. Ferretería -----
    const herr = [
      { id: "her-llave-m6", nombre: "Llave para el tornillo M6", cantidad: 1, unidad: "llave", paraQue: "Para apretar los tornillos que sujetan la tapa.", comoPedirlo: "Lleva un tornillo a la ferretería para que sea la medida justa.", dibujo: ICONOS.llave, codigo: null, piezas: [] },
      { id: "her-taladro", nombre: "Taladro", cantidad: 1, unidad: "taladro", paraQue: "Para hacer los agujeros chicos de la tapa, donde entran las tuercas.", comoPedirlo: "No hace falta comprarlo: mejor si alguien te lo presta.", dibujo: ICONOS.taladro, codigo: null, piezas: [] },
      { id: "her-llave-inserto", nombre: "Llave para la tuerca de inserto (hexagonal, tipo Allen)", cantidad: 1, unidad: "llave", paraQue: "Para enroscar en la madera las tuercas que van dentro de la tapa.", comoPedirlo: "Pide que en la ferretería la prueben con la tuerca: tiene que entrar justa.", dibujo: ICONOS.allen, codigo: null, piezas: [] },
      { id: "her-broca-8", nombre: "Broca de 8 mm para madera", cantidad: 1, unidad: "broca", paraQue: "Para hacer los agujeros chicos de la tapa, donde entran las tuercas. Se hacen después, con el marco puesto, no en la maderera.", comoPedirlo: "Si alguien te la presta, mejor.", dibujo: ICONOS.broca, codigo: null, piezas: [] },
      { id: "her-lija", nombre: "Lija fina para metal", cantidad: 1, unidad: "hoja", paraQue: "Para pasar por el metal antes de pintar.", comoPedirlo: "Si alguien te la presta, mejor.", dibujo: ICONOS.lija, codigo: null, piezas: [] },
      { id: "her-brocha", nombre: "Brocha", cantidad: 1, unidad: "brocha", paraQue: "Para pintar el marco.", comoPedirlo: "Pide una brocha para esmalte, de unos 5 cm de ancho.", dibujo: ICONOS.brocha, codigo: null, piezas: [] },
      { id: "her-diluyente", nombre: "Diluyente para pintura (aguarrás)", cantidad: 1, unidad: "frasco", paraQue: "Para lavar la brocha entre una capa de pintura y la otra. Si se seca, ya no sirve.", comoPedirlo: "Muestra tu lata de pintura y pide el diluyente que le corresponde.", dibujo: ICONOS.cola, codigo: null, piezas: [] },
      { id: "her-guantes", nombre: "Guantes y lentes de protección", cantidad: 1, unidad: "juego", paraQue: "Para cuidarte las manos y los ojos al lijar, pintar y agujerear.", comoPedirlo: "Pide guantes de trabajo y lentes transparentes.", dibujo: ICONOS.lentes, codigo: null, piezas: [] },
      { id: "her-manta", nombre: "Manta", cantidad: 1, unidad: "manta", paraQue: "Para apoyar la tapa en el piso sin rayarla.", comoPedirlo: "No la compres: usa una de tu casa.", dibujo: ICONOS.manta, codigo: null, piezas: [] },
      { id: "her-cartones", nombre: "Cartones o diarios viejos", cantidad: 1, unidad: "montón", paraQue: "Para poner debajo del marco al pintar. Van aparte de la manta, porque se manchan.", comoPedirlo: "No los compres: junta cajas viejas.", dibujo: ICONOS.manta, codigo: null, piezas: [] },
      { id: "her-trapo", nombre: "Trapo", cantidad: 1, unidad: "trapo", paraQue: "Para limpiar el polvo del metal antes de pintar.", comoPedirlo: "Cualquier trapo viejo.", dibujo: ICONOS.trapo, codigo: null, piezas: [] },
      c["H-32"] ? { id: "her-alcohol", nombre: "Alcohol", cantidad: 1, unidad: "frasco", paraQue: "Para limpiar la tabla antes de pegar las bases de los cables.", comoPedirlo: "El de farmacia; seguro ya tienes en casa.", dibujo: ICONOS.cola, codigo: null, piezas: [] } : null,
      { id: "her-cinta", nombre: "Cinta de papel", cantidad: 1, unidad: "rollo", paraQue: "Para tapar lo que no se pinta.", comoPedirlo: "Si alguien te la presta, mejor.", dibujo: ICONOS.cinta, codigo: null, piezas: [] },
      { id: "her-lapiz", nombre: "Lápiz", cantidad: 1, unidad: "lápiz", paraQue: "Para marcar las medidas.", comoPedirlo: "Cualquiera.", dibujo: ICONOS.lapiz, codigo: null, piezas: [] },
      { id: "her-metro", nombre: "Metro", cantidad: 1, unidad: "metro", paraQue: "Para medir.", comoPedirlo: "Si alguien te lo presta, mejor.", dibujo: ICONOS.metro, codigo: null, piezas: [] },
      { id: "her-nivel", nombre: "Nivel chico", cantidad: 1, unidad: "nivel", paraQue: "Para ver que la tapa quede pareja.", comoPedirlo: "Si alguien te lo presta, mejor.", dibujo: ICONOS.nivel, codigo: null, piezas: [] },
      cortaSi ? { id: "her-llaves-13", nombre: "Llave de 13 mm", cantidad: 2, unidad: "llaves", paraQue: "Para apretar los dos pernos grandes que unen las dos partes (tuerca y tornillo M8).", comoPedirlo: "Si alguien te las presta, mejor.", dibujo: ICONOS.llave, codigo: null, piezas: [] } : null,
    ].filter(Boolean);
    const patasMain = d.piezas.filter(p => /^Pata /.test(p.nombre)).length;
    const patasCorta = d.piezas.filter(p => /^Brazo: pata/.test(p.nombre)).length;
    const ferreteria = {
      id: "ferreteria",
      titulo: "Ferretería: tornillos y piezas",
      frase: "Quiero estos herrajes para un escritorio de metal, con las cantidades de esta hoja.",
      grupos: [
        { renglones: sinNulos([
          R("H-22", { id: "fer-tuerca", nombre: "Tuerca de inserto M6 para madera", unidad: "tuercas",
            paraQue: "Se mete en la tapa, desde abajo, en un agujero de 8 mm. Ahí se atornilla la plaquita que sujeta la tapa.",
            comoPedirlo: "Pide tuercas de inserto para madera, rosca M6 de 13 mm.", dibujo: ICONOS.tuerca, piezas: [] }),
          R("H-23", { id: "fer-tornillo-m6", nombre: "Tornillo M6 × 16 con arandela", unidad: "tornillos",
            paraQue: "Entra por la plaquita del marco y se enrosca en la tuerca de la tapa. Así la tapa queda sujeta.",
            comoPedirlo: "Pide tornillos M6 de 16 mm con arandela.", dibujo: ICONOS.tornillo, piezas: [] }),
          R("H-24", { id: "fer-pata", nombre: "Pata regulable M8 con base", unidad: "patas",
            paraQue: `Son las patas que se ajustan para que el escritorio no baile. Van una en la punta de abajo de cada pata del marco: ${patasMain} del escritorio${cortaSi ? ` y ${patasCorta} de la parte corta` : ""}.`,
            comoPedirlo: "Llévaselo al soldador: la base con tuerca se suelda al tubo.", dibujo: ICONOS.pata, piezas: [] }),
          R("H-25", { id: "fer-tapon", nombre: "Tapón plástico de 40 × 40 mm", unidad: "tapones",
            paraQue: `Van en las puntas abiertas de las barras de arriba del escritorio${cortaSi ? ", la punta de la parte corta y los soportes de la repisa" : ""}, para que no entre polvo ni humedad.`,
            comoPedirlo: "Pide tapones para tubo cuadrado de 40 × 40 mm.", dibujo: ICONOS.tapon, piezas: [] }),
          R("H-26", { id: "fer-pintura", nombre: `Pintura para metal: anticorrosiva y de esmalte, color ${metal}`, unidad: "juego",
            paraQue: `Pinta el marco y las patas. La pintura anticorrosiva protege el metal y el esmalte le da color: ${metal}.`,
            comoPedirlo: "Pide una base anticorrosiva y un esmalte del mismo color.", dibujo: ICONOS.pintura, piezas: [] }),
          cortaSi ? R("H-28", { id: "fer-perno", nombre: "Perno M8 × 100 con 2 arandelas anchas y tuerca de seguridad", unidad: "pernos",
            paraQue: "Une la parte corta con el escritorio. Entra por el agujero de cada tubo. La tuerca de seguridad no se afloja sola.",
            comoPedirlo: "Pide pernos M8 de 100 mm con arandelas anchas y tuerca de seguridad.", dibujo: ICONOS.perno, piezas: [] }) : null,
          R("H-06", { id: "fer-tapa-cables", nombre: "Tapa plástica para el agujero de los cables", unidad: "tapas",
            paraQue: "Es un aro con tapita: cubre el borde del agujero y la tapita deja pasar los cables. Va en el agujero de la tapa.",
            comoPedirlo: `Pide el tamaño del agujero: un aro con tapita para ${cmCm(receta.pasacables.diametro)} de diámetro.`, dibujo: ICONOS.tapon, piezas: [] }),
          R("H-30", { id: "fer-tornillo-bandeja", nombre: "Tornillo autoperforante para metal de 4,8 × 16 mm", unidad: "tornillos",
            paraQue: "Sujeta la bandeja de cables. Lo necesita el soldador para colocarla.",
            comoPedirlo: "Llévaselo al soldador junto con la bandeja.", dibujo: ICONOS.tornillo, piezas: [] }),
          R("H-31", { id: "fer-regleta", nombre: "Regleta de 8 tomacorrientes con protector y cable de 3 metros", unidad: "regleta",
            paraQue: "Aquí se enchufa todo: la computadora, el monitor, el router. Va en la bandeja debajo de la tapa.",
            comoPedirlo: "Pide una regleta de 8 tomas con protector contra picos de luz y cable de 3 m.", dibujo: ICONOS.regleta, piezas: [] }),
          R("H-32", { id: "fer-base-adhesiva", nombre: "Base adhesiva con precinto para cable", unidad: "bases",
            paraQue: "Se pega debajo de la tapa o en la bandeja para sujetar los cables. No se ve.",
            comoPedirlo: "Pide bases adhesivas con precinto para cable. Lleva un par más, por si una se despega.", dibujo: ICONOS.base, piezas: [] }),
        ]) },
        { titulo: "Para prepararlo y armarlo", nota: "De las herramientas di: «Si alguien te las presta, mejor».", renglones: herr },
      ],
      secciones: [],
    };

    // ----- 3. Soldador -----
    const sold = sinNulos([
      R("H-20", { id: "sol-barras", nombre: "Barra de tubo de acero de 40 × 40 × 2 mm, de 6 metros", unidad: "barras",
        paraQue: `Con estas barras salen todos los tubos de la tabla de tubos. En total son ${coma(d.metrosTubo)} metros de tubo, con los cortes ya contados.`,
        comoPedirlo: "Pide barras enteras de 6 metros. El soldador las corta en los largos de la tabla.", dibujo: ICONOS.barra,
        piezas: [] }),
      R("H-21", { id: "sol-plaquitas", nombre: "Plaquita de 40 × 40 × 3 mm con agujero de 7 mm", unidad: "plaquitas",
        paraQue: "Se suelda al marco. Por su agujero entra el tornillo que sujeta la tapa.",
        comoPedirlo: "Pide plaquitas ya cortadas y con el agujero hecho; el soldador las suelda.", dibujo: ICONOS.plaquita,
        piezas: orejas.map(p => p.nombre) }),
      R("H-27", { id: "sol-trabajo", nombre: "Trabajo de soldadura y armado del marco", unidad: "trabajo",
        paraQue: "Cortar, soldar, lijar y dejar el marco a escuadra (con los ángulos rectos). Se dice que está a escuadra cuando las esquinas son de 90 grados.",
        comoPedirlo: "Pregunta cuánto cobra por el trabajo completo con esta hoja. Pon el precio en la línea.", dibujo: ICONOS.soldadura,
        piezas: [] }),
      bandeja ? R("H-29", { id: "sol-bandeja", nombre: `Bandeja de cables de chapa de 1,5 mm, ${mmTxt(bandeja.dim[0])} de largo`, unidad: "bandeja",
        paraQue: "Va debajo de la tapa: aquí se enchufa todo. Es una chapa doblada, como una caja abierta.",
        comoPedirlo: "Pide la chapa doblada con el perfil de la hoja de abajo.", dibujo: ICONOS.bandeja,
        piezas: ["Bandeja de cables"] }) : null,
    ]);
    const marcos = [];
    const partePrincipal = d.piezas.filter(p => (esTubo(p) || esPlaquita(p)) && p.pos[1] >= 0);
    const parteCorta = d.piezas.filter(p => (esTubo(p) || esPlaquita(p)) && p.pos[1] < 0);
    const dibujosDe = (piezas, titulo) => {
      const m = medidasMarco(piezas, motor().TUBO);
      return {
        titulo,
        medidas: [
          `Ancho ${mmTxt(m.ancho)}, fondo ${mmTxt(m.fondo)}, alto ${mmTxt(m.alto)}. El alto es sin la pata regulable: se mide desde la punta de abajo del tubo de la pata.`,
          `Barras bajas: desde la punta de abajo de la pata hasta la cara de abajo de la barra, ${m.bajos.map(mmTxt).join(" y ")}.`,
          ...(m.bajos.length > 1 ? ["La barra más baja va en los dos costados; la más alta, atrás."] : []),
          `Entre un travesaño y el siguiente hay ${m.huecos.map(mmTxt).join(", ")} libres.`,
        ],
        figuras: VISTAS.map(v => ({ titulo: v.titulo, svg: svgVista(piezas, letras, v) })),
      };
    };
    marcos.push(dibujosDe(cortaSi ? partePrincipal : d.piezas.filter(p => esTubo(p) || esPlaquita(p)),
      cortaSi ? "Escritorio (la parte larga)" : "Marco completo"));
    if (cortaSi) marcos.push(dibujosDe(parteCorta, "Parte corta (es un marco aparte)"));
    const pernos = cortaSi ? (() => {
      const pr = d.piezas.find(p => p.nombre === "Larguero superior delantero");
      const pc = d.piezas.find(p => p.nombre === "Brazo: travesaño de unión");
      return d.uniones.map((u, i) => `Perno ${i + 1}: a ${mmTxt(u.x - pr.pos[0])} de la punta izquierda de la barra de arriba de adelante, y a ${mmTxt(u.x - pc.pos[0])} de la punta izquierda de la barra de la parte corta. Agujero de 9 mm, a media altura del tubo.`);
    })() : [];
    const soldador = {
      id: "soldador",
      titulo: "Soldador: el marco de metal",
      frase: "Necesito este marco soldado con tubo de 40 × 40 × 2 mm, a escuadra y con las soldaduras lijadas.",
      nota: "Aquí las medidas van en milímetros, porque así trabaja el soldador.",
      grupos: [{ renglones: sold }],
      secciones: [
        { tipo: "tabla", id: "tubos", titulo: "Tabla de tubos",
          cabeza: ["Tubo", "Cuántos", "Dónde van"],
          filas: tubos(d).map(g => [`${g.letra}: ${mmTxt(g.largo)}`, String(g.cantidad), g.donde.join("; ")]) },
        { tipo: "marcos", id: "marcos", titulo: "Dibujos del marco", marcos },
        { tipo: "lista", id: "plaquitas", titulo: "Dónde se suelda cada plaquita (medidas al centro de la plaquita)",
          items: plaquitasDe(d).map(x => x.texto) },
        cortaSi ? { tipo: "lista", id: "pernos", titulo: "Los 2 pernos que unen las dos partes", items: pernos } : null,
        bandeja ? { tipo: "bandeja", id: "bandeja", titulo: "Bandeja de cables (chapa de 1,5 mm)",
          medidas: [`Largo ${mmTxt(bandeja.dim[0])}. Desde adelante hacia atrás: labio de 40 hacia arriba, fondo de 150, pared de 80 hacia arriba, pestaña de 40 hacia atrás. En total son 310 mm de chapa.`,
            "La pestaña se atornilla debajo del tubo largo de arriba de atrás, con 4 tornillos (los de la ferretería)."],
          svg: svgBandeja() } : null,
        { tipo: "lista", id: "base", titulo: "Bases de las patas",
          items: [`Base con tuerca M8 soldada en la punta de abajo de cada pata (${patasMain + patasCorta} en total). El color para pintar es el del metal elegido: ${metal}.`] },
        { tipo: "lista", id: "comprobar", titulo: "Antes de pagar, comprueba", items: sinNulos([
          "Las patas apoyan todas a la vez en piso parejo.",
          "Las dos diagonales de arriba miden igual (diferencia de hasta 2 mm).",
          "La tapa apoya pareja sobre las plaquitas.",
          cortaSi ? "Los dos pernos entran sin forzar." : null,
        ]) },
      ].filter(Boolean),
    };

    const cubre = {
      cortes: cortes.reduce((a, t) => a.concat(t.piezas), []),
      tubos: tubos(d).reduce((a, g) => a.concat(g.piezas), []),
      soldador: orejas.map(p => p.nombre).concat(bandeja ? ["Bandeja de cables"] : []),
    };
    return { maderera, ferreteria, soldador, cubre };
  }

  // ---------- Pantalla ----------
  function leerMarcas() {
    try { return JSON.parse(localStorage.getItem(CLAVE_MARCAS) || "{}") || {}; } catch (_) { return {}; }
  }
  function guardarMarca(id, valor) {
    try {
      const m = leerMarcas();
      if (valor) m[id] = true; else delete m[id];
      localStorage.setItem(CLAVE_MARCAS, JSON.stringify(m));
    } catch (_) {}
  }

  function renglonHtml(r, marcas) {
    const cant = typeof r.cantidad === "number" ? coma(r.cantidad) : String(r.cantidad);
    const ya = Boolean(marcas[r.id]);
    return `<article class="renglon${ya ? " listo" : ""}" id="r-${esc(r.id)}">
  <label class="ya-lo-tengo"><input type="checkbox" data-clave="${esc(r.id)}"${ya ? " checked" : ""}> <span>Ya lo tengo</span></label>
  <div class="renglon-cuerpo">
    <div class="dibujo">${r.dibujo || ""}</div>
    <div class="texto">
      <h4 class="renglon-nombre">${esc(r.nombre)}</h4>
      <p class="cantidad"><span class="numero">${esc(cant)}</span> <span class="unidad">${esc(r.unidad || "")}</span></p>
      <p><strong>Para qué sirve:</strong> ${esc(r.paraQue)}</p>
      <p><strong>Cómo pedirlo:</strong> ${esc(r.comoPedirlo)}</p>
      <p class="precio">Precio: ________</p>
    </div>
  </div>
</article>`;
  }

  function listaHtml(items, ordenada) {
    const etiqueta = ordenada ? "ol" : "ul";
    return `<${etiqueta} class="lista">${items.map(i => `<li>${esc(i)}</li>`).join("")}</${etiqueta}>`;
  }

  function seccionHtml(s) {
    const titulo = s.titulo ? `<h3 class="seccion-titulo">${esc(s.titulo)}</h3>` : "";
    if (s.tipo === "tabla") {
      return `<section class="bloque">${titulo}<div class="tabla-wrap"><table class="tabla"><thead><tr>${
        s.cabeza.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${
        s.filas.map(f => `<tr>${f.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
    }
    if (s.tipo === "placas") {
      return `<section class="bloque">${titulo}${s.figuras.map(f => `<figure class="figura"><figcaption>${esc(f.titulo)}</figcaption><div class="svg-wrap">${f.svg}</div>${f.notas.map(n => `<p class="nota">${esc(n)}</p>`).join("")}</figure>`).join("")}</section>`;
    }
    if (s.tipo === "lista") return `<section class="bloque">${titulo}${listaHtml(s.items, s.ordenada)}</section>`;
    if (s.tipo === "tapaUnida") {
      return `<section class="bloque">${titulo}<div class="svg-wrap">${s.svg}</div>${listaHtml(s.lineas, false)}</section>`;
    }
    if (s.tipo === "bandeja") {
      return `<section class="bloque">${titulo}${listaHtml(s.medidas, false)}<div class="svg-wrap chica">${s.svg}</div></section>`;
    }
    if (s.tipo === "marcos") {
      return `<section class="bloque">${titulo}${s.marcos.map(m => `<div class="marco"><h4 class="marco-titulo">${esc(m.titulo)}</h4>${listaHtml(m.medidas, false)}${m.figuras.map(f => `<figure class="figura"><figcaption>${esc(f.titulo)}</figcaption><div class="svg-wrap chica">${f.svg}</div></figure>`).join("")}</div>`).join("")}</section>`;
    }
    return "";
  }

  function panelHtml(h, marcas) {
    const grupos = h.grupos.map(g => `<div class="grupo">${g.titulo ? `<h3 class="seccion-titulo">${esc(g.titulo)}</h3>` : ""}${g.nota ? `<p class="nota">${esc(g.nota)}</p>` : ""}${g.renglones.map(r => renglonHtml(r, marcas)).join("")}</div>`).join("");
    return `<section class="hoja" role="tabpanel" id="panel-${h.id}" aria-labelledby="tab-${h.id}" hidden>
  <header class="hoja-cabeza"><h2>${esc(h.titulo)}</h2><p class="frase"><span class="frase-quien">Para decir al llegar:</span> «${esc(h.frase)}»</p>${h.nota ? `<p class="nota">${esc(h.nota)}</p>` : ""}</header>
  ${grupos}
  ${h.secciones.map(seccionHtml).join("")}
</section>`;
  }

  function pantallaHtml(H, marcas) {
    const pestanas = ORDEN.map((k, i) => `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" class="pestana" data-hoja="${k}">${PESTANA[k]}</button>`).join("");
    return `<div class="compras-cuerpo">
  <h1 class="compras-titulo">Qué comprar</h1>
  <p class="compras-intro">Son tres lugares. Lleva la hoja de cada uno.</p>
  <p class="compras-sinprecio">Todavía no tengo precios de tu zona: anótalos en la hoja cuando preguntes.</p>
  <div class="compras-pestanas" role="tablist" aria-label="Lugares a donde ir">${pestanas}</div>
  ${ORDEN.map(k => panelHtml(H[k], marcas)).join("")}
</div>
<div class="compras-pie">
  <button type="button" class="btn-principal" id="compras-imprimir">Imprimir esta hoja</button>
  <button type="button" class="btn-secundario" id="compras-volver">Volver a mi mueble</button>
  <button type="button" class="btn-secundario" id="compras-preparar">Ya tengo todo: preparar</button>
</div>`;
  }

  // op: {receta, metal, d, alVolver, hoja}. Dibuja la pantalla dentro de «contenedor».
  function montar(contenedor, op) {
    const H = hojas(op.receta, op.metal, op.d);
    contenedor.innerHTML = pantallaHtml(H, leerMarcas());
    const elegir = (k, conFoco) => {
      ORDEN.forEach(j => {
        const activa = j === k;
        contenedor.querySelector(`#panel-${j}`).hidden = !activa;
        const pestana = contenedor.querySelector(`#tab-${j}`);
        pestana.setAttribute("aria-selected", String(activa));
        pestana.tabIndex = activa ? 0 : -1;
        if (activa && conFoco) pestana.focus();
      });
    };
    contenedor.querySelectorAll('[role="tab"]').forEach(t => {
      t.addEventListener("click", () => elegir(t.dataset.hoja, false));
      t.addEventListener("keydown", e => {
        const i = ORDEN.indexOf(t.dataset.hoja);
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % ORDEN.length;
        if (e.key === "ArrowLeft") j = (i + ORDEN.length - 1) % ORDEN.length;
        if (j !== null) { e.preventDefault(); elegir(ORDEN[j], true); }
      });
    });
    contenedor.querySelectorAll('input[type="checkbox"][data-clave]').forEach(cb => {
      cb.addEventListener("change", () => guardarMarca(cb.dataset.clave, cb.checked));
    });
    contenedor.querySelector("#compras-imprimir").addEventListener("click", () => window.print());
    contenedor.querySelector("#compras-volver").addEventListener("click", () => { if (op.alVolver) op.alVolver(); });
    contenedor.querySelector("#compras-preparar").addEventListener("click", () => { if (op.alPreparar) op.alPreparar(); });
    elegir(op.hoja || "maderera", false);
  }

  return { hojas, planoPlaca, tubos, plaquitas: plaquitasDe, montar, PLACA, ORDEN };
})();
if (typeof module !== "undefined") module.exports = Compras;
