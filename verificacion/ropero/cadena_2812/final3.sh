cd "$(dirname "$0")"; T=$PWD; L=$T/pruebas; mkdir -p $L
python instalar3.py arma || exit 1
pruebas() {
  cd $1/software/tests; rm -f $L/*.sal
  for t in test_*.js; do (node $t > $L/$t.log 2>&1; echo "$t salida $? $(tail -1 $L/$t.log)" > $L/$t.sal) & done
  for t in test_*.py; do (cd ../..; python -X utf8 software/tests/$t > $L/$t.log 2>&1; echo "$t salida $? $(tail -1 $L/$t.log)" > $L/$t.sal) & done
  wait; cat $L/*.sal; ! grep -qv 'salida 0' $L/*.sal
}
if [ "$1" = copia ]; then
  (timeout 85 python -X utf8 mirar3.py 1366 > m1.log 2>&1) &
  M=$!; for t in test_cuarto_pantalla.js test_mueble.js test_cuarto.js; do node v3/software/tests/$t; done; wait $M
  grep -v 'dota=' m1.log | cut -c1-330
else
  python instalar3.py pone && pruebas /c/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA && echo TODAS EN VERDE
  python C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/skills/planificar-metas/metas.py C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA | grep 'M6\|TOTAL'
fi
