const d=require(process.argv[2]+'/ropero_metal.js').despiece({ancho:1800,fondo:600,alto:2100});
const pasos=d.pasos||d.armado; for(const i of [1,3,7,8,10,13,15]){const p=pasos[i-1];console.log('## '+i+' '+JSON.stringify(p));}
console.log(d.piezas.filter(p=>/^(cajon|caja|fondoCaj|ladoCaj|lateralCaj|corredera|costado_|pisoRopa_1|angRep|refPiso_1|ancla|anc)/i.test(p.id)).map(p=>p.id+' '+p.pos+' / '+p.dim).join('\n'));
