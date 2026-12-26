'use strict';
/* PIN del perfil, solo en este PC. Se guarda su huella (scrypt con sal), nunca el número, y tras cinco fallos hay que esperar */
const fs = require('node:fs');
const crypto = require('node:crypto');
const { leer, guardar } = require('./estado');
function crearPin({ archivo, ahora = Date.now }){
  let fallos = 0, hasta = 0; const vale = p => /^\d{1,32}$/.test(String(p)), huella = (p, sal) => crypto.scryptSync(String(p), Buffer.from(sal, 'hex'), 32).toString('hex'), dato = () => leer(archivo);
  const hay = () => { const d = dato(); return !!(d && d.sal && d.h); };
  function probar(p){
    const d = dato(); if (!d || !d.h) return { ok: true }; const falta = Math.ceil((hasta - ahora()) / 1000); if (falta > 0) return { ok: false, espera: falta };
    if (vale(p) && crypto.timingSafeEqual(Buffer.from(huella(p, d.sal), 'hex'), Buffer.from(d.h, 'hex'))){ fallos = 0; return { ok: true }; }
    fallos++; if (fallos >= 5){ hasta = ahora() + 30000 * 2 ** Math.min(4, fallos - 5); return { ok: false, espera: Math.ceil((hasta - ahora()) / 1000) }; } return { ok: false, quedan: 5 - fallos };
  }
  /* Cambiarlo o quitarlo exige el actual */
  function poner(actual, nuevo){
    const r = probar(actual); if (!r.ok) return r; if (nuevo === null){ fs.rmSync(archivo, { force: true }); return { ok: true }; } if (!vale(nuevo)) return { ok: false };
    const sal = crypto.randomBytes(16).toString('hex'); guardar(archivo, JSON.stringify({ sal, h: huella(nuevo, sal) })); fs.chmodSync(archivo, 0o600); return { ok: true };
  }
  return { hay, probar, poner };
}
module.exports = { crearPin };
