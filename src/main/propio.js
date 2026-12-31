'use strict';
/* Juegos que guardan el idioma en un archivo suyo y no miran el de Steam: la primera vez lo preguntan, con el menú en inglés. Se les deja puesto
   el elegido en ese archivo, sin tocar nada más de él y con una copia antes. Una sola vez por juego: después manda lo que se elija dentro.
   Solo están los que se conocen; el nombre de la clave y sus valores salen de la documentación pública de cada juego. */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const PROPIOS = {
  /* Terraria: «Language» en config.json (terraria.wiki.gg, pcgamingwiki.com) */
  105600: { nombre: 'Terraria', clave: 'Language', linux: ['Terraria', 'config.json'], windows: ['Documents', 'My Games', 'Terraria', 'config.json'],
    valores: { english: 'en-US', german: 'de-DE', italian: 'it-IT', french: 'fr-FR', spanish: 'es-ES', latam: 'es-ES', russian: 'ru-RU', schinese: 'zh-Hans', brazilian: 'pt-BR', portuguese: 'pt-BR', polish: 'pl-PL', japanese: 'ja-JP', koreana: 'ko-KR' } }
};
/* Carpeta de datos de los juegos: la del usuario, o la de Steam si está en su propia caja */
function datosDe(root, home, env){
  if (/\/\.var\/app\/com\.valvesoftware\.Steam\//.test(root)) return path.join(home, '.var/app/com.valvesoftware.Steam/.local/share'); if (/\/snap\/steam\//.test(root)) return path.join(home, 'snap/steam/common/.local/share');
  return env.XDG_DATA_HOME && path.isAbsolute(env.XDG_DATA_HOME) ? env.XDG_DATA_HOME : path.join(home, '.local/share');
}
/* Con Proton, el juego guarda sus archivos en su disco de Windows; sin él, en la carpeta de datos */
function archivoDe(id, { root = '', dirs = [], home = os.homedir(), env = process.env } = {}){
  const p = PROPIOS[id]; if (!p) return ''; const w = dirs.map(d => path.join(d, 'compatdata', String(id), 'pfx/drive_c/users/steamuser')).find(d => fs.existsSync(d)); return w ? path.join(w, ...p.windows) : path.join(datosDe(root, home, env), ...p.linux);
}
/* 'puesto' | 'ya' | 'no' (no es de estos, no tiene ese idioma o su archivo no se entiende: se deja como está) */
function poner(id, idioma, { copias = '', ...o } = {}){
  const p = PROPIOS[id], v = p && p.valores[idioma]; if (!v) return 'no'; const f = archivoDe(id, o); let t = null, c = {};
  try { t = fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') return 'no'; }
  if (t !== null){ try { c = JSON.parse(t.replace(/^\ufeff/, '')); } catch { return 'no'; } if (!c || typeof c !== 'object' || Array.isArray(c)) return 'no'; if (c[p.clave] === v) return 'ya'; }
  if (t !== null && copias){ fs.mkdirSync(copias, { recursive: true }); fs.copyFileSync(f, path.join(copias, `${id}-${path.basename(f)}.copia`)); }
  fs.mkdirSync(path.dirname(f), { recursive: true }); const n = f + '.nuevo-launcher'; fs.writeFileSync(n, JSON.stringify({ ...c, [p.clave]: v }, null, 2)); fs.renameSync(n, f); return 'puesto';
}
module.exports = { PROPIOS, archivoDe, poner };
