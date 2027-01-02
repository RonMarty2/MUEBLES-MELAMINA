"use strict";

const RoperoMetal = require("../app/ropero_metal.js");
const RepisasMetal = require("../app/repisas_metal.js");
const PlanoPasos = require("../app/plano_pasos.js");

const TOL = 2; // tolerancia en mm para choques en el recorrido
const PUNTOS = 20;

let controles = 0;
let fallas = 0;

function verificar(cond, msg) {
  controles++;
  if (!cond) {
    fallas++;
    console.log("FALLA:", msg);
  }
}

function chocan(a, b, dx = 0, dy = 0, dz = 0) {
  const ax0 = a.pos[0] + dx, ax1 = ax0 + a.dim[0];
  const ay0 = a.pos[1] + dy, ay1 = ay0 + a.dim[1];
  const az0 = a.pos[2] + dz, az1 = az0 + a.dim[2];
  const bx0 = b.pos[0], bx1 = bx0 + b.dim[0];
  const by0 = b.pos[1], by1 = by0 + b.dim[1];
  const bz0 = b.pos[2], bz1 = bz0 + b.dim[2];
  return (
    Math.min(ax1, bx1) - Math.max(ax0, bx0) > TOL &&
    Math.min(ay1, by1) - Math.max(ay0, by0) > TOL &&
    Math.min(az1, bz1) - Math.max(az0, bz0) > TOL
  );
}

function probarMueble(tipo, ancho, despiece) {
  const etiqueta = `${tipo} ${ancho}`;
  const mapaPiezas = new Map(despiece.piezas.map(p => [p.id, p]));
  const puestas = new Set();
  const enMesaVistas = new Set();
  const montadas = new Set();

  for (let i = 0; i < despiece.pasos.length; i++) {
    const pasoTexto = despiece.pasos[i];
    const info = PlanoPasos.paso(tipo, despiece, i);

    // Ningún id inexistente en estan ni en tandas
    for (const id of info.estan) {
      verificar(mapaPiezas.has(id), `${etiqueta} paso "${pasoTexto.titulo}": id inexistente en estan (${id})`);
      verificar(montadas.has(id), `${etiqueta} paso "${pasoTexto.titulo}": estan tiene pieza no puesta antes (${id})`);
    }

    const idsPaso = new Set();
    for (const t of info.tandas) {
      verificar(Array.isArray(t.desde) && t.desde.length === 3, `${etiqueta} paso "${pasoTexto.titulo}": desde inválido`);
      verificar(typeof t.frase === "string" && t.frase.trim().length > 0, `${etiqueta} paso "${pasoTexto.titulo}": frase vacía`);

      for (const id of t.ids) {
        verificar(mapaPiezas.has(id), `${etiqueta} paso "${pasoTexto.titulo}": id inexistente en tandas (${id})`);
        verificar(!idsPaso.has(id), `${etiqueta} paso "${pasoTexto.titulo}": pieza repetida dentro del mismo paso (${id})`);
        idsPaso.add(id);

        if (info.enMesa) {
          verificar(!puestas.has(id), `${etiqueta} paso "${pasoTexto.titulo}": pieza puesta dos veces en mesa (${id})`);
          enMesaVistas.add(id);
        } else {
          const repetidaValida = enMesaVistas.has(id) && !montadas.has(id);
          verificar(!puestas.has(id) || repetidaValida, `${etiqueta} paso "${pasoTexto.titulo}": pieza puesta dos veces sin motivo (${id})`);
          montadas.add(id);
        }
        puestas.add(id);

        // Recorrido libre de choques contra estan (salvo pasos enMesa y choques en posición final)
        if (!info.enMesa && mapaPiezas.has(id)) {
          const pieza = mapaPiezas.get(id);
          const [dx, dy, dz] = t.desde;
          for (const idEsta of info.estan) {
            const esta = mapaPiezas.get(idEsta);
            if (!esta || chocan(pieza, esta, 0, 0, 0)) continue;
            let choco = false;
            for (let k = 0; k < PUNTOS; k++) {
              const frac = (PUNTOS - k) / PUNTOS;
              if (chocan(pieza, esta, dx * frac, dy * frac, dz * frac)) {
                choco = true;
                verificar(false, `${etiqueta} paso "${pasoTexto.titulo}": ${id} choca con ${idEsta} en punto ${k + 1}/${PUNTOS}`);
                break;
              }
            }
            if (!choco) controles++;
          }
        }
      }
    }
  }

  // Cada pieza del despiece debe ponerse en algún paso
  for (const p of despiece.piezas) {
    verificar(puestas.has(p.id), `${etiqueta}: pieza nunca puesta en ningún paso (${p.id})`);
  }
}

for (const ancho of [800, 900, 1200, 1500, 1800, 2400]) {
  probarMueble("ropero", ancho, RoperoMetal.despiece({ ancho, fondo: 600, alto: 2100 }));
}

for (const ancho of [600, 900, 1200]) {
  probarMueble("repisas", ancho, RepisasMetal.despiece({ ancho, fondo: 295, alto: 710 }));
}

// Prueba de título desconocido: debe lanzar Error con ese título
{
  let lanzo = false;
  try {
    const d = RepisasMetal.despiece({ ancho: 600, fondo: 295, alto: 710 });
    d.pasos[0].titulo = "Paso inventado XYZ";
    PlanoPasos.paso("repisas", d, 0);
  } catch (e) {
    lanzo = e instanceof Error && e.message.includes("Paso inventado XYZ");
  }
  verificar(lanzo, "Título no reconocido debe lanzar Error con ese título");
}

console.log(`${controles} controles, ${fallas} fallas`);
if (fallas > 0) process.exit(1);
