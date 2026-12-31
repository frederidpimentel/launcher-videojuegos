'use strict';
/* Monta el AppImage a partir de dist/linux-unpacked (lo deja electron-builder) y de nativo/base (herramientas/base.sh). Necesita gcc.
   Lo primero que se ejecuta es nativo/arranque.c, que lleva dentro el arranque estático de AppImage: no necesita libfuse2 y, si no hay FUSE,
   extrae la imagen. Después, recursos/appimage/AppRun prepara las bibliotecas y el aislamiento y abre el launcher. */
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { getAppImageTools } = require('app-builder-lib/out/toolsets/linux'), { Arch } = require('builder-util');
const raiz = path.join(__dirname, '..'), base = path.join(raiz, 'nativo/base'), dir = path.join(raiz, 'dist/AppDir'), sal = path.join(raiz, 'dist/launcher-videojuegos-x86_64.AppImage');
(async () => {
  if (!fs.existsSync(path.join(base, 'reserva'))) throw new Error('Falta nativo/base: ejecuta antes herramientas/base.sh');
  fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(path.join(raiz, 'dist/linux-unpacked'), dir, { recursive: true, verbatimSymlinks: true });
  for (const d of ['reserva', 'herramientas', 'esquemas']) fs.cpSync(path.join(base, d), path.join(dir, d), { recursive: true });
  fs.rmSync(path.join(dir, 'chrome-sandbox'), { force: true });          /* necesita ser de root: dentro de un AppImage no sirve */
  fs.copyFileSync(path.join(raiz, 'recursos/appimage/AppRun'), path.join(dir, 'AppRun')); fs.chmodSync(path.join(dir, 'AppRun'), 0o755);
  fs.copyFileSync(path.join(raiz, 'recursos/icon.png'), path.join(dir, 'launcher-videojuegos.png')); fs.copyFileSync(path.join(raiz, 'recursos/icon.png'), path.join(dir, '.DirIcon'));   /* sin enlaces: con ellos, el arranque no borra lo que extrae */
  fs.writeFileSync(path.join(dir, 'launcher-videojuegos.desktop'), `[Desktop Entry]\nType=Application\nName=Launcher de videojuegos\nComment=Juegos de Steam con una interfaz para teclado, ratón y mando\nExec=AppRun %U\nIcon=launcher-videojuegos\nTerminal=false\nCategories=Game;\nStartupWMClass=launcher-videojuegos\nX-AppImage-Version=${require('../package.json').version}\n`);
  const { runtime, mksquashfs } = await getAppImageTools('1.0.3', Arch.x64), arranque = path.join(raiz, 'dist/arranque'); fs.rmSync(sal, { force: true });
  execFileSync('gcc', ['-static', '-Os', '-Wall', '-Wextra', '-s', `-DRUNTIME="${runtime}"`, '-o', arranque, path.join(raiz, 'nativo/arranque.c')], { stdio: 'inherit' });
  const r = fs.readFileSync(arranque), fin = Number(r.readBigUInt64LE(40)) + r.readUInt16LE(58) * r.readUInt16LE(60); if (fin !== r.length) throw new Error('El arranque no acaba en su tabla de secciones: no se encontraría la imagen');
  r.write('AI\x02', 8, 'latin1');                                        /* marca de AppImage de tipo 2 */
  execFileSync(mksquashfs, [dir, sal, '-offset', String(r.length), '-all-root', '-noappend', '-no-progress', '-quiet', '-no-xattrs', '-comp', 'zstd', '-Xcompression-level', '19', '-b', '256K'], { stdio: 'inherit' });
  const fd = fs.openSync(sal, 'r+'); fs.writeSync(fd, r, 0, r.length, 0); fs.closeSync(fd); fs.chmodSync(sal, 0o755); fs.rmSync(dir, { recursive: true }); fs.rmSync(arranque);
  console.log(`${path.basename(sal)}: ${(fs.statSync(sal).size / 1e6).toFixed(0)} MB`);
})().catch(e => { console.error(e.message); process.exit(1); });
