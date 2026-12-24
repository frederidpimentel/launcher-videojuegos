'use strict';
/* Progreso real de una descarga. Steam casi no actualiza el appmanifest mientras descarga, así que se mide lo que ya
   está escrito en steamapps/downloading/<id> y se compara con los totales que Steam anota en logs/content_log.txt. Solo lee. */
const fs = require('node:fs');
const path = require('node:path');

/* Bytes ocupados de verdad: Steam crea los archivos con su tamaño final y los va rellenando */
function ocupado(dir){
  let n = 0; const cola = [dir];
  while (cola.length){
    const d = cola.pop(); let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of l){ const f = path.join(d, e.name); if (e.isDirectory()) cola.push(f); else if (e.isFile()) try { n += fs.lstatSync(f).blocks * 512; } catch { /* se movió entretanto */ } }
  }
  return n;
}
/* Final del registro de contenidos de Steam */
function registro(root, max = 1024 * 1024){
  try {
    const f = path.join(root, 'logs/content_log.txt'), h = fs.openSync(f, 'r');
    try { const t = fs.fstatSync(h).size, n = Math.min(max, t), b = Buffer.alloc(n); fs.readSync(h, b, 0, n, t - n); return b.toString('utf8'); } finally { fs.closeSync(h); }
  } catch { return ''; }
}
/* Últimos totales y última fase que Steam anotó para un juego */
function leerRegistro(t, id){
  const o = { bajar: 0, bajado: 0, montar: 0, montado: 0, corre: null, pausa: false, fase: '' };
  const re = new RegExp(`AppID ${id} (?:update started ?: download (\\d+)/(\\d+)(?:.*?stage (\\d+)/(\\d+))?|state changed ?: (.*)|(?:App )?update changed ?: (.*)|scheduler finished|update canceled)`, 'g');
  for (let m; (m = re.exec(t));){
    if (m[2] !== undefined){ o.bajado = +m[1]; o.bajar = +m[2]; o.montado = +(m[3] || 0); o.montar = +(m[4] || 0); }
    else if (m[5] !== undefined){ o.corre = /Update Running/i.test(m[5]); o.pausa = /Update Paused|Suspended/i.test(m[5]); }
    else if (m[6] !== undefined) o.fase = m[6]; else { o.corre = false; o.fase = ''; }
  }
  return o;
}
function crearMedidor(ahora = Date.now){
  const vistos = new Map();
  /* g: datos del appmanifest, con dir = carpeta steamapps */
  function medir(root, g, log){
    const r = leerRegistro(log, g.id), v = vistos.get(g.id) || { max: 0, m: [], desde: ahora() }; vistos.set(g.id, v);
    const escrito = ocupado(path.join(g.dir, 'downloading', g.id)), montar = g.montar || r.montar || g.size || 0, bajar = g.bajar || r.bajar || 0;
    const f = Math.max(montar ? escrito / montar : 0, montar ? Math.max(g.montado, r.montado) / montar : 0, bajar ? Math.max(g.bajado, r.bajado) / bajar : 0);
    v.max = Math.max(v.max, Math.min(1, f));                   /* al terminar, Steam vacía la carpeta: la barra no retrocede */
    const total = bajar || montar, hecho = Math.round(v.max * total), t = ahora();
    v.m.push([t, hecho]); while (v.m.length > 2 && t - v.m[0][0] > 15000) v.m.shift();
    const a = v.m[0], dt = (t - a[0]) / 1000, vel = dt >= 1 ? Math.max(0, Math.round((hecho - a[1]) / dt)) : 0;
    const instalando = /Committing/i.test(r.fase) || (v.max >= .995 && !escrito);
    const fase = r.pausa || (r.corre === false && v.max > 0 && !vel) ? 'pausa' : instalando ? 'instalando' : v.max > 0 ? 'descargando' : 'preparando';
    return { progress: Math.min(99, Math.floor(v.max * 100)), bajado: hecho, total, vel: fase === 'descargando' ? vel : 0, fase };
  }
  return {
    /* Añade el progreso a los juegos que no están completos */
    aplicar(lib){
      const l = lib.games.filter(g => !g.installed), hay = new Set(l.map(g => g.id)); for (const id of [...vistos.keys()]) if (!hay.has(id)) vistos.delete(id);
      if (!l.length) return; const log = registro(lib.root); for (const g of l) Object.assign(g, medir(lib.root, g, log));
    }
  };
}
module.exports = { crearMedidor, leerRegistro, ocupado, registro };
