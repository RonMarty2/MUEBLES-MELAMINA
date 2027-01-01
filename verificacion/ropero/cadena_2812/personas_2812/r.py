s=open('hoja.py',encoding='utf-8').read()
a=s.index('    g.goto((P/"MI_CUARTO'); b=s.index('    g.goto((P/"MI_PLANO')
s=s[:a]+'    u="?t=ropero&m=1800x600x2100"\n'+s[b:]
open('hoja.py','w',encoding='utf-8').write(s)
