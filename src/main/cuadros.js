'use strict';
/* Imágenes cuadradas para la lista de la Biblioteca. Steam no las tiene: solo portadas verticales, cabeceras apaisadas e iconos diminutos.
   Salen de dos sitios: la que compone la interfaz con el arte y el logotipo del juego (<id>.p.jpg) y, si el usuario pone su clave gratuita
   de SteamGridDB, la que hace su comunidad (<id>.s.jpg), que tiene preferencia. */
const fs = require('node:fs'), path = require('node:path');
const API = 'https://www.steamgriddb.com/api/v2/', DE_SGDB = /^https:\/\/([\w-]+\.)*steamgriddb\.com\//, ID = /^\d{1,10}$/, MES = 30 * 864e5;
/* encoger(buffer): JPEG pequeño, o null si no es una imagen */
function crearCuadros({ dir, pedir, clave, encoger, anotar = () => {}, ahora = Date.now }){
  const f = (id, k) => path.join(dir, `${id}.${k}.jpg`), hay = q => { try { return fs.statSync(q).size > 0; } catch { return false; } }, fin = path.join(dir, 'sin.json'); let sin = null, pausa = 0;
  const nadie = () => { if (!sin) try { sin = JSON.parse(fs.readFileSync(fin, 'utf8')) || {}; } catch { sin = {}; } return sin; };
  const escribe = (q, b) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(q, b); };
  const consulta = (u, k) => pedir(API + u, { headers: { authorization: 'Bearer ' + k } });
  /* true si queda guardada. Los juegos que no tienen ninguna se recuerdan un mes, para no preguntar cada vez */
  async function traer(id, k){
    if (ahora() < pausa || ahora() - (nadie()[id] || 0) < MES) return false;
    try {
      const r = await consulta(`grids/steam/${id}?dimensions=512x512,1024x1024&types=static&nsfw=false&humor=false`, k); if (r.status === 401 || r.status === 403 || r.status === 429){ pausa = ahora() + 6e5; anotar('SteamGridDB: ' + r.status); return false; }
      const l = r.ok ? (await r.json()).data || [] : [], g = l.filter(x => DE_SGDB.test(x.thumb || x.url || '')).sort((a, b) => (b.score || 0) - (a.score || 0))[0]; if (!g){ if (r.ok || r.status === 404){ nadie()[id] = ahora(); escribe(fin, JSON.stringify(sin)); } return false; }
      const q = await pedir(DE_SGDB.test(g.thumb || '') ? g.thumb : g.url), b = q.ok ? encoger(Buffer.from(await q.arrayBuffer())) : null; if (!b) return false; escribe(f(id, 's'), b); return true;
    } catch { pausa = ahora() + 6e4; return false; }      /* sin conexión: se intenta más tarde */
  }
  return {
    ruta: id => !ID.test(id) ? null : clave() && hay(f(id, 's')) ? f(id, 's') : hay(f(id, 'p')) ? f(id, 'p') : null,
    /* 's' o 'p' si ya hay imagen; '' si la interfaz tiene que componerla */
    async cual(id){ if (!ID.test(String(id))) return ''; const k = clave(); if (k && (hay(f(id, 's')) || await traer(id, k))) return 's'; return hay(f(id, 'p')) ? 'p' : ''; },
    poner(id, t){ const m = ID.test(String(id)) && typeof t === 'string' && t.length < 4e5 && t.match(/^data:image\/jpeg;base64,([\w+/=]+)$/), b = m && encoger(Buffer.from(m[1], 'base64')); if (!b) return false; try { escribe(f(id, 'p'), b); return true; } catch { return false; } },
    async probar(k){ try { const r = await consulta('grids/steam/1145360?dimensions=512x512&types=static', k); if (r.ok){ sin = {}; pausa = 0; try { fs.rmSync(fin, { force: true }); } catch { /* da igual */ } } return r.ok ? 'si' : r.status === 401 || r.status === 403 ? 'no' : 'red'; } catch { return 'red'; } }
  };
}
module.exports = { crearCuadros };
