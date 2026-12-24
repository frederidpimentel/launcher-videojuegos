'use strict';
/* Imágenes recientes de Imágenes y Descargas, para elegir una portada con el mando. La interfaz solo recibe un número, nunca la ruta. */
const fs = require('node:fs');
const path = require('node:path');
const EXT = /\.(png|jpe?g|webp)$/i, MAX = 48;
let lista = [], minis = new Map();
function buscar(dirs){
  const l = [];
  const ver = (d, n) => {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es.slice(0, 3000)){
      if (e.name.startsWith('.')) continue; const p = path.join(d, e.name);
      if (e.isDirectory()){ if (n > 0) ver(p, n - 1); }
      else if (e.isFile() && EXT.test(e.name)) try { const s = fs.statSync(p); if (s.size > 2000 && s.size < 25e6) l.push([p, s.mtimeMs]); } catch { /* se borró entretanto */ }
    }
  };
  [...new Set(dirs)].forEach(d => ver(d, 2));
  lista = [...new Map(l.sort((a, b) => b[1] - a[1])).keys()].slice(0, MAX); minis = new Map();
  return lista.map((p, i) => ({ i, n: path.basename(p) }));
}
const ruta = i => lista[i] || null;
function mini(i, nativeImage){
  if (minis.has(i)) return minis.get(i);
  let b = null; try { const m = nativeImage.createFromPath(lista[i]); if (!m.isEmpty()) b = m.resize({ width: 220, quality: 'good' }).toJPEG(80); } catch { /* formato no admitido: se usa el original */ }
  minis.set(i, b); return b;
}
module.exports = { buscar, ruta, mini };
