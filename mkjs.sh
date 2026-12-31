#!/bin/sh
# trasforma i file JavaScript in dati C
python3 - <<'P'
o='/* generato da mkjs.sh */\n'
for f in ['sim_w','teams_w','meta','cam_lift','three_mini','glue']:
    d=open('js/%s.js'%f,'rb').read() if f!='glue' else b'\n'.join(open('js/%s.js'%q,'rb').read() for q in ('intro_lift','glue','ui')); o+='const char js_%s[] = {%s,0}; const unsigned js_%s_n = %d;\n'%(f,','.join(str(x if x<128 else x-256) for x in d),f,len(d))
open('src/js_data.c','w').write(o)
P
