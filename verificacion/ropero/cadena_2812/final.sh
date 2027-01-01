cd "$(dirname "$0")"
python instalar.py --si || exit 1
cd /c/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA/software/tests || exit 1
L=/c/Users/lmigu/AppData/Local/Temp/muebles_cuarto/pruebas; mkdir -p $L
for t in test_*.js; do (node $t > $L/$t.log 2>&1; echo "$t salida $?"; tail -1 $L/$t.log) & done
for t in test_*.py; do (cd ../.. ; python -X utf8 software/tests/$t > $L/$t.log 2>&1; echo "$t salida $?"; tail -1 $L/$t.log) & done
wait
python C:/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL/skills/planificar-metas/metas.py C:/SynologyDrive/SynologyDrive/MUEBLES-MELAMINA | tail -14
cd /c/Users/lmigu/SynologyDrive/_AGENTES_CENTRAL
python motor_agy/metricas.py veredicto 20261227-173734_codigo CORREGIDO "pantalla completa y sin errores; Claude corrigio camara, colores, puerta, marcas que saltaban a otro mueble y acomodo al achicar" | tail -1
