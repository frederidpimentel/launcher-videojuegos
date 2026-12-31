#!/bin/sh
# Abre el AppImage en una distribución recién creada, sin instalarle nada de lo que usa el launcher: solo una pantalla virtual.
# Uso, dentro del contenedor y como root:  sh prueba-distro.sh <carpeta con los archivos de la versión>
set -e
A=$(ls "$1"/*.AppImage); D=$(ls "$1"/*.deb 2>/dev/null || true); . /etc/os-release; echo "== $PRETTY_NAME"
if command -v apt-get >/dev/null; then export DEBIAN_FRONTEND=noninteractive; apt-get update -q >/dev/null; apt-get install -y -q --no-install-recommends xvfb >/dev/null
elif command -v dnf >/dev/null; then dnf install -y -q xorg-x11-server-Xvfb >/dev/null
elif command -v pacman >/dev/null; then pacman -Syu --noconfirm --needed xorg-server-xvfb >/dev/null
elif command -v zypper >/dev/null; then zypper -q --non-interactive install --no-recommends xorg-x11-server-Xvfb shadow >/dev/null; fi
echo "$(date +%T) pantalla virtual lista"
id prueba >/dev/null 2>&1 || useradd -m prueba
Xvfb :9 -screen 0 1280x720x24 -nolisten tcp >/dev/null 2>&1 & sleep 3; mkdir -p /tmp/rt; chown prueba /tmp/rt; chmod 700 /tmp/rt; cp "$A" /home/prueba/l.AppImage; chown prueba /home/prueba/l.AppImage; chmod 755 /home/prueba/l.AppImage
mira(){ echo "-- $1"; grep -a "Sin FUSE" /tmp/sal || true; if L=$(grep -a '^COMPROBAR' /tmp/sal) && echo "$L" | grep -q '"ok":true' && echo "$L" | grep -q '"xprop":true,"xdotool":true,"wmctrl":true'; then echo "$L"; else echo "FALLO"; tail -40 /tmp/sal; exit 1; fi; }
echo "$(date +%T) abro el AppImage"
su prueba -c 'cd; DISPLAY=:9 XDG_RUNTIME_DIR=/tmp/rt timeout -k 10 150 ./l.AppImage --comprobar' >/tmp/sal 2>&1 || true; mira AppImage
if [ -n "$D" ] && command -v apt-get >/dev/null; then
  apt-get install -y -q --no-install-recommends "$D" >/dev/null; su prueba -c 'cd; DISPLAY=:9 XDG_RUNTIME_DIR=/tmp/rt timeout -k 10 150 "/opt/Launcher de videojuegos/launcher-videojuegos" --no-sandbox --comprobar' >/tmp/sal 2>&1 || true; mira DEB
fi
