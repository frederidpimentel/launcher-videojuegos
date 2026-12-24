'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const steam = require('./steam');
const { leer, guardar } = require('./estado');
const { crearFichas } = require('./tienda');

const UI = path.join(__dirname, '../ui');
const DEMO = process.argv.includes('--demo');
const CDN = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/';
const ARTE = { portada: 'library_600x900.jpg', banner: 'library_hero.jpg' };
const APPID = /^\d{1,10}$/;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, lib = { found: false, games: [], dirs: [] }, vigias = [], ultimo = '', reloj = null, fichas = null;
const datos = (...p) => path.join(app.getPath('userData'), ...p);
const modoReal = () => !DEMO && lib.found && lib.games.length > 0;
let archivoEstado = '';   /* se decide al abrir: los datos reales y los de ejemplo nunca comparten archivo */

/* ===== Biblioteca ===== */
function disco(){
  try { const s = fs.statfsSync(lib.dirs[0]); return { total: s.blocks * s.bsize, libre: s.bavail * s.bsize }; } catch { return null; }
}
function paquete(){
  const a = lib.account;
  return { real: modoReal(), encontrado: lib.found, version: app.getVersion(),
    cuenta: a && { nombre: a.name, foto: fs.existsSync(avatar(a.id64)) ? 'app://launcher/foto' : '' },
    disco: disco(), juegos: modoReal() ? lib.games.map(({ owner, ...g }) => g) : [] };
}
const avatar = id => path.join(lib.root || '', 'config/avatarcache', id + '.png');
function escanear(){ if (!DEMO) lib = steam.scan(); }
function revisar(){
  escanear(); vigilar();
  const p = paquete(), t = JSON.stringify({ ...p, disco: null });
  if (t !== ultimo && win && !win.isDestroyed()){ ultimo = t; win.webContents.send('biblioteca', p); }
  /* Durante una descarga se consulta cada pocos segundos para mover la barra */
  clearTimeout(reloj); reloj = lib.games.some(g => !g.installed) ? setTimeout(revisar, 4000) : null;
}
let espera = null, vigiladas = '';
function vigilar(){
  const k = lib.dirs.join('\n'); if (k === vigiladas) return; vigiladas = k;
  vigias.forEach(v => v.close()); vigias = [];
  for (const d of lib.dirs) try {
    const v = fs.watch(d, (_, f) => { if (!f || /^appmanifest_/.test(f)){ clearTimeout(espera); espera = setTimeout(revisar, 700); } });
    v.on('error', () => {}); vigias.push(v);
  } catch { /* disco desconectado */ }
}

/* ===== app://launcher/… : interfaz, portadas y foto. Ninguna ruta del disco llega desde la interfaz. ===== */
/* Portada de reserva: el nombre del juego sobre fondo liso, partido en líneas */
function svgPortada(t){
  const l = ['']; for (const w of t.replace(/[<>&"]/g, ' ').split(/\s+/)){ if (l.at(-1) && (l.at(-1) + ' ' + w).length > 16) l.push(w); else l[l.length - 1] = (l.at(-1) + ' ' + w).trim(); }
  const y = 470 - (l.length - 1) * 32;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#1a2236"/><g fill="#fff" font-family="sans-serif" font-weight="600" font-size="52" text-anchor="middle">${l.map((x, k) => `<text x="300" y="${y + k * 64}">${x}</text>`).join('')}</g></svg>`;
}
const archivo = f => net.fetch(pathToFileURL(f).toString());
async function arte(id, tipo){
  const g = lib.games.find(x => x.id === id); if (!lib.found || !APPID.test(id) || !ARTE[tipo]) return new Response(null, { status: 404 });
  const local = steam.cachedArt(lib.root, id, ARTE[tipo]); if (local) return archivo(local);
  const copia = datos('imagenes', `${id}_${ARTE[tipo]}`); if (fs.existsSync(copia)) return archivo(copia);
  try {
    const r = await net.fetch(`${CDN}${id}/${ARTE[tipo]}`, { signal: AbortSignal.timeout(8000) });
    if (r.ok){
      const b = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(datos('imagenes'), { recursive: true }); fs.writeFileSync(copia, b);
      return new Response(b, { headers: { 'content-type': 'image/jpeg' } });
    }
  } catch { /* sin conexión */ }
  if (tipo === 'banner') return arte(id, 'portada');
  return new Response(svgPortada(g ? g.name : ''), { headers: { 'content-type': 'image/svg+xml' } });
}
function atender(req){
  const u = new URL(req.url); if (u.host !== 'launcher') return new Response(null, { status: 404 });
  const p = decodeURIComponent(u.pathname), m = p.match(/^\/arte\/(\d+)\/(portada|banner)$/);
  if (m) return arte(m[1], m[2]);
  if (p === '/foto') return lib.account && fs.existsSync(avatar(lib.account.id64)) ? archivo(avatar(lib.account.id64)) : new Response(null, { status: 404 });
  const f = path.normalize(path.join(UI, p === '/' ? 'index.html' : p));
  return f.startsWith(UI + path.sep) && fs.existsSync(f) ? archivo(f) : new Response(null, { status: 404 });
}

/* ===== Acciones sobre Steam: solo estas direcciones, y solo con identificadores numéricos ===== */
const TIENDA = 'https://store.steampowered.com/', COM = 'https://steamcommunity.com/app/';
const ACCIONES = {
  abrir: () => 'steam://open/main', descargas: () => 'steam://open/downloads',
  jugar: id => `steam://rungameid/${id}`, instalar: id => `steam://install/${id}`, desinstalar: id => `steam://uninstall/${id}`,
  tienda: id => `steam://openurl/${TIENDA}app/${id}`, dlc: id => `steam://openurl/${TIENDA}dlc/${id}`,
  comunidad: id => `steam://openurl/${COM}${id}`, puntos: id => `steam://openurl/${TIENDA}points/shop/app/${id}`,
  discusiones: id => `steam://openurl/${COM}${id}/discussions/`, guias: id => `steam://openurl/${COM}${id}/guides/`,
  soporte: id => `steam://openurl/https://help.steampowered.com/es/wizard/HelpWithGame/?appid=${id}`
};
async function accion(nombre, id){
  if (!Object.hasOwn(ACCIONES, nombre)) return false;
  if (ACCIONES[nombre].length && !APPID.test(String(id))) return false;
  const url = ACCIONES[nombre](id);
  if (!app.isPackaged && process.env.LAUNCHER_REGISTRO){ fs.appendFileSync(process.env.LAUNCHER_REGISTRO, url + '\n'); return true; }   /* solo para las pruebas */
  try { await shell.openExternal(url); return true; }
  catch {
    return new Promise(r => { const c = spawn('steam', [url], { detached: true, stdio: 'ignore' }); c.once('error', () => r(false)); c.once('spawn', () => { c.unref(); r(true); }); });
  }
}

/* ===== Abrir al iniciar sesión (estándar XDG) ===== */
const autoFile = () => path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'autostart/launcher-videojuegos.desktop');
function autoinicio(on){
  if (on === undefined) return fs.existsSync(autoFile());
  if (!on){ fs.rmSync(autoFile(), { force: true }); return false; }
  const q = s => `"${s.replace(/(["\\`$])/g, '\\$1')}"`, cmd = q(process.execPath) + (app.isPackaged ? '' : ' ' + q(app.getAppPath()));
  fs.mkdirSync(path.dirname(autoFile()), { recursive: true });
  fs.writeFileSync(autoFile(), `[Desktop Entry]\nType=Application\nName=Launcher de videojuegos\nExec=${cmd}\n`);
  return true;
}

/* ===== Ventana ===== */
const deUi = e => !!e.senderFrame && e.senderFrame.url.startsWith('app://launcher/');
const canal = (n, f) => ipcMain.handle(n, (e, ...a) => { if (!deUi(e)) throw new Error('origen no permitido'); return f(...a); });
function crearVentana(){
  const v = leer(datos('ventana.json')) || {};
  win = new BrowserWindow({ width: v.width || 1280, height: v.height || 800, minWidth: 960, minHeight: 600, show: false,
    backgroundColor: '#000000', title: 'Launcher de videojuegos', icon: path.join(UI, 'img/icono.png'),
    webPreferences: { preload: path.join(__dirname, '../preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  if (v.max) win.maximize(); if (v.full) win.setFullScreen(true);
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { try { guardar(datos('ventana.json'), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized(), full: win.isFullScreen() })); } catch { /* no impide cerrar */ } });
  win.on('focus', revisar);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return;
    if (k.key === 'F11'){ win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (k.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });
  win.loadURL('app://launcher/');
}

app.on('second-instance', () => { if (win){ if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', atender);
  fichas = crearFichas(app.getPath('userData'), u => net.fetch(u, { signal: AbortSignal.timeout(10000) }));
  canal('inicio', () => { escanear(); vigilar(); archivoEstado = datos(modoReal() ? 'estado.json' : 'estado-ejemplo.json'); const p = paquete(); ultimo = JSON.stringify({ ...p, disco: null }); if (lib.games.some(g => !g.installed)) reloj = setTimeout(revisar, 4000); return { ...p, estado: leer(archivoEstado), autoinicio: autoinicio() }; });
  canal('steam', accion);
  canal('ficha', id => APPID.test(String(id)) ? fichas(String(id)) : null);
  canal('autoinicio', on => autoinicio(!!on));
  ipcMain.on('guardar', (e, t) => { if (deUi(e) && archivoEstado && typeof t === 'string' && t.length < 64e6) try { guardar(archivoEstado, t); } catch (x) { console.error('No se pudo guardar el estado:', x.message); } });
  crearVentana();
});
