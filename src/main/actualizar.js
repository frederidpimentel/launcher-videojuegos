'use strict';
/* Actualizaciones del launcher. Todavía no se publica en ningún servidor: los instaladores llegan a la carpeta Descargas, así que se busca
   ahí uno más nuevo que la versión instalada. Lo instala el gestor de paquetes del sistema, que pide la contraseña en su propia ventana:
   el launcher no la ve. */
const fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process');
const PAQUETE = 'launcher-videojuegos', NOMBRE = /^launcher-videojuegos_\d+\.\d+\.\d+_amd64(?: ?\(\d+\))?\.deb$/, V = /^\d+\.\d+\.\d+$/;
const compara = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const correr = (c, a, ms) => new Promise(r => execFile(c, a, { timeout: ms, maxBuffer: 4e6 }, (e, t, x) => r({ ok: !e, codigo: e ? e.code : 0, t: String(t || ''), x: String(x || '') })));

function crearActualizar({ carpeta, version, instalado = () => true, anotar = () => {}, orden = correr }){
  let va = false;
  /* Lo que dice el propio instalador, no su nombre */
  async function mirar(f){ const r = await orden('dpkg-deb', ['-f', f, 'Package', 'Version', 'Architecture'], 15000), c = k => (r.t.match(new RegExp(`^${k}: (.+)$`, 'm')) || [])[1]; return r.ok && c('Package') === PAQUETE && c('Architecture') === 'amd64' && V.test(c('Version') || '') ? c('Version') : ''; }
  async function buscar(){
    const d = carpeta(); let l = []; try { l = fs.readdirSync(d).filter(x => NOMBRE.test(x)); } catch { return { ok: false, error: 'carpeta' }; } let mejor = null;
    for (const n of l){ const v = await mirar(path.join(d, n)); if (v && compara(v, version()) > 0 && (!mejor || compara(v, mejor.version) > 0)) mejor = { version: v, archivo: n }; }
    if (mejor) try { const s = fs.statSync(path.join(d, mejor.archivo)); mejor.t = s.mtimeMs; mejor.tam = s.size; } catch { /* se borró entretanto */ }
    return { ok: true, version: version(), hay: mejor };
  }
  async function instalar(n){
    if (va) return { ok: false, error: 'ya' }; if (!instalado()) return { ok: false, error: 'desarrollo' }; n = String(n); if (!NOMBRE.test(n)) return { ok: false, error: 'archivo' }; const f = path.join(carpeta(), n), v = await mirar(f); if (!v || compara(v, version()) <= 0) return { ok: false, error: 'archivo' };
    va = true; try {
      const r = await orden('pkexec', ['/usr/bin/apt-get', 'install', '-y', f], 15 * 6e4); anotar(`actualización a ${v}: ${r.ok ? 'instalada' : 'código ' + r.codigo}`);
      return r.ok ? { ok: true, version: v } : { ok: false, error: r.codigo === 126 || r.codigo === 127 ? 'permiso' : r.codigo === 'ENOENT' ? 'pkexec' : 'apt' };
    } finally { va = false; }
  }
  return { buscar, instalar };
}
module.exports = { crearActualizar, compara };
