# Launcher de videojuegos

Aplicación para Linux (Electron). Versión 0.5.0: **Beta 2**. La Beta 1 es el prototipo de interfaz en un solo HTML.

## Uso

- `npm install` y `npm start`: abre la app desde el código. En Ubuntu 24.04 o posterior puede fallar por el aislamiento de Chromium; en ese caso, instalar el paquete `.deb`.
- `npm test`: pruebas de lectura, descargas, instalación, API y tienda.
- `npm run deb`: genera el instalador en `dist/`.
- F11 alterna la pantalla completa. F12 abre las herramientas de desarrollo (solo desde el código).

## Estructura

| Ruta | Contenido |
|---|---|
| `src/main/main.js` | Ventana, acceso a archivos, imágenes y acciones sobre Steam |
| `src/main/steam.js`, `vdf.js` | Lectura de las bibliotecas, la cuenta y las horas de juego (solo lectura) |
| `src/main/kvbin.js` | Formato binario de Steam: datos de instalación y textos de los logros |
| `src/main/descargas.js` | Progreso real de las descargas |
| `src/main/instalar.js` | Instalación sin la ventana de Steam y accesos directos |
| `src/main/ventanas.js` | Trae la ventana de Steam al frente (usa `wmctrl`) |
| `src/main/sesion.js` | Sesión de la tienda, para cambiar la lista de deseos |
| `src/main/api.js` | API web de Steam: biblioteca, logros y amigos, con copia en disco |
| `src/main/tienda.js` | Tienda de Steam: listas, precios, búsqueda, fichas e imágenes |
| `src/main/imagenes.js` | Imágenes propias recientes para usar como portada |
| `src/main/estado.js` | Guardado de preferencias, fijados, favoritos y colecciones |
| `src/preload.js` | Único puente entre la interfaz y el sistema |
| `src/ui/` | Interfaz. Los scripts se cargan en el orden de su número |
| `src/ui/js/15b-datos-steam.js` | Llena la biblioteca con lo que hay en Steam |

Los datos del usuario se guardan en `~/.config/Launcher de videojuegos/`.

La clave de la API se guarda en esa misma carpeta (`clave.json`), cifrada con el llavero del sistema si está disponible y legible solo por el usuario.

La sesión de la tienda, si se inicia, se guarda en la misma carpeta como la guardaría un navegador, con las galletas cifradas. Se cierra en Ajustes › Cuenta.

## Instalación de juegos

Steam no ofrece una orden para instalar sin su ventana. El launcher escribe `steamapps/appmanifest_<id>.acf` con el estado «actualización pendiente», el mismo apunte que crea Steam al empezar una descarga, y Steam descarga el juego. Es lo único que escribe en las carpetas de Steam.

- Si Steam está abierto y no recoge el apunte, se reinicia en segundo plano. No se hace nada si hay un juego en marcha.
- Si Steam no lo acepta o se cierra, el apunte se retira y se ofrece la ventana de Steam.
- Pasan siempre por la ventana de Steam los juegos con licencia propia, los de Windows cuando falta Proton y los que Steam todavía no conoce en este PC.

## Estado

Hecho: ventana, juegos instalados, biblioteca completa, logros, trofeo azul, amigos, avisos, tienda real, lista de deseos, progreso de las descargas, instalación propia, y jugar y desinstalar a través de Steam.

Pendiente: trofeos morados (`IPlayerService/GetGameAchievements` incluye grupos de logros con el DLC al que pertenecen), juegos del grupo familiar sin instalar, carrito propio y juegos de Epic.
