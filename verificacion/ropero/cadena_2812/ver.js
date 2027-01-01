const F=require("./v3/software/app/fabricacion.js");
for(const [A,P] of [[1400,600],[1200,600],[1000,600]]){const d=F.despiece({dimensiones:{ancho:A,profundidad:P,alto:750},tapa:{tipo:"doble_18"},material:{color:"Roble"},pasacables:{cantidad:2,diametro:60},bandeja:true,brazo:null},{estiloX:true});
console.log(A);d.piezas.filter(p=>/andeja|pestaña|marco|raves/.test(p.nombre)&&p.pos).forEach(p=>console.log("  ",p.nombre,p.pos.join(),"|",p.dim.join()));}
