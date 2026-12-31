'use strict';
/* De qué forma está instalado el launcher, y cómo volver a abrirlo */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
/* { tipo: 'appimage' | 'deb' | '', propio: archivo AppImage, orden: con qué se abre } */
function formatoDe({ env = process.env, exe = process.execPath, empaquetada = true } = {}){
  if (env.APPIMAGE && env.APPDIR && empaquetada && exe.startsWith(env.APPDIR + '/')) try { const f = fs.realpathSync(env.APPIMAGE); return { tipo: 'appimage', propio: f, orden: [f] }; } catch { return { tipo: '', propio: '', orden: [exe] }; }
  return { tipo: empaquetada && exe.startsWith('/opt/') ? 'deb' : '', propio: '', orden: [exe] };
}
/* Variables que el AppImage pone para sí mismo: Steam y los juegos no deben recibirlas */
function sinAppImage(e){
  const r = { ...e }; if ('LAUNCHER_LD0' in r){ if (r.LAUNCHER_LD0) r.LD_LIBRARY_PATH = r.LAUNCHER_LD0; else delete r.LD_LIBRARY_PATH; } if (r.LAUNCHER_PATH0) r.PATH = r.LAUNCHER_PATH0; if (r.APPDIR && String(r.GSETTINGS_SCHEMA_DIR || '').startsWith(r.APPDIR)) delete r.GSETTINGS_SCHEMA_DIR;
  for (const k of ['APPDIR', 'APPIMAGE', 'ARGV0', 'OWD', 'APPIMAGE_EXTRACT_AND_RUN', 'LAUNCHER_LD0', 'LAUNCHER_PATH0', 'LAUNCHER_RESERVA', 'LAUNCHER_SIN_AISLAR']) delete r[k]; return r;
}
/* Espera a que se cierre el que está en marcha y abre el de ahora: el AppImage puede ser ya otro archivo */
const alCerrar = (orden, pid = process.pid) => ['/bin/sh', '-c', 'n=0; while kill -0 "$0" 2>/dev/null && [ $n -lt 300 ]; do sleep 0.1; n=$((n+1)); done; exec "$@"', String(pid), ...orden];

/* Comprobación sin interfaz, con datos vacíos: «--comprobar». La usan las pruebas automáticas en cada distribución */
function comprobar(app){
  if (!process.argv.includes('--comprobar')) return null; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'launcher-comprobar-')); app.setPath('userData', d);
  const fin = (ok, o = {}) => { console.log('COMPROBAR ' + JSON.stringify({ ok, version: app.getVersion(), ...o })); try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* temporal */ } app.exit(ok ? 0 : 1); };
  setTimeout(() => fin(false, { error: 'la interfaz no respondió en 90 s' }), 9e4); return fin;
}
module.exports = { formatoDe, sinAppImage, alCerrar, comprobar };
