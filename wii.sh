#!/bin/bash
# compila per Wii (dentro devkitpro/devkitppc)
set -e; P=$DEVKITPPC/bin/powerpc-eabi; [ -x $P-gcc ] || P=$DEVKITPRO/devkitPPC/bin/powerpc-eabi; O=$DEVKITPRO/libogc; PL=$DEVKITPRO/portlibs/ppc
F="-O2 -mrvl -mcpu=750 -meabi -mhard-float -DGEKKO -DHW_RVL -I$O/include -I$PL/include -Iquickjs -Isrc -ffunction-sections -fdata-sections $X"
B=${B:-build}; mkdir -p $B
for f in quickjs/quickjs.c quickjs/cutils.c quickjs/libregexp.c quickjs/libunicode.c quickjs/libbf.c; do o=build/$(basename $f .c).o; mkdir -p build; [ -f $o ] || $P-gcc $F -w -include src/qjs_wii.h '-DCONFIG_VERSION="2021"' -D_GNU_SOURCE -fno-strict-aliasing -c $f -o $o & done; wait
for f in core gfx_gx main_wii js_data; do $P-gcc $F -Wall -Wno-misleading-indentation -Wno-unused -Wno-format-truncation -Wno-stringop-truncation -c src/$f.c -o $B/$f.o; done
$P-gcc -g -mrvl -mcpu=750 -meabi -mhard-float -Wl,-Map,$B/boot.map -Wl,--gc-sections $B/core.o $B/gfx_gx.o $B/main_wii.o $B/js_data.o build/quickjs.o build/cutils.o build/libregexp.o build/libunicode.o build/libbf.o -L$O/lib/wii -L$PL/lib -lfat -lwiiuse -lbte -lmad -lasnd -logc -lm -o $B/boot.elf
$DEVKITPRO/tools/bin/elf2dol $B/boot.elf $B/boot.dol; ls -la $B/boot.dol
