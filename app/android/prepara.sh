#!/bin/bash
# copia pagine e icone nelle tre app Android
set -e; cd "$(dirname "$0")"
python3 -c "import PIL" 2>/dev/null || pip install pillow --break-system-packages -q
for k in ${@:-peppe lab openlab}; do
  D=app/src/$k; rm -rf $D; mkdir -p $D; cp -r ../www/$k $D/assets
  python3 - $k <<'P'
import sys
from PIL import Image
k=sys.argv[1]; D=f'app/src/{k}/res'
import os
a=Image.open(f'../icone/{k}.png').convert('RGBA'); m=Image.open(f'../icone/{k}-maschera.png').convert('RGBA')
for n,q in dict(mdpi=1,hdpi=1.5,xhdpi=2,xxhdpi=3,xxxhdpi=4).items():
    d=f'{D}/mipmap-{n}'; os.makedirs(d); a.resize((int(48*q),)*2,3).save(d+'/ic_launcher.png')
    # l'icona "maschera" e' gia' pensata per il ritaglio all'80%: nel riquadro da 108 dp la parte sicura e' 72, quindi si allarga un poco
    m.resize((int(108*q),)*2,3).save(d+'/ic_launcher_foreground.png')
d=f'{D}/mipmap-anydpi-v26'; os.makedirs(d)
open(d+'/ic_launcher.xml','w').write('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/fondo_icona"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n')
P
done
