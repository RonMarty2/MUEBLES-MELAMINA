const d=require('./diseno/software/app/ropero_metal.js').despiece({ancho:1800,fondo:600,alto:2100});
console.log(Object.keys(d.pasos[0]));
d.pasos.forEach((p,i)=>{console.log('\n'+(i+1),p.titulo,'| compras:',JSON.stringify(p.compras||p.claves||p.usa||''));p.hacer.forEach(t=>console.log('  -',t))});
for(const r of [/^caja|^cajon|^lado|^fondoC|^frenteC|^tirador/i,/^refPiso_1/,/^refRep_1/,/^repisa/,/^cazoleta/,/^corredera/,/^puerta/,/^tapaTras|^trasera/i])console.log(d.piezas.filter(x=>r.test(x.id)).slice(0,9).map(p=>p.id+' '+p.pos+' / '+p.dim).join('\n'));
