const R=require("./"+process.argv[2]);const T=(a,b)=>[0,1,2].every(i=>a.pos[i]+.5<b.pos[i]+b.dim[i]&&b.pos[i]+.5<a.pos[i]+a.dim[i]);
const H=p=>p.replace(/\d+/g,"#");
for(const alto of [2100,1870])for(const ancho of [2400,1800,1500,1200,900,800]){const d=R.despiece({ancho,fondo:600,alto});const ps=d.piezas.filter(p=>p.pos);
 const min=[0,1,2].map(i=>Math.min(...ps.map(p=>p.pos[i]))),max=[0,1,2].map(i=>Math.max(...ps.map(p=>p.pos[i]+p.dim[i])));
 const ch={};ps.forEach((a,i)=>ps.slice(i+1).forEach(b=>{if(T(a,b)){const k=[a,b].map(p=>H(p.nombre)+"("+p.material[0]+")").join(" / ");ch[k]=(ch[k]||0)+1;}}));
 console.log("==",ancho,alto,"piezas",ps.length,"caja",min.join(),"a",max.join(),"kg",d.pesoKg,"choques",Object.keys(ch).length);
 if(alto==2100&&[2400,800].includes(ancho)){console.log(ch);console.log(JSON.stringify(d.tubos));console.log(JSON.stringify(d.barras));console.log(d.tablas.map(t=>[t.nombre,t.largo,t.ancho,t.cantidad].join(" ")).join(" | "));console.log(JSON.stringify(d.cuentas));}
 if(alto==2100&&ancho==1800){for(const k in d.compras)console.log(k,d.compras[k].map(c=>c.nombre+" ×"+c.cantidad+" "+c.unidad).join("; "));d.pasos.forEach((p,i)=>console.log(i+1,p.titulo,"|",p.hacer.join(" / ").slice(0,330)));console.log(d.avisos,d.faltan);}}
console.log([2000,2100,2200,2300,2400].map(R.altoMaximo));
