#!/bin/bash
# Compila el ayudante y reúne lo que el AppImage lleva de reserva. Se ejecuta en Ubuntu 20.04 (glibc 2.31), en la raíz del proyecto y con
# node_modules ya instalado:  docker run --rm -v "$PWD:/w" -w /w ubuntu:20.04 bash herramientas/base.sh
# Con SIN_APT=1 no instala nada: sirve para probar en otro sistema.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
if [ -z "${SIN_APT-}" ]; then
  apt-get update -q; apt-get install -y -q --no-install-recommends gcc libc6-dev libx11-dev libxfixes-dev libxi-dev libxrandr-dev binutils \
    wmctrl xdotool x11-utils libgtk-3-0 libnss3 libasound2 libcups2 libgbm1 libxss1 libxtst6 libnotify4 libsecret-1-0 libatspi2.0-0 libuuid1 gsettings-desktop-schemas libglib2.0-bin
fi
gcc -O2 -Wall -Wextra -o nativo/ayudante nativo/ayudante.c -lX11 -lXfixes -lXi -lXrandr -lm
B=nativo/base; rm -rf $B; mkdir -p $B/reserva $B/herramientas $B/esquemas
for h in wmctrl xdotool xprop; do cp "$(command -v $h)" $B/herramientas/; done
# Todo lo que piden Electron, el ayudante y las herramientas, menos glibc: esa tiene que ser la del sistema
lib(){ /sbin/ldconfig -p | awk -v n="$1" '$1==n && /x86-64/ && !v {v=$NF} END {print v}'; }
EXTRA=(); for x in libnotify.so.4 libsecret-1.so.0 libXss.so.1; do f=$(lib $x); if [ -n "$f" ]; then EXTRA+=("$f"); else echo "aviso: aquí no está $x"; fi; done
# NSS se abre a sí misma por partes: va entera, con lo que pide cada parte (libsqlite3)
D=$(dirname "$(lib libnss3.so)"); NSS=()
for f in "$D"/lib{nss3,nssutil3,smime3,ssl3,nspr4,plc4,plds4}.so "$D"/nss/*.so "$D"/lib{softokn3,freebl3,freeblpriv3,nssckbi,nssdbm3}.so; do [ -e "$f" ] && NSS+=("$f"); done
{ ldd node_modules/electron/dist/electron nativo/ayudante $B/herramientas/* "${EXTRA[@]}" "${NSS[@]}"; for f in "${EXTRA[@]}"; do echo "$(objdump -p "$f" | awk '/SONAME/ {print $2}') => $f ("; done; } | awk '$2=="=>" && $3 ~ /^\// {print $1, $3}' | sort -u > $B/lista
while read -r n f; do
  case $n in libc.so.*|libm.so.*|libdl.so.*|libpthread.so.*|librt.so.*|libresolv.so.*|libutil.so.*|ld-linux*|libffmpeg.so) continue ;;
    libnss*|libnspr4*|libsmime3*|libplc4*|libplds4*|libssl3.so) continue ;; esac
  mkdir -p "$B/reserva/$n"; cp -L "$f" "$B/reserva/$n/$n"
done < $B/lista
rm $B/lista
mkdir -p $B/reserva/libnss3.so; for f in "${NSS[@]}"; do cp -L "$f" $B/reserva/libnss3.so/; done
# Nada de la reserva puede pedir algo que no esté en ella (ni sea de glibc)
FALTAN=$(for f in $B/reserva/*/*; do objdump -p "$f" | awk -v f="${f##*/}" '/NEEDED/ {print $2, f}'; done | sort -u | while read -r n f; do
  case $n in libc.so.*|libm.so.*|libdl.so.*|libpthread.so.*|librt.so.*|libresolv.so.*|libutil.so.*|ld-linux*) continue ;; esac
  [ -e "$B/reserva/$n/$n" ] || [ -e "$B/reserva/libnss3.so/$n" ] || echo "$n (lo pide $f)"; done)
[ -z "$FALTAN" ] || { echo "Faltan en la reserva:"; echo "$FALTAN"; exit 1; }
cp /usr/share/glib-2.0/schemas/*.xml $B/esquemas/; glib-compile-schemas $B/esquemas; rm $B/esquemas/*.xml
strip --strip-unneeded $B/herramientas/* nativo/ayudante
echo "ayudante: $(objdump -T nativo/ayudante | grep -oE 'GLIBC_[0-9.]+' | sort -Vu | tail -1) · reserva: $(ls $B/reserva | wc -l) bibliotecas, $(du -sh $B | cut -f1)"
[ -z "${DUENO-}" ] || chown -R "$DUENO" nativo
