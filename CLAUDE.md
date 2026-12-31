# Launcher de videojuegos

Reúno aquí mis reglas y decisiones sobre el launcher. Lo que falta está en `PENDIENTES.md` y la arquitectura, en `README.md`. El repositorio es público: aquí no van datos personales.

## Qué es

Quiero la experiencia de una consola en un PC con Linux: una app de Electron con mis juegos de Steam, a pantalla completa, que se maneja entera con mando, teclado o ratón. Mi referencia es el menú de PS5. Debe bastar con instalarla, tocar unas pocas opciones y jugar.

## Cómo trabajamos

- Haz exactamente lo que nombro: nada de más y nada quitado. Si no entiendes algo, pídeme un vídeo.
- No des por aprobado un plan que solo has propuesto.
- Dime con claridad qué probaste, qué no y qué límites tiene. Si me equivoco, dímelo.
- Escríbeme en español y de tú. Los nombres de sistemas y archivos son sobrios y descriptivos.
- Cada entrega lleva el DEB, el ZIP del código y el prototipo web actualizado. El AppImage sale en la Release.
- «Beta» más el número es solo la versión, no el nombre definitivo. Un cambio, por pequeño que sea, lleva versión nueva.

## Reglas técnicas

- `npm test` tiene que pasar antes de cada commit. Comprueba también que todos los textos estén traducidos.
- Todo texto de la interfaz pasa por `tx` o `txp`, con el español como clave, y se añade a `src/idiomas/english.json` y `latam.json`. Los que ya no se usan se quitan.
- JavaScript sin marcos ni dependencias de ejecución. Los scripts de `src/ui/js` comparten ámbito y se cargan por su número.
- La interfaz solo llega al sistema por `src/preload.js`, con aislamiento de contexto. Ninguna ruta del disco llega desde la interfaz.
- El prototipo (`npm run prototipo`) usa la misma interfaz. Si cambia el puente, cambia también `prototipo/demo.js`.
- El selector (el marco que indica el elemento elegido) tiene que llegar a todo con flechas y mando, sin trabas.
- Lo que se compila va sobre Ubuntu 20.04 (`npm run base`). El AppImage usa lo del sistema y solo recurre a su reserva si falta algo.

## Seguridad y privacidad

- Nunca se piden ni se registran claves, contraseñas, sesiones o tokens. La clave de Steam solo se escribe dentro de la app, y la sesión se inicia en la página de Steam.
- El registro y el informe no llevan claves, cuentas ni la carpeta personal. Nada se envía: los copio o exporto yo.
- En las carpetas de Steam solo se escribe lo que describe `README.md`, con confirmación en la interfaz, Steam cerrado cuando haga falta y copia previa. Cualquier escritura nueva cumple lo mismo.
- La conexión con la interfaz de Steam es opcional y explica qué supone.
- Las licencias se aceptan de forma explícita, después de poder leerlas. Las compras se pagan siempre en Steam.
- Un DEB se instala solo si lo confirmo, con la ventana de contraseña del sistema.
- En el repositorio no entran carátulas ni arte de juegos, claves o datos personales. Los commits llevan mi correo `noreply` de GitHub.

## Versiones

1. Sube el número en `package.json` y `package-lock.json`, y en la primera línea de `README.md`.
2. El título del commit es «Versión X.Y.Z»; el resto del mensaje son las notas de la Release.
3. Al llegar a `main` un número nuevo, `.github/workflows/publicar.yml` compila, prueba en varias distribuciones y publica la Release. No se publica a mano.
4. Los nombres de los archivos no cambian: la app busca `launcher-videojuegos-x86_64.AppImage` y `launcher-videojuegos_X.Y.Z_amd64.deb`.

Actualizar nunca toca los datos del usuario, que están en `~/.config/Launcher de videojuegos/`. Si cambia el formato de un archivo de datos, la versión nueva lee el anterior.

## Decisiones

### Juego y menú Home
- Con un juego abierto no se vuelve al menú salvo al cerrarlo o con el botón Home, y el juego sigue corriendo detrás, sin pausa.
- No se ven ventanas de Steam prescindibles; las imprescindibles llevan diseño propio.
- Todos los juegos se abren a pantalla completa y el menú Home sale una sola vez.
- Los sombreadores se preparan en la primera apertura, no en la segunda.
- El icono de Home es el del mando conectado (Xbox, PlayStation o Steam), una casa en otros mandos y Mayús + Tab con teclado.

### Idioma y mando
- El launcher ofrece los idiomas de Steam, sincronizado con él. Cambiarlo lo cambia en todos los juegos; después se personaliza cada uno.
- Los juegos que se instalen después reciben también el idioma elegido. Si falta la variante de español, se usa la otra antes que el inglés.

### Logros y trofeos
- Azul por cada conjunto de logros del juego base, morado por cada DLC y plateado por el 100 % de todo lo que haya, incluidos los DLC sin comprar. Los DLC sin logros no cuentan.
- El plateado no se pierde aunque salga contenido nuevo; solo baja la barra. Única excepción: devolver un DLC que se tenía, hasta recuperarlo.
- Si Steam borra el registro de un juego devuelto, sus logros y trofeos salen de los contadores.
- Orden de los contadores: plateado, azul, morado y logros.
- Solo se avisa de lo conseguido jugando con el launcher, y ahí se avisa de todo, sin límite ni resumen. Lo conseguido en otro sitio se cuenta, pero no se celebra.
- Los avisos salen de uno en uno, sin pisarse, y el plateado siempre al final.
- Nadie debe perder sus trofeos: hay copia automática fuera de la carpeta de la app.

### Batería del mando
- Al conectarlo sale el porcentaje exacto: verde del 100 al 51 %, naranja del 50 al 11 %, rojo del 10 al 2 % y aviso de «a punto de agotarse» con el 1 %. Jugando, recordatorio al 50 % y al 10 %.

### Tienda y biblioteca
- La tienda, los precios y el carrito son los de Steam. Las imágenes salen de Steam.
- Los juegos del grupo familiar aparecen en la biblioteca.
