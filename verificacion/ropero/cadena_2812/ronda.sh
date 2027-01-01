cd "$(dirname "$0")"
python v2/software/app/construir_cuarto.py
node v2/software/tests/test_cuarto_pantalla.js
node v2/software/tests/test_cuarto.js
node mis_casos.js ./v2/software/app/cuarto.js | grep '^OK\|MAL'
for q in compu celu anchos; do
  timeout 85 python -X utf8 mirar.py v2/MI_CUARTO.html f3 $q > f3_$q.log 2>&1 &
done
wait
cat f3_compu.log f3_celu.log f3_anchos.log | grep -v 'dota='
