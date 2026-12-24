# Launcher de videojuegos

Aplicación para Linux (Electron). Versión 0.3.0: **Beta 2, en desarrollo**. La Beta 1 es el prototipo de interfaz en un solo HTML.

## Uso

- `npm install` y `npm start`: abre la app desde el código. En Ubuntu 24.04 o posterior puede fallar por el aislamiento de Chromium; en ese caso, instalar el paquete `.deb`.
- `npm run demo`: abre la app con los datos de ejemplo de la Beta 1.
- `npm test`: pruebas de la lectura de Steam.
- `npm run deb`: genera el instalador en `dist/`.
- F11 alterna la pantalla completa. F12 abre las herramientas de desarrollo (solo desde el código).

## Estructura

| Ruta | Contenido |
|---|---|
| `src/main/main.js` | Ventana, acceso a archivos, imágenes y acciones sobre Steam |
| `src/main/steam.js`, `vdf.js` | Lectura de las bibliotecas, la cuenta y las horas de juego (solo lectura) |
| `src/main/api.js` | API web de Steam: biblioteca, logros y amigos, con copia en disco |
| `src/main/tienda.js` | Ficha pública de cada juego en la tienda de Steam, con copia en disco |
| `src/main/estado.js` | Guardado de preferencias, fijados, favoritos y colecciones |
| `src/preload.js` | Único puente entre la interfaz y el sistema |
| `src/ui/` | Interfaz. Los scripts se cargan en el orden de su número |
| `src/ui/js/15b-datos-reales.js` | Sustituye los datos de ejemplo por los de Steam |

Los datos del usuario se guardan en `~/.config/Launcher de videojuegos/`.

La clave de la API se guarda en esa misma carpeta (`clave.json`), cifrada con el llavero del sistema si está disponible y legible solo por el usuario.

## Estado

Hecho: ventana, juegos instalados, biblioteca completa, logros, trofeo azul, amigos, avisos, y jugar, instalar y desinstalar a través de Steam.

Pendiente: trofeos morados (los métodos documentados de la API no indican qué logros son de cada DLC), juegos del grupo familiar sin instalar, prueba con mando físico, juegos de Epic y tienda real.
