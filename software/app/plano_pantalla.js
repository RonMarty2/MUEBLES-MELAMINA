const PlanoPantalla = (() => {
  "use strict";

  const ANCHOS_ROPERO = [2400, 1800, 1500, 1200, 900, 800];
  const ANCHOS_REPISAS = [1200, 900, 600];
  const FECHA_HOJA = { ropero: "28-12-2026", repisas: "28-12-2026" };
  const VERSION_HOJA = { ropero: 5, repisas: 3 };   // ropero 4: agujeros, U de la barra y tapas; repisas 3: dibujo del poste y qué se suelda; repisas 2: la de 90 cm lleva 3 postes

  function obtenerRoperoMod() {
    return typeof RoperoMetal !== "undefined" ? RoperoMetal : require("./ropero_metal.js");
  }

  function obtenerRepisasMod() {
    return typeof RepisasMetal !== "undefined" ? RepisasMetal : require("./repisas_metal.js");
  }

  function esc(texto) {
    return String(texto == null ? "" : texto)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cmTexto(mm) {
    const val = Math.round((Number(mm) / 10) * 10) / 10;
    return String(val).replace(".", ",");
  }

  function numTexto(val, dec = 1) {
    const n = Number(val);
    if (!Number.isFinite(n)) return "0";
    const f = 10 ** dec;
    return String(Math.round(n * f) / f).replace(".", ",");
  }

  function leerDireccion(search) {
    const raw = typeof search === "string" ? search : "";
    const query = raw.startsWith("?") ? raw.slice(1) : raw;
    const params = new URLSearchParams(query);
    const tipo = params.get("t");
    const m = params.get("m");
    if (tipo !== "ropero" && tipo !== "repisas") return null;
    if (!m || !/^\d+x\d+x\d+$/.test(m)) return null;
    const partes = m.split("x").map(Number);
    const [ancho, fondo, alto] = partes;
    if (!partes.every(Number.isInteger)) return null;

    if (tipo === "ropero") {
      if (!ANCHOS_ROPERO.includes(ancho)) return null;
      if (fondo !== 600) return null;
      if (alto < 1800 || alto > 2100 || alto % 10 !== 0) return null;
    } else {
      if (!ANCHOS_REPISAS.includes(ancho)) return null;
      if (fondo !== 295 || alto !== 710) return null;
    }

    return { tipo, ancho, fondo, alto, m: `${ancho}x${fondo}x${alto}` };
  }

  function clave(tipo, m) {
    return `mi_plano_${tipo}_${m}`;
  }

  function tituloMueble(info) {
    const nombre = info.tipo === "ropero" ? "Ropero" : "Repisas";
    return `${nombre} de ${cmTexto(info.ancho)} × ${cmTexto(info.fondo)} × ${cmTexto(info.alto)} cm`;
  }

  function limpiarTexto(txt) {
    return String(txt == null ? "" : txt)
      .replace(/\b(fer|mad|sol)_[a-z0-9_]+\b/gi, "")
      .replace(/_/g, " ")
      .replace(/\bundefined\b|\bNaN\b/gi, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  // Puerta abierta a 90 grados: la hoja, su tirador y sus cazoletas giran juntos sobre
  // la esquina de adelante, del lado de la bisagra. Devuelve el centro nuevo en metros.
  function giroPuerta(p, piezas) {
    const m = /^(puerta|tiradorPta|cazoletaIzq|cazoletaDer)_(\d+)_(\d+)$/.exec(p.id || "");
    if (!m) return null;
    const izquierda = m[1] === "cazoletaIzq" || (m[1] !== "cazoletaDer" && m[3] === "1");
    const hoja = piezas.find(q => q.id === `puerta_${m[2]}_${izquierda ? 1 : 2}`);
    if (!hoja) return null;
    const bx = (izquierda ? hoja.pos[0] : hoja.pos[0] + hoja.dim[0]) / 1000;
    const bz = -hoja.pos[1] / 1000;
    const dx = (p.pos[0] + p.dim[0] / 2) / 1000 - bx;
    const dz = -(p.pos[1] + p.dim[1] / 2) / 1000 - bz;
    return izquierda ? { x: bx - dz, z: bz + dx, rotY: -Math.PI / 2 } : { x: bx + dz, z: bz - dx, rotY: Math.PI / 2 };
  }

  function fraseCuenta(cuenta) {
    if (!cuenta || typeof cuenta !== "object") return "";
    const que = limpiarTexto(cuenta.que || "");
    const val = numTexto(cuenta.valor, 2);
    const lim = numTexto(cuenta.limite, 2);
    const u = limpiarTexto(cuenta.unidad || "");
    const uTxt = u ? ` ${u}` : "";

    const lower = que.toLowerCase();
    if (lower.includes("flecha de la repisa")) {
      return `${que.replace(/flecha de la repisa/i, "la repisa se dobla")} ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("flecha del piso")) {
      return `${que.replace(/flecha del piso/i, "el piso")}, se dobla ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("flecha de la barra")) {
      return `${que.replace(/flecha de la barra/i, "la barra")} se dobla ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("esfuerzo de la barra")) {
      return `${que.replace(/esfuerzo de la barra/i, "la fuerza en el tubo de la barra")} es ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("tabla: cuánto se hunde")) {
      return `${que.replace(/tabla:\s*cuánto se hunde/i, "La repisa se dobla")} ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("peso de cada puerta")) {
      return `${que}: pesa ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    if (lower.includes("ancho de cada puerta")) {
      return `${que}: mide ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
    }
    return `${que}: da ${val}${uTxt}; el tope es ${lim}${uTxt}.`;
  }

  const PLURAL = { barra: "barras", par: "pares", juego: "juegos", servicio: "servicios", trabajo: "trabajos", u: "unidades" };
  function enPlural(n, u) { return n === 1 ? (u === "u" ? "unidad" : u) : (PLURAL[u] || u); }

  function hojas(despiece, info) {
    const modNombre = info.tipo === "ropero"
      ? `del ropero de ${cmTexto(info.ancho)} × ${cmTexto(info.fondo)} × ${cmTexto(info.alto)} cm`
      : `de las repisas de ${cmTexto(info.ancho)} × ${cmTexto(info.fondo)} × ${cmTexto(info.alto)} cm`;
    const encabezado = `Hoja del ${FECHA_HOJA[info.tipo]}, versión ${VERSION_HOJA[info.tipo] || 1}, ${modNombre}`;

    const compras = (despiece && despiece.compras) || {};
    const mapItems = (lista, prefijo) =>
      (Array.isArray(lista) ? lista : []).map((it, idx) => ({
        id: `${prefijo}-${idx}`,
        nombre: limpiarTexto(it.nombre),
        cantidad: it.cantidad,
        unidad: limpiarTexto(it.unidad || "u"),
        detalle: limpiarTexto(it.detalle || ""),
      }));

    const tablas = (Array.isArray(despiece && despiece.tablas) ? despiece.tablas : []).map(t => ({
      nombre: limpiarTexto(t.nombre),
      largo: t.largo,
      ancho: t.ancho,
      espesor: t.espesor,
      cantidad: t.cantidad,
      cantos: limpiarTexto(t.cantos || ""),
      para: limpiarTexto(t.para || ""),
    }));

    const tubos = (Array.isArray(despiece && despiece.tubos) ? despiece.tubos : []).map(t => ({
      tubo: limpiarTexto(t.tubo),
      largo: t.largo,
      conTapones: Boolean(t.conTapones),
      cantidad: t.cantidad,
      para: limpiarTexto(t.para || ""),
    }));

    const barras = (Array.isArray(despiece && despiece.barras) ? despiece.barras : []).map(b => ({
      tubo: limpiarTexto(b.tubo),
      barras: b.barras,
      metros: b.metros,
    }));

    const marcas = (Array.isArray(despiece && despiece.marcas) ? despiece.marcas : []).map(m => ({
      pieza: limpiarTexto(m.pieza),
      texto: limpiarTexto(m.texto),
    }));

    return {
      maderera: {
        lugar: "maderera",
        titulo: "Maderera",
        encabezado: `${encabezado}. Melamina de 18 mm, color Roble oscuro`,
        items: mapItems(compras.maderera, "mad"),
        tablas,
      },
      ferreteria: {
        lugar: "ferreteria",
        titulo: "Ferretería",
        encabezado,
        items: mapItems(compras.ferreteria, "fer"),
      },
      soldador: {
        lugar: "soldador",
        titulo: "Soldador",
        encabezado,
        items: mapItems(compras.soldador, "sol"),
        tubos,
        barras,
        marcas,
        taller: (despiece && despiece.taller) || null,
        dibujo: despiece && despiece.taller ? (info.tipo === "repisas" ? dibujoPoste(despiece) : dibujoMarco(despiece.piezas) + dibujoHorquilla(despiece)) : "",
      },
    };
  }

  // Dibujos planos en mm: ninguna medida se escribe a mano, sale de las piezas o de las marcas.
  const cotaV = (x, a, b, t, letra) => `<path d="M${x - letra / 4} ${a}h${letra / 2}M${x} ${a}V${b}M${x - letra / 4} ${b}h${letra / 2}" stroke="#000" stroke-width="${letra / 14}" fill="none"/><text x="${x + letra / 2}" y="${(a + b) / 2 + letra / 3}" font-size="${letra}">${t}</text>`;
  const cotaH = (y, a, b, t, letra) => `<path d="M${a} ${y - letra / 4}v${letra / 2}M${a} ${y}H${b}M${b} ${y - letra / 4}v${letra / 2}" stroke="#000" stroke-width="${letra / 14}" fill="none"/><text x="${(a + b) / 2}" y="${y + letra * 1.15}" font-size="${letra}" text-anchor="middle">${t}</text>`;
  const rec = (x, y, w, h, g, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="${g}" ${extra}/>`;
  const marcoSvg = (w, h, etiqueta, dentro, alto) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${etiqueta}" style="display:block;width:100%;max-width:${Math.round(alto * w / h)}px;font-family:inherit">${dentro}</svg>`;

  function dibujoHorquilla(d) {
    const h = d.piezas.find(p => p.id === "horquilla_1_1"), a = d.piezas.find(p => p.id === "horquillaAsiento_1_1");
    const t = ((d.marcas.find(m => m.pieza.startsWith("Horquillas")) || {}).texto) || "";
    const r = /(\d+) agujeros de (\d+) mm, a (\d+) mm del borde.*?de ([\d,]+) a \d+ mm por dentro y paredes de (\d+)/.exec(t);
    if (!h || !a || !r) return "";
    const ag = +r[2], borde = +r[3], dentro = +r[4].replace(",", "."), pared = +r[5], e = a.dim[2], L = 6.5;
    const W = h.dim[1], H = h.dim[2], X = 22, Y = 16, baja = a.pos[2] - h.pos[2], u0 = X + (W - dentro) / 2 - e, base = Y + H - baja;
    let s = `<g fill="#000"><text x="${X + W / 2}" y="8" font-size="${L}" text-anchor="middle">Horquilla de frente</text>` + rec(X, Y, W, H, .7);
    s += [X + borde, X + W - borde].map(x => `<circle cx="${x}" cy="${Y + borde}" r="${ag / 2}" fill="#fff" stroke="#000" stroke-width=".7"/>`).join("");
    s += `<path d="M${u0} ${base - e - pared}V${base}H${u0 + dentro + 2 * e}V${base - e - pared}h${-e}v${pared}h${-dentro}v${-pared}z" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
    s += cotaV(X + W + 6, Y, Y + H, H, L) + cotaH(Y + H + 6, X, X + W, W, L) + `<text x="${X - 2}" y="${Y + borde + 2}" font-size="${L}" text-anchor="end">Ø${ag}</text><text x="${X + W / 2}" y="${base - e - 3}" font-size="${L}" text-anchor="middle">${r[4]}</text>`;
    const x2 = 118;
    s += `<text x="${x2 + 12}" y="8" font-size="${L}" text-anchor="middle">De costado</text>` + rec(x2, Y, h.dim[0], H, .7) + `<rect x="${x2 + h.dim[0]}" y="${base - e - pared}" width="${a.dim[0]}" height="${e + pared}" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
    s += cotaH(Y + H + 6, x2 + h.dim[0], x2 + h.dim[0] + a.dim[0], a.dim[0], L) + cotaV(x2 + h.dim[0] + a.dim[0] + 5, base - e - pared, base, e + pared, L) + "</g>";
    // ángulo a la pared, de costado
    const pv = d.piezas.find(p => p.id === "anguloParedV_1_1"), ph = d.piezas.find(p => p.id === "anguloParedH_1_1");
    const m = /de (\d+) mm: 2 agujeros de (\d+) mm a (\d+) mm del borde.*?1 agujero de (\d+) mm centrado, a (\d+) mm/.exec((d.marcas.find(q => q.pieza.startsWith("Ángulos a la pared, cómo")) || {}).texto || "");
    if (pv && ph && m) {
      const x3 = 186, al = ph.dim[1], av = pv.dim[2], g = ph.dim[2], y0 = Y, y1 = Y + av;
      s += `<text x="${x3 + al / 2}" y="8" font-size="${L}" text-anchor="middle">Ángulo a la pared</text><path d="M${x3} ${y1}v${-g}h${al - g}V${y0}h${g}V${y1}z" fill="#ccc" stroke="#000" stroke-width=".7"/>`;
      s += `<path d="M${x3 + al - g - 3} ${y0 + +m[5]}h${g + 6}M${x3 + +m[3]} ${y1 - g - 3}v${g + 6}" stroke="#000" stroke-width="1.2"/><text x="${x3 + al - g - 5}" y="${y0 + +m[5] + 2}" font-size="${L}" text-anchor="end">Ø${m[4]}</text><text x="${x3 + +m[3]}" y="${y1 - g - 6}" font-size="${L}" text-anchor="middle">2 × Ø${m[2]}</text>`;
      s += cotaV(x3 + al + 5, y0, y0 + +m[5], m[5], L) + cotaV(x3 + al + 20, y0, y1, av, L) + cotaH(y1 + 5, x3, x3 + +m[3], m[3], L) + cotaH(y1 + 17, x3, x3 + al, al, L);
    }
    return `<div>${marcoSvg(270, Y + H + 30, "Horquilla con su asiento en U y ángulo a la pared, en milímetros", s, 260)}<p>Horquilla: en gris, el asiento en U donde se apoya la barra de colgar. Los agujeros van a 10 mm de los bordes. Ángulo a la pared: visto de costado, con la pared a la derecha.</p></div>`;
  }

  function dibujoPoste(d) {
    const suyo = id => d.piezas.filter(p => p.id.startsWith(id));
    const po = suyo("poste1")[0], br = suyo("brazo1-"), or = suyo("oreja1-"), tor = suyo("tornilloPared1-").map(p => p.pos[2] + p.dim[2] / 2);
    const H = po.dim[2], L = 26, X = 150, Y = 60, suelo = Y + H;
    const t = (x, y, m, an = "middle") => `<text x="${x}" y="${y}" font-size="${L}" text-anchor="${an}">${m}</text>`;
    let s = `<g fill="#000">` + t(X + 20, 32, "De frente") + rec(X, Y, po.dim[0], H, 3);
    tor.forEach(z => { s += `<circle cx="${X + 20}" cy="${suelo - z}" r="7" fill="#000"/>` + t(X - 14, suelo - z + 9, z, "end"); });
    br.forEach((b, i) => { s += rec(X + b.pos[0] - po.pos[0], suelo - b.pos[2] - b.dim[2], b.dim[0], b.dim[2], 3) + rec(X + or[i].pos[0] - po.pos[0], suelo - or[i].pos[2] - or[i].dim[2], or[i].dim[0], or[i].dim[2], 3); });
    const Q = 480, fin = po.pos[1] + po.dim[1], px = y => Q + (fin - y);   // de costado: la pared a la izquierda
    s += t(px(fin) + 130, 32, "De costado") + `<path d="M${Q - 6} ${Y - 10}V${suelo + 10}" stroke="#000" stroke-width="8"/>` + rec(Q, Y, po.dim[1], H, 3);
    br.forEach((b, i) => {
      const x = px(b.pos[1] + b.dim[1]), y = suelo - b.pos[2] - b.dim[2];
      s += rec(x, y, b.dim[1], b.dim[2], 3) + `<rect x="${px(or[i].pos[1] + or[i].dim[1])}" y="${suelo - or[i].pos[2] - or[i].dim[2]}" width="${or[i].dim[1]}" height="${or[i].dim[2]}" fill="#000" stroke="#000" stroke-width="3"/>` + t(x + b.dim[1] + 14, y + b.dim[2], `alto ${b.pos[2]}`, "start");
    });
    const b0 = br[0], xb = px(b0.pos[1] + b0.dim[1]), co = px(or[0].pos[1] + or[0].dim[1] / 2);
    s += cotaH(suelo + 34, xb, xb + b0.dim[1], `brazo ${b0.dim[1]}`, L) + cotaH(suelo - b0.pos[2] - 70, xb, co, Math.round(co - xb), L) + cotaV(X + 110, Y, suelo, `poste ${H}`, L) + "</g>";
    return `<div>${marcoSvg(920, suelo + 80, "Un poste con sus brazos, de frente y de costado, en milímetros", s, 420)}<p>Medidas en mm, desde la punta de abajo del poste. De frente: a la izquierda, la altura de cada agujero (puntos negros). De costado: a la derecha, la altura de la cara de abajo de cada brazo; la raya gruesa es la oreja, que va acostada; los 150 mm van del poste a su centro. Poste de tubo 40×40×2 y brazos de 20×20×1,6.</p></div>`;
  }

  // Marco visto de frente y de costado, sacado de las piezas: ninguna medida se escribe a mano.
  function dibujoMarco(piezas) {
    const marco = piezas.filter(p => /^(poste|riel(Largo|Corto))_/.test(p.id));
    if (!marco.length) return "";
    const fin = (p, e) => p.pos[e] + p.dim[e];
    const alto = Math.max(...marco.map(p => fin(p, 2))), ancho = Math.max(...marco.map(p => fin(p, 0)));
    const y0 = Math.min(...marco.map(p => p.pos[1])), y1 = Math.max(...marco.map(p => fin(p, 1)));
    const X = 260, Y = 170, lado = X + ancho + 330, suelo = Y + alto;
    const txt = (x, y, t, giro) => `<text x="${x}" y="${y}" font-size="78" text-anchor="middle" fill="#000"${giro ? ` transform="rotate(-90 ${x} ${y})"` : ""}>${t}</text>`;
    const caja = (x, p, w) => `<rect x="${x}" y="${suelo - fin(p, 2)}" width="${w}" height="${p.dim[2]}" fill="#fff" stroke="#000" stroke-width="8"/>`;
    const frente = marco.filter(p => p.pos[1] === y0 && !/^rielCorto/.test(p.id));
    const costado = marco.filter(p => p.pos[0] === 0 && !/^rielLargo/.test(p.id));
    const poste = marco.find(p => /^poste_/.test(p.id));
    let s = frente.map(p => caja(X + p.pos[0], p, p.dim[0])).join("") + costado.map(p => caja(lado + p.pos[1] - y0, p, p.dim[1])).join("");
    s += `<path d="M${X - 60} ${suelo}H${lado + y1 - y0 + 60}" stroke="#000" stroke-width="5"/>`;
    s += txt(X + ancho / 2, 90, "De frente") + txt(lado + (y1 - y0) / 2, 90, "De costado") + txt(X - 90, Y + alto / 2, `poste ${poste.dim[2]}`, true);
    const arriba = (lista, x, e) => lista.filter(p => /^riel/.test(p.id) && p.pos[2] > alto / 2).forEach(p => { s += txt(x + p.pos[e] + p.dim[e] / 2, suelo - p.pos[2] + 110, `riel ${p.dim[e]}`); });
    arriba(frente, X, 0);
    arriba(costado, lado - y0, 1);
    [...new Set(marco.map(p => p.id.split("_")[1]))].forEach(m => {
      const suyos = frente.filter(p => p.id.split("_")[1] === m), a = Math.min(...suyos.map(p => p.pos[0])), b = Math.max(...suyos.map(p => fin(p, 0)));
      s += txt(X + (a + b) / 2, suelo + 120, `marco ${m}: ${b - a}`);
    });
    s += txt(lado + (y1 - y0) / 2, suelo + 120, `fondo ${y1 - y0}`);
    const pernos = piezas.filter(p => /^perno_adelante/.test(p.id));
    pernos.forEach(p => {
      const z = p.pos[2] + p.dim[2] / 2, x = X + p.pos[0] + p.dim[0] / 2;
      s += [-20, 20].map(d => `<circle cx="${x + d}" cy="${suelo - z}" r="13" fill="#000"/>`).join("") + txt(x + 160, suelo - z + 26, String(z - poste.pos[2]));
    });
    return `<svg viewBox="0 0 ${lado + y1 - y0 + 100} ${suelo + 170}" role="img" aria-label="Marco de tubo visto de frente y de costado, con sus medidas en milímetros" style="display:block;width:100%;min-width:560px;max-height:440px;font-family:inherit">${s}</svg>`
      + `<p>Medidas en mm. Postes y rieles son de tubo 40×40×2.${pernos.length ? " Los puntos negros son los agujeros de 13 mm de los postes del medio, medidos desde la punta de abajo del tubo; van igual en los postes de atrás." : ""}</p>`;
  }

  function piezasDePaso(paso, piezas) {
    if (!paso || !Array.isArray(piezas)) return null;
    const texto = `${paso.titulo || ""} ${(paso.hacer || []).join(" ")} ${paso.comprueba || ""}`.toLowerCase();
    const grupos = [
      ["costado", p => /costado/i.test(p.nombre)],
      ["techo", p => /techo/i.test(p.nombre)],
      ["piso de la ropa", p => /piso de la ropa/i.test(p.nombre)],
      ["tapa trasera", p => /tapa trasera/i.test(p.nombre)],
      ["barra de colgar", p => /barra de colgar|horquilla/i.test(p.nombre)],
      ["repisa", p => /repisa/i.test(p.nombre)],
      ["cajón", p => /caj[oó]n/i.test(p.nombre)],
      ["frente", p => /frente de caj[oó]n|tirador/i.test(p.nombre)],
      ["puerta", p => /puerta|bisagra/i.test(p.nombre)],
      ["perno", p => /perno/i.test(p.nombre)],
      ["marco", p => /poste|riel|pata|tap[oó]n 40/i.test(p.nombre)],
      ["brazo", p => /brazo|oreja/i.test(p.nombre)],
      ["poste", p => /poste/i.test(p.nombre)],
      ["tabla", p => /tabla/i.test(p.nombre)],
      ["taco", p => /tornillo 6×70|ángulo a la pared/i.test(p.nombre)],
    ];
    const seleccion = new Set();
    let huboCoincidencia = false;
    grupos.forEach(([clavePalabra, pred]) => {
      if (texto.includes(clavePalabra)) {
        huboCoincidencia = true;
        piezas.forEach(p => {
          if (pred(p)) seleccion.add(p.id);
        });
      }
    });
    if (!huboCoincidencia || seleccion.size === 0) return null;
    return seleccion;
  }

  const puro = {
    leerDireccion,
    hojas,
    fraseCuenta,
    clave,
    tituloMueble,
    piezasDePaso,
    esc,
  };

  if (typeof document === "undefined" || typeof window === "undefined") {
    return { leerDireccion, hojas, fraseCuenta, clave, giroPuerta, puro };
  }

  // --- Navegador ---
  const info = leerDireccion(window.location.search);
  if (!info) {
    window.location.replace("MI_CUARTO.html");
    return { leerDireccion, hojas, fraseCuenta, clave, giroPuerta, puro };
  }

  const despiece = info.tipo === "ropero"
    ? obtenerRoperoMod().despiece({ ancho: info.ancho, fondo: info.fondo, alto: info.alto })
    : obtenerRepisasMod().despiece({ ancho: info.ancho, fondo: info.fondo, alto: info.alto });

  const hojasData = hojas(despiece, info);
  const claveStorage = clave(info.tipo, info.m);

  function leerEstado() {
    try {
      const raw = localStorage.getItem(claveStorage);
      if (!raw) return { marcados: {}, hechos: {}, paso: 0 };
      const parsed = JSON.parse(raw);
      return {
        marcados: parsed && typeof parsed.marcados === "object" && parsed.marcados ? parsed.marcados : {},
        hechos: parsed && typeof parsed.hechos === "object" && parsed.hechos ? parsed.hechos : {},
        paso: Number.isInteger(parsed && parsed.paso) ? parsed.paso : 0,
      };
    } catch (_) {
      return { marcados: {}, hechos: {}, paso: 0 };
    }
  }

  let estado = leerEstado();
  function guardarEstado() {
    try {
      localStorage.setItem(claveStorage, JSON.stringify(estado));
    } catch (_) {
      // Si el navegador bloquea localStorage, sigue funcionando en memoria.
    }
  }

  const $ = id => document.getElementById(id);
  const titulo = tituloMueble(info);
  document.title = titulo;
  $("aviso-superior").textContent = `${titulo}. Todavía no comprar: falta probar una unión con un retazo (pedazo sobrante) y que un soldador revise su hoja: él hace ${info.tipo === "repisas" ? "los postes" : "el marco"} de acero.`;

  let pantalla = "mueble";
  let lugarCompra = "maderera";
  let abierto = false;
  let soloAcero = false;

  // --- Motor 3D ---
  let renderer = null;
  let scene = null;
  let camera = null;
  let webglOk = false;
  let grupoMueble = null;
  let texTapa = null;
  let texParada = null;
  let camTheta = 0.45;
  let camPhi = 1.12;
  let camDist = 3.2;
  let camTarget = null;
  let dibujoPendiente = false;
  let mallasPiezas = [];

  const colorLineal = hex => new THREE.Color(hex).convertSRGBToLinear();

  function semillaAzar(s) {
    let n = s % 2147483647;
    if (n <= 0) n += 2147483646;
    return () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
  }

  function crearTexturaTapa(hex) {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, c.width, c.height);
    const rnd = semillaAzar(137);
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
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }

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
    const ventana = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 2.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.15, 2.0) })
    );
    ventana.position.set(-4.9, 2.4, 1.5);
    ventana.lookAt(0, 0.8, 0);
    envScene.add(ventana);
    const envRT = pmrem.fromScene(envScene, 0.04);
    s.environment = envRT.texture;
    pmrem.dispose();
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
    renderer.toneMappingExposure = 0.85;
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
    sol.shadow.camera.left = -3;
    sol.shadow.camera.right = 3;
    sol.shadow.camera.top = 3;
    sol.shadow.camera.bottom = -3;
    sol.shadow.bias = -0.0005;
    sol.shadow.normalBias = 0.015;
    scene.add(sol);

    scene.add(new THREE.HemisphereLight(0xeaf2f0, 0x9b8265, 0.22));
    const relleno = new THREE.DirectionalLight(0xd9e8ee, 0.22);
    relleno.position.set(3.2, 2.2, 1.6);
    scene.add(relleno);

    camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
    texTapa = crearTexturaTapa("#36302d");
    texParada = crearTexturaTapa("#36302d");
    texParada.center.set(0.5, 0.5);
    texParada.rotation = Math.PI / 2;

    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshStandardMaterial({ color: colorLineal("#b8c4bf"), roughness: 0.88 })
    );
    piso.rotation.x = -Math.PI / 2;
    piso.position.set(info.ancho / 2000, -0.001, -info.fondo / 2000);
    piso.receiveShadow = true;
    scene.add(piso);

    grupoMueble = new THREE.Group();
    scene.add(grupoMueble);
    camTarget = new THREE.Vector3(info.ancho / 2000, info.alto / 2000, -info.fondo / 2000);
  }

  function limpiarMueble() {
    if (!grupoMueble) return;
    while (grupoMueble.children.length > 0) {
      const h = grupoMueble.children.pop();
      if (h.geometry) h.geometry.dispose();
      if (h.material) {
        const mats = Array.isArray(h.material) ? h.material : [h.material];
        mats.forEach(m => m.dispose());
      }
    }
    mallasPiezas = [];
  }

  function reconstruirMueble3D() {
    if (!webglOk) return;
    limpiarMueble();

    const resaltadas = pantalla === "armar"
      ? piezasDePaso((despiece.pasos || [])[estado.paso], despiece.piezas)
      : null;

    const matMetalBase = new THREE.MeshStandardMaterial({
      color: colorLineal("#1d1f21"),
      roughness: 0.34,
      metalness: 0.4,
    });
    const matHerrajeBase = new THREE.MeshStandardMaterial({
      color: colorLineal("#6f7b7d"),
      roughness: 0.4,
      metalness: 0.55,
    });
    const matMelaminaBase = new THREE.MeshStandardMaterial({
      map: texTapa,
      roughness: 0.7,
      metalness: 0,
    });
    const matParadaBase = matMelaminaBase.clone();
    matParadaBase.map = texParada;

    const matResalte = new THREE.MeshStandardMaterial({
      color: colorLineal("#0d5b58"),
      emissive: colorLineal("#0a4542"),
      roughness: 0.45,
      metalness: 0.2,
    });

    const piezas = despiece.piezas || [];
    for (let i = 0; i < piezas.length; i++) {
      const p = piezas[i];
      const esMetal = p.material === "metal";
      const esHerraje = p.material === "herraje";
      if (soloAcero && !esMetal) continue;

      const dx = Math.max(0.004, p.dim[0] / 1000);
      const dy = Math.max(0.004, p.dim[2] / 1000);
      const dz = Math.max(0.004, p.dim[1] / 1000);

      let px = (p.pos[0] + p.dim[0] / 2) / 1000;
      let py = (p.pos[2] + p.dim[2] / 2) / 1000;
      let pz = -(p.pos[1] + p.dim[1] / 2) / 1000;
      let rotY = 0;

      if (abierto && info.tipo === "ropero") {
        const nom = p.nombre || "";
        if (/caj[oó]n/i.test(nom) || /Corredera/i.test(nom)) {
          pz += 0.4;
        } else {
          const g = giroPuerta(p, piezas);
          if (g) { px = g.x; pz = g.z; rotY = g.rotY; }
        }
      }

      let mat;
      const esResaltada = resaltadas && resaltadas.has(p.id);
      if (esResaltada) {
        mat = matResalte.clone();
      } else {
        const base = esMetal ? matMetalBase : (esHerraje ? matHerrajeBase : (dy > 0.5 ? matParadaBase : matMelaminaBase));
        mat = base.clone();
        if (resaltadas) {
          mat.transparent = true;
          mat.opacity = 0.28;
        }
      }

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(dx, dy, dz), mat);
      mesh.position.set(px, py, pz);
      mesh.rotation.y = rotY;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.pieza = p;
      grupoMueble.add(mesh);
      mallasPiezas.push(mesh);
    }

    matMetalBase.dispose();
    matHerrajeBase.dispose();
    matMelaminaBase.dispose();
    matParadaBase.dispose();
    matResalte.dispose();
    solicitarDibujo();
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
  }

  function encuadrar(theta, phi) {
    if (!webglOk) return;
    camTheta = theta;
    camPhi = phi;
    const A = info.ancho / 1000;
    const F = info.fondo / 1000;
    const H = info.alto / 1000;
    camTarget.set(A / 2, H * 0.5, -F / 2);
    const puntos = [];
    [0, A].forEach(x => [abierto ? 0.6 : 0, -F].forEach(z => [0, H].forEach(y => puntos.push(new THREE.Vector3(x, y, z)))));
    for (camDist = 1.2; camDist < 24; camDist += 0.15) {
      actualizarCamara();
      camera.updateMatrixWorld(true);
      if (puntos.every(q => {
        const n = q.clone().project(camera);
        return n.z < 1 && Math.abs(n.x) < 0.9 && Math.abs(n.y) < 0.86;
      })) break;
    }
    solicitarDibujo();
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
    let inicioX = 0, inicioY = 0;
    let ultX = 0, ultY = 0;
    let distPinch = 0;

    lienzo.addEventListener("pointerdown", e => {
      arrastrando = true;
      inicioX = ultX = e.clientX;
      inicioY = ultY = e.clientY;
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
    const soltar = e => {
      if (!arrastrando) return;
      arrastrando = false;
      if (webglOk && Math.hypot(e.clientX - inicioX, e.clientY - inicioY) < 6) {
        const rect = lienzo.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const ray = new THREE.Raycaster();
        ray.setFromCamera(ndc, camera);
        const hits = ray.intersectObjects(mallasPiezas, false);
        if (hits.length > 0 && hits[0].object.userData.pieza) {
          const p = hits[0].object.userData.pieza;
          $("ayuda-visor").textContent = `${limpiarTexto(p.nombre)}: ${p.dim[0]} × ${p.dim[1]} × ${p.dim[2]} mm`;
        }
      }
    };
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", () => { arrastrando = false; });

    lienzo.addEventListener("wheel", e => {
      e.preventDefault();
      camDist = Math.max(0.8, Math.min(20, camDist + e.deltaY * 0.003));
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
          camDist = Math.max(0.8, Math.min(20, camDist - (d - distPinch) * 0.01));
          solicitarDibujo();
        }
        distPinch = d;
      }
    }, { passive: true });

    if (info.tipo === "ropero") {
      $("btn-abrir").hidden = false;
      $("btn-abrir").addEventListener("click", () => {
        abierto = !abierto;
        $("btn-abrir").setAttribute("aria-pressed", abierto ? "true" : "false");
        $("btn-abrir").textContent = abierto ? "Cerrar puertas y cajones" : "Abrir puertas y cajones";
        reconstruirMueble3D();
        encuadrar(camTheta, camPhi);
      });
    }

    $("btn-acero").addEventListener("click", () => {
      soloAcero = !soloAcero;
      $("btn-acero").setAttribute("aria-pressed", soloAcero ? "true" : "false");
      reconstruirMueble3D();
    });

    $("btn-frente").addEventListener("click", () => encuadrar(0, 1.15));
    $("btn-costado").addEventListener("click", () => encuadrar(Math.PI / 2, 1.15));
    window.addEventListener("resize", ajustarTamano3D);
  }

  // --- Vistas ---
  function renderMueble() {
    const cont = $("vista-mueble");
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = titulo;
    cont.appendChild(h1);

    const resumen = document.createElement("div");
    resumen.className = "tarjeta";
    resumen.innerHTML =
      `<div class="dato-fila"><span>Peso estimado</span><strong>${esc(numTexto(despiece.pesoKg, 1))} kg</strong></div>` +
      `<div class="dato-fila"><span>Carga máxima</span><strong>${esc(limpiarTexto(despiece.cargaTexto))}</strong></div>`;
    cont.appendChild(resumen);

    const secAvisos = document.createElement("section");
    secAvisos.className = "seccion";
    secAvisos.innerHTML = `<h2 class="seccion-titulo">Para tener en cuenta</h2>`;
    (despiece.avisos || []).forEach(txt => {
      const p = document.createElement("p");
      p.className = "aviso-ambar";
      p.textContent = limpiarTexto(txt);
      secAvisos.appendChild(p);
    });
    cont.appendChild(secAvisos);
  }

  function renderListaCompras(hoja) {
    const ul = document.createElement("ul");
    ul.className = "lista-compra";
    hoja.items.forEach(it => {
      const li = document.createElement("li");
      const marcado = Boolean(estado.marcados[it.id]);
      li.className = "item-compra" + (marcado ? " marcado" : "");

      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = marcado;
      cb.addEventListener("change", () => {
        estado.marcados[it.id] = cb.checked;
        guardarEstado();
        li.classList.toggle("marcado", cb.checked);
      });

      const texto = document.createElement("span");
      texto.className = "item-compra-texto";
      const nombre = document.createElement("span");
      nombre.className = "item-compra-nombre";
      nombre.textContent = `${it.nombre} — ${numTexto(it.cantidad, 2)} ${enPlural(it.cantidad, it.unidad)}`;
      texto.appendChild(nombre);
      if (it.detalle) {
        const det = document.createElement("span");
        det.className = "item-compra-detalle";
        det.textContent = it.detalle;
        texto.appendChild(det);
      }

      label.append(cb, texto);
      li.appendChild(label);
      ul.appendChild(li);
    });
    return ul;
  }

  function renderComprar() {
    const cont = $("vista-comprar");
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = "Qué comprar";
    cont.appendChild(h1);

    const selector = document.createElement("div");
    selector.className = "selector-tipo";
    ["maderera", "ferreteria", "soldador"].forEach(lugar => {
      const h = hojasData[lugar];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-tipo";
      btn.textContent = h.titulo;
      btn.setAttribute("aria-pressed", lugarCompra === lugar ? "true" : "false");
      btn.addEventListener("click", () => {
        lugarCompra = lugar;
        renderComprar();
      });
      selector.appendChild(btn);
    });
    cont.appendChild(selector);

    ["maderera", "ferreteria", "soldador"].forEach(lugar => {
      const hoja = hojasData[lugar];
      const sec = document.createElement("section");
      sec.className = "hoja-compra";
      sec.dataset.lugar = lugar;
      sec.hidden = lugar !== lugarCompra;

      const cab = document.createElement("div");
      cab.className = "hoja-cabecera";
      const tit = document.createElement("p");
      tit.className = "hoja-titulo";
      tit.textContent = `${hoja.titulo}: ${hoja.encabezado}`;
      const btnImp = document.createElement("button");
      btnImp.type = "button";
      btnImp.className = "btn-sec btn-imprimir";
      btnImp.textContent = `Imprimir hoja de ${hoja.titulo.toLowerCase()}`;
      btnImp.addEventListener("click", () => {
        document.body.classList.remove("imprimiendo-maderera", "imprimiendo-ferreteria", "imprimiendo-soldador");
        document.body.classList.add(`imprimiendo-${lugar}`);
        window.print();
        document.body.classList.remove("imprimiendo-maderera", "imprimiendo-ferreteria", "imprimiendo-soldador");
      });
      cab.append(tit, btnImp);
      sec.appendChild(cab);

      if (hoja.taller) {
        const t = document.createElement("div");
        const lista = xs => `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
        t.innerHTML = `<h2>Qué es</h2><p>${esc(hoja.taller.que)}</p><div class="tabla-wrap">${hoja.dibujo}</div>`
          + `<h2>Qué se suelda</h2>${lista(hoja.taller.suelda)}<h2>Qué se entrega suelto</h2>${lista(hoja.taller.suelto)}`
          + `<p><strong>${esc(hoja.taller.pregunta)}</strong></p><p>Cliente y teléfono: ______________________________<br>Quién compra el material y la pintura: __________<br>Precio y fecha de entrega: _____________________</p><h2>Material y trabajo</h2>`;
        sec.appendChild(t);
      }
      sec.appendChild(renderListaCompras(hoja));

      if (lugar === "soldador") {
        const hTubos = document.createElement("h2");
        hTubos.textContent = (info.tipo === "repisas" ? "Cortes de tubo (en mm)" : "Cortes de tubo y ángulo (en mm)");
        sec.appendChild(hTubos);

        const wrapT = document.createElement("div");
        wrapT.className = "tabla-wrap";
        const rowsT = hoja.tubos.map(t =>
          `<tr><td>${esc(t.tubo)}</td><td class="num">${esc(t.largo)} mm${t.conTapones ? "<br>con tapones" : ""}</td><td class="num">${esc(t.cantidad)}</td><td>${esc(t.para)}</td></tr>`
        ).join("");
        wrapT.innerHTML =
          `<table class="tabla-corte"><thead><tr><th>Perfil</th><th>Largo</th><th>Cantidad</th><th>Para</th></tr></thead><tbody>${rowsT}</tbody></table>`;
        sec.appendChild(wrapT);

        const hBarras = document.createElement("h2");
        hBarras.textContent = "Barras de 6 m";
        sec.appendChild(hBarras);

        const wrapB = document.createElement("div");
        wrapB.className = "tabla-wrap";
        const rowsB = hoja.barras.map(b =>
          `<tr><td>${esc(b.tubo)}</td><td class="num">${esc(b.barras)}</td><td class="num">${esc(numTexto(b.metros, 1))} m</td></tr>`
        ).join("");
        wrapB.innerHTML =
          `<table class="tabla-corte"><thead><tr><th>Perfil</th><th>Barras</th><th>Total</th></tr></thead><tbody>${rowsB}</tbody></table>`;
        sec.appendChild(wrapB);

        const hMarcas = document.createElement("h2");
        hMarcas.textContent = "Marcas y perforaciones";
        sec.appendChild(hMarcas);

        const wrapM = document.createElement("div");
        wrapM.className = "tabla-wrap";
        const rowsM = hoja.marcas.map(m =>
          `<tr><td>${esc(m.pieza)}</td><td>${esc(m.texto)}</td></tr>`
        ).join("");
        wrapM.innerHTML =
          `<table class="tabla-corte"><thead><tr><th>Pieza</th><th>Dónde marcar</th></tr></thead><tbody>${rowsM}</tbody></table>`;
        sec.appendChild(wrapM);
      }

      cont.appendChild(sec);
    });
  }

  function renderArmar() {
    const cont = $("vista-armar");
    cont.innerHTML = "";
    const pasos = despiece.pasos || [];
    if (pasos.length === 0) return;

    if (estado.paso < 0) estado.paso = 0;
    if (estado.paso >= pasos.length) estado.paso = pasos.length - 1;
    const idx = estado.paso;
    const p = pasos[idx];

    const h1 = document.createElement("h1");
    h1.textContent = "Armar";
    cont.appendChild(h1);

    const nav = document.createElement("div");
    nav.className = "paso-nav";
    const btnAnt = document.createElement("button");
    btnAnt.type = "button";
    btnAnt.className = "btn-sec";
    btnAnt.textContent = "Anterior";
    btnAnt.disabled = idx === 0;
    btnAnt.addEventListener("click", () => {
      estado.paso = Math.max(0, idx - 1);
      guardarEstado();
      renderArmar();
      reconstruirMueble3D();
    });

    const spanC = document.createElement("span");
    spanC.className = "paso-contador";
    spanC.textContent = `Paso ${idx + 1} de ${pasos.length}`;

    const btnSig = document.createElement("button");
    btnSig.type = "button";
    btnSig.className = "btn-sec";
    btnSig.textContent = "Siguiente";
    btnSig.disabled = idx === pasos.length - 1;
    btnSig.addEventListener("click", () => {
      estado.paso = Math.min(pasos.length - 1, idx + 1);
      guardarEstado();
      renderArmar();
      reconstruirMueble3D();
    });

    nav.append(btnAnt, spanC, btnSig);
    cont.appendChild(nav);

    const card = document.createElement("div");
    card.className = "tarjeta";
    const h2 = document.createElement("h2");
    h2.textContent = limpiarTexto(p.titulo);
    card.appendChild(h2);

    const aMano = (p.usa || []).map(k => ((despiece.compras || {}).ferreteria || []).find(x => x.clave === k)).filter(Boolean);
    if (aMano.length) {
      const pMano = document.createElement("p");
      pMano.className = "paso-mano";
      pMano.innerHTML = `<strong>Ten a mano:</strong> ${esc(aMano.map(x => limpiarTexto(x.nombre).replace(" con tuerca M8 común", "")).join(" · "))}`;
      card.appendChild(pMano);
    }
    for (const [rot, tx] of [["Piezas", (p.trae || []).join(" · ")], ["Ya está puesto", p.puesto]]) {
      if (!tx) continue;
      const pz = document.createElement("p");
      pz.className = "paso-mano";
      pz.innerHTML = `<strong>${rot}:</strong> ${esc(limpiarTexto(tx))}.`;
      card.appendChild(pz);
    }

    if (p.broca) {
      const pBroca = document.createElement("p");
      pBroca.className = "paso-mano";
      pBroca.innerHTML = `<strong>Broca:</strong> ${esc(limpiarTexto(p.broca))}.`;
      card.appendChild(pBroca);
    }

    // Primero el dibujo con sus milímetros; el texto queda plegado debajo (28-12)
    const dibujos = info.tipo === "ropero" && typeof RoperoDibujos !== "undefined" ? RoperoDibujos.paso(despiece, idx) : [];
    if (dibujos.length) {
      const caja = document.createElement("div");
      caja.className = "paso-dibujos";
      caja.innerHTML = dibujos.map(x => `<figure><figcaption>${esc(x.titulo)}</figcaption>${x.svg}</figure>`).join("");
      card.appendChild(caja);
    }

    const bHacer = document.createElement(dibujos.length ? "details" : "div");
    bHacer.className = "paso-bloque";
    bHacer.innerHTML = dibujos.length ? "<summary>Leer el paso con palabras</summary>" : "<h3>Qué hacer</h3>";
    const ulH = document.createElement("ul");
    (p.hacer || []).forEach(txt => {
      const li = document.createElement("li");
      li.textContent = limpiarTexto(txt);
      ulH.appendChild(li);
    });
    bHacer.appendChild(ulH);
    card.appendChild(bHacer);

    const bComp = document.createElement("div");
    bComp.className = "paso-bloque";
    bComp.innerHTML = `<h3>Cómo comprobar</h3>`;
    const pComp = document.createElement("p");
    pComp.textContent = limpiarTexto(p.comprueba);
    bComp.appendChild(pComp);
    card.appendChild(bComp);

    const bCuid = document.createElement("div");
    bCuid.className = "paso-bloque";
    const pCuid = document.createElement("p");
    pCuid.className = "aviso-ambar";
    pCuid.textContent = `Cuidado: ${limpiarTexto(p.cuidado)}`;
    bCuid.appendChild(pCuid);
    card.appendChild(bCuid);

    const hecho = Boolean(estado.hechos[idx]);
    const labelH = document.createElement("label");
    labelH.className = "casilla-hecho" + (hecho ? " hecho" : "");
    const cbH = document.createElement("input");
    cbH.type = "checkbox";
    cbH.checked = hecho;
    cbH.addEventListener("change", () => {
      estado.hechos[idx] = cbH.checked;
      guardarEstado();
      labelH.classList.toggle("hecho", cbH.checked);
    });
    const txtH = document.createElement("span");
    txtH.textContent = "Hecho";
    labelH.append(cbH, txtH);
    card.appendChild(labelH);

    cont.appendChild(card);

    if (idx < pasos.length - 1) {
      const btnFin = document.createElement("button");
      btnFin.type = "button";
      btnFin.className = "btn-sec";
      btnFin.style.cssText = "display:block;width:100%;margin-top:14px";
      btnFin.textContent = "Siguiente";
      btnFin.addEventListener("click", () => {
        btnSig.click();
        $("vista-armar").scrollIntoView({ block: "start" });
      });
      cont.appendChild(btnFin);
    }
  }

  function renderFalta() {
    const cont = $("vista-falta");
    cont.innerHTML = "";

    const h1 = document.createElement("h1");
    h1.textContent = "Lo que falta";
    cont.appendChild(h1);

    const secFaltan = document.createElement("section");
    secFaltan.className = "seccion";
    secFaltan.innerHTML = `<h2 class="seccion-titulo">Antes de comprar o fabricar</h2>`;
    const ulF = document.createElement("ul");
    ulF.className = "lista-simple";
    (despiece.faltan || []).forEach(txt => {
      const li = document.createElement("li");
      li.textContent = limpiarTexto(txt);
      ulF.appendChild(li);
    });
    secFaltan.appendChild(ulF);
    cont.appendChild(secFaltan);

    const secCuentas = document.createElement("section");
    secCuentas.className = "seccion";
    secCuentas.innerHTML = `<h2 class="seccion-titulo">Cuentas de resistencia y espacio</h2>`;
    const ulC = document.createElement("ul");
    ulC.className = "lista-simple";
    (despiece.cuentas || []).forEach(c => {
      const li = document.createElement("li");
      li.textContent = fraseCuenta(c);
      ulC.appendChild(li);
    });
    secCuentas.appendChild(ulC);
    cont.appendChild(secCuentas);
  }

  function irA(destino) {
    pantalla = destino;
    document.querySelectorAll(".panel, .panel-cuerpo").forEach(e => { e.scrollTop = 0; });   // cada pantalla empieza por arriba
    $("vista-mueble").hidden = destino !== "mueble";
    $("vista-comprar").hidden = destino !== "comprar";
    $("vista-armar").hidden = destino !== "armar";
    $("vista-falta").hidden = destino !== "falta";

    [
      ["mueble", "nav-mueble"],
      ["comprar", "nav-comprar"],
      ["armar", "nav-armar"],
      ["falta", "nav-falta"],
    ].forEach(([claveP, id]) => {
      const btn = $(id);
      const li = btn.parentElement;
      const activo = claveP === destino;
      li.classList.toggle("activo", activo);
      if (activo) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });

    if (destino === "mueble") renderMueble();
    else if (destino === "comprar") renderComprar();
    else if (destino === "armar") renderArmar();
    else renderFalta();

    reconstruirMueble3D();
  }

  $("nav-mueble").addEventListener("click", () => irA("mueble"));
  $("nav-comprar").addEventListener("click", () => irA("comprar"));
  $("nav-armar").addEventListener("click", () => irA("armar"));
  $("nav-falta").addEventListener("click", () => irA("falta"));

  iniciar3D();
  conectarControles3D();
  ajustarTamano3D();
  irA("mueble");
  encuadrar(0.45, 1.12);

  return { leerDireccion, hojas, fraseCuenta, clave, giroPuerta, puro };
})();

if (typeof module !== "undefined") module.exports = PlanoPantalla;
