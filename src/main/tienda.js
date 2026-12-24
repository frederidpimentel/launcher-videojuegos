'use strict';
/* Ficha pública de un juego en la tienda de Steam (no necesita clave). Se guarda en disco 30 días y se pide de una en una. */
const fs = require('node:fs');
const path = require('node:path');
const DIAS = 30 * 864e5;
const limpio = t => String(t || '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim();

function reducir(d){
  return {
    dev: limpio((d.developers || [])[0]), editor: limpio((d.publishers || [])[0]),
    fecha: limpio(d.release_date && d.release_date.date), generos: (d.genres || []).slice(0, 2).map(g => limpio(g.description)),
    resumen: limpio(d.short_description), cats: (d.categories || []).map(c => +c.id).filter(Number.isFinite)
  };
}
function crearFichas(dir, pedir, espera = 1700){
  const file = path.join(dir, 'fichas.json');
  let cache = {}; try { cache = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* primera vez */ }
  let cola = Promise.resolve();
  const traer = async id => {
    const c = cache[id]; if (c && Date.now() - c.t < DIAS) return c.d;
    try {
      const r = await pedir(`https://store.steampowered.com/api/appdetails?appids=${id}&l=spanish`);
      if (!r.ok) return c ? c.d : null;
      const j = (await r.json())[id], d = j && j.success && j.data ? reducir(j.data) : null;
      cache[id] = { t: Date.now(), d };
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(cache));
      await new Promise(f => setTimeout(f, espera));            /* la tienda limita las peticiones seguidas */
      return d;
    } catch { return c ? c.d : null; }                          /* sin conexión: se usa lo guardado */
  };
  return id => (cola = cola.then(() => traer(id)));
}
module.exports = { crearFichas, reducir };
