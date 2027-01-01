timeout 80 python -X utf8 p2c.py 2>&1 | tail -1 | cut -c1-300; python -X utf8 diseno/software/app/construir_plano.py
T=diseno/software/tests; (echo 'const M_=new Set(); function blando(c,m){ if(!c) M_.add(String(m).replace(/^\S+ /,"").slice(0,260)); } process.on("exit",()=>console.log([...M_].slice(0,14).join("\n")));'; sed -E 's/^(    +)assert\(/\1blando(/' $T/test_ropero_dibujos.js) > $T/tmp_lista.js
timeout 60 node $T/tmp_lista.js 2>&1 | grep -v "^    at" | cut -c1-280 | head -24; rm $T/tmp_lista.js
timeout 60 node $T/test_ropero_metal.js | tail -2 | cut -c1-200
