'use strict';
/* Lector del formato binario de Valve. Lo usan appcache/appinfo.vdf (datos de cada juego) y appcache/stats/UserGameStatsSchema_<id>.bin (logros). */
const lengua = require('./idioma');
const fs = require('node:fs');
const path = require('node:path');

/* Lee un nivel del árbol. claves: tabla de nombres (appinfo reciente) o null si cada nombre va escrito en su sitio */
function leerKv(b, pos = 0, claves = null){
  const texto = () => { const f = b.indexOf(0, pos); if (f < 0) throw new Error('archivo cortado'); const t = b.toString('utf8', pos, f); pos = f + 1; return t; };
  const nivel = hondo => {
    if (hondo > 64) throw new Error('demasiados niveles');
    const o = Object.create(null);
    while (pos < b.length){
      const tipo = b[pos++]; if (tipo === 8 || tipo === 11) return o;
      let k; if (claves){ k = claves[b.readUInt32LE(pos)]; pos += 4; if (k === undefined) throw new Error('nombre desconocido'); } else k = texto();
      k = k.toLowerCase();
      if (tipo === 0) o[k] = nivel(hondo + 1);
      else if (tipo === 1) o[k] = texto();
      else if (tipo === 2 || tipo === 4 || tipo === 6){ o[k] = b.readInt32LE(pos); pos += 4; }
      else if (tipo === 3){ o[k] = b.readFloatLE(pos); pos += 4; }
      else if (tipo === 7){ o[k] = b.readBigUInt64LE(pos).toString(); pos += 8; }
      else if (tipo === 10){ o[k] = b.readBigInt64LE(pos).toString(); pos += 8; }
      else throw new Error('tipo desconocido ' + tipo);
    }
    return o;
  };
  return nivel(0);
}
const esObj = v => !!v && typeof v === 'object';

/* ===== appinfo: lo que Steam sabe de cada juego sin preguntar a nadie =====
   Hasta finales de 2026 era un solo archivo (appcache/appinfo.vdf, versiones 27 a 29). Desde entonces (versión 42) son 256 archivos en
   appcache/appinfo/, repartidos por el identificador del juego. Se leen los dos. */
let indice = { f: '', t: 0, m: null, claves: null, cab: 0 };
function abrirIndice(f){
  const t = fs.statSync(f).mtimeMs; if (indice.f === f && indice.t === t) return indice;
  const b = fs.readFileSync(f), magia = b.readUInt32LE(0); if ((magia >>> 8) !== 0x075644) throw new Error('formato desconocido');
  const v = magia & 0xff; if (v < 0x27 || v > 0x29) throw new Error('versión desconocida');
  let p = 8, claves = null, fin = b.length;
  if (v === 0x29){
    const donde = Number(b.readBigInt64LE(8)); p = 16; fin = donde; claves = [];
    let q = donde + 4; const n = b.readUInt32LE(donde);
    for (let i = 0; i < n; i++){ const e = b.indexOf(0, q); if (e < 0) break; claves.push(b.toString('utf8', q, e)); q = e + 1; }
  }
  const cab = v === 0x27 ? 40 : 60, m = new Map();             /* tras el tamaño: estado, fecha, credencial, huella, número de cambio y, desde la 28, otra huella */
  while (p + 8 <= fin){ const id = b.readUInt32LE(p); if (!id) break; const tam = b.readUInt32LE(p + 4); m.set(String(id), [p + 8, tam]); p += 8 + tam; }
  return indice = { f, t, m, claves, cab };
}
function deUnArchivo(root, id){
  const f = path.join(root, 'appcache/appinfo.vdf'), ix = abrirIndice(f), e = ix.m.get(String(id)); if (!e) return null;
  const h = fs.openSync(f, 'r'), b = Buffer.alloc(e[1]); try { fs.readSync(h, b, 0, e[1], e[0]); } finally { fs.closeSync(h); }
  return leerKv(b.subarray(ix.cab), 0, ix.claves);
}
/* Número de archivo de un juego: el último byte de la mezcla final de MurmurHash3 */
function trozo(id){
  let h = id >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
  return (h & 0xff).toString(16).padStart(2, '0');
}
/* Cabecera: once enteros (marca, universo, número de archivo, cuántos hay, juegos, tamaño del índice, textos, tamaño de los textos, tamaño de los datos y dos huellas). Después, el índice, los nombres y los datos de cada juego */
function deTrozos(root, id){
  const b = fs.readFileSync(path.join(root, 'appcache/appinfo', `appinfo_${trozo(+id)}.vdf`)), n = i => b.readUInt32LE(i * 4);
  if (n(0) !== 0x0756442A) throw new Error('formato desconocido');
  const juegos = n(4), tamIndice = n(5), textos = n(6), tamTextos = n(7), aTextos = 44 + tamIndice, aDatos = aTextos + tamTextos; let p = 44, e = null;
  for (let i = 0; i < juegos && p + 16 <= aTextos; i++){ if (b.readUInt32LE(p) === +id){ e = [aDatos + b.readUInt32LE(p + 4), b.readUInt32LE(p + 8)]; break; } p += 16 + b.readUInt32LE(p + 12); }
  if (!e) return null;
  const claves = []; for (let q = aTextos, i = 0; i < textos && q < aDatos; i++){ const f = b.indexOf(0, q); claves.push(b.toString('utf8', q, f)); q = f + 1; }
  return leerKv(b.subarray(e[0] + 20, e[0] + e[1]), 0, claves);     /* los datos empiezan con su huella, de 20 bytes */
}
/* Devuelve los datos del juego o null. fallo(motivo): para el informe de problemas */
function appinfo(root, id, fallo = () => {}){
  for (const [n, f] of [['nuevo', deTrozos], ['antiguo', deUnArchivo]]) try { const o = f(root, id); if (o) return o.appinfo || o; fallo(n + ': el juego no figura'); } catch (e){ fallo(n + ': ' + (e.code || e.message)); }
  return null;
}

/* Lo necesario para instalar: carpeta, sistemas, licencia propia y tamaños. windows: usar la versión de Windows (con Proton) */
function paraInstalar(info, windows){
  const c = info && info.common, cfg = info && info.config; if (!esObj(c) || !esObj(cfg) || !cfg.installdir) return null;
  const so = String(c.oslist || 'windows').toLowerCase(), nativo = /linux/.test(so), usa = nativo && !windows ? 'linux' : 'windows';
  const deps = Object.entries(info.depots || {}).filter(([k, d]) => /^\d+$/.test(k) && esObj(d) && !d.dlcappid && !d.depotfromapp && !d.sharedinstall && !d.systemdefined);
  const cumple = (d, idioma) => { const q = d.config || {}; return (!q.oslist || q.oslist.toLowerCase().includes(usa)) && (!q.language || q.language === idioma) && !+(q.lowviolence || 0) && !(q.osarch && String(q.osarch) === '32' && deps.some(([, x]) => String((x.config || {}).osarch) === '64')); };
  const lenguas = new Set([...Object.keys(esObj(c.languages) ? c.languages : {}), ...Object.keys(esObj(c.supported_languages) ? c.supported_languages : {}), ...deps.map(([, d]) => (d.config || {}).language)].filter(Boolean)), idioma = !lenguas.size || lenguas.has(lengua.id) ? lengua.id : lenguas.has(lengua.HERMANO[lengua.id]) ? lengua.HERMANO[lengua.id] : 'english';
  let tam = 0, bajada = 0;
  for (const [, d] of deps){ const m = esObj(d.manifests) && d.manifests.public; if (!m || !cumple(d, idioma)) continue; tam += +(m.size || d.maxsize || 0); bajada += +(m.download || 0); }
  return { nombre: String(c.name || ''), dir: String(cfg.installdir), nativo, usa, licencia: esObj(c.eulas) && Object.keys(c.eulas).length > 0, tam, bajada, idioma };
}

/* ===== Descripciones de los logros que Steam guarda en el disco, incluidas las de los ocultos ===== */
function logrosLocales(root, id){
  const out = new Map(); if (!root || !/^\d{1,10}$/.test(String(id))) return out;
  try {
    const o = leerKv(fs.readFileSync(path.join(root, `appcache/stats/UserGameStatsSchema_${id}.bin`))), raiz = o[id] || Object.values(o)[0] || {};
    const el = t => esObj(t) ? String(t[lengua.id] || t[lengua.HERMANO[lengua.id]] || t.english || '') : String(t || '');
    for (const s of Object.values(raiz.stats || {})) for (const b of Object.values((esObj(s) && s.bits) || {})) if (esObj(b) && b.name) out.set(String(b.name).toLowerCase(), { n: el((b.display || {}).name), d: el((b.display || {}).desc) });
  } catch { /* Steam no lo ha guardado todavía */ }
  return out;
}
module.exports = { leerKv, appinfo, trozo, paraInstalar, logrosLocales };
