'use strict';
/* Lectura de Steam en el disco local. Solo lee. */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { parseVdf, dig, isObj } = require('./vdf');

const ID64 = 76561197960265728n;
/* Herramientas que Steam instala como si fueran juegos */
const TOOL = /^(Proton\b|Steam Linux Runtime|Steamworks Common Redistributables)/i;

const readVdf = f => { try { return parseVdf(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const real = p => { try { return fs.realpathSync(p); } catch { return null; } };

/* Instalación nativa (la del sistema: .deb, .rpm, Arch…), Flatpak y Snap. Al quitar una quedan a veces sus carpetas: va primero la que todavía se puede abrir */
const cual = r => /\/\.var\/app\/com\.valvesoftware\.Steam\//.test(r + '/') ? 'flatpak' : /\/snap\/steam\//.test(r) ? 'snap' : 'nativo';
function seAbre(r, home, { env = process.env, sis = '/' } = {}){
  const hay = f => fs.existsSync(f), en = (...p) => path.join(sis, ...p), t = cual(r);
  if (t === 'flatpak') return hay(en('var/lib/flatpak/app/com.valvesoftware.Steam')) || hay(path.join(home, '.local/share/flatpak/app/com.valvesoftware.Steam')); if (t === 'snap') return hay(en('snap/steam')) || hay(en('var/lib/snapd/snap/steam'));
  return [...(sis === '/' ? (env.PATH || '').split(':').filter(Boolean) : []), en('usr/bin'), en('usr/games'), en('usr/local/bin')].some(d => hay(path.join(d, 'steam')));
}
function steamRoots(home = os.homedir(), o){
  const c = ['.steam/steam', '.steam/root', '.local/share/Steam', '.steam/debian-installation',
    '.var/app/com.valvesoftware.Steam/.local/share/Steam', '.var/app/com.valvesoftware.Steam/data/Steam',
    'snap/steam/common/.local/share/Steam'];
  return [...new Set(c.map(p => real(path.join(home, p))).filter(p => p && fs.existsSync(path.join(p, 'steamapps'))))]
    .map(r => [r, seAbre(r, home, o)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}

/* Carpetas steamapps de todas las bibliotecas (varios discos) */
function libraryDirs(root){
  const v = readVdf(path.join(root, 'steamapps/libraryfolders.vdf')) || readVdf(path.join(root, 'config/libraryfolders.vdf'));
  const l = dig(v, 'libraryfolders') || {}, dirs = [root];
  for (const k of Object.keys(l)){
    const p = isObj(l[k]) ? l[k].path : /^\d+$/.test(k) ? l[k] : null;   /* formato nuevo y antiguo */
    if (typeof p === 'string') dirs.push(p);
  }
  return [...new Set(dirs.map(d => real(path.join(d, 'steamapps'))).filter(Boolean))];
}

/* Cuenta usada por última vez en este PC */
function account(root){
  const u = dig(readVdf(path.join(root, 'config/loginusers.vdf')), 'users') || {};
  const ids = Object.keys(u).filter(id => /^\d{17}$/.test(id) && isObj(u[id]));
  if (!ids.length) return null;
  const id = ids.find(i => u[i].mostrecent === '1') || ids.sort((a, b) => (+u[b].timestamp || 0) - (+u[a].timestamp || 0))[0];
  return { id64: id, id32: String(BigInt(id) - ID64), name: u[id].personaname || u[id].accountname || 'Jugador' };
}

/* Minutos jugados y última sesión, guardados por Steam en la configuración local de la cuenta */
function playData(root, acc){
  if (!acc) return {};
  const a = dig(readVdf(path.join(root, 'userdata', acc.id32, 'config/localconfig.vdf')),
    'userlocalconfigstore', 'software', 'valve', 'steam', 'apps') || {}, out = {};
  for (const id of Object.keys(a)) if (isObj(a[id])) out[id] = { min: +a[id].playtime || 0, last: +a[id].lastplayed || 0 };
  return out;
}

/* Imagen de la caché de Steam. Las versiones recientes la guardan en librarycache/<id>/[<hash>/]; las antiguas, en librarycache/<id>_nombre */
function cachedArt(root, id, name){
  const base = path.join(root, 'appcache/librarycache'), dir = path.join(base, id), old = path.join(base, `${id}_${name}`);
  const direct = path.join(dir, name);
  if (fs.existsSync(direct)) return direct;
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }))
      if (e.isDirectory()){ const f = path.join(dir, e.name, name); if (fs.existsSync(f)) return f; }
  } catch { /* sin carpeta de caché */ }
  return fs.existsSync(old) ? old : null;
}

function readManifest(file){
  const m = dig(readVdf(file), 'appstate');
  if (!m || !/^\d+$/.test(m.appid || '') || !m.name || TOOL.test(m.name)) return null;
  const flags = +m.stateflags || 0, todo = +m.bytestodownload || 0, done = +m.bytesdownloaded || 0;
  let added = 0; try { const s = fs.statSync(file); added = s.birthtimeMs || s.mtimeMs; } catch { /* se borró entretanto */ }
  return {
    id: m.appid, name: m.name, size: +m.sizeondisk || 0, added,
    owner: /^\d{17}$/.test(m.lastowner || '') && m.lastowner !== '0' ? m.lastowner : null,
    last: +m.lastplayed || 0,
    /* bit 4 = instalado por completo; puede coincidir con «actualización pendiente» */
    installed: (flags & 4) !== 0,
    progress: todo > 0 ? Math.min(99, Math.floor(done / todo * 100)) : 0,
    bajar: todo, bajado: done, montar: +m.bytestostage || 0, montado: +m.bytesstaged || 0
  };
}

function scan(home){
  const roots = steamRoots(home);
  if (!roots.length) return { found: false, games: [], dirs: [] };
  const root = roots[0], acc = account(root), play = playData(root, acc), dirs = [...new Set(roots.flatMap(libraryDirs))], games = new Map();
  for (const d of dirs){
    let files = []; try { files = fs.readdirSync(d).filter(f => /^appmanifest_\d+\.acf$/.test(f)); } catch { continue; }   /* disco desconectado */
    for (const f of files){
      const g = readManifest(path.join(d, f)); if (!g || (games.has(g.id) && games.get(g.id).installed)) continue;
      const p = play[g.id] || { min: 0, last: 0 };
      games.set(g.id, { ...g, dir: d, minutes: p.min, last: Math.max(p.last, p.min > 0 ? g.last : 0), family: !!(acc && g.owner && g.owner !== acc.id64) });
    }
  }
  return { found: true, root, account: acc, dirs, games: [...games.values()] };
}

module.exports = { scan, steamRoots, cachedArt, readManifest };
