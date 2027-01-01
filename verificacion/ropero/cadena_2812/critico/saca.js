const fs=require("fs"),S="../diseno/software/app/";let o="";
for(const [t,M,a,f,h] of [["Ropero","ropero_metal","1800",600,2100],["Ropero (módulos de 75)","ropero_metal","1500",600,2100],["Repisas","repisas_metal","1200",295,710]]){
 const m=require(S+M+".js"),d=m.despiece({ancho:+a,fondo:f,alto:h});
 o+="\n# "+t+" "+a+"x"+f+"x"+h+" mm\nPeso "+d.pesoKg+" kg. "+d.cargaTexto+"\n## Piezas (nombre | posición x,y,z | medidas x,y,z)\n"+d.piezas.filter(p=>p.pos&&p.dim).map(p=>p.nombre+" | "+p.pos.map(n=>+n.toFixed(1))+" | "+p.dim.map(n=>+n.toFixed(1))).join("\n");
 for(const k of ["maderera","ferreteria","soldador"]) o+="\n## Hoja "+k+"\n"+d.compras[k].map(c=>JSON.stringify(c)).join("\n");
 o+="\n## Marcas\n"+d.marcas.map(m=>JSON.stringify(m)).join("\n")+"\n## Pasos\n"+d.pasos.map((p,i)=>(i+1)+". "+p.titulo+"\nHacer: "+p.hacer.join(" ")+"\nComprobar: "+p.comprueba+"\nCuidado: "+p.cuidado).join("\n")+"\n## Cuentas\n"+d.cuentas.map(c=>JSON.stringify(c)).join("\n")+"\n";
}
fs.writeFileSync("MUEBLES.md",o);console.log(o.length);
