const R=require("./diseno/software/app/repisas_metal.js");const T=(a,b)=>[0,1,2].every(i=>a.pos[i]+.5<b.pos[i]+b.dim[i]&&b.pos[i]+.5<a.pos[i]+a.dim[i]);
for(const ancho of [1200,900,600]){const d=R.despiece({ancho,fondo:295,alto:710});const ps=d.piezas.filter(p=>p.pos);
 const min=[0,1,2].map(i=>Math.min(...ps.map(p=>p.pos[i]))),max=[0,1,2].map(i=>Math.max(...ps.map(p=>p.pos[i]+p.dim[i])));
 const ch={};ps.forEach((a,i)=>ps.slice(i+1).forEach(b=>{if(T(a,b)){const k=[a,b].map(p=>p.nombre.replace(/\d+/g,"#")).join(" / ");ch[k]=(ch[k]||0)+1;}}));
 console.log("==",ancho,"piezas",ps.length,"caja",min.join(),"a",max.join(),"kg",d.pesoKg,"desdePiso",d.desdePiso);console.log(" choques",ch);
 console.log(" tubos",JSON.stringify(d.tubos),JSON.stringify(d.barras));console.log(" tablas",JSON.stringify(d.tablas));
 if(ancho==1200){console.log(JSON.stringify(d.compras,null,0));d.pasos.forEach((p,i)=>console.log(i+1,p.titulo,"|",p.hacer.join(" / ").slice(0,420)));console.log(d.avisos,d.cargaTexto);}}
