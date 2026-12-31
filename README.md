# Launcher de videojuegos

Aplicación para Linux (Electron). **Beta 0.14.4**.

## Instalación

Las versiones están en [Releases](https://github.com/frederidpimentel/launcher-videojuegos/releases/latest). Solo para PC de 64 bits (x86-64) con Linux y Steam instalado, sea el del sistema, Flatpak o Snap.

- **AppImage** (`launcher-videojuegos-x86_64.AppImage`), para cualquier distribución. Se guarda en la carpeta personal, se marca como ejecutable (Propiedades › Permisos, o `chmod +x`) y se abre. Se actualiza solo.
- **DEB** (`launcher-videojuegos_X.Y.Z_amd64.deb`), para Ubuntu, Debian y derivadas: `sudo apt install ./launcher-videojuegos_X.Y.Z_amd64.deb`. Las versiones nuevas se descargan solas y se instalan desde Ajustes › Actualizaciones.

En Ubuntu 24.04 y posteriores es preferible el DEB: el sistema no permite a los AppImage aislar sus procesos, y el launcher se abre entonces sin el aislamiento de Chromium. El informe de problemas lo indica.

## Desarrollo

- `npm install` y `npm start`: abre la app desde el código. En Ubuntu 24.04 o posterior puede fallar por el aislamiento de Chromium; en ese caso, instalar el paquete `.deb`.
- `npm test`: pruebas de lectura, descargas, instalación, API y tienda.
- `npm run nativo`: compila `nativo/ayudante.c` (necesita `gcc`, `libx11-dev`, `libxfixes-dev`, `libxi-dev` y `libxrandr-dev`).
- `npm run deb`: compila el ayudante y genera el instalador en `dist/`.
- `npm run base` (con Docker) y `npm run appimage`, después de `npm run deb`: generan el AppImage en `dist/`.
- `--comprobar`: abre la app con datos vacíos, dice qué funciona en ese sistema y se cierra. Lo usan las pruebas automáticas.
- `npm run prototipo`: genera en `dist-prototipo/` el prototipo web, con la misma interfaz y datos de ejemplo (`prototipo/demo.js`). Se actualiza en cada entrega.
- F11 alterna la pantalla completa. F12 abre las herramientas de desarrollo (solo desde el código).

## Estructura

| Ruta | Contenido |
|---|---|
| `src/main/main.js` | Ventana, acceso a archivos, imágenes y acciones sobre Steam |
| `src/main/steam.js`, `vdf.js` | Lectura de las bibliotecas, la cuenta y las horas de juego (solo lectura) |
| `src/main/kvbin.js` | Formato binario de Steam: datos de instalación y textos de los logros |
| `src/main/descargas.js` | Progreso real de las descargas |
| `src/main/instalar.js` | Instalar y cancelar descargas sin la ventana de Steam; accesos directos |
| `src/main/tamanos.js` | Tamaño de los juegos sin instalar |
| `src/main/energia.js` | Apagado. El reposo sigue en el código, sin botón en la interfaz |
| `src/main/fondos.js` | Banner, imagen de logros y fondo de pantalla del usuario; vídeos de Wallpaper Engine |
| `src/main/juego.js` | Sigue un juego desde que se pulsa Jugar hasta que se cierra (registro de Steam, `/proc` y lista de ventanas) |
| `src/main/cliente.js`, `src/steam/agente.js` | Conexión con la interfaz de Steam: sus preguntas y avisos llegan al launcher (opcional) |
| `src/main/lienzo.js`, `src/ui/sobre.html`, `src/ui/aviso.html` | Menú Home y avisos dibujados encima de un juego, sin quitarle el foco |
| `src/main/proceso.js` | Abre otros programas sin que hereden nada del launcher |
| `src/main/diagnostico.js` | Registros de Steam y del sistema para el informe de problemas |
| `src/main/mandos.js` | Mandos conectados: nombre, batería (núcleo, BlueZ o UPower) y botón central, leídos de `/sys` y `/dev/input` (solo lectura) |
| `src/main/ayudante.js`, `nativo/ayudante.c` | Ventana transparente encima del juego, retención de los mandos, captura y puntero oculto |
| `src/main/guia.js` | Ajuste de Steam que abre su menú con el botón central |
| `src/main/volumen.js` | Volumen del sistema (PipeWire o PulseAudio) |
| `src/main/pin.js` | PIN del perfil |
| `src/main/registro.js` | Anotaciones para el informe de problemas |
| `src/main/ventanas.js` | Trae ventanas al frente (`wmctrl`), detecta las nuevas (`xprop`) y oculta las informativas de Steam (`xdotool`) |
| `src/main/sesion.js` | Sesión de la tienda: lista de deseos, grupo familiar y foto de perfil |
| `src/main/api.js` | API web de Steam: biblioteca, logros y amigos, con copia en disco |
| `src/main/trofeos.js` | Reglas de los trofeos: legendario (azul, juego base) y épico (morado, DLC), según Steam; mítico (plateado: todos los logros que haya, también los de DLC sin comprar), propio del launcher. No se pierde aunque salga otro DLC; se retira si se devuelve un DLC que se tenía, y vuelve al recuperarlo. Se guardan en `trofeos.json` |
| `src/main/copia.js` | Copia de `trofeos.json` en Documentos o en la carpeta elegida, y su recuperación |
| `src/main/tienda.js` | Tienda de Steam: listas, precios, búsqueda, fichas e imágenes |
| `src/main/carrito.js` | Carrito de la cuenta de Steam: leer, añadir y quitar. Nunca paga |
| `src/main/cuadros.js` | Imágenes cuadradas de la lista de la Biblioteca (propias o de SteamGridDB) |
| `src/main/actualizar.js` | Busca versiones nuevas en GitHub Releases, las descarga, las comprueba y las pone |
| `src/main/formato.js` | Si es AppImage o DEB, y lo que Steam no debe recibir del AppImage |
| `recursos/appimage/AppRun`, `nativo/arranque.c` | Arranque del AppImage: FUSE, bibliotecas de reserva y aislamiento |
| `herramientas/base.sh`, `appimage.js`, `prueba-distro.sh` | Base antigua (Ubuntu 20.04), empaquetado y prueba en otras distribuciones |
| `src/main/imagenes.js` | Imágenes propias recientes para usar como portada |
| `src/main/estado.js` | Guardado de preferencias, fijados, favoritos y colecciones |
| `src/preload.js` | Único puente entre la interfaz y el sistema |
| `src/ui/` | Interfaz. Los scripts se cargan en el orden de su número |
| `src/ui/js/06a-musica.js`, `herramientas/musica.py` | Música del menú y el programa que la compone |
| `src/ui/js/08b-carrito.js` | Carrito y contenido descargable |
| `src/ui/js/09c-filtros.js` | Panel de filtrar y ordenar, y orden personalizado |
| `src/ui/js/09d-cuadros.js` | Compone las imágenes cuadradas |
| `src/ui/js/00b-animacion.js`, `00c-logro.js` | Animaciones de logros y trofeos (WebGL): el dibujo y su reproducción, dentro del launcher y encima de un juego |
| `src/ui/js/02-logros.js` | Logros: contadores, conjuntos (juego base y DLC) y rareza |
| `src/ui/js/10f-amigos.js` | Chat, invitaciones y avisos de los trofeos nuevos |
| `src/ui/js/13-fijados.js` | Mover juegos: fijados y orden personalizado, con teclas, mando o ratón |
| `src/ui/js/10b-lanzamiento.js` | Abrir un juego: mensajes, animación y avisos propios |
| `src/ui/js/10c-home.js` | Menú Home y avisos del mando |
| `src/ui/js/10d-colecciones.js` | Colecciones y confirmación al abrir un juego |
| `src/ui/js/10e-steam.js` | Preguntas, avisos, preparación y conexión de Steam |
| `src/ui/js/04a-pin.js` | PIN: al entrar y en Ajustes |
| `src/ui/js/12a-secciones.js` | L1 y R1: salto entre secciones sin perder el sitio |
| `src/ui/js/12b-ayudas.js` | Textos de ayuda: qué hace cada botón sobre lo que está elegido |
| `src/ui/js/15b-datos-steam.js` | Llena la biblioteca con lo que hay en Steam |

Los datos del usuario se guardan en `~/.config/Launcher de videojuegos/`.

La clave de la API se guarda en esa misma carpeta (`clave.json`), cifrada con el llavero del sistema si está disponible y legible solo por el usuario.

La sesión de la tienda, si se inicia, se guarda en la misma carpeta como la guardaría un navegador, con las galletas cifradas. Se cierra en Ajustes › Cuenta.

## Instalación de juegos

Steam no ofrece una orden para instalar sin su ventana. El launcher escribe `steamapps/appmanifest_<id>.acf` con el estado «actualización pendiente», el mismo apunte que crea Steam al empezar una descarga, y Steam descarga el juego. Aparte de esto, en las carpetas de Steam solo escribe al cancelar una descarga al cambiar el ajuste del botón central y al aplicar el idioma y el mando (más abajo), siempre con confirmación.

Los datos de cada juego salen de `appcache/appinfo/` (256 archivos, formato 42, desde finales de 2026) o de `appcache/appinfo.vdf` en versiones anteriores de Steam.

- Si Steam está abierto y no recoge el apunte, se reinicia en segundo plano. No se hace nada si hay un juego en marcha.
- Si Steam no lo acepta o se cierra, el apunte se retira y se ofrece la ventana de Steam.
- Pasan por la ventana de Steam los juegos con licencia propia (salvo con la conexión activa: se leen y aceptan en el launcher), los de Windows cuando falta Proton y los que Steam todavía no conoce en este PC.

### Cancelar una descarga

Solo para juegos que nunca llegaron a instalarse, y siempre con confirmación. Con Steam cerrado se borran su apunte, `downloading/<id>`, `downloading/state_<id>_*` y `temp/<id>`; en `common/` solo se quitan carpetas vacías. Después Steam se vuelve a abrir en segundo plano.

## Abrir un juego

Mientras Steam prepara un juego, sus ventanas nuevas se ocultan sin cerrarse y el launcher muestra un mensaje propio. El registro de Steam (`logs/console_log.txt` o `console-linux.txt`, solo lectura) indica en qué paso va y si espera una respuesta: en ese caso sale un aviso del launcher y, si el usuario continúa, la ventana de Steam, que es donde se registra la respuesta. Con el juego en marcha, un fondo negro queda detrás hasta que se cierra.

### Con la conexión con Steam

La interfaz de Steam es una página web. Abierto con `-cef-enable-debugging -devtools-port <puerto>`, Steam ofrece en `127.0.0.1` el canal de las herramientas de desarrollo, el mismo que usan programas como Decky Loader. `cliente.js` se enlaza con la página `SharedJSContext` y le envía `agente.js`, que:

- recibe las preguntas que hace Steam al abrir un juego (nube, modos de inicio, sombreadores, licencias, mando…) y sus errores, y evita que Steam los dibuje;
- lleva a Steam la respuesta del usuario; cerrar la ventana del launcher cancela también el intento en Steam;
- pasa al launcher los avisos que Steam iba a enseñar. Con un juego delante, se dibujan encima de él;
- lee y envía los mensajes del chat y acepta invitaciones a jugar, solo cuando el usuario lo pide desde Home › Amigos o desde el aviso (`g_FriendsUIApp`).

Se activa en la pantalla de preparación, al entrar por primera vez, o en Ajustes › Steam. El puerto se elige al azar en cada arranque de Steam y no es accesible desde la red, pero cualquier programa del usuario en este PC podría usarlo mientras Steam siga abierto. No se cambia ningún archivo de Steam. Si el launcher se cierra, Steam recupera sus ventanas y avisos en unos segundos. Una pregunta que el launcher no conozca se puede ver en la ventana de Steam. Si la conexión falla, los juegos se abren como antes.

Los almacenes de la interfaz de Steam se crean poco a poco al arrancar: lo que falte al conectar se reintenta cada medio segundo. Con la conexión activa también:

- se desactivan las notificaciones de mando de Steam con sus propios ajustes (`controllerconnect_notification_*`, `controller_low_battery_notification_*`), porque pueden salir antes de que el launcher conecte. Sus valores anteriores se guardan en `steam.json` y se restauran al desactivar la integración;
- el botón central no abre la interfaz superpuesta de Steam si el usuario lo reservó para el launcher. Con Mayús+Tab, o si la pide el juego, se abre como siempre.

Siguen siendo de Steam: el inicio de sesión, sus actualizaciones y las páginas que el usuario abre a propósito (tienda, chat, perfil).

`test/steam-interfaz/` imita esa página para probarlo sin Steam.

## Menú Home

Se abre con el botón central del mando o con Shift + Tab, desde cualquier sección o con un juego delante. Con un juego delante, el juego sigue en marcha, con el foco y a pantalla completa: una página que no se ve (`sobre.html`) dibuja una copia del menú y el ayudante enseña sus píxeles en una ventana transparente (X11, `override-redirect`) que no recibe ratón ni teclado.

Con el juego delante, Shift + Tab se reserva solo en sus ventanas (`XGrabKey`): no le llega al juego ni a la superposición de Steam, que usaba esa combinación. Mientras el menú está abierto, el ayudante retiene los mandos (`EVIOCGRAB`) y el teclado (`XGrabKeyboard`), para que ni el juego ni Steam reciban lo que se pulsa, y manda cada botón a la interfaz. Antes de retenerlos los deja en reposo. También los retiene mientras el launcher está delante con un juego abierto detrás. Si no se pueden retener, el menú se abre en el launcher sobre una imagen del juego.

Al pasar al menú principal y al volver al juego, un fundido a negro tapa el cambio de ventana: algunos juegos salen de la pantalla completa al perder el foco. Mientras el escritorio minimiza el juego, su ventana se deja transparente (`_NET_WM_WINDOW_OPACITY`) para que no se vea su animación; después se quita esa marca.

Mantener pulsado el botón central acepta lo que ofrezca el aviso que se esté viendo: unirse a una partida o ver los logros de un juego recién completado.

El menú que Steam abre con ese botón depende de un ajuste suyo. En Ajustes › Mando se puede desactivar: con Steam cerrado se cambia `Controller_CheckGuideButton` en `userdata/<cuenta>/config/localconfig.vdf` y se deja una copia en `localconfig.vdf.copia-launcher`. Se propone una vez, al entrar con un mando conectado. Aunque siga activo, el launcher retira lo que Steam abra con ese botón: cierra Big Picture y aparta su ventana.

## Foto de perfil

Se elige en el menú del perfil o en Ajustes › Cuenta, y no cambia nada hasta que el usuario lo confirma. Se envía a Steam con la misma petición que hace su página «Editar perfil» (`actions/FileUploader`), con la sesión de la tienda.

## Carrito, DLC y páginas de Steam

El carrito es el de la cuenta (`IAccountCartService`), con la sesión de la tienda. El launcher lee, añade y quita; el pago se termina siempre en la página de Steam (`checkout.steampowered.com`). Los precios son los del país de la cuenta.

Los DLC salen de la ficha de la tienda y se ordenan por número de reseñas y después por precio, porque Steam no da un orden de importancia. Para saber cuáles tiene la cuenta se usa la sesión de la tienda (`dynamicstore/userdata`) y, sin ella, los que ya están descargados. Los gratuitos de un juego propio se dan por incluidos.

Tienda, carrito, comunidad, perfil y chat se abren en la aplicación de Steam o en el navegador, según se elija al entrar por primera vez o en Ajustes › Steam.

## Imágenes cuadradas

Steam no tiene arte cuadrado. El launcher compone cada imagen con el arte apaisado (el trozo con más contornos y color) y el logotipo del juego, y la guarda en `cuadros/`. Con una clave gratuita de SteamGridDB, en Ajustes › Pantalla, se usan las de su comunidad. La clave se guarda en `steamgriddb.json`, igual que la de Steam.

## Actualizaciones

El launcher consulta la última Release de este repositorio al abrirse y cada tres horas, nunca con un juego en marcha. No envía nada. Si hay una versión nueva la descarga, comprueba que su huella SHA-256 es la que publica GitHub y deja una copia de los datos en `antes-de-actualizar/`:

- AppImage: el archivo nuevo ocupa el sitio del que se está usando, con el mismo nombre, y se usa al volver a abrir.
- DEB: se instala desde Ajustes › Actualizaciones con `pkexec apt-get install`. La contraseña la pide el sistema en su propia ventana.

Las versiones se publican solas con `.github/workflows/publicar.yml` cuando llega a `main` un número nuevo.

## AppImage

Electron pide glibc 2.25 y lo propio se compila en Ubuntu 20.04 (glibc 2.31). Para abrirse:

1. `nativo/arranque.c` prueba a montar la imagen con FUSE. Si no se puede, la extrae en una carpeta temporal, que se borra al cerrar; tarda unos segundos más.
2. `recursos/appimage/AppRun` compara las bibliotecas del sistema con las de `reserva/` y añade solo las que falten. Hace lo mismo con `wmctrl`, `xdotool` y `xprop`.
3. Comprueba si el sistema permite el aislamiento de Chromium y, solo si no, lo desactiva.

Steam y los juegos se abren sin nada de esto en su entorno.

## PIN del perfil

El usuario elige cuántas cifras tiene (hasta 32). Se guarda su huella (scrypt con sal) en `pin.json`, dentro de la carpeta de datos. Evita que otra persona entre en el launcher; no cifra nada ni protege la sesión de Linux. Si se olvida, basta con borrar ese archivo.

## Estado

Lo que falta está en `PENDIENTES.md`.

Hecho: ventana, juegos instalados, biblioteca completa, grupo familiar, logros con su rareza, trofeos azules, amigos, avisos, tienda real, lista de deseos ordenable, progreso de las descargas, instalar y cancelar, imágenes y fondo propios, perfil de Steam, apagado, jugar y desinstalar a través de Steam, menú Home, chat e invitaciones, avisos del mando, colecciones, filtros y orden propios de cada biblioteca, carrito, DLC, música del menú y PIN.

El trofeo azul marca los juegos completados al 100 %. El launcher no añade logros propios: al completar un juego sale un aviso con su propia animación y sonido.

## Idioma y mando de los juegos

El idioma se elige la primera vez que se abre el launcher y después en Ajustes › Idioma. Vale para el launcher, Steam y todos los juegos instalados; un solo juego se cambia en sus opciones, con «Idioma y mando». Lo hace `src/main/configurar.js`, con Steam cerrado y tras confirmarlo, y solo cambia:

- `~/.steam/registry.vdf`: el idioma de Steam. Al volver a abrirlo se le pasa también `-language`.
- `steamapps/appmanifest_<id>.acf`: el idioma de cada juego. Si ocupa archivos propios, se marca «actualización pendiente» para que Steam los descargue.
- `userdata/<cuenta>/config/localconfig.vdf`: la opción «Steam Input» de cada juego (`UseSteamControllerConfig`), si se pide el mando listo para jugar. Se activa juego por juego y no para todo Steam, porque así Steam no mueve el ratón con el mando fuera de los juegos. Los que el usuario desactivó se respetan.

Antes de escribir se guarda una copia de cada archivo en `copias-steam`, en la carpeta de configuración del launcher. Un juego nuevo recibe lo elegido la próxima vez que Steam esté cerrado al abrir el launcher o el juego.

Si un juego no tiene el idioma, se usa su otra variante (español de España y de Latinoamérica, portugués de Portugal y de Brasil, chino simplificado y tradicional) y, si no, el inglés.

### Traducciones

El texto del código está en español y es la clave: `tx('Texto {0}', valor)` y, para los plurales, `txp(n, '{0} juego', '{0} juegos')`. Cada idioma es un archivo de `src/idiomas`. `node herramientas/idiomas.js` dice cuáles faltan y `node herramientas/idiomas.js claves` escribe todos los textos. Un idioma sin archivo se ve en inglés.
