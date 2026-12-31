'use strict';
/* Abrir otro programa (Steam, casi siempre) sin que dependa del launcher: con su propio grupo, sin las variables que Electron pone para sí mismo
   y sin heredar sus archivos ni sus conexiones abiertas, que Electron no cierra por su cuenta */
const { spawn } = require('node:child_process');
const { rutaDe } = require('./ayudante'), idioma = require('./idioma'), { sinAppImage } = require('./formato');
function entorno(){ const e = sinAppImage(process.env); for (const k of Object.keys(e)) if (/^(ELECTRON_|CHROME_|NODE_|GIO_LAUNCHED_|DESKTOP_STARTUP_ID$|XDG_ACTIVATION_TOKEN$|ORIGINAL_XDG_)/.test(k)) delete e[k]; return { ...e, ...idioma.entorno() }; }
/* Devuelve si se pudo abrir. ms: cuánto se espera por si falla nada más empezar */
function soltar(l, ms = 250){
  const a = rutaDe(), [c, ...r] = a ? [a, 'abre', ...l] : l;
  return new Promise(ok => { let p; try { p = spawn(c, r, { detached: true, stdio: 'ignore', env: entorno() }); } catch { return ok(false); } const t = setTimeout(() => ok(true), ms); p.once('error', () => { clearTimeout(t); ok(false); }); p.once('exit', k => { clearTimeout(t); ok(k === 0); }); p.unref(); });
}
module.exports = { soltar };
