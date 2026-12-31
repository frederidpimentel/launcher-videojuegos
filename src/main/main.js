'use strict';
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu, safeStorage, nativeImage, session, dialog, clipboard, powerSaveBlocker, Notification } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { soltar } = require('./proceso');
const steam = require('./steam');
const { leer, guardar } = require('./estado');
const { crearTienda, GENEROS, LISTAS } = require('./tienda');
const imagenes = require('./imagenes');
const { crearCopia } = require('./copia');
const { crearApi, direccionesComunidad } = require('./api');
const { logrosLocales, appinfo } = require('./kvbin');
const { crearMedidor } = require('./descargas');
const { crearInstalador, crearAtajos, orden, vivo, correr, jugando } = require('./instalar');
const { crearSesion } = require('./sesion');
const ventanas = require('./ventanas');
const { crearTamanos } = require('./tamanos');
const { crearFondos } = require('./fondos');
const { crearEnergia } = require('./energia');
const { crearCarrito } = require('./carrito');
const { crearCuadros } = require('./cuadros');
const { crearActualizar } = require('./actualizar'), { formatoDe, alCerrar, comprobar } = require('./formato');
const { parseVdf, dig } = require('./vdf');
const registro = require('./registro');
const { crearPartida, enMarcha } = require('./juego');
const { crearAyudante } = require('./ayudante');
const { crearMandos } = require('./mandos');
const { crearVolumen } = require('./volumen');
const { crearGuia } = require('./guia');
const idioma = require('./idioma'), { tx } = idioma, { crearConfigurador } = require('./configurar'), propio = require('./propio');
const { crearPin } = require('./pin');
const { crearCliente } = require('./cliente');
const { crearLienzo, PARTICION } = require('./lienzo');
const { diagnostico } = require('./diagnostico');

const UI = path.join(__dirname, '../ui');
const ARTE = { portada: ['library_600x900.jpg', 'library_capsule.jpg'], banner: ['library_hero.jpg'], cabecera: ['header.jpg', 'library_header.jpg'], logo: ['logo.png'] };
const APPID = /^\d{1,10}$/;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const comprobado = comprobar(app), formato = formatoDe({ empaquetada: app.isPackaged });
if (!app.requestSingleInstanceLock()) app.quit();
/* Los errores del propio launcher van al registro que se puede exportar */
process.on('uncaughtExceptionMonitor', e => registro.anotar('error: ' + (e && e.stack || e))); process.on('unhandledRejection', e => { registro.anotar('error sin atender: ' + (e && e.stack || e)); console.error(e); });
app.on('child-process-gone', (_, d) => registro.anotar(`proceso ${d.type}${d.name ? ' ' + d.name : ''}: ${d.reason} (${d.exitCode})`)); app.on('render-process-gone', (_, w, d) => registro.anotar(`interfaz: ${d.reason} (${d.exitCode})`));

let win = null, lib = { found: false, games: [], dirs: [] }, vigias = [], ultimo = '', reloj = null, tienda = null, api = null, sesion = null, tamanos = null, fondos = null, energia = null, carrito = null, cuadros = null, paso = {}, familiaE = '';
const medidor = crearMedidor(), instalador = crearInstalador({ lib: () => lib, avisar: (id, p) => { paso = { id, p }; revisar(); }, anotar: registro.anotar, sistema: { vivo, jugando, orden, correr: correrSteam } });
const datos = (...p) => path.join(app.getPath('userData'), ...p);
const archivoEstado = () => datos('estado.json');
let listo = false;                                             /* la interfaz ya pidió sus datos */

/* ===== Biblioteca ===== */
function disco(){
  try { const s = fs.statfsSync(lib.dirs[0]); return { total: s.blocks * s.bsize, libre: s.bavail * s.bsize }; } catch { return null; }
}
/* El nombre y la foto de Steam solo se entregan con la cuenta conectada: así se nota cuándo hay conexión */
function cuenta(){
  if (!api.conectada) return null;
  const q = api.perfil() || {}, a = lib.account, local = a && fs.existsSync(avatar(a.id64));
  return { nombre: q.n || (a && a.name) || 'Jugador', foto: q.foto ? `perfil/${q.foto}` : local ? 'perfil/local' : '' };
}
function paquete(){
  return { version: app.getVersion(), steam: lib.found, cuenta: cuenta(), disco: disco(), juegos: juntar(), api: api.datos(), familia: familiaE };
}
/* Instalados según el disco + comprados según la API + los que presta el grupo familiar */
function juntar(){
  const suyos = new Map(api.juegos().map(g => [g.id, g])), fam = new Map(((api.familia() || {}).l || []).filter(g => !suyos.has(g.id)).map(g => [g.id, g])), tam = id => tamanos.de(lib.root, id);
  /* Sin tiempo jugado, la «última sesión» que anota Steam es la de la instalación */
  const sesiones = g => g.minutes > 0 ? g : { ...g, last: 0 };
  const l = lib.games.map(({ owner, dir, bajar, montar, montado, ...g }) => {
    if (instalador.ocupado === g.id && (paso.p === 'cancelando' || !g.progress)) g.fase = paso.p === 'cancelando' ? 'cancelando' : 'preparando';
    const f = fam.get(g.id), a = suyos.get(g.id) || f; suyos.delete(g.id); fam.delete(g.id); if (!g.installed) g.size = tam(g.id) || g.size; if (f) g.family = true;
    return sesiones(a ? { ...g, minutes: Math.max(g.minutes, a.minutes), last: Math.max(g.last, a.last) } : g);
  });
  const fuera = (g, family) => sesiones({ ...g, size: tam(g.id), added: g.added || 0, installed: false, progress: 0, family, fuera: true });
  return l.concat([...suyos.values()].map(g => fuera(g, false)), [...fam.values()].map(g => fuera(g, true)));
}
const avatar = id => path.join(lib.root || '', 'config/avatarcache', id + '.png');
function escanear(){ lib = steam.scan(); medidor.aplicar(lib); quitarAtajos(); nuevosInstalados(); }
function enviar(){
  if (!listo) return;
  const p = paquete(), t = JSON.stringify({ ...p, disco: null });
  if (t !== ultimo && win && !win.isDestroyed()){ ultimo = t; win.webContents.send('biblioteca', p); }
}
function revisar(){
  const t = Date.now(); escanear(); vigilar(); enviar();
  /* Durante una descarga se mide cada par de segundos; en juegos con muchísimos archivos, algo menos a menudo */
  clearTimeout(reloj); reloj = lib.games.some(g => !g.installed) ? setTimeout(revisar, Math.max(2000, (Date.now() - t) * 20)) : null;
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
const svgCabecera = t => `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="215"><rect width="460" height="215" fill="#1a2236"/><text x="230" y="120" fill="#fff" font-family="sans-serif" font-weight="600" font-size="${Math.min(40, Math.floor(700 / Math.max(10, t.length)))}" text-anchor="middle">${t.replace(/[<>&"]/g, ' ')}</text></svg>`;
const archivo = f => net.fetch(pathToFileURL(f).toString());
/* Imagen remota con copia en disco */
async function copiada(nombre, url, carpeta = 'imagenes'){
  const f = datos(carpeta, nombre); if (fs.existsSync(f)) return archivo(f);
  if (!url) return null;
  try {
    const r = await net.fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(datos(carpeta), { recursive: true }); fs.writeFileSync(f, b);
    return new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'image/jpeg' } });
  } catch { return null; }                                     /* sin conexión */
}
/* Prueba varias direcciones de la misma imagen hasta dar con una que exista */
async function unaDe(nombre, urls, carpeta){ for (const u of urls.length ? urls : [null]){ const r = await copiada(nombre, u, carpeta); if (r) return r; } return null; }
let copia = null;
/* Insignia propia: se ve si Steam no entrega la imagen de un logro, para que nunca quede un hueco roto. No se guarda: la próxima vez se vuelve a pedir */
const LOGRO = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="8" fill="#1a2740"/><path fill="none" stroke="#8fb4d8" stroke-width="3" stroke-linejoin="round" d="M32 13l5.600 11.500 12.600 1.700-9.200 8.700 2.300 12.500L32 41.300l-11.300 6.100 2.300-12.500-9.200-8.700 12.600-1.700z"/></svg>';
const logroPropio = () => new Response(LOGRO, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' } });
/* Primera dirección que responda */
async function primera(id, tipo, carpeta){
  const nombre = `${id}_${tipo}.jpg`; if (fs.existsSync(datos(carpeta, nombre))) return copiada(nombre, null, carpeta);
  const ya = new Set();
  for (const f of await tienda.direcciones(id, tipo)){ const u = await f(); if (!u || ya.has(u)) continue; ya.add(u); const r = await copiada(nombre, u, carpeta); if (r) return r; }
  return null;
}
/* Logotipo del juego: su dirección está en los datos que Steam guarda en este PC */
function logos(id){
  const IMG = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/', c = ((lib.root && appinfo(lib.root, id)) || {}).common || {}, im = ((c.library_assets_full || {}).library_logo || {}).image || {};
  return [...[idioma.id, idioma.HERMANO[idioma.id], 'english'].map(k => im[k]).filter(f => /^[\w./-]+\.png$/.test(f || '') && !f.includes('..')).map(f => `${IMG}${id}/${f}`), `${IMG}${id}/logo.png`];
}
async function arte(id, tipo){
  if (!APPID.test(id) || !ARTE[tipo]) return new Response(null, { status: 404 });
  for (const n of ARTE[tipo]){ const local = lib.root && steam.cachedArt(lib.root, id, n); if (local) return archivo(local); }
  if (tipo === 'logo') return await unaDe(`${id}_logo.png`, logos(id)) || new Response(null, { status: 404 });   /* sin logotipo, la interfaz escribe el nombre */
  const r = await primera(id, tipo, 'imagenes'); if (r) return r;
  if (tipo === 'banner') return arte(id, 'portada');
  const g = lib.games.find(x => x.id === id) || api.juegos().find(x => x.id === id);
  return new Response(tipo === 'cabecera' ? svgCabecera(g ? g.name : '') : svgPortada(g ? g.name : ''), { headers: { 'content-type': 'image/svg+xml' } });
}
/* Las imágenes de la tienda van aparte y se borran a las dos semanas */
const TI = 'imagenes-tienda';
async function arteTienda(id, tipo){ return await primera(id, tipo, TI) || (tipo === 'cabecera' ? new Response(null, { status: 404 }) : arteTienda(id, 'cabecera')); }
function limpiarTienda(){
  let l = []; try { l = fs.readdirSync(datos(TI)); } catch { return; }
  for (const f of l) try { const q = datos(TI, f); if (Date.now() - fs.statSync(q).mtimeMs > 14 * 864e5) fs.unlinkSync(q); } catch { /* ya no está */ }
}
/* La música va con su tamaño y por trozos: si no, el reproductor no sabe cuánto dura ni puede enlazar el final con el principio */
let musicaB = null;
function servirMusica(rango){
  try { musicaB = musicaB || fs.readFileSync(path.join(UI, 'audio/menu.ogg')); } catch { return new Response(null, { status: 404 }); }
  const t = musicaB.length, m = String(rango || '').match(/^bytes=(\d*)-(\d*)$/), a = m && m[1] ? +m[1] : 0, b = m && m[2] ? Math.min(t - 1, +m[2]) : t - 1; if (a >= t || b < a) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${t}` } });
  return new Response(musicaB.subarray(a, b + 1), { status: m ? 206 : 200, headers: { 'content-type': 'audio/ogg', 'content-length': String(b - a + 1), 'accept-ranges': 'bytes', ...(m ? { 'content-range': `bytes ${a}-${b}/${t}` } : {}) } });
}
function atender(req){
  const u = new URL(req.url); if (u.host !== 'launcher') return new Response(null, { status: 404 });
  const p = decodeURIComponent(u.pathname), m = p.match(/^\/arte\/(\d+)\/(portada|banner|cabecera|logo)$/);
  if (m) return arte(m[1], m[2]);
  const no = () => new Response(null, { status: 404 }), l = p.match(/^\/logro\/(\d+)\/(\d+)\/([01])$/), fa = p.match(/^\/amigo\/([0-9a-f]{40})$/);
  if (l){ const us = api.icono(l[1], +l[2], l[3] === '0'); return us.length ? unaDe('logro_' + l[1] + '_' + path.basename(new URL(us[0]).pathname).replace(/[^\w.]/g, ''), us).then(r => r || logroPropio()) : logroPropio(); }
  const mi = p.match(/^\/mia\/(\d{1,10})\/(banner|cabecera|fondo)$/), de = p.match(/^\/perfil\/(fondo|marco)$/), we = p.match(/^\/we\/(\d{1,3})$/);
  if (mi){ const q = fondos.ruta(mi[1], mi[2]); return q ? archivo(q) : no(); }
  if (p === '/foto') return foto ? new Response(foto.b, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store' } }) : no();
  if (p === '/audio/menu.ogg') return servirMusica(req.headers.get('range'));
  if (p === '/fondo/video') return fondos.servirVideo(req.headers.get('range'));
  if (we){ const q = fondos.deWe(+we[1]); return q && q.im ? archivo(q.im) : no(); }
  if (de){ const v = (api.ficha() || {})[de[1]]; return v ? unaDe('perfil_' + v.replace(/[^\w.]/g, '_'), direccionesComunidad('https://cdn.akamai.steamstatic.com/steamcommunity/public/images/' + v)).then(r => r || no()) : no(); }
  if (fa) return copiada('amigo_' + fa[1] + '.jpg', api.foto(fa[1])).then(r => r || no());
  const pf = p.match(/^\/perfil\/([0-9a-f]{40}|local)$/), ti = p.match(/^\/tienda\/(\d{1,10})\/(cabecera|portada|banner)$/), ca = p.match(/^\/tienda\/(\d{1,10})\/captura\/(\d)(\/grande)?$/), im = p.match(/^\/propia\/(\d+)(\/mini)?$/);
  if (pf){
    if (!api.conectada) return no();
    const local = () => lib.account && fs.existsSync(avatar(lib.account.id64)) ? archivo(avatar(lib.account.id64)) : no();
    return pf[1] === 'local' ? local() : copiada('perfil_' + pf[1] + '.jpg', api.retrato()).then(r => r || local());
  }
  const cu = p.match(/^\/cuadro\/(\d{1,10})$/); if (cu){ const q = cuadros.ruta(cu[1]); return q ? archivo(q) : no(); }
  if (ti) return arteTienda(ti[1], ti[2]);
  if (ca){ const u = tienda.captura(ca[1], +ca[2], !!ca[3]); return u ? copiada(`${ca[1]}_captura${ca[2]}${ca[3] ? 'g' : ''}.jpg`, u, TI).then(r => r || no()) : no(); }
  if (im){ const q = imagenes.ruta(+im[1]); if (!q) return no(); const m = im[2] && imagenes.mini(+im[1], nativeImage); return m ? new Response(m, { headers: { 'content-type': 'image/jpeg' } }) : archivo(q); }
  if (p === '/js/idioma.js') return new Response(`window.IDIOMA_UI = ${JSON.stringify({ id: idioma.id, web: idioma.web, dic: idioma.textos(idioma.id) })};`, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' } });
  const f = path.normalize(path.join(UI, p === '/' ? 'index.html' : p));
  return f.startsWith(UI + path.sep) && fs.existsSync(f) ? archivo(f) : new Response(null, { status: 404 });
}

/* ===== API de Steam ===== */
/* La clave se guarda cifrada con el llavero del sistema. Si no hay llavero, queda en un archivo que solo tu usuario puede leer. */
const archivoClave = () => datos('clave.json');
function leerClave(){
  const c = leer(archivoClave()); if (!c) return null;
  try { const k = c.cifrada ? safeStorage.decryptString(Buffer.from(c.v, 'base64')) : String(c.v || ''); return k ? { k, id: c.id || '' } : null; } catch { return null; }
}
function guardarClave(k, id){
  const cifrada = safeStorage.isEncryptionAvailable();
  guardar(archivoClave(), JSON.stringify({ cifrada, id, v: cifrada ? safeStorage.encryptString(k).toString('base64') : k }));
  fs.chmodSync(archivoClave(), 0o600);
}
/* Clave de SteamGridDB: solo sirve para leer imágenes. Se guarda igual que la de Steam. Sin argumento dice si hay una */
const archivoSg = () => datos('steamgriddb.json'); let claveSg;
function leerSg(){ if (claveSg !== undefined) return claveSg; const c = leer(archivoSg()); try { claveSg = c && c.v ? c.cifrada ? safeStorage.decryptString(Buffer.from(c.v, 'base64')) : String(c.v) : ''; } catch { claveSg = ''; } return claveSg; }
async function cuadroClave(k){
  if (k === undefined) return !!leerSg(); if (k === ''){ claveSg = ''; fs.rmSync(archivoSg(), { force: true }); return true; } if (!/^[0-9a-f]{32}$/i.test(String(k))) return 'no';
  const r = await cuadros.probar(String(k)); if (r !== 'si') return r; const cifrada = safeStorage.isEncryptionAvailable(); try { guardar(archivoSg(), JSON.stringify({ cifrada, v: cifrada ? safeStorage.encryptString(k).toString('base64') : k })); fs.chmodSync(archivoSg(), 0o600); } catch { return 'red'; } claveSg = String(k); return 'si';
}
const sincronizar = forzar => { traerFamilia(forzar); return api.sincronizar(lib.games.concat(((api.familia() || {}).l || []).filter(g => g.minutes > 0 && !lib.games.some(x => x.id === g.id))), forzar); };
/* Grupo familiar: con la sesión de la tienda, cada seis horas o al pedirlo */
let conFamilia = null;
const traerFamilia = forzar => conFamilia = conFamilia || leerFamilia(forzar).finally(() => { conFamilia = null; });
async function leerFamilia(forzar){
  if (!api.conectada) return; const f = api.familia(); if (!forzar && f && Date.now() - f.t < 6 * 36e5){ familiaE = 'ok'; return; }
  const r = await sesion.familia(miId(), t => registro.anotar('grupo familiar: ' + t)); familiaE = r.ok ? r.grupo ? 'ok' : 'nogrupo' : r.error; registro.anotar(`grupo familiar: ${r.ok ? r.grupo ? r.l.length + ' juegos' : 'la cuenta no está en ninguno' : r.error}`); if (r.ok) api.ponerFamilia(r.l); else enviar();
}
async function conectar(k){
  k = String(k || '').trim();
  if (!/^[0-9a-fA-F]{32}$/.test(k)) return { ok: false, error: 'formato' };
  if (!lib.account) return { ok: false, error: 'cuenta' };
  let q; try { q = await api.probar(k, lib.account.id64); } catch (e){ return { ok: false, error: e.tipo || 'red' }; }
  try { guardarClave(k, lib.account.id64); } catch { return { ok: false, error: 'disco' }; }
  api.usar(k, lib.account.id64, q); sincronizar(false);
  return { ok: true, cuenta: cuenta() };
}
function desconectar(){ fs.rmSync(archivoClave(), { force: true }); api.olvidar(); familiaE = ''; sesion.salir().catch(() => {}); enviar(); return true; }
/* Al abrir se reconecta con la clave guardada, haya o no juegos instalados */
function reconectar(){
  const c = !api.conectada && leerClave(), id = lib.account ? lib.account.id64 : c && c.id; if (!c || !/^\d{17}$/.test(id || '')) return;
  api.usar(c.k, id); vueltaT = Date.now(); setTimeout(() => sincronizar(false), 1500);
}
/* ===== Tienda ===== */
const jugados = () => juntar().filter(g => g.minutes >= 60).sort((a, b) => b.minutes - a.minutes).slice(0, 3).map(g => ({ id: g.id, name: g.name }));
const tuyos = () => new Set(juntar().map(g => g.id));
const TIENDAS = {
  inicio: () => tienda.inicio(jugados(), tuyos()),
  lista: k => Object.hasOwn(LISTAS, k) ? tienda.lista(k) : null,
  genero: t => tienda.lista('tags', GENEROS.some(g => String(g[0]) === String(t)) ? String(t) : ''),
  similares: t => /^\d+(,\d+)?$/.test(t) ? tienda.lista('tags', t) : [],
  buscar: q => typeof q === 'string' && q.trim() ? tienda.texto(q.trim().slice(0, 80)) : [],
  recomendados: () => tienda.recomendados(jugados(), tuyos()),
  juego: id => APPID.test(String(id)) ? tienda.juego(String(id)) : null,
  deseos: () => tienda.deseos(api.deseos(), api.deseosF()), generos: () => GENEROS.map(([k, n]) => [k, tx(n)]),
  marcas: () => tienda.marcas([...tuyos()].filter(x => APPID.test(x)))
};
async function pedirTienda(q, v){ if (!Object.hasOwn(TIENDAS, q)) return { ok: false }; try { return { ok: true, v: await TIENDAS[q](v) }; } catch { return { ok: false }; } }

/* Al volver de un juego se comprueban los logros nuevos, como mucho una vez por minuto */
let vueltaT = 0;
function alVolver(){ if (api.conectada && Date.now() - vueltaT > 6e4){ vueltaT = Date.now(); sincronizar(false); } }

/* ===== Acciones sobre Steam: solo estas direcciones, y solo con identificadores numéricos ===== */
const TIENDA = 'https://store.steampowered.com/', COM = 'https://steamcommunity.com/app/';
const PAGINAS = {      /* páginas de Steam: se abren en su aplicación o en el navegador, según lo que haya elegido el usuario */
  perfil: () => `https://steamcommunity.com/profiles/${miId()}`, carrito: () => `${TIENDA}cart/`, compra: () => 'https://checkout.steampowered.com/checkout/?accountcart=1',
  tienda: id => `${TIENDA}app/${id}`, dlc: id => `${TIENDA}dlc/${id}`, comunidad: id => `${COM}${id}`, puntos: id => `${TIENDA}points/shop/app/${id}`,
  discusiones: id => `${COM}${id}/discussions/`, guias: id => `${COM}${id}/guides/`, soporte: id => `https://help.steampowered.com/es/wizard/HelpWithGame/?appid=${id}`
};
const DE_FUERA = { clave: 'https://steamcommunity.com/dev/apikey', instalarSteam: TIENDA + 'about/', sgdb: 'https://www.steamgriddb.com/profile/preferences/api' };      /* siempre en el navegador */
const ACCIONES = {     /* cosas que solo hace la aplicación de Steam */
  abrir: () => 'steam://open/main', avisos: () => 'steam://settings/notifications', descargas: () => 'steam://open/downloads', jugar: id => `steam://rungameid/${id}`, instalar: id => `steam://install/${id}`, desinstalar: id => `steam://uninstall/${id}`
};
async function accion(nombre, id, web){
  guardia++;                                                                /* lo que Steam abra ahora lo ha pedido el usuario */
  if (nombre === 'chat') return !/^\d{17}$/.test(String(id)) ? false : web === true ? lanzar(`https://steamcommunity.com/chat/friend/${BigInt(id) & 0xffffffffn}`) : alSteam(`steam://friends/message/${id}`, true);
  if (Object.hasOwn(DE_FUERA, nombre)) return lanzar(DE_FUERA[nombre]);
  const f = Object.hasOwn(PAGINAS, nombre) ? PAGINAS[nombre] : Object.hasOwn(ACCIONES, nombre) ? ACCIONES[nombre] : null; if (!f || (f.length && !APPID.test(String(id)))) return false;
  if (nombre === 'desinstalar') porQuitar.add(String(id));
  const url = f(id); if (nombre === 'jugar') return jugar(String(id), url); if (Object.hasOwn(PAGINAS, nombre)) return web === true ? lanzar(url) : alSteam('steam://openurl/' + url);
  return alSteam(url, nombre === 'instalar' || nombre === 'desinstalar');
}
/* ===== DLC y carrito ===== */
/* DLC que ya están descargados en este PC, según los datos del propio juego */
function dlcEnDisco(id){
  const g = lib.games.find(x => x.id === id), out = new Set(); if (!g || !g.dir) return out;
  try { for (const x of Object.values(dig(parseVdf(fs.readFileSync(path.join(g.dir, `appmanifest_${id}.acf`), 'utf8')), 'appstate', 'installeddepots') || {})) if (x && /^\d+$/.test(x.dlcappid || '')) out.add(x.dlcappid); } catch { /* sin datos */ } return out;
}
async function dlc(id){
  if (!APPID.test(String(id))) return { ok: false }; id = String(id);
  try {
    const [l, m] = await Promise.all([sesion.pais().then(p => tienda.dlc(id, p)), sesion.propias()]), d = dlcEnDisco(id), mio = juntar().some(g => g.id === id);
    return { ok: true, sesion: !!m, v: l.map(x => ({ ...x, tengo: !!(m && m.has(x.id)) || d.has(x.id) || (x.gratis && mio && !x.venta && !/ximamente/.test(x.fecha)) })) };
  } catch { return { ok: false }; }
}
async function carro(que, v){
  if (que === 'ver') return carrito.ver(); if (que === 'poner') return APPID.test(String(v)) ? carrito.poner(String(v)) : { ok: false, error: 'rechazo' };
  return que === 'quitar' ? carrito.quitar(v) : que === 'vaciar' ? carrito.vaciar() : { ok: false, error: 'rechazo' };
}
/* ===== Abrir un juego: sin las ventanas informativas de Steam, y con aviso propio cuando Steam necesita una respuesta ===== */
const ayudante = crearAyudante({ anotar: registro.anotar, alTeclado: () => usa('teclado'), alAtajo: () => atajo().catch(e => registro.anotar('atajo: ' + e.message)) }), volumen = crearVolumen();
/* Shift + Tab con el juego delante: acepta lo que ofrezca el aviso que se está viendo; si no ofrece nada, abre el menú */
let ofrece = false; const esperaA = on => { ofrece = on; };
async function atajo(){
  usa('teclado'); if (cliente.listo) cliente.pide('atajo').catch(() => {});
  if (ofrece){ ofrece = false; avisos.ejecutar('cerrarAviso(true)'); alUi('home', { mantener: true }); return; } if (!menu.reteniendo){ pulsado = null; await home(true); }
}
setInterval(() => ayudante.atajo(partida.ventanas), 1000);
let ordenA = Promise.resolve();      /* los estados llegan a la interfaz en el orden en que ocurren */
const partida = crearPartida({ anotar: registro.anotar, root: () => lib.root, ventanas, ayudante, avisar: (...x) => { ordenA = ordenA.then(() => avisarUi(...x)).catch(() => {}); } });
async function avisarUi(id, estado, d = {}){
  if (estado === 'abierto') puntero(true); else if (estado === 'cerrado' || estado === 'nada'){ puntero(false); menu.retener(false); if (sobre) await quitarSobre(200); clearTimeout(menuT); menuT = setTimeout(() => menu.cerrar(), 1500); }
  if (estado === 'ventana' && d.hay){ clearTimeout(menuT); menuT = setTimeout(() => { if (partida.id) menu.preparar(''); }, 3500); }      /* listo de antemano: el menú sale en cuanto se pulsa */
  if (!win || win.isDestroyed()) return; if (estado !== 'paso' && estado !== 'avance') registro.anotar(`juego ${id}: ${estado}${d.tipo ? ' ' + d.tipo : ''}`);
  /* Si algo dejó el launcher detrás, vuelve al frente, salvo que el juego ya tenga su ventana */
  if ((estado === 'abierto' && !d.ya) || estado === 'respondida' || estado === 'pregunta') if (!win.isFocused() && !win.isMinimized()) await ventanas.propia(win.getTitle());
  if (!win.isDestroyed()) win.webContents.send('juego', { id, estado, ...d });
}
/* ===== Conexión con la interfaz de Steam (opcional, la activa el usuario): preguntas y avisos llegan aquí en vez de dibujarlos Steam ===== */
const modo = { enlace: false }; let colaJ = [], idJ = '', accJ = 0;
const cliente = crearCliente({ root: () => lib.root, cmd: () => orden(lib.root), vivo, jugando, anotar: registro.anotar, alEstado: e => { alUi('enlace', { estado: e }); if (e === 'listo' && !jugando()) alDiaJuegos(); }, alEvento: deSteam });
const puente = { leer: () => colaJ.splice(0), seguir: (a, v) => cliente.pide('seguir', a, v), cancelar: a => cliente.pide('cancelar', a), soltar: () => cliente.pide('soltar'), avance: a => cliente.pide('avance', a), cerrarJuego: id => cliente.pide('cerrarJuego', id) };
function deSteam(t, d){
  if (t === 'aviso') return void avisoDeSteam(d).catch(() => {});
  if (t === 'partes') return registro.anotar(`conexión con Steam: ${d.faltan.length ? 'no se pudo integrar: ' + d.faltan.join(', ') : 'completa'}`);
  if (t === 'fin'){ if (accJ && d.a === accJ) colaJ.push({ que: 'fin', a: d.a }); return; }
  /* Un juego que se abre por otro lado (un acceso directo, el propio Steam): su pregunta la enseña Steam */
  if (String(d.id) !== idJ){ if (t === 'pregunta') cliente.pide('soltar'); return; }
  accJ = d.a; const p = { inicio: () => ({ que: 'paso', tipo: 'Starting' }), tarea: () => ({ que: 'paso', tipo: d.tarea }), pregunta: () => ({ que: 'pregunta', tipo: d.pide, det: d.det, datos: d.datos }), error: () => ({ que: 'fallo', tipo: d.error, det: d.det }) }[t]; if (p) colaJ.push({ ...p(), a: d.a });
}
/* Todo lo que abra Steam en segundo plano lo abre con el canal, si está activado */
function correrSteam(cmd, ...a){ return modo.enlace && a[0] === '-silent' ? cliente.arrancar(a.slice(1)) : correr(cmd, ...a); }
/* Avisos encima de un juego: la misma página y el mismo diseño que dentro del launcher */
const avisos = crearLienzo({ BrowserWindow, pagina: 'app://launcher/aviso.html', tam: { an: 860, al: 230 }, anotar: registro.anotar }); let avisoT = null, avisoVa = Promise.resolve();
/* Las imágenes de los avisos se traen aquí: la interfaz no carga nada de internet */
async function imagenAviso(u){ try { const h = new URL(u); if (h.protocol !== 'https:' || !/(^|\.)(steamstatic\.com|akamaihd\.net|steampowered\.com)$/.test(h.hostname)) return ''; const q = await net.fetch(u, { signal: AbortSignal.timeout(4000) }), b = Buffer.from(await q.arrayBuffer()), m = (q.headers.get('content-type') || '').split(';')[0]; return q.ok && /^image\/(png|jpeg|webp|gif)$/.test(m) && b.length < 6e5 ? `data:${m};base64,${b.toString('base64')}` : ''; } catch { return ''; } }
async function avisoDeSteam(d){ const o = {}; for (const k of ['id', 'juego', 'quien', 'nombre', 'titulo', 'texto', 'inv']) o[k] = String(d[k] || '').slice(0, 300); for (const k of ['tipo', 'van', 'de', 'pc', 'n', 'invT']) o[k] = Number.isFinite(d[k]) ? d[k] : 0; o.hecho = d.hecho !== false; o.si = d.si !== false; o.imagen = d.imagen ? await imagenAviso(String(d.imagen)) : ''; alUi('aviso', o); }
const sobreJuego = () => !!partida.id && !!win && !win.isDestroyed() && !win.isFocused();
/* La interfaz decide qué dice el aviso; si hay un juego delante, se dibuja encima de él. Se resuelve cuando ha desaparecido */
const casaOk = c => ['xbox', 'ps', 'steam'].includes(c) ? c : 'otro';
const imagenOk = u => typeof u === 'string' && u.length <= 9e5 && /^(data:image\/(png|jpeg|webp|gif);base64,[\w+/=]+|(arte|logro|amigo)\/[\w/-]+)$/.test(u) ? u : '';
const limpiaAviso = o => {
  const q = {}; for (const k of ['titulo', 'texto', 'icono', 'pila', 'imagen']) q[k] = typeof o[k] === 'string' ? o[k].slice(0, k === 'imagen' ? 9e5 : 4000) : ''; q.imagen = imagenOk(q.imagen);
  q.pie = typeof o.pie === 'string' ? o.pie.slice(0, 80) : ''; q.marca = o.marca === 'ps' ? 'ps' : 'xbox'; q.casa = casaOk(o.casa); q.control = o.control === 'teclado' ? 'teclado' : 'mando';
  q.barra = o.barra >= 0 ? Math.min(100, +o.barra) : -1; q.ms = Math.max(1500, Math.min(20000, +o.ms || 4500)); if (o.luego && typeof o.luego === 'object') q.luego = limpiaAviso({ ...o.luego, luego: null });
  const a = o.anim; if (a && ['logro', 'raro', 'dlc', 'juego', 'total'].includes(a.tipo)) q.anim = { tipo: a.tipo, nombre: String(a.nombre || '').slice(0, 200), logros: Math.max(0, Math.min(9999, a.logros | 0)), imagen: imagenOk(a.imagen), titulo: typeof a.titulo === 'string' ? a.titulo.slice(0, 80) : '', casa: casaOk(a.casa), pie: !!a.pie, quieto: !!a.quieto }; return q;
};
/* Logros y trofeos con su animación. Los de un logro caben en una franja; los demás oscurecen la pantalla entera. El sonido lo pone la interfaz, a la vez */
async function logroEncima(a){
  const chico = a.tipo === 'logro' || a.tipo === 'raro', tam = chico ? { an: 880, al: 336 } : null; if (!await avisos.preparar(partida.ventana, 0, tam)) return false; await avisos.ejecutar('despejar()');
  const r = await avisos.ejecutar(`prepararLogro(${JSON.stringify({ ...a, encima: true, control: usado, ...(chico ? { vista: [1100, 720] } : {}) })})`); if (!r || !(r.fin > 0)) return false;
  await avisos.fundir(256, 1); alUi('sonar', { tipo: a.tipo, sonido: r.sonido, salida: r.salida }); const t = a.pie ? [setTimeout(esperaA, r.cambio * 1000, true), setTimeout(esperaA, r.fuera * 1000, false)] : [];
  const ok = await avisos.ejecutar('correrLogro()'); t.forEach(clearTimeout); esperaA(false); await avisos.fundir(0, 1); clearTimeout(avisoT); avisoT = setTimeout(() => avisos.cerrar(), 60000); return ok === true;
}
/* Lo último que se ha usado con el juego delante: decide si el aviso pide el botón central o Shift + Tab. Un mando sin ese botón cuenta como teclado */
let usado = 'teclado'; let casaU = ''; function usa(que, casa = casaU){ if (que === usado && casa === casaU) return; usado = que; casaU = casa; if (avisos.activo) avisos.ejecutar(`ponerControl('${que}', '${casa}')`); }
async function pintarAviso(o){
  if (!sobreJuego() || !o || typeof o !== 'object') return false; const q = limpiaAviso(o); clearTimeout(avisoT); await partida.delante();
  const p = avisoVa = avisoVa.then(async () => { if (q.anim){ if (await logroEncima(q.anim)) return true; alUi('sonar', {}); } if (!await avisos.preparar(partida.ventana, 34)) return false; await avisos.ejecutar('despejar()'); await avisos.fundir(256, 1); q.control = usado; esperaA(!!q.pie); const ok = await avisos.ejecutar(`ponerAviso(${JSON.stringify(q)})`); esperaA(false); await avisos.fundir(0, 1); clearTimeout(avisoT); avisoT = setTimeout(() => avisos.cerrar(), 60000); return ok === true; }).catch(e => { registro.anotar('aviso: ' + e.message); return false; });
  return p;
}
/* Añade un segundo mensaje al aviso que se está viendo, por ejemplo la batería cuando el mando la comunica */
const seguirAviso = o => !!o && typeof o === 'object' && avisos.activo ? avisos.ejecutar(`seguirAviso(${JSON.stringify(limpiaAviso(o))})`).then(x => x === true) : false;
/* Ajustes de Steam que el launcher puede cambiar en su nombre. Ninguno más */
const DE_STEAM = { controller_guide_button_focus_steam: 'boolean', enable_shader_precache: 'boolean', enable_shader_background_processing: 'boolean' };
/* Los avisos de mando de Steam, que el launcher sustituye por los suyos: también callan cuando el launcher está cerrado. Al desactivarlo vuelven como estaban */
const DE_MANDO = ['controllerconnect_notification_toast', 'controllerconnect_notification_sound', 'controller_low_battery_notification_toast', 'controller_low_battery_notification_sound'];
const archivoSteam = () => datos('steam.json'), memo = () => leer(archivoSteam()) || {}, anotaMemo = o => { try { guardar(archivoSteam(), JSON.stringify({ ...memo(), ...o })); } catch { /* se repetirá */ } };
async function callarMandos(){
  if (memo().antes) return; const v = await cliente.pide('ajustes', DE_MANDO); if (!v || !DE_MANDO.some(k => typeof v[k] === 'boolean')) return; const o = Object.fromEntries(DE_MANDO.filter(k => typeof v[k] === 'boolean').map(k => [k, v[k]]));
  if (await cliente.pide('ajustar', Object.fromEntries(Object.keys(o).map(k => [k, false]))) === true){ anotaMemo({ antes: o }); registro.anotar('avisos de mando de Steam: desactivados'); }
}
async function devolverMandos(){ const { antes } = memo(); if (antes && cliente.listo && await cliente.pide('ajustar', antes) === true){ anotaMemo({ antes: null }); registro.anotar('avisos de mando de Steam: como estaban'); } }
const limpiaAjustes = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => Object.hasOwn(DE_STEAM, k) && typeof v === DE_STEAM[k]));
async function enlace(que, v){
  if (que === 'estado') return { on: modo.enlace, estado: cliente.estado, red: cliente.listo ? await cliente.pide('conexion') || '' : '' };
  if (que === 'on'){ modo.enlace = true; anotaMemo({ enlace: true }); const r = await cliente.asegurar({ reiniciar: v !== false }); if (!r.ok) return r; const dentro = await cliente.dentro(0, 45000); if (dentro) await callarMandos(); return { ok: true, dentro }; }
  if (que === 'off'){ await devolverMandos(); modo.enlace = false; anotaMemo({ enlace: false }); await cliente.soltar(); return { ok: true }; }
  if (!cliente.listo) return { ok: false, error: 'canal' };
  if (que === 'ajustes') return { ok: true, v: await cliente.pide('ajustes', Object.keys(DE_STEAM)) || {} };
  if (que === 'ajustar'){ const o = limpiaAjustes(v), ok = await cliente.pide('ajustar', o) === true; registro.anotar(`ajustes de Steam: ${Object.entries(o).map(([k, x]) => k + '=' + x).join(', ')}${ok ? '' : ' (no se pudo)'}`); return { ok }; }
  if (que === 'charlas') return { ok: true, v: await cliente.pide('charlas') || null };
  if (que === 'charla') return /^\d{17}$/.test(String(v && v.id)) ? { ok: true, v: await cliente.pide('charla', String(v.id), !!v.leida) || null } : { ok: false };
  if (que === 'decir') return /^\d{17}$/.test(String(v && v.id)) && typeof v.texto === 'string' && v.texto.trim() ? { ok: await cliente.pide('decir', String(v.id), v.texto.trim().slice(0, 2000)) === true } : { ok: false };
  if (que === 'invitacion'){
    const id = String(v && v.id), app = String((v && v.app) || ''); if (!/^\d{17}$/.test(id)) return { ok: false };
    /* El juego se abre con la invitación: se sigue igual que cuando se pulsa Jugar */
    const abre = v.si === true && APPID.test(app) && partida.id !== app; if (abre){ colaJ = []; idJ = app; accJ = 0; partida.seguir(app, puente); await partida.preparada(); }
    const ok = await cliente.pide('invitacion', id, +v.t || 0, v.si === true) === true; if (!ok && abre) partida.parar(); return { ok };
  }
  if (que === 'reconectar') return { ok: await cliente.pide('reconectar') === true };
  if (que === 'licencia'){ if (!APPID.test(String(v))) return { ok: false }; const d = await cliente.evaluar(`window.__launcherPuente ? window.__launcherPuente.licencia(${+v}) : undefined`, 30000); return { ok: !!d && d.licencias.length > 0 && d.licencias.every(x => x.texto), l: d ? d.licencias : [] }; }
  if (que === 'aceptar'){ if (!v || !APPID.test(String(v.id)) || !Array.isArray(v.l)) return { ok: false }; return { ok: await cliente.pide('aceptar', +v.id, v.l.slice(0, 10).map(x => ({ id: String(x.id), version: +x.version || 0 }))) === true }; }
  if (que === 'desinstalar'){ if (!APPID.test(String(v))) return { ok: false }; porQuitar.add(String(v)); return { ok: await cliente.pide('desinstalar', +v) === true }; }
  return { ok: false };
}
/* Steam baja los sombreadores de cada juego aparte y, si se abre antes de que acabe, lo abre sin ellos: la preparación salía la segunda vez en
   lugar de la primera. Aquí se espera a que los tenga; al abrirlo, Steam los procesa. Se puede omitir. Devuelve false si se prefiere no abrir el juego */
let previa = null;
async function graficosAntes(id){
  const q = previa = { id, fin: '' }, mira = () => cliente.pide('graficos', +id), t0 = Date.now(), nuevo = !lib.dirs.some(d => fs.existsSync(path.join(d, 'shadercache', id)));
  try {
    let g = await mira(); if (!g || !g.on) return true;
    /* Recién instalado, Steam tarda unos segundos en pedirlos */
    while (nuevo && g && !g.falta && !q.fin && Date.now() - t0 < 4000){ await pausa(400); g = await mira(); }
    if (g && g.falta && !q.fin){
      registro.anotar(`juego ${id}: se esperan sus sombreadores (${Math.round(g.total / 1e6)} MB)`); await cliente.pide('bajar', +id); await avisarUi(id, 'pregunta', { tipo: 'ProcessingShaderCache', det: 'bajando', datos: {} });
      let ult = -1, t = Date.now(); while (previa === q && !q.fin && g && g.falta){ if (g.hecho !== ult){ ult = g.hecho; t = Date.now(); } else if (Date.now() - t > 9e4){ registro.anotar(`juego ${id}: los sombreadores no avanzan; se abre sin ellos`); break; } if (g.total) await avisarUi(id, 'avance', { tipo: 'Shader', pc: Math.min(100, Math.floor(g.hecho * 100 / g.total)) }); await pausa(500); g = await mira(); }
      if (previa !== q) return false; await avisarUi(id, 'respondida');
    }
    return q.fin !== 'no';
  } finally { if (previa === q) previa = null; }
}
async function jugar(id, url){
  await alDiaJuegos([id], !modo.enlace);
  if (modo.enlace){
    const r = await Promise.race([cliente.asegurar(), new Promise(q => setTimeout(q, 60000, { ok: false, error: 'tarda' }))]);
    if (r.ok && await cliente.dentro(+id, 45000)){
      await alDiaJuegos([id]); if (!await graficosAntes(id)) return true;
      const n = await cliente.pide('limpiar', +id); if (n) registro.anotar(`juego ${id}: había ${n} intento${n > 1 ? 's' : ''} sin terminar en Steam; se cancela`);
      colaJ = []; idJ = id; accJ = 0; partida.seguir(id, puente); await partida.preparada(); if (await cliente.pide('jugar', +id) === true) return true; partida.parar();
    }
    registro.anotar(`juego ${id}: sin conexión con Steam (${r.error || 'sesión'}); se abre de la forma normal`); idJ = '';
  }
  partida.seguir(id); await partida.preparada();
  /* Con Steam cerrado se abre en segundo plano, sin su ventana principal */
  if (lib.root && !vivo() && (app.isPackaged || !process.env.LAUNCHER_REGISTRO) && await correrSteam(orden(lib.root), '-silent', url)) return true;
  const ok = await lanzar(url); if (!ok) partida.parar(); return ok;
}
/* ===== Mandos y botón Home ===== */
/* Con un mando conectado, el puntero no se ve sobre el juego hasta que se use el ratón o el teclado */
const puntero = on => ayudante.puntero(on && mandos.lista().length > 0);
const alUi = (canal, d) => { if (listo && win && !win.isDestroyed()) win.webContents.send(canal, d); };
/* En las pruebas, los mandos salen de una carpeta */
const prueba = !app.isPackaged && process.env.LAUNCHER_MANDOS;
/* Mantener el botón central acepta el aviso que se esté viendo: la interfaz decide si tiene algo que aceptar */
const apretar = on => { alUi('home', { pulsa: on }); if (avisos.activo) avisos.ejecutar(`apretarAviso(${!!on})`); };
const mandos = crearMandos({ anotar: registro.anotar, alPulsar: () => { apretar(true); if (!menu.reteniendo) antesDeSteam().catch(e => registro.anotar('botón: ' + e.message)); }, alSoltar: () => apretar(false), alMantener: () => { apretar(false); if (avisos.activo) avisos.ejecutar('cerrarAviso(true)'); if (!menu.reteniendo) alUi('home', { mantener: true }); }, alHome: () => { if (!menu.reteniendo) home().catch(e => registro.anotar('home: ' + e.message)); }, alUsar: m => { usa(m.central ? 'mando' : 'teclado', m.central ? casaOk(m.marca) : undefined); ayudante.mando(); },
  alCambiar: (evento, mando, lista) => {
    alUi('mandos', { evento, mando, lista }); if (!lista.length) usa('teclado'); if (partida.id && evento !== 'bateria') puntero(true);
    /* Con el juego delante lo dibuja el launcher encima; con otro programa, el escritorio */
    if (evento === 'nivel' && mando.bat.n < 2 && win && !win.isDestroyed() && !win.isFocused() && !partida.id && Notification.isSupported()) new Notification({ title: mando.nombre, body: mando.bat.n ? tx('Batería al {0} % de su capacidad', mando.bat.pc ?? 10) : tx('Está a punto de agotarse'), urgency: 'critical', silent: true, icon: path.join(UI, 'img/icono.png') }).show();
  }, ...(prueba ? { dev: path.join(prueba, 'dev'), sys: path.join(prueba, 'sys'), cada: 500, repaso: 500 } : {}) });
let foto = null, soltadoH = 0, homeVa = false, guardia = 0, pulsado = null, sinFoco = 0; const pausa = ms => new Promise(r => setTimeout(r, ms));
/* En cuanto baja el botón se anota qué había delante, antes de que Steam reaccione, y se retira lo que Steam abra con esa pulsación */
async function antesDeSteam(){
  if (!win || win.isDestroyed()) return; const mio = win.isFocused() || Date.now() - sinFoco < 400, q = pulsado = { mio, t: Date.now() };
  q.listo = (async () => { const l = (await ventanas.lista()) || []; q.steam = l.map(v => v.id); q.juego = !mio && await partida.delante(q.steam); })(); await q.listo;
  if (!mio && !q.juego) return; const mi = ++guardia;
  const n = await ventanas.contener({ antes: q.steam, seguir: () => mi === guardia && !!win && !win.isDestroyed(), quitar: () => lanzar('steam://close/bigpicture'),
    vuelve: async () => { if (!mio){ if (partida.ventana && !win.isFocused()) await ventanas.activar(partida.ventana); return; } if (win.isFocused()) return; await ventanas.propia(win.getTitle()); await pausa(120); if (mi === guardia && !win.isFocused()) win.focus(); } });
  if (n) registro.anotar(`botón central: Steam retirado (${n})`);
}
/* ===== Menú Home encima del juego: el juego sigue en marcha y con el foco; los mandos se retienen para que solo muevan el menú ===== */
const menu = crearLienzo({ BrowserWindow, pagina: 'app://launcher/sobre.html', mandos: prueba ? path.join(prueba, 'dev') : '/dev/input', anotar: registro.anotar, alTecla: (k, v, teclado) => {
  if (teclado) usa('teclado'); if (k === 'k'){ if (v) alUi('home', { teclado: true }); return; } if (teclado){ alUi('tecla', { k, v, teclado }); return; }
  if (k === 'h'){ if (v) abajoH = Date.now(); else { if (abajoH && Date.now() - abajoH < 900) alUi('home', {}); abajoH = 0; } return; } ayudante.mando(); alUi('tecla', { k, v }); } });
let sobre = false, visto = false, menuT = null, abajoH = 0;
async function abrirSobre(teclado){
  if (!await menu.preparar(partida.ventana)) return false; if (!await menu.retener(2)){ registro.anotar('menú Home: no se pueden retener los mandos ni el teclado'); return false; }
  sobre = true; visto = false; win.webContents.setBackgroundThrottling(false); await menu.ejecutar('despejar()'); await menu.negro(false, 1); alUi('home', { juego: partida.id, sobre: true, teclado }); return true;
}
async function quitarSobre(ms){ if (!sobre) return; sobre = false; soltadoH = Date.now(); menu.soltarTeclado(); if (!(win.isFocused() && partida.id)) menu.retener(false); await menu.fundir(0, ms); menu.ejecutar('despejar()'); if (!win.isDestroyed()) win.webContents.setBackgroundThrottling(true); }
const traer = async () => { if (await ventanas.propia(win.getTitle()) === null) return false; await pausa(160); return win.isFocused(); };
async function alLauncher(){ await partida.apartar({ traer }); if (!win.isFocused()){ await pausa(350); if (!win.isFocused()){ if (win.isMinimized()) win.restore(); win.focus(); } } }
/* El negro del menú se queda puesto hasta que el launcher está delante y ha dibujado. Mientras, la ventana del juego no se ve: el escritorio
   anima su salida y la enseñaba por encima */
async function esconder(ir){ const v = partida.ventana; await menu.ver(v, false); try { await ir(); await pausa(260); } finally { setTimeout(() => menu.ver(v, true), 700); } }
/* Lo que pide la interfaz: pinta (contenido del menú) · cierra (volver al juego) · ir (pasar al launcher, con un fundido a negro que tapa el cambio de ventana) */
async function conSobre(que, v){
  if (!sobre) return false;
  if (que === 'pinta'){ if (typeof v !== 'string' || v.length > 2e6) return false; await menu.ejecutar(`ponerHome(${JSON.stringify(v)})`); if (sobre && !visto){ visto = true; await pausa(60); if (sobre) menu.fundir(256, 170); } return true; }
  if (que === 'cierra'){ guardia++; ayudante.mando(); await quitarSobre(160); return true; }
  if (que === 'ir'){ guardia++; await menu.negro(true, 150); await esconder(alLauncher); await quitarSobre(260); return true; }
  return false;
}
/* Un toque del botón. En el launcher solo abre o cierra el menú; con el juego delante se dibuja encima de él */
async function home(teclado = false){
  if (!win || win.isDestroyed() || homeVa || sobre || Date.now() - soltadoH < 250) return; const q = pulsado && Date.now() - pulsado.t < 2000 ? pulsado : null; pulsado = null; if (q) await q.listo; if (q ? q.mio : win.isFocused()){ alUi('home', { teclado }); return; }
  homeVa = true;
  try {
    /* También sirve para un juego abierto directamente desde Steam */
    if (!partida.id){ const j = enMarcha(); if (!j || !paquete().juegos.some(g => g.id === j)) return; partida.seguir(j); await pausa(900); }
    if (!(q && q.juego) && !await partida.delante()) return; if (await abrirSobre(teclado)) return;
    /* Si no se puede dibujar encima, se guarda la imagen del juego y el menú sale en el launcher */
    const c = await ayudante.captura(partida.ventana); foto = null;
    if (c) try { foto = { t: Date.now(), b: nativeImage.createFromBitmap(c.datos, { width: c.ancho, height: c.alto }).toJPEG(88) }; } catch { /* se verá el arte del juego */ }
    alUi('home', { juego: partida.id, foto: foto ? `foto?t=${foto.t}` : '', teclado }); await pausa(60); await alLauncher();
  } finally { homeVa = false; }
}
/* Lo que se puede hacer con el juego abierto desde la interfaz. Al volver, un fundido tapa el momento en que el juego recupera la pantalla completa */
async function conJuego(que){
  if (que === 'cerrar') return partida.cerrar();
  /* Del juego al launcher sin pasar por el menú, por ejemplo al aceptar un aviso */
  if (que === 'salir'){ if (win.isFocused()) return true; if (!partida.id){ if (win.isMinimized()) win.restore(); win.focus(); return true; } guardia++; const m = await menu.preparar(''); if (m){ await menu.negro(true, 1); await menu.fundir(256, 150); } await esconder(alLauncher); if (m){ await menu.fundir(0, 240); await menu.negro(false, 1); } return true; }
  if (que !== 'volver') return false; guardia++; menu.retener(false);
  const m = await menu.preparar(''); if (m){ await menu.negro(true, 1); await menu.fundir(256, 130); } const r = await partida.volver();
  if (m){ if (r){ await menu.llena(partida.ventana, 1600); await pausa(90); } await menu.fundir(0, 220); await menu.negro(false, 1); } if (r) ayudante.mando(); return r;
}
const archivoLocal = () => path.join(lib.root || '/', 'userdata', lib.account ? lib.account.id32 : '0', 'config/localconfig.vdf');
const guia = crearGuia({ archivo: archivoLocal, anotar: registro.anotar, sistema: { vivo, jugando, correr: correrSteam }, cmd: () => orden(lib.root) });
/* ===== Idioma y mando de los juegos ===== */
const configurador = crearConfigurador({ lib: () => lib, archivoLocal, copias: path.join(app.getPath('userData'), 'copias-steam'), anotar: registro.anotar, sistema: { vivo, jugando, orden, correr: correrSteam } });
const archivoIdi = () => datos('idioma.json');
/* Al arrancar: el que se eligió o, la primera vez, el de Steam o el del sistema */
function leerIdioma(){ const g = leer(archivoIdi()); idioma.poner(g && idioma.existe(g.id) ? g.id : idioma.inicial(configurador.steam())); }
const anotaIdi = o => { try { guardar(archivoIdi(), JSON.stringify({ ...leer(archivoIdi()), ...o })); } catch { /* se volverá a preguntar */ } };
const suyoPropio = (id, v) => { try { const r = propio.poner(id, v, { root: lib.root, dirs: lib.dirs, copias: path.join(app.getPath('userData'), 'copias-steam') }); if (r === 'puesto') registro.anotar(`juego ${id}: idioma ${v} puesto en su propio archivo`); } catch (e) { registro.anotar(`juego ${id}: su archivo de idioma no se pudo cambiar (${e.code || e.message})`); } };
/* Cada juego nuevo recibe una vez el idioma y el mando elegidos, se haya instalado desde donde se haya instalado y esté Steam abierto o cerrado.
   hechos: { id: idioma } que ya se le puso, y suyos, los que lo tienen en su propio archivo; desde entonces manda lo que elija el usuario. reiniciar: con Steam abierto y sin conexión, se permite cerrarlo un momento */
const puestos = new Set(); let colaI = Promise.resolve(), instA = null;
function alDiaJuegos(ids, reiniciar = false){ return colaI = colaI.then(() => alDia(ids, reiniciar)).catch(e => registro.anotar('idioma de los juegos: ' + e.message)); }
async function alDia(ids = lib.games.filter(g => g.installed).map(g => g.id), reiniciar){
  const g = leer(archivoIdi()); if (!g || !lib.root || (!g.juegos && !g.mando)) return; let hechos = g.hechos;
  /* Primera vez con esta versión: lo que ya está puesto se respeta. El inglés no: es lo que Steam deja cuando nadie elige */
  if (!hechos){ hechos = {}; for (const { id } of lib.games){ const j = configurador.juego(id); if (j && j.idioma && !propio.PROPIOS[id] && (j.idioma !== 'english' || idioma.id === 'english')) hechos[id] = j.idioma; } anotaIdi({ hechos }); }
  const falta = {}; for (const id of ids){
    if (puestos.has(id)) continue; const j = configurador.juego(id), o = {}; if (!j) continue; if (g.juegos && (!hechos[id] || !j.idioma)){ o.quiere = configurador.mejorDe(id, idioma.id); if (j.idioma !== o.quiere) o.idioma = o.quiere; } if (g.mando && j.mando === '1' && !(g.propios || {})[id]) o.mando = '2'; if (Object.keys(o).length) falta[id] = o; else puestos.add(id);
  }
  const cambia = Object.fromEntries(Object.entries(falta).filter(([, o]) => o.idioma || o.mando)), mal = new Set();
  if (Object.keys(cambia).length){
    if (!vivo()){ if (configurador.aplicar({ juegos: cambia }).fallos) Object.keys(cambia).forEach(x => mal.add(x)); }
    else if (cliente.listo){ for (const [id, o] of Object.entries(cambia)){ const ok = await cliente.pide('ponerJuego', +id, { idioma: o.idioma || '', mando: o.mando || '' }) === true; registro.anotar(`juego ${id}: ${[o.idioma, o.mando && 'Steam Input'].filter(Boolean).join(' y ')}: ${ok ? 'puesto con Steam abierto' : 'Steam no lo confirma'}`); if (!ok) mal.add(id); } }
    else if (reiniciar && !jugando() && !lib.games.some(x => !x.installed)){ if (!(await configurador.poner({ juegos: cambia })).ok) Object.keys(cambia).forEach(x => mal.add(x)); }
    else Object.keys(cambia).forEach(x => mal.add(x));
  }
  const n = {}, suyos = {}; for (const [id, o] of Object.entries(falta)){ if (o.quiere && propio.PROPIOS[id] && !(g.suyos || {})[id]){ suyoPropio(id, o.quiere); suyos[id] = 1; } if (mal.has(id)) continue; puestos.add(id); if (o.quiere) n[id] = o.quiere; }
  if (Object.keys(n).length || Object.keys(suyos).length) anotaIdi({ hechos: { ...(leer(archivoIdi()) || {}).hechos, ...n }, suyos: { ...g.suyos, ...suyos } });
}
/* Al terminar una instalación, o al desaparecer un juego */
function nuevosInstalados(){
  const l = lib.games.filter(g => g.installed).map(g => g.id), a = instA; instA = new Set(l); if (!a || !listo) return; const h = (leer(archivoIdi()) || {}).hechos;
  const fuera = [...a].filter(id => !instA.has(id) && !lib.games.some(g => g.id === id)); if (fuera.length && h){ const q = { ...h }, s = { ...(leer(archivoIdi()) || {}).suyos }; for (const id of fuera){ delete q[id]; delete s[id]; puestos.delete(id); } anotaIdi({ hechos: q, suyos: s }); }
  const n = l.filter(id => !a.has(id)); if (n.length && !jugando()) alDiaJuegos(n);
}
async function conIdioma(que, v){
  const g = leer(archivoIdi()) || {}, anota = anotaIdi;
  if (que === 'estado') return { id: idioma.id, lista: idioma.LISTA.map(({ id, nombre }) => [id, nombre, idioma.traducido(id)]), steam: configurador.steam(), elegido: !!g.id, mando: !!g.mando };
  if (que === 'recargar'){ win.webContents.reload(); return true; }
  if (que === 'juego') return APPID.test(String(v)) ? configurador.juego(String(v)) : null;
  if (que === 'ponerJuego'){ const id = String(v && v.id), o = {}; if (!APPID.test(id)) return { ok: false, error: 'datos' }; if (idioma.existe(v.idioma)) o.idioma = v.idioma; if (/^[012]$/.test(v.mando || '')) o.mando = v.mando; const r = await configurador.poner({ juegos: { [id]: o } }); if (!r.ok) return r; if (o.idioma) suyoPropio(id, o.idioma); puestos.add(id); anota({ ...(o.mando ? { propios: { ...g.propios, [id]: o.mando } } : {}), ...(o.idioma ? { hechos: { ...g.hechos, [id]: o.idioma } } : {}) }); return r; }
  if (que !== 'poner' || !v || !idioma.existe(v.id)) return { ok: false, error: 'datos' };
  /* Primero Steam y los juegos: si no se puede, el launcher tampoco cambia */
  let r = { ok: true, juegos: 0 }; if (v.steam && lib.root) r = await configurador.poner({ idioma: v.id, mando: !!v.mando }); if (!r.ok) return r; const hechos = {}; if (v.steam && lib.root) for (const x of lib.games) if (x.installed){ const m = configurador.mejorDe(x.id, v.id); suyoPropio(x.id, m); hechos[x.id] = m; } puestos.clear();
  anota({ id: v.id, ...(v.steam ? { hechos: { ...g.hechos, ...hechos } } : {}), ...(v.steam ? { juegos: true } : {}), ...(v.mando === undefined ? {} : { mando: !!v.mando }) }); const otro = v.id !== idioma.id; idioma.poner(v.id);
  if (otro){ api.otroIdioma(); tienda.otroIdioma(); avisos.cerrar(); menu.cerrar(); cliente.pide('idioma', v.id); if (api.conectada) setTimeout(() => sincronizar(false), 1500); } revisar(); return { ...r, otro };
}
/* Antes de apagar se cierran el juego y Steam, para que las partidas guardadas lleguen a la nube y nada quede a medias */
async function apagar(){
  if (partida.id) await partida.cerrar({ amable: 8000, firme: 2000 });
  if (vivo() && lib.root && (app.isPackaged || !process.env.LAUNCHER_REGISTRO)){ await correr(orden(lib.root), '-shutdown'); const t = Date.now(); while (vivo() && Date.now() - t < 20000) await new Promise(r => setTimeout(r, 300)); }
  return energia.apagar();
}
/* Respuesta del usuario cuando Steam espera algo: ver su ventana o no seguir */
async function responder(que, v){
  if (previa && !previa.fin && que !== 'ver'){ previa.fin = que === 'si' ? 'omitir' : 'no'; return true; }
  if (que === 'si') return partida.contestar(String(v).slice(0, 60));
  /* Si no se puede cancelar desde aquí, se enseña Steam para hacerlo allí: dejarlo a medias impediría abrir el juego después */
  if (que === 'no') return await partida.descartar() || (alSteam('steam://open/main'), 'steam');
  if (cliente.listo && partida.puente){ await partida.enSteam(); return alSteam('steam://open/main'); }
  return await partida.mostrar() || alSteam('steam://open/main');
}
/* Abre algo en Steam y trae su ventana al frente, esté cerrada, minimizada o detrás */
let turnoV = 0;
async function alSteam(url, dialogo){
  partida.dejarVer(); const mi = ++turnoV, antes = await ventanas.lista(); if (!await lanzar(url)) return false;
  if (antes) ventanas.alFrente({ antes, dialogo, abrir: () => lanzar('steam://open/main'), seguir: () => mi === turnoV && !!win && !win.isDestroyed() && win.isFocused() }).catch(() => {});
  return true;
}
async function lanzar(url){
  if (!app.isPackaged && process.env.LAUNCHER_REGISTRO){ fs.appendFileSync(process.env.LAUNCHER_REGISTRO, url + '\n'); return true; }   /* solo para las pruebas */
  try { await shell.openExternal(url); return true; }
  catch {
    return soltar(['steam', url]);
  }
}

/* ===== Instalación con la ventana propia ===== */
const archivoAtajos = () => datos('atajos.json'), porQuitar = new Set();
async function iconoDe(id){
  try {
    const im = nativeImage.createFromBuffer(Buffer.from(await (await arte(id, 'portada')).arrayBuffer())); if (im.isEmpty()) return '';
    const { width: w, height: h } = im.getSize(), l = Math.min(w, h), f = datos('iconos', id + '.png'); fs.mkdirSync(datos('iconos'), { recursive: true });
    fs.writeFileSync(f, im.crop({ x: Math.floor((w - l) / 2), y: Math.floor((h - l) * .3), width: l, height: l }).resize({ width: 256, height: 256 }).toPNG()); return f;
  } catch { return ''; }
}
async function instalar(id, o){
  id = String(id); if (!APPID.test(id) || !o || typeof o !== 'object') return { ok: false, error: 'datos' };
  const g = api.juegos().find(x => x.id === id), nombre = g ? g.name : 'Juego ' + id, r = await instalador.instalar(id, { carpeta: Math.max(0, Math.floor(+o.carpeta) || 0), nombre, licencia: o.licencia === true }); revisar();
  if (r.ok && (o.escritorio || o.menu)){
    const l = crearAtajos({ id, nombre: (lib.games.find(x => x.id === id) || {}).name || nombre, cmd: orden(lib.root), icono: await iconoDe(id), escritorio: o.escritorio && app.getPath('desktop'), menu: o.menu && path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local/share'), 'applications') });
    if (l.length) try { guardar(archivoAtajos(), JSON.stringify({ ...leer(archivoAtajos()), [id]: l })); } catch { /* solo afecta a su limpieza */ }
  }
  return r;
}
async function cancelar(id){ if (!APPID.test(String(id))) return { ok: false, error: 'datos' }; const r = await instalador.cancelar(String(id)); if (r.ok) porQuitar.add(String(id)); revisar(); return r; }
/* Al desinstalar desde el launcher se borran los accesos directos que él mismo creó */
function quitarAtajos(){
  for (const id of porQuitar){
    if (!lib.found || lib.games.some(g => g.id === id)) continue; porQuitar.delete(id); const a = leer(archivoAtajos()) || {}; if (!a[id]) continue;
    for (const f of a[id]) try { if (fs.readFileSync(f, 'utf8').includes(`rungameid/${id}\n`)) fs.unlinkSync(f); } catch { /* ya no está */ }
    delete a[id]; try { guardar(archivoAtajos(), JSON.stringify(a)); } catch { /* se reintentará */ }
  }
}

/* ===== Lista de deseos ===== */
const miId = () => (lib.account && lib.account.id64) || (leerClave() || {}).id || '';
async function deseo(id, poner){
  if (!APPID.test(String(id))) return { ok: false, error: 'rechazo' };
  const r = await sesion.deseo(String(id), !!poner); if (r.ok) api.ponerDeseo(String(id), !!poner); return r;
}

async function ordenarDeseos(l){
  const hay = new Set(api.deseos()); if (!Array.isArray(l) || !l.length || l.length > 2000 || !l.every(x => hay.has(x)) || new Set(l).size !== l.length) return { ok: false, error: 'rechazo' };
  const r = await sesion.ordenar(l); if (r.ok) api.ordenarDeseos(l); return r;
}

/* ===== Foto de perfil: la elige y la confirma el usuario en la interfaz; se envía con su sesión de Steam ===== */
async function ponerFoto(t){
  if (!api.conectada) return { ok: false, error: 'cuenta' }; const m = typeof t === 'string' && t.length < 1.4e6 && t.match(/^data:image\/jpeg;base64,([\w+/=]+)$/); if (!m) return { ok: false, error: 'formato' };
  const b = Buffer.from(m[1], 'base64'); if (b.length > 1048576 || nativeImage.createFromBuffer(b).isEmpty()) return { ok: false, error: 'formato' }; const s = await sesion.leer().catch(() => null); if (s && miId() && s.id !== miId()) return { ok: false, error: 'sesion' };
  const r = await sesion.avatar(b); registro.anotar(`foto de perfil: ${r.ok ? 'cambiada' : r.error}`); if (r.ok && r.foto){ try { fs.mkdirSync(datos('imagenes'), { recursive: true }); fs.writeFileSync(datos('imagenes', 'perfil_' + r.foto + '.jpg'), b); } catch { /* se descargará */ } api.ponerRetrato(r.foto); enviar(); } return r;
}

/* ===== Informe de problemas: se copia al portapapeles, nada se envía ===== */
async function textoInforme(lineas){
  const ap = path.join(lib.root || '/', 'appcache'), hay = f => fs.existsSync(path.join(ap, f)); let n = 0; try { n = fs.readdirSync(path.join(ap, 'appinfo')).length; } catch { /* formato antiguo */ }
  let so = ''; try { so = (fs.readFileSync('/etc/os-release', 'utf8').match(/^PRETTY_NAME="?([^"\n]+)/m) || [])[1]; } catch { /* sin datos */ }
  return [`Launcher ${app.getVersion()} (${formato.tipo || 'sin instalar'}${process.env.LAUNCHER_SIN_AISLAR ? ', sin aislamiento' : ''}${process.env.LAUNCHER_RESERVA ? ', con bibliotecas de reserva' : ''}) · Electron ${process.versions.electron}`, `Sistema: ${so} · ${process.env.XDG_CURRENT_DESKTOP || '?'} · ${process.env.XDG_SESSION_TYPE || '?'}`,
    `Steam: ${lib.found ? /flatpak|\.var\/app/.test(lib.root) ? 'flatpak' : /snap/.test(lib.root) ? 'snap' : 'nativo' : 'no encontrado'} · bibliotecas: ${lib.dirs.length} · appinfo: ${n ? n + ' archivos' : hay('appinfo.vdf') ? 'un archivo' : 'no hay'}`,
    `API: ${api.conectada ? 'conectada' : 'sin conectar'}${api.datos().error ? ' (' + api.datos().error + ')' : ''} · familia: ${familiaE || '-'}`, `Idioma: launcher ${idioma.id} · Steam ${configurador.steam() || '-'} · sistema ${process.env.LANG || '-'}`, `Juegos (idioma, Steam Input): ${lib.games.map(g => { const j = configurador.juego(g.id) || {}; return `${g.id} ${j.idioma || '-'} ${j.mando || '-'}`; }).join(' · ')}`, '', `Conexión con Steam: ${modo.enlace ? cliente.estado : 'desactivada'}`, '', registro.ultimas(lineas), await diagnostico(lib.root).catch(() => '')].join('\n').replaceAll(os.homedir(), '~');
}
/* Copiado al portapapeles, o en un archivo de Descargas con todo el registro */
async function informe(que){
  if (que !== 'guardar'){ clipboard.writeText(await textoInforme(80)); return true; }
  try {
    const d = app.getPath('downloads'), h = new Date(), p = n => String(n).padStart(2, '0'), n = `registro-launcher-${app.getVersion()}-${h.getFullYear()}${p(h.getMonth() + 1)}${p(h.getDate())}-${p(h.getHours())}${p(h.getMinutes())}${p(h.getSeconds())}.txt`;
    const t = await textoInforme(5000); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, n), t, { mode: 0o600 }); return { ok: true, archivo: n, carpeta: path.basename(d) };
  } catch (e) { registro.anotar('exportar el registro: ' + e.code); return { ok: false }; }
}
/* Lo que se mira con «--comprobar» */
async function probar(){
  const { orden: o } = require('./ventanas'), si = async (...a) => await o(...a) !== null, gl = await win.webContents.executeJavaScript(`(() => { const g = document.createElement('canvas').getContext('webgl'); return g ? 'sí' : 'no'; })()`).catch(() => '?');
  comprobado(true, { formato: formato.tipo, aislada: !app.commandLine.hasSwitch('no-sandbox'), reserva: (process.env.LAUNCHER_RESERVA || '').split(':').filter(Boolean).map(x => path.basename(x)), xprop: await si('xprop', '-root', '_NET_SUPPORTED'), xdotool: await si('xdotool', 'getdisplaygeometry'), wmctrl: await si('wmctrl', '-h'), ayudante: await si(require('./ayudante').rutaDe(), 'aislado') ? 'aislado' : 'sin aislar', webgl: gl, steam: lib.found, interfaz: await win.webContents.executeJavaScript('document.title + " " + document.querySelectorAll("button").length') });
}


/* Tras actualizar se abre la versión nueva. Con un juego en marcha no: se quedaría sin su menú a mitad de partida */
function reiniciar(){ if (partida.id || !app.isPackaged) return false; registro.anotar('se reinicia para usar la versión nueva'); if (formato.tipo === 'appimage') soltar(alCerrar(formato.orden)); else app.relaunch(); app.quit(); return true; }
/* Versiones nuevas: se miran al abrir y cada pocas horas, nunca con un juego en marcha */
let nuevas = null; const CADA = 3 * 36e5;
function crearNuevas(){
  const prueba = !app.isPackaged && process.env.LAUNCHER_APPIMAGE;
  nuevas = crearActualizar({ version: () => app.getVersion(), tipo: prueba ? 'appimage' : formato.tipo, propio: prueba || formato.propio, dir: app.getPath('userData'), pedir: (u, o) => net.fetch(u, o), avisar: e => alUi('version', e), anotar: registro.anotar });
  const mira = () => { if (!nuevas.estado().tipo) return; const libre = !partida.id && !jugando(); if (libre) nuevas.sola().catch(e => registro.anotar('actualizaciones: ' + e.message)); setTimeout(mira, libre ? CADA : 6e5); };
  setTimeout(mira, prueba ? 1500 : 15000);
}

/* ===== Abrir al iniciar sesión (estándar XDG) ===== */
const autoFile = () => path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'autostart/launcher-videojuegos.desktop');
function autoinicio(on){
  if (on === undefined) return fs.existsSync(autoFile());
  if (!on){ fs.rmSync(autoFile(), { force: true }); return false; }
  const q = s => `"${s.replace(/(["\\`$])/g, '\\$1')}"`, cmd = q(formato.orden[0]) + (app.isPackaged ? '' : ' ' + q(app.getAppPath()));
  fs.mkdirSync(path.dirname(autoFile()), { recursive: true });
  fs.writeFileSync(autoFile(), `[Desktop Entry]\nType=Application\nName=Launcher de videojuegos\nExec=${cmd}\n`);
  return true;
}

/* ===== Ventana ===== */
const deUi = e => !!e.senderFrame && e.senderFrame.url.startsWith('app://launcher/');
const canal = (n, f) => ipcMain.handle(n, (e, ...a) => { if (!deUi(e)) throw new Error('origen no permitido'); return f(...a); });
const mostrar = () => { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); };
function crearVentana(){
  const v = leer(datos('ventana.json')) || {};
  win = new BrowserWindow({ width: v.width || 1280, height: v.height || 800, minWidth: 960, minHeight: 600, show: false,
    backgroundColor: '#000000', title: 'Launcher de videojuegos', icon: path.join(UI, 'img/icono.png'),
    webPreferences: { preload: path.join(__dirname, '../preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  if (v.max) win.maximize(); if (v.full) win.setFullScreen(true);
  /* La ventana aparece cuando la interfaz avisa de que ya está dibujada: antes se veía un instante la cabecera sin preparar */
  setTimeout(mostrar, 5000);
  win.on('closed', () => { avisos.cerrar(); menu.cerrar(); }); win.on('close', () => { try { guardar(datos('ventana.json'), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized(), full: win.isFullScreen() })); } catch { /* no impide cerrar */ } });
  /* Con un juego en segundo plano, el mando solo mueve lo que está delante */
  win.on('focus', () => { revisar(); alVolver(); if (partida.id && partida.ventana && !sobre) menu.retener(1); }); win.on('blur', () => { sinFoco = Date.now(); if (!sobre && partida.id) menu.retener(false); });
  let fallos = 0; win.webContents.on('console-message', d => { if (d.level === 'error' && ++fallos <= 40) registro.anotar(`interfaz: ${d.message} (${path.basename(String(d.sourceId || ''))}:${d.lineNumber})`); });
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
let saliendo = false;
app.on('before-quit', e => {
  /* Antes de salir, Steam vuelve a mostrar sus ventanas y avisos */
  if (!saliendo && cliente.listo){ saliendo = true; e.preventDefault(); cliente.soltar().finally(() => app.quit()); return; }
  partida.parar(); mandos.parar(); avisos.cerrar(); menu.cerrar(); ayudante.cerrar(); if (api && api.conectada) api.guardar(); });
app.whenReady().then(() => {
  /* Solo para las pruebas: un servidor local en lugar de Steam */
  if (!app.isPackaged && process.env.LAUNCHER_API){ const f = net.fetch.bind(net), base = process.env.LAUNCHER_API; net.fetch = (u, o) => f(/^https:/.test(u) ? base + '/' + u.slice(8) : u, o); }
  Menu.setApplicationMenu(null); lib = steam.scan(); leerIdioma();
  protocol.handle('app', atender); session.fromPartition(PARTICION).protocol.handle('app', atender);
  tienda = crearTienda({ dir: app.getPath('userData'), pedir: u => net.fetch(u, { signal: AbortSignal.timeout(12000) }), espera: !app.isPackaged && process.env.LAUNCHER_API ? 0 : 1700 });
  fs.rmSync(datos('estado-ejemplo.json'), { force: true });      /* resto de la versión de prueba */
  limpiarTienda();
  copia = crearCopia({ propia: path.join(app.getPath('documents'), 'Launcher de videojuegos'), archivo: datos('copia.json') });
  setInterval(() => { if (copia.mal) api.copiar(); }, 10 * 6e4);
  api = crearApi({ copia, dir: app.getPath('userData'), pedir: u => net.fetch(u, { signal: AbortSignal.timeout(15000) }), avisar: enviar, locales: id => logrosLocales(lib.root, id) });
  canal('idioma', conIdioma);
  registro.abrir(app.getPath('userData')); registro.anotar(`abre ${app.getVersion()}`);
  tamanos = crearTamanos({ dir: app.getPath('userData'), avisar: enviar }); fondos = crearFondos({ dir: app.getPath('userData') });
  let b = null; energia = crearEnergia({ descargas: () => lib.games.filter(g => !g.installed), bloqueo: { poner: () => { b = powerSaveBlocker.start('prevent-app-suspension'); }, quitar: () => { if (b !== null) powerSaveBlocker.stop(b); b = null; } }, anotar: registro.anotar,
    ...(!app.isPackaged && process.env.LAUNCHER_REGISTRO ? { correr: async (c, a) => { fs.appendFileSync(process.env.LAUNCHER_REGISTRO, `${c} ${a.join(' ')}\n`); return { ok: true, t: '(true,)' }; }, paso: 1000 } : {}) });   /* en las pruebas solo se anota */
  sesion = crearSesion({ ses: session.fromPartition('persist:steam'), BrowserWindow, padre: () => win, externo: u => { if (/^https:\/\//.test(u)) shell.openExternal(u); }, base: !app.isPackaged && process.env.LAUNCHER_API || '' });
  cuadros = crearCuadros({ dir: datos('cuadros'), clave: leerSg, anotar: registro.anotar, pedir: (u, o) => net.fetch(u, { ...o, signal: AbortSignal.timeout(12000) }), encoger: b => { const i = nativeImage.createFromBuffer(b); if (i.isEmpty()) return null; const { width: w, height: h } = i.getSize(), l = Math.min(w, h); return (w === h ? i : i.crop({ x: (w - l) >> 1, y: (h - l) >> 1, width: l, height: l })).resize({ width: 192, height: 192, quality: 'best' }).toJPEG(88); } });
  canal('cuadro', (id, t) => t === undefined ? cuadros.cual(String(id)) : cuadros.poner(String(id), t)); canal('cuadroClave', cuadroClave);
  crearNuevas(); if (app.isPackaged && formato.tipo === 'appimage' && !comprobado && autoinicio()) autoinicio(true);      /* si se movió el AppImage, el arranque automático lo sigue */
  canal('actualizar', que => que === 'estado' ? nuevas.estado() : que === 'buscar' ? nuevas.sola() : que === 'instalar' ? nuevas.instalar() : que === 'reiniciar' ? reiniciar() : { ok: false });
  carrito = crearCarrito({ sesion, tienda, anotar: registro.anotar }); canal('carrito', carro); canal('dlc', dlc);
  canal('conectar', conectar); canal('desconectar', desconectar);
  canal('sincronizar', () => { sincronizar(true); return true; });
  canal('amigos', () => { api.amigos(); return true; });
  canal('inicio', async () => {
    escanear(); vigilar(); reconectar(); listo = true; await alDiaJuegos(); if (memo().enlace && !modo.enlace) enlace('on').catch(() => {});      /* antes incluso de entrar en el perfil */
    const p = paquete(); ultimo = JSON.stringify({ ...p, disco: null }); if (lib.games.some(g => !g.installed)) reloj = setTimeout(revisar, 4000);
    return { ...p, idioma: await conIdioma('estado'), estado: leer(archivoEstado()), autoinicio: autoinicio() };
  });
  canal('tienda', pedirTienda);
  canal('imagenes', () => imagenes.buscar([app.getPath('pictures'), app.getPath('downloads')]));
  ipcMain.on('lista', e => { if (!deUi(e)) return; if (comprobado) return probar(); mostrar(); mandos.empezar(); alUi('mandos', { evento: 'inicio', lista: mandos.lista() }); const j = !partida.id && enMarcha(); if (j) partida.seguir(j); });
  canal('juego', conJuego); canal('volumen', v => v === undefined ? volumen.leer() : volumen.poner(v)); canal('sobre', conSobre); canal('avatar', ponerFoto); canal('seguirAviso', seguirAviso);
  canal('guia', on => on === undefined ? guia.estado() : guia.poner(!!on));
  const pin = crearPin({ archivo: datos('pin.json') }); canal('pin', (que, a, b) => que === 'hay' ? pin.hay() : que === 'probar' ? pin.probar(a) : que === 'poner' ? pin.poner(a, b) : { ok: false });
  canal('mandos', async () => { await mandos.medir(); return mandos.lista(); });
  canal('copia', async que => {
    if (que === 'elegir'){ const r = await dialog.showOpenDialog(win, { title: tx('Elegir dónde guardar la copia de tus trofeos'), defaultPath: copia.estado().carpeta, properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths[0]) return copia.estado(); copia.elegir(r.filePaths[0]); }
    if (que) { api.copiar(); if (que === 'elegir') enviar(); } return copia.estado();
  });
  canal('steam', accion); canal('responder', responder); canal('enlace', enlace); canal('pintarAviso', pintarAviso); canal('logro', (id, n) => APPID.test(String(id)) && typeof n === 'string' && api.conectada ? api.conseguido(String(id), n) : false);
  canal('instalacion', id => APPID.test(String(id)) ? instalador.preparar(String(id)) : null);
  canal('instalar', instalar);
  canal('deseo', deseo); canal('ordenarDeseos', ordenarDeseos); canal('cancelar', cancelar); canal('informe', informe);
  canal('energia', q => q === 'reposo' ? energia.reposo() : q === 'apagar' ? apagar() : { ok: false });
  canal('imagenPropia', (id, tipo, t) => t === null ? fondos.quitar(String(id), String(tipo)) : fondos.guardar(String(id), String(tipo), t));
  canal('fondos', () => fondos.wallpaperEngine(lib.dirs));
  /* Fondo en vídeo: null lo quita, un número elige uno de Wallpaper Engine y 'elegir' abre el selector del sistema */
  canal('fondoVideo', async q => {
    if (q === null) return fondos.ponerVideo(null);
    if (Number.isInteger(q)){ const w = fondos.deWe(q); return !!w && fondos.ponerVideo(w.v); }
    const r = await dialog.showOpenDialog(win, { title: tx('Elegir un vídeo de fondo'), properties: ['openFile'], filters: [{ name: tx('Vídeos'), extensions: ['mp4', 'webm', 'm4v'] }] }); return !r.canceled && fondos.ponerVideo(r.filePaths[0]);
  });
  /* Aviso del sistema, solo si el launcher no está a la vista */
  canal('notificar', (titulo, texto) => { if (win && !win.isDestroyed() && !win.isFocused() && Notification.isSupported()){ const n = new Notification({ title: String(titulo).slice(0, 80), body: String(texto).slice(0, 200), silent: true, icon: path.join(UI, 'img/icono.png') }); n.on('click', () => { if (win.isMinimized()) win.restore(); win.focus(); }); n.show(); } return true; });
  canal('sesion', async () => !!await sesion.activa());
  canal('entrar', async () => { const r = await sesion.entrar(miId()); if (r.ok) traerFamilia(true).then(() => enviar()); if (win && !win.isDestroyed()) win.focus(); return r; });
  canal('familia', async () => { await traerFamilia(true); enviar(); return familiaE; });
  canal('salir', () => sesion.salir().then(() => { familiaE = 'sesion'; api.quitarFamilia(); return true; }));
  canal('ficha', id => APPID.test(String(id)) ? tienda.ficha(String(id)) : null);
  canal('autoinicio', on => autoinicio(!!on));
  ipcMain.on('guardar', (e, t) => { if (deUi(e) && listo && typeof t === 'string' && t.length < 64e6) try { guardar(archivoEstado(), t); } catch (x) { console.error('No se pudo guardar el estado:', x.message); } });
  crearVentana();
});
