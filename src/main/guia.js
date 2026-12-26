'use strict';
/* El botón central del mando abre también el menú de Steam. Es un ajuste suyo («El botón guía activa Steam») que guarda en el
   localconfig.vdf de la cuenta como Controller_CheckGuideButton. Aquí se lee y, solo si el usuario lo confirma, se cambia esa línea
   con Steam cerrado, dejando antes una copia del archivo. */
const fs = require('node:fs');
const path = require('node:path');
const { parseVdf, dig } = require('./vdf');
const CLAVE = 'Controller_CheckGuideButton', pausa = ms => new Promise(r => setTimeout(r, ms));
const LINEA = /^(\t"Controller_CheckGuideButton"[ \t]+)"[^"\n]*"/m;
/* El texto con el ajuste puesto, o null si el archivo no tiene la forma esperada */
function cambiar(t, on){
  if (LINEA.test(t)) return t.replace(LINEA, `$1"${on ? 1 : 0}"`);
  const m = t.match(/^\s*"UserLocalConfigStore"\s*\{[ \t]*\r?\n/); return m ? m[0] + `\t"${CLAVE}"\t\t"${on ? 1 : 0}"\n` + t.slice(m[0].length) : null;
}
function crearGuia({ archivo, sistema, cmd, anotar = () => {}, espera = 60000 }){
  const leer = () => { try { return fs.readFileSync(archivo(), 'utf8'); } catch { return null; } };
  /* 'si', 'no' o '' si no se puede saber. Steam lo trae activado */
  function estado(){ const t = leer(); if (!t) return ''; const v = dig(parseVdf(t), 'userlocalconfigstore', CLAVE.toLowerCase()); return v === '0' ? 'no' : 'si'; }
  let va = false;
  async function poner(on){
    if (va) return { ok: false, error: 'ocupado' }; if (sistema.jugando()) return { ok: false, error: 'jugando' }; va = true; const estaba = sistema.vivo();
    try {
      if (estaba){ await sistema.correr(cmd(), '-shutdown'); const t = Date.now(); while (sistema.vivo()){ if (Date.now() - t > espera){ anotar('menú de Steam: Steam no se cerró'); return { ok: false, error: 'steam' }; } await pausa(300); } await pausa(Math.min(800, espera)); }
      let r = { ok: false, error: 'archivo' }; const f = archivo(), t = leer(), n = t && cambiar(t, on);
      if (n && dig(parseVdf(n), 'userlocalconfigstore', CLAVE.toLowerCase()) === (on ? '1' : '0')) try { const m = fs.statSync(f).mode; fs.copyFileSync(f, f + '.copia-launcher'); fs.writeFileSync(f + '.nuevo-launcher', n, { mode: m }); fs.renameSync(f + '.nuevo-launcher', f); r = { ok: true }; } catch { r = { ok: false, error: 'disco' }; }
      if (estaba) await sistema.correr(cmd(), '-silent'); anotar(`menú de Steam con el botón central: ${r.ok ? on ? 'activado' : 'desactivado' : r.error}`); return r;
    } finally { va = false; }
  }
  return { estado, poner };
}
module.exports = { crearGuia, cambiar };
