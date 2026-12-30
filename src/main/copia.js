'use strict';
/* Copia del registro de trofeos fuera de la carpeta del launcher. El plateado no lo guarda Steam: sin esta copia se perdería al borrar la configuración.
   Se escribe sola en Documentos, o en la carpeta que se elija (una memoria USB, una carpeta sincronizada), y al encontrarla se recupera lo que falte. */
const fs = require('node:fs');
const path = require('node:path');
const NOMBRE = 'trofeos-launcher.json';
const objeto = x => !!x && typeof x === 'object' && !Array.isArray(x), fechas = o => Object.fromEntries(Object.entries(objeto(o) ? o : {}).filter(([k, v]) => /^\d+$/.test(k) && +v > 0).map(([k, v]) => [k, +v]));
/* Solo entra lo que tiene forma de registro: {cuenta: {juego: {a, b, m, p}}} */
function limpia(t){
  const s = {}; for (const [c, js] of Object.entries(objeto(t) ? t : {})) if (/^\d{17}$/.test(c) && objeto(js)) for (const [id, r] of Object.entries(js)) if (/^\d{1,10}$/.test(id) && objeto(r)) (s[c] = s[c] || {})[id] = { a: +r.a > 0 ? +r.a : 0, b: fechas(r.b), m: fechas(r.m), p: +r.p > 0 ? +r.p : 0, ...Object.fromEntries(['v', 'x'].map(k => [k, fechas(r[k])]).filter(([, o]) => Object.keys(o).length)), ...(+r.s > 0 ? { s: +r.s } : {}) };
  return s;
}
/* Un plateado que esté en cualquiera de los dos se conserva, con su fecha más antigua. En lo demás manda el primero, que es lo último que dijo Steam */
function unir(uno, otro){
  const s = JSON.parse(JSON.stringify(uno || {}));
  for (const [c, js] of Object.entries(limpia(otro))) for (const [id, r] of Object.entries(js)){ const m = s[c] = s[c] || {}, y = m[id]; if (!y) m[id] = r; else if (r.p) y.p = y.p ? Math.min(y.p, r.p) : r.p; }
  return s;
}
/* propia: carpeta habitual, que se crea si falta · archivo: dónde se recuerda la elegida */
function crearCopia({ propia, archivo }){
  let elegida = ''; try { const c = JSON.parse(fs.readFileSync(archivo, 'utf8')).carpeta; if (typeof c === 'string' && path.isAbsolute(c)) elegida = c; } catch { /* la habitual */ }
  let t = 0, error = '';
  const carpeta = () => elegida || propia, ruta = () => path.join(carpeta(), NOMBRE);
  function traer(){ try { return limpia(JSON.parse(fs.readFileSync(ruta(), 'utf8')).trofeos); } catch { return {}; } }
  function poner(trofeos){
    try {
      /* Una carpeta elegida que no está es una unidad sin conectar: no se crea otra en su lugar */
      if (elegida ? !fs.existsSync(elegida) : false){ error = 'falta'; return false; } fs.mkdirSync(carpeta(), { recursive: true });
      const f = ruta(); fs.writeFileSync(f + '.tmp', JSON.stringify({ que: 'Copia de los trofeos del launcher de videojuegos. No la borres.', fecha: new Date().toISOString(), trofeos }, null, 1)); fs.renameSync(f + '.tmp', f); t = Date.now(); error = ''; return true;
    } catch { error = 'escribir'; return false; }
  }
  return { traer, poner, elegir(c){ fs.writeFileSync(archivo, JSON.stringify({ carpeta: c })); elegida = c; t = 0; error = ''; }, estado: () => ({ carpeta: carpeta(), t, error }), get mal(){ return !!error; } };
}
module.exports = { crearCopia, unir, limpia, NOMBRE };
