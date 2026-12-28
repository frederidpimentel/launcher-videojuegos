'use strict';
/* Monta el prototipo web: la interfaz de src/ui sin cambios, más prototipo/demo.js en lugar de Steam y del sistema.
   Uso: npm run prototipo → dist-prototipo/: index.html con todo dentro (también los sonidos de los logros) y audio/menu.mp3 al lado (se publica como artefacto) */
const fs = require('node:fs'), path = require('node:path'), raiz = path.join(__dirname, '..'), ui = path.join(raiz, 'src/ui'), pr = path.join(raiz, 'prototipo'), out = path.join(raiz, 'dist-prototipo');
const { version } = require('../package.json');
const b64 = (f, tipo) => `data:${tipo};base64,${fs.readFileSync(f).toString('base64')}`, lee = (...p) => fs.readFileSync(path.join(...p), 'utf8'), js = t => t.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'audio'), { recursive: true }); fs.copyFileSync(path.join(pr, 'menu.mp3'), path.join(out, 'audio/menu.mp3'));
let h = lee(ui, 'index.html');
const cambia = (de, a) => { if (h.search(de) < 0) throw new Error('No encuentro en index.html: ' + de); h = h.replace(de, () => a); };
cambia(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '');
cambia(/<title>[^<]*<\/title>/, `<title>Launcher de videojuegos para Linux</title>\n<meta name="claude:search" content="Prototipo interactivo de un launcher de videojuegos a pantalla completa para Linux, parecido al menú de la PS5. Tiene la misma interfaz que la aplicación: biblioteca, tienda, carrito, logros, amigos, ajustes y menú Home. Se maneja con ratón, teclado o mando. Los datos son de ejemplo y no se conecta con Steam.">`);
cambia(/<link rel="stylesheet" href="css\/estilos.css">/, `<style>\n${lee(ui, 'css/estilos.css').replace(/url\(\.\.\/fuentes\/([\w-]+\.woff2)\)/g, (_, f) => `url(${b64(path.join(ui, 'fuentes', f), 'font/woff2')})`)}\n</style>`);
const portadas = Object.fromEntries(fs.readdirSync(path.join(pr, 'arte')).map(f => [f.replace('.jpg', ''), b64(path.join(pr, 'arte', f), 'image/jpeg')]));
const sonidos = Object.fromEntries(fs.readdirSync(path.join(ui, 'audio/logros')).map(f => [f.replace('.mp3', ''), fs.readFileSync(path.join(ui, 'audio/logros', f)).toString('base64')]));
cambia(/<script src="js\/01-datos.js">/, `<script>window.VERSION_APP = '${version}'; window.PORTADAS = ${JSON.stringify(portadas)}; window.SONIDOS_LOGRO = ${JSON.stringify(sonidos)};\nwindow.TROFEOS = (module => {\n${js(lee(raiz, 'src/main/trofeos.js'))}\nreturn module.exports; })({});</script>\n<script>\n${js(lee(pr, 'demo.js'))}</script>\n<script src="js/01-datos.js">`);
h = h.replace(/<script src="js\/([^"]+)"><\/script>/g, (_, f) => `<script>/* ${f} */\n${js(lee(ui, 'js', f)).replace("'img/steam.png'", () => `'${b64(path.join(ui, 'img/steam.png'), 'image/png')}'`)}</script>`);
if (/(?:src|href)="(?:js|css)\//.test(h)) throw new Error('Quedan archivos sin incluir');
fs.writeFileSync(path.join(out, 'index.html'), h); console.log(`Prototipo ${version}: ${(h.length / 1e6).toFixed(1)} MB en ${out}`);
