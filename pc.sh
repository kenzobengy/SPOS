cd /home/claude/wii/rep; ./mkjs.sh; Q="quickjs/quickjs.c quickjs/cutils.c quickjs/libregexp.c quickjs/libunicode.c quickjs/libbf.c"
[ -f /tmp/qjs.a ] || { mkdir -p /tmp/qo; for f in $Q; do gcc -O2 -w '-DCONFIG_VERSION="2021"' -D_GNU_SOURCE -c $f -o /tmp/qo/$(basename $f .c).o; done; ar rcs /tmp/qjs.a /tmp/qo/*.o; }
gcc -O1 -g -Wall -Wno-misleading-indentation -Wno-unused -Iquickjs src/core.c src/gfx_gl.c src/main_pc.c src/js_data.c /tmp/qjs.a -o /tmp/spos_pc -lSDL2 -lGL -lm -lpthread 2>&1 | grep -E "error|warning" | head -20
