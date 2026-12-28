const Cuarto = (() => {
  "use strict";
  const PASO_MINIMO = 600;
  const PASO_COMODO = 750;
  const PAREDES = ["sur", "norte", "oeste", "este"];
  const RADIO_ALCANCE_USO = 300;
  const DIST_ENCHUFE_MAX = 1500;
  const ALTO_PUERTA_LIBRE = 2000;
  const ALTO_REPISA_LIBRE = 1400;

  function esNum(v) {
    return typeof v === "number" && Number.isFinite(v);
  }

  function esPared(p) {
    return PAREDES.indexOf(p) !== -1;
  }

  function cmTexto(mm) {
    return String(Math.round(mm / 10));
  }

  function ejemplo() {
    return {
      ancho: 3600,
      largo: 4200,
      alto: 2400,
      puerta: {
        pared: "sur",
        desde: 2700,
        ancho: 800,
        abre: "adentro",
        bisagra: "fin",
      },
      ventanas: [
        { pared: "norte", desde: 1200, ancho: 1200, antepecho: 1000, alto: 1100 },
      ],
      enchufes: [
        { pared: "norte", desde: 300 },
        { pared: "oeste", desde: 2000 },
      ],
      muebles: [
        {
          id: "actual",
          tipo: "escritorio",
          nombre: "Tu escritorio",
          pared: "norte",
          desde: 1600,
          ancho: 2000,
          fondo: 800,
          alto: 750,
          desdePiso: 0,
          brazo: { lado: "der", largo: 1200, fondo: 600 },
          frenteLibre: 700,
        },
      ],
    };
  }

  function largoPared(cuarto, pared) {
    if (!cuarto) return 0;
    if (pared === "sur" || pared === "norte") return cuarto.ancho;
    if (pared === "oeste" || pared === "este") return cuarto.largo;
    return 0;
  }

  function rectEnPared(cuarto, pared, u0, u1, d0, d1) {
    const A = cuarto.ancho, L = cuarto.largo;
    if (pared === "sur") return { x0: u0, y0: d0, x1: u1, y1: d1 };
    if (pared === "norte") return { x0: u0, y0: L - d1, x1: u1, y1: L - d0 };
    if (pared === "oeste") return { x0: d0, y0: u0, x1: d1, y1: u1 };
    if (pared === "este") return { x0: A - d1, y0: u0, x1: A - d0, y1: u1 };
    return null;
  }

  function ladoEsInicio(pared, lado) {
    if (pared === "norte" || pared === "oeste") return lado === "izq";
    return lado === "der";
  }

  function rectangulos(cuarto, puesto) {
    if (!cuarto || !puesto || !esPared(puesto.pared)) return { cuerpo: [], uso: [] };
    if (!esNum(puesto.desde) || !esNum(puesto.ancho) || !esNum(puesto.fondo)) {
      return { cuerpo: [], uso: [] };
    }
    const u0 = puesto.desde, u1 = puesto.desde + puesto.ancho;
    const f = puesto.fondo;
    const cuerpo = [rectEnPared(cuarto, puesto.pared, u0, u1, 0, f)];

    let usoU0 = u0, usoU1 = u1;
    const b = puesto.brazo;
    if (b && esNum(b.largo) && esNum(b.fondo) && b.largo > 0 && b.fondo > 0) {
      const enInicio = ladoEsInicio(puesto.pared, b.lado);
      const bU0 = enInicio ? u0 : u1 - b.fondo;
      const bU1 = enInicio ? u0 + b.fondo : u1;
      cuerpo.push(rectEnPared(cuarto, puesto.pared, bU0, bU1, f, f + b.largo));
      if (enInicio) usoU0 = u0 + b.fondo;
      else usoU1 = u1 - b.fondo;
    }

    const uso = [];
    const libre = puesto.frenteLibre;
    if (esNum(libre) && libre > 0 && usoU1 > usoU0) {
      uso.push(rectEnPared(cuarto, puesto.pared, usoU0, usoU1, f, f + libre));
    }
    return { cuerpo, uso };
  }

  function barridoPuerta(cuarto) {
    if (!cuarto || !cuarto.puerta) return null;
    const p = cuarto.puerta;
    if (p.abre !== "adentro" || !esPared(p.pared)) return null;
    if (!esNum(p.desde) || !esNum(p.ancho) || p.ancho <= 0) return null;
    const r = p.ancho;
    const inicio = p.bisagra === "inicio";
    const u = inicio ? p.desde : p.desde + r;
    const A = cuarto.ancho, L = cuarto.largo;
    if (p.pared === "sur") {
      return { cx: u, cy: 0, radio: r, x0: inicio ? u : u - r, y0: 0, x1: inicio ? u + r : u, y1: r };
    }
    if (p.pared === "norte") {
      return { cx: u, cy: L, radio: r, x0: inicio ? u : u - r, y0: L - r, x1: inicio ? u + r : u, y1: L };
    }
    if (p.pared === "oeste") {
      return { cx: 0, cy: u, radio: r, x0: 0, y0: inicio ? u : u - r, x1: r, y1: inicio ? u + r : u };
    }
    return { cx: A, cy: u, radio: r, x0: A - r, y0: inicio ? u : u - r, x1: A, y1: inicio ? u + r : u };
  }

  function rectsChocan(a, b) {
    return Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) &&
           Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);
  }

  function alturasChocan(a, b) {
    const a0 = esNum(a.desdePiso) ? a.desdePiso : 0;
    const b0 = esNum(b.desdePiso) ? b.desdePiso : 0;
    return Math.min(a0 + a.alto, b0 + b.alto) > Math.max(a0, b0);
  }

  function rectPisaBarrido(r, bar) {
    if (!bar) return false;
    const x0 = Math.max(r.x0, bar.x0), x1 = Math.min(r.x1, bar.x1);
    const y0 = Math.max(r.y0, bar.y0), y1 = Math.min(r.y1, bar.y1);
    if (x1 <= x0 || y1 <= y0) return false;
    const px = Math.max(x0, Math.min(bar.cx, x1));
    const py = Math.max(y0, Math.min(bar.cy, y1));
    const dx = px - bar.cx, dy = py - bar.cy;
    return dx * dx + dy * dy < bar.radio * bar.radio;
  }

  function distPuntoARect(px, py, r) {
    const dx = px < r.x0 ? r.x0 - px : (px > r.x1 ? px - r.x1 : 0);
    const dy = py < r.y0 ? r.y0 - py : (py > r.y1 ? py - r.y1 : 0);
    return Math.hypot(dx, dy);
  }

  function revisarCuarto(cuarto) {
    const errores = [];
    if (!cuarto || typeof cuarto !== "object") {
      return { errores: ["Faltan las medidas del cuarto."] };
    }
    const A = cuarto.ancho, L = cuarto.largo, H = cuarto.alto;
    if (!esNum(A) || A < 1500 || A > 10000) {
      errores.push("El ancho del cuarto debe estar entre 150 y 1000 cm.");
    }
    if (!esNum(L) || L < 1500 || L > 10000) {
      errores.push("El largo del cuarto debe estar entre 150 y 1000 cm.");
    }
    if (!esNum(H) || H < 2000 || H > 4000) {
      errores.push("El alto del cuarto debe estar entre 200 y 400 cm.");
    }

    const p = cuarto.puerta;
    let puertaValida = false;
    if (!p || typeof p !== "object") {
      errores.push("Falta la puerta del cuarto.");
    } else {
      if (!esPared(p.pared)) {
        errores.push("La pared de la puerta no es válida.");
      }
      if (!esNum(p.ancho) || p.ancho < 600 || p.ancho > 1200) {
        errores.push("El ancho de la puerta debe estar entre 60 y 120 cm.");
      }
      if (!esNum(p.desde) || p.desde < 0) {
        errores.push("La posición de la puerta no es válida.");
      }
      if (p.abre !== "adentro" && p.abre !== "afuera") {
        errores.push("Indica si la puerta abre adentro o afuera.");
      }
      if (p.bisagra !== "inicio" && p.bisagra !== "fin") {
        errores.push("Indica en qué lado va la bisagra de la puerta.");
      }
      if (esPared(p.pared) && esNum(p.desde) && esNum(p.ancho)) {
        const lp = largoPared(cuarto, p.pared);
        if (esNum(lp) && lp > 0 && p.desde + p.ancho > lp) {
          errores.push("La puerta se sale de su pared.");
        } else {
          puertaValida = true;
        }
      }
    }

    if (cuarto.ventanas !== undefined) {
      if (!Array.isArray(cuarto.ventanas)) {
        errores.push("La lista de ventanas no es válida.");
      } else {
        for (let i = 0; i < cuarto.ventanas.length; i++) {
          const v = cuarto.ventanas[i];
          if (!v || typeof v !== "object" || !esPared(v.pared)) {
            errores.push("Una ventana no tiene una pared válida.");
            continue;
          }
          const lp = largoPared(cuarto, v.pared);
          if (!esNum(v.desde) || !esNum(v.ancho) || v.desde < 0 || v.ancho <= 0 ||
              (esNum(lp) && lp > 0 && v.desde + v.ancho > lp)) {
            errores.push("Una ventana se sale de su pared.");
          }
          if (!esNum(v.antepecho) || !esNum(v.alto) || v.antepecho < 0 || v.alto <= 0 ||
              (esNum(H) && v.antepecho + v.alto > H)) {
            errores.push("Una ventana pasa por encima del techo.");
          }
          if (puertaValida && v.pared === p.pared && esNum(v.desde) && esNum(v.ancho)) {
            if (Math.min(p.desde + p.ancho, v.desde + v.ancho) > Math.max(p.desde, v.desde)) {
              errores.push("La puerta y una ventana se pisan en la misma pared.");
            }
          }
        }
      }
    }

    if (cuarto.enchufes !== undefined) {
      if (!Array.isArray(cuarto.enchufes)) {
        errores.push("La lista de enchufes no es válida.");
      } else {
        for (let i = 0; i < cuarto.enchufes.length; i++) {
          const e = cuarto.enchufes[i];
          if (!e || typeof e !== "object" || !esPared(e.pared)) {
            errores.push("Un enchufe no tiene una pared válida.");
            continue;
          }
          const lp = largoPared(cuarto, e.pared);
          if (!esNum(e.desde) || e.desde < 0 || (esNum(lp) && lp > 0 && e.desde > lp)) {
            errores.push("Un enchufe queda fuera de su pared.");
          }
        }
      }
    }

    return { errores };
  }

  function coordsEje(limite, r, extras) {
    const set = new Set();
    const min = r, max = limite - r;
    if (min > max) return [];
    for (let v = min; v <= max; v += 50) set.add(v);
    set.add(max);
    for (let i = 0; i < extras.length; i++) {
      const v = extras[i];
      if (v >= min && v <= max) set.add(v);
    }
    return Array.from(set).sort((a, b) => a - b);
  }

  function puntoInicioPuerta(cuarto, r) {
    const p = cuarto.puerta;
    const dc = p.desde + p.ancho / 2;
    if (p.pared === "sur") return { x: Math.max(r, Math.min(cuarto.ancho - r, dc)), y: r };
    if (p.pared === "norte") return { x: Math.max(r, Math.min(cuarto.ancho - r, dc)), y: cuarto.largo - r };
    if (p.pared === "oeste") return { x: r, y: Math.max(r, Math.min(cuarto.largo - r, dc)) };
    return { x: cuarto.ancho - r, y: Math.max(r, Math.min(cuarto.largo - r, dc)) };
  }

  function bfsPaso(cuarto, obstaculos, anchoPaso) {
    const r = anchoPaso / 2;
    if (cuarto.ancho < anchoPaso || cuarto.largo < anchoPaso) return null;
    const ini = puntoInicioPuerta(cuarto, r);
    const ex = [ini.x], ey = [ini.y];
    const bx = [0, cuarto.ancho], by = [0, cuarto.largo];
    for (let i = 0; i < obstaculos.length; i++) {
      const o = obstaculos[i];
      ex.push(o.x0 - r, o.x1 + r);
      ey.push(o.y0 - r, o.y1 + r);
      bx.push(o.x0, o.x1);
      by.push(o.y0, o.y1);
    }
    bx.sort((a, b) => a - b);
    by.sort((a, b) => a - b);
    for (let i = 1; i < bx.length; i++) ex.push((bx[i - 1] + bx[i]) / 2);
    for (let i = 1; i < by.length; i++) ey.push((by[i - 1] + by[i]) / 2);

    const xs = coordsEje(cuarto.ancho, r, ex);
    const ys = coordsEje(cuarto.largo, r, ey);
    const nx = xs.length, ny = ys.length;
    if (nx === 0 || ny === 0) return null;

    const libre = new Uint8Array(nx * ny);
    for (let iy = 0; iy < ny; iy++) {
      const py = ys[iy];
      for (let ix = 0; ix < nx; ix++) {
        const px = xs[ix];
        let ok = true;
        for (let k = 0; k < obstaculos.length; k++) {
          const o = obstaculos[k];
          if (px + r > o.x0 && px - r < o.x1 && py + r > o.y0 && py - r < o.y1) {
            ok = false;
            break;
          }
        }
        if (ok) libre[iy * nx + ix] = 1;
      }
    }

    const sx = xs.indexOf(ini.x), sy = ys.indexOf(ini.y);
    if (sx < 0 || sy < 0 || !libre[sy * nx + sx]) return null;

    const vis = new Uint8Array(nx * ny);
    const cola = new Int32Array(nx * ny);
    let head = 0, tail = 0;
    const sIdx = sy * nx + sx;
    vis[sIdx] = 1;
    cola[tail++] = sIdx;
    while (head < tail) {
      const cur = cola[head++];
      const cx = cur % nx, cy = (cur - cx) / nx;
      if (cx > 0) { const n = cur - 1; if (libre[n] && !vis[n]) { vis[n] = 1; cola[tail++] = n; } }
      if (cx + 1 < nx) { const n = cur + 1; if (libre[n] && !vis[n]) { vis[n] = 1; cola[tail++] = n; } }
      if (cy > 0) { const n = cur - nx; if (libre[n] && !vis[n]) { vis[n] = 1; cola[tail++] = n; } }
      if (cy + 1 < ny) { const n = cur + nx; if (libre[n] && !vis[n]) { vis[n] = 1; cola[tail++] = n; } }
    }
    return { xs, ys, nx, vis, cola, tail };
  }

  function llegaAUso(bfs, usoRects) {
    if (!bfs || !usoRects || usoRects.length === 0) return false;
    const { xs, ys, nx, cola, tail } = bfs;
    for (let i = 0; i < tail; i++) {
      const idx = cola[i];
      const px = xs[idx % nx];
      const py = ys[(idx - (idx % nx)) / nx];
      for (let j = 0; j < usoRects.length; j++) {
        if (distPuntoARect(px, py, usoRects[j]) <= RADIO_ALCANCE_USO) return true;
      }
    }
    return false;
  }

  function muebleAbajoDeRepisa(cuarto, repisa, lista) {
    if (!repisa || repisa.tipo !== "repisas") return null;
    const r0 = repisa.desde, r1 = repisa.desde + repisa.ancho;
    const rBase = esNum(repisa.desdePiso) ? repisa.desdePiso : 0;
    for (let i = 0; i < lista.length; i++) {
      const m = lista[i];
      if (!m || m.pared !== repisa.pared || m.id === repisa.id) continue;
      const mTop = (esNum(m.desdePiso) ? m.desdePiso : 0) + (m.alto || 0);
      if (mTop > rBase || mTop > ALTO_REPISA_LIBRE) continue;
      if (Math.min(r1, m.desde + m.ancho) > Math.max(r0, m.desde)) return m;
    }
    return null;
  }

  function tienePasoMueble(cuarto, bfs, m, listaOtros) {
    if (m.tipo === "repisas") {
      const abajo = muebleAbajoDeRepisa(cuarto, m, listaOtros);
      if (abajo) {
        const rAbajo = rectangulos(cuarto, abajo);
        return llegaAUso(bfs, rAbajo.uso);
      }
    }
    const r = rectangulos(cuarto, m);
    return llegaAUso(bfs, r.uso);
  }

  function distEnchufeAMueble(cuarto, e, p) {
    const p0 = p.desde, p1 = p.desde + p.ancho;
    if (e.pared === p.pared) {
      if (e.desde >= p0 && e.desde <= p1) return 0;
      return e.desde < p0 ? p0 - e.desde : e.desde - p1;
    }
    const lp = largoPared(cuarto, p.pared);
    const le = largoPared(cuarto, e.pared);
    const esH = p.pared === "sur" || p.pared === "norte";
    const eEsH = e.pared === "sur" || e.pared === "norte";
    if (esH === eEsH) return Infinity;
    let distMuebleEsquina, distEnchufeEsquina;
    if (p.pared === "sur") {
      distMuebleEsquina = e.pared === "oeste" ? p0 : lp - p1;
      distEnchufeEsquina = e.desde;
    } else if (p.pared === "norte") {
      distMuebleEsquina = e.pared === "oeste" ? p0 : lp - p1;
      distEnchufeEsquina = le - e.desde;
    } else if (p.pared === "oeste") {
      distMuebleEsquina = e.pared === "sur" ? p0 : lp - p1;
      distEnchufeEsquina = e.desde;
    } else {
      distMuebleEsquina = e.pared === "sur" ? p0 : lp - p1;
      distEnchufeEsquina = le - e.desde;
    }
    return distMuebleEsquina + distEnchufeEsquina;
  }

  function hayEnchufeCerca(cuarto, puesto) {
    const enchufes = Array.isArray(cuarto.enchufes) ? cuarto.enchufes : [];
    for (let i = 0; i < enchufes.length; i++) {
      const e = enchufes[i];
      if (!e || !esPared(e.pared) || !esNum(e.desde)) continue;
      if (distEnchufeAMueble(cuarto, e, puesto) <= DIST_ENCHUFE_MAX) return true;
    }
    return false;
  }

  function excedenteRect(cuarto, r) {
    return Math.max(0, -r.x0, r.x1 - cuarto.ancho, -r.y0, r.y1 - cuarto.largo);
  }

  function tapaHuecoPuerta(cuarto, r) {
    const p = cuarto.puerta;
    const p0 = p.desde, p1 = p.desde + p.ancho;
    if (p.pared === "sur") return r.y0 <= 0 && Math.min(r.x1, p1) > Math.max(r.x0, p0);
    if (p.pared === "norte") return r.y1 >= cuarto.largo && Math.min(r.x1, p1) > Math.max(r.x0, p0);
    if (p.pared === "oeste") return r.x0 <= 0 && Math.min(r.y1, p1) > Math.max(r.y0, p0);
    return r.x1 >= cuarto.ancho && Math.min(r.y1, p1) > Math.max(r.y0, p0);
  }

  function evaluarBarato(cuarto, puesto, otros, otrosRects) {
    const problemas = [];
    if (!puesto || typeof puesto !== "object" || !esPared(puesto.pared) ||
        !esNum(puesto.desde) || !esNum(puesto.ancho) || !esNum(puesto.fondo) ||
        !esNum(puesto.alto) || puesto.ancho <= 0 || puesto.fondo <= 0 || puesto.alto <= 0) {
      problemas.push({ clave: "fuera", texto: "Faltan medidas válidas del mueble." });
      return { problemas, rects: { cuerpo: [], uso: [] } };
    }

    const pBase = esNum(puesto.desdePiso) ? puesto.desdePiso : 0;
    const pTop = pBase + puesto.alto;
    const rects = rectangulos(cuarto, puesto);

    let maxExceso = Math.max(0, -pBase, pTop - cuarto.alto);
    for (let i = 0; i < rects.cuerpo.length; i++) {
      maxExceso = Math.max(maxExceso, excedenteRect(cuarto, rects.cuerpo[i]));
    }
    if (maxExceso > 0) {
      problemas.push({
        clave: "fuera",
        texto: `El mueble se sale por ${cmTexto(maxExceso)} cm.`,
      });
    }

    let choca = false;
    for (let i = 0; i < otros.length && !choca; i++) {
      if (!alturasChocan(puesto, otros[i])) continue;
      const oc = otrosRects[i].cuerpo;
      for (let a = 0; a < rects.cuerpo.length && !choca; a++) {
        for (let b = 0; b < oc.length; b++) {
          if (rectsChocan(rects.cuerpo[a], oc[b])) { choca = true; break; }
        }
      }
    }
    if (choca) {
      problemas.push({ clave: "choca", texto: "Choca con otro mueble." });
    }

    if (pBase < ALTO_PUERTA_LIBRE) {
      const bar = barridoPuerta(cuarto);
      let tocaPuerta = false;
      for (let i = 0; i < rects.cuerpo.length; i++) {
        const r = rects.cuerpo[i];
        if ((bar && rectPisaBarrido(r, bar)) || tapaHuecoPuerta(cuarto, r)) {
          tocaPuerta = true;
          break;
        }
      }
      if (tocaPuerta) {
        problemas.push({ clave: "puerta", texto: "Estorba la puerta al abrir o entrar." });
      }
    }

    const ventanas = Array.isArray(cuarto.ventanas) ? cuarto.ventanas : [];
    for (let i = 0; i < ventanas.length; i++) {
      const v = ventanas[i];
      if (!v || v.pared !== puesto.pared) continue;
      if (Math.min(puesto.desde + puesto.ancho, v.desde + v.ancho) > Math.max(puesto.desde, v.desde) &&
          Math.min(pTop, v.antepecho + v.alto) > Math.max(pBase, v.antepecho)) {
        problemas.push({ clave: "ventana", texto: "Tapa una ventana." });
        break;
      }
    }

    let malUso = false;
    for (let i = 0; i < rects.uso.length; i++) {
      if (excedenteRect(cuarto, rects.uso[i]) > 0) { malUso = true; break; }
    }
    for (let i = 0; i < otros.length && !malUso; i++) {
      const o = otros[i];
      const oBase = esNum(o.desdePiso) ? o.desdePiso : 0;
      const oTop = oBase + (o.alto || 0);
      const oc = otrosRects[i].cuerpo;
      const ou = otrosRects[i].uso;
      if (oBase < ALTO_PUERTA_LIBRE && !(puesto.tipo === "repisas" && oTop <= ALTO_REPISA_LIBRE)) {
        for (let a = 0; a < rects.uso.length && !malUso; a++) {
          for (let b = 0; b < oc.length; b++) {
            if (rectsChocan(rects.uso[a], oc[b])) { malUso = true; break; }
          }
        }
      }
      if (!malUso && pBase < ALTO_PUERTA_LIBRE && !(o.tipo === "repisas" && pTop <= ALTO_REPISA_LIBRE)) {
        for (let a = 0; a < rects.cuerpo.length && !malUso; a++) {
          for (let b = 0; b < ou.length; b++) {
            if (rectsChocan(rects.cuerpo[a], ou[b])) { malUso = true; break; }
          }
        }
      }
    }
    if (malUso) {
      problemas.push({ clave: "uso", texto: "No queda espacio libre delante para usarlo." });
    }

    return { problemas, rects };
  }

  function obstaculosDe(lista, rectsLista) {
    const obs = [];
    for (let i = 0; i < lista.length; i++) {
      const base = esNum(lista[i].desdePiso) ? lista[i].desdePiso : 0;
      if (base < ALTO_PUERTA_LIBRE) {
        const c = rectsLista[i].cuerpo;
        for (let j = 0; j < c.length; j++) obs.push(c[j]);
      }
    }
    return obs;
  }

  function prepararPasoBase(cuarto, otros, otrosRects) {
    const obsAntes = obstaculosDe(otros, otrosRects);
    const bfsMin = bfsPaso(cuarto, obsAntes, PASO_MINIMO);
    const bfsCom = bfsPaso(cuarto, obsAntes, PASO_COMODO);
    const antesMin = [], antesCom = [];
    for (let i = 0; i < otros.length; i++) {
      antesMin.push(tienePasoMueble(cuarto, bfsMin, otros[i], otros));
      antesCom.push(tienePasoMueble(cuarto, bfsCom, otros[i], otros));
    }
    return { obsAntes, antesMin, antesCom };
  }

  function evaluarConCache(cuarto, puesto, otros, otrosRects, basePaso, soloSiEntra) {
    const { problemas, rects } = evaluarBarato(cuarto, puesto, otros, otrosRects);
    if (soloSiEntra && problemas.length > 0) {
      return { entra: false, problemas, avisos: [] };
    }

    const avisos = [];
    const validoParaPaso = rects.cuerpo.length > 0 && problemas.every(p => p.clave !== "fuera");
    if (validoParaPaso) {
      const pBase = esNum(puesto.desdePiso) ? puesto.desdePiso : 0;
      const obsDespues = basePaso.obsAntes.slice();
      if (pBase < ALTO_PUERTA_LIBRE) {
        for (let i = 0; i < rects.cuerpo.length; i++) obsDespues.push(rects.cuerpo[i]);
      }
      const todos = otros.concat([puesto]);
      const bfsMin = bfsPaso(cuarto, obsDespues, PASO_MINIMO);
      let pasoOk = tienePasoMueble(cuarto, bfsMin, puesto, otros);
      for (let i = 0; i < otros.length && pasoOk; i++) {
        if (basePaso.antesMin[i] && !tienePasoMueble(cuarto, bfsMin, otros[i], todos)) {
          pasoOk = false;
        }
      }
      if (!pasoOk) {
        problemas.push({
          clave: "paso",
          texto: "No queda un paso libre de al menos 60 cm desde la puerta.",
        });
        if (soloSiEntra) return { entra: false, problemas, avisos };
      } else {
        const bfsCom = bfsPaso(cuarto, obsDespues, PASO_COMODO);
        let comodoOk = tienePasoMueble(cuarto, bfsCom, puesto, otros);
        for (let i = 0; i < otros.length && comodoOk; i++) {
          if (basePaso.antesCom[i] && !tienePasoMueble(cuarto, bfsCom, otros[i], todos)) {
            comodoOk = false;
          }
        }
        if (!comodoOk) {
          avisos.push({
            clave: "justo",
            texto: "El paso queda justo, entre 60 y 75 cm.",
          });
        }
      }
    }

    if (puesto && puesto.tipo === "escritorio" && !hayEnchufeCerca(cuarto, puesto)) {
      avisos.push({
        clave: "enchufe",
        texto: "No hay un enchufe a 150 cm o menos del escritorio.",
      });
    }

    return { entra: problemas.length === 0, problemas, avisos };
  }

  function evaluar(cuarto, puesto) {
    const rev = revisarCuarto(cuarto);
    if (rev.errores.length > 0) {
      return {
        entra: false,
        problemas: [{ clave: "cuarto", texto: rev.errores[0] }],
        avisos: [],
      };
    }
    const lista = Array.isArray(cuarto.muebles) ? cuarto.muebles : [];
    const pid = puesto && puesto.id != null ? puesto.id : null;
    const otros = lista.filter(m => m && (pid === null || m.id !== pid));
    const otrosRects = otros.map(m => rectangulos(cuarto, m));
    const basePaso = prepararPasoBase(cuarto, otros, otrosRects);
    return evaluarConCache(cuarto, puesto, otros, otrosRects, basePaso, false);
  }

  function catalogoTipo(cuarto, tipo) {
    if (tipo === "escritorio") {
      return {
        nombre: "Escritorio",
        estructura: "Marco de acero soldado y tapa de melamina",
        frenteLibre: 700,
        desdePiso: 0,
        tamanos: [
          [1800, 700, 750],
          [1600, 700, 750],
          [1400, 600, 750],
          [1200, 600, 750],
          [1000, 600, 750],
        ],
      };
    }
    if (tipo === "ropero") {
      // Lo más alto que se puede parar bajo ese techo (fondo 600, 30 de margen); con menos de 1800 no hay ropero.
      const alto = Math.min(2100, Math.floor(Math.sqrt((cuarto.alto - 30) ** 2 - 600 ** 2) / 10) * 10);
      return {
        nombre: "Ropero",
        estructura: "Marco de acero soldado; costados, puertas y cajones de melamina",
        frenteLibre: 700,
        desdePiso: 0,
        tamanos: [
          [2400, 600, alto],
          [1800, 600, alto],
          [1500, 600, alto],
          [1200, 600, alto],
          [900, 600, alto],
          [800, 600, alto],
        ],
      };
    }
    if (tipo === "repisas") {
      return {
        nombre: "Repisas",
        estructura: "Postes de acero a la pared y tablas de melamina",
        frenteLibre: 300,
        desdePiso: 1390,
        tamanos: [
          [1200, 295, 710],
          [900, 295, 710],
          [600, 295, 710],
        ],
      };
    }
    return null;
  }

  // En la pantalla las paredes se llaman A, B, C y D
  const LETRA = { norte: "A", este: "B", sur: "C", oeste: "D" };
  function textoPorque(puesto, rev) {
    const dim = `${cmTexto(puesto.ancho)} × ${cmTexto(puesto.fondo)} cm`;
    if (rev.avisos.length === 0) {
      return `Mide ${dim}. Cabe en la pared ${LETRA[puesto.pared]} y queda paso cómodo para caminar.`;
    }
    return `Mide ${dim}. Cabe en la pared ${LETRA[puesto.pared]}, con un detalle: ${rev.avisos[0].texto.charAt(0).toLowerCase()}${rev.avisos[0].texto.slice(1)}`;
  }

  function proponer(cuarto, tipo) {
    const revCuarto = revisarCuarto(cuarto);
    if (revCuarto.errores.length > 0) {
      return { propuestas: [], motivo: revCuarto.errores[0] };
    }
    const cat = catalogoTipo(cuarto, tipo);
    if (!cat) {
      return { propuestas: [], motivo: "Tipo de mueble no válido." };
    }

    const otros = Array.isArray(cuarto.muebles) ? cuarto.muebles.filter(Boolean) : [];
    const otrosRects = otros.map(m => rectangulos(cuarto, m));
    const basePaso = prepararPasoBase(cuarto, otros, otrosRects);

    const titulos = ["Grande", "Mediano", "Para lo justo"];
    const paredesUsadas = new Set();
    const propuestas = [];

    for (let t = 0; t < cat.tamanos.length && propuestas.length < 3; t++) {
      const [ancho, fondo, alto] = cat.tamanos[t];
      let mejor = null;
      let mejorPuntaje = null;

      for (let w = 0; w < PAREDES.length; w++) {
        const pared = PAREDES[w];
        const lp = largoPared(cuarto, pared);
        if (ancho > lp) continue;
        const maxD = lp - ancho;
        const pasos = [];
        for (let d = 0; d <= maxD; d += 100) pasos.push(d);
        if (pasos[pasos.length - 1] !== maxD) pasos.push(maxD);

        for (let p = 0; p < pasos.length; p++) {
          const desde = pasos[p];
          const cand = {
            id: `${tipo}-${propuestas.length + 1}`,
            tipo,
            nombre: cat.nombre,
            pared,
            desde,
            ancho,
            fondo,
            alto,
            desdePiso: cat.desdePiso,
            brazo: null,
            frenteLibre: cat.frenteLibre,
          };
          const rev = evaluarConCache(cuarto, cand, otros, otrosRects, basePaso, true);
          if (!rev.entra) continue;

          const distEsquina = Math.min(desde, maxD - desde);
          const enEsquina = distEsquina === 0 ? 0 : 1;
          const paredRepetida = paredesUsadas.has(pared) ? 1 : 0;
          const puntaje = [rev.avisos.length, paredRepetida, enEsquina, distEsquina, w];

          if (!mejorPuntaje ||
              puntaje[0] < mejorPuntaje[0] ||
              (puntaje[0] === mejorPuntaje[0] && (
                puntaje[1] < mejorPuntaje[1] ||
                (puntaje[1] === mejorPuntaje[1] && (
                  puntaje[2] < mejorPuntaje[2] ||
                  (puntaje[2] === mejorPuntaje[2] && puntaje[3] < mejorPuntaje[3])
                ))
              ))) {
            mejor = { cand, rev };
            mejorPuntaje = puntaje;
          }
        }
      }

      if (mejor) {
        const idx = propuestas.length;
        paredesUsadas.add(mejor.cand.pared);
        propuestas.push({
          ...mejor.cand,
          titulo: titulos[idx],
          porque: textoPorque(mejor.cand, mejor.rev),
          estructura: cat.estructura,
          revision: mejor.rev,
        });
      }
    }

    let motivo = "";
    if (propuestas.length === 0) {
      motivo = cat.tamanos.every(t => cat.desdePiso + t[2] > cuarto.alto)
        ? "El techo es muy bajo para este mueble."
        : "No queda lugar donde entre y además se pueda caminar, ni con el tamaño más chico.";
    } else if (propuestas.length < 3) {
      motivo = "El espacio libre, la puerta o los muebles actuales no dejan lugar para más tamaños.";
    }
    return { propuestas, motivo };
  }

  return {
    PASO_MINIMO,
    PASO_COMODO,
    ejemplo,
    revisarCuarto,
    rectangulos,
    barridoPuerta,
    evaluar,
    proponer,
  };
})();

if (typeof module !== "undefined") module.exports = Cuarto;
