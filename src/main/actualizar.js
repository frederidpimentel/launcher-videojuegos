'use strict';
/* Actualizaciones del launcher, desde las versiones publicadas en GitHub (Releases). Solo se consulta; no se envía nada.
   · AppImage: se baja la versión nueva al lado de la que se usa, se comprueba su huella y ocupa su sitio. Se empieza a usar al volver a abrir.
   · DEB: se baja y se comprueba, y la instala el gestor de paquetes del sistema, que pide la contraseña en su propia ventana: el launcher no la ve.
   Los datos del usuario están en otra carpeta y no se tocan; antes de cambiar de versión se deja una copia. */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { execFile } = require('node:child_process');
const REPO = 'frederidpimentel/launcher-videojuegos', PAQUETE = 'launcher-videojuegos', V = /^\d+\.\d+\.\d+$/;
const API = `https://api.github.com/repos/${REPO}/releases/latest`, BAJA = `https://github.com/${REPO}/releases/download/`;
const nombreDe = (tipo, v) => tipo === 'appimage' ? 'launcher-videojuegos-x86_64.AppImage' : `launcher-videojuegos_${v}_amd64.deb`;
const compara = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
const correr = (c, a, ms) => new Promise(r => execFile(c, a, { timeout: ms, maxBuffer: 4e6 }, (e, t, x) => r({ ok: !e, codigo: e ? e.code : 0, t: String(t || ''), x: String(x || '') })));
const huella = f => new Promise((r, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', b => h.update(b)).on('error', no).on('end', () => r(h.digest('hex'))); });

/* tipo: 'appimage', 'deb' o '' (abierto desde el código) · propio: el archivo AppImage que se está usando · dir: datos del usuario
   pedir(url, { signal }): como fetch · avisar(estado) en cada cambio */
function crearActualizar({ version, tipo = '', propio = '', dir, pedir, avisar = () => {}, anotar = () => {}, orden = correr, silencio = 6e4 }){
  const guarda = path.join(dir, 'actualizaciones'); let va = '', hay = null, lista = '', bajada = null, error = '', pc = 0, visto = false;
  /* fase: '' | 'busca' | 'baja' | 'instala' · hay: versión nueva · bajada: DEB listo para instalar · lista: ya está puesta, falta volver a abrir */
  const estado = () => ({ version: version(), tipo, fase: va, pc, hay: hay ? hay.version : '', tam: hay ? hay.tam : 0, bajada: !!bajada, lista, error, visto });
  const di = () => avisar(estado());
  const falla = e => { error = e; return { ok: false, error: e }; };
  async function buscar(){
    if (va) return { ok: false, error: 'ya' }; va = 'busca'; error = ''; di();
    try {
      let r; try { r = await pedir(API, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }); } catch { return falla('red'); }
      if (r.status === 403 || r.status === 429) return falla('limite'); if (r.status === 404){ visto = true; hay = null; return { ok: true, hay: '' }; } if (!r.ok) return falla('red');
      const j = await r.json().catch(() => null), v = j && String(j.tag_name || '').replace(/^v/, ''); if (!j || !V.test(v) || !Array.isArray(j.assets)) return falla('red');
      visto = true; if (compara(v, lista || version()) <= 0){ hay = null; return { ok: true, hay: '' }; }
      const a = j.assets.find(x => x && x.name === nombreDe(tipo || 'deb', v)), h = a && String(a.digest || '').match(/^sha256:([0-9a-f]{64})$/), url = a && String(a.browser_download_url || '');
      if (!a || a.state === 'starter' || !h || !url.startsWith(BAJA)) return falla('incompleta');
      hay = { version: v, url, tam: +a.size || 0, sha: h[1] }; if (bajada && bajada.version !== v) bajada = null; return { ok: true, hay: v };
    } finally { va = ''; di(); }
  }
  function respaldo(){ try { const d = path.join(dir, 'antes-de-actualizar'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/\.json$/.test(f) && !/^(clave|steamgriddb|pin)\.json$/.test(f)) fs.copyFileSync(path.join(dir, f), path.join(d, f)); return true; } catch (e) { anotar('actualización: no se pudo dejar la copia de los datos (' + e.code + ')'); return false; } }
  async function bajar(){
    if (va) return { ok: false, error: 'ya' }; if (!tipo) return falla('desarrollo'); if (!hay) return falla('red'); if (bajada || lista === hay.version) return { ok: true };
    const n = hay, final = tipo === 'appimage' ? propio : path.join(guarda, nombreDe('deb', n.version)), d = path.dirname(final), parte = path.join(d, `.${path.basename(final)}.parte`); va = 'baja'; pc = 0; error = ''; di();
    try {
      if (tipo === 'deb') fs.mkdirSync(d, { recursive: true }); else if (!fs.existsSync(propio)) return falla('movido');
      try { fs.accessSync(d, fs.constants.W_OK); } catch { return falla('carpeta'); } const s = fs.statfsSync(d); if (s.bavail * s.bsize < n.tam * 1.1 + 5e7) return falla('espacio');
      /* Sin límite de tiempo total, pero sí si deja de llegar nada */
      const corte = new AbortController(); let reloj = null; const sigue = () => { clearTimeout(reloj); reloj = setTimeout(() => corte.abort(), silencio); }; let f = null;
      try {
        sigue(); const r = await pedir(n.url, { signal: corte.signal }); if (!r.ok || !r.body) return falla('red');
        f = await fs.promises.open(parte, 'w', 0o600); const h = crypto.createHash('sha256'); let hecho = 0;
        for await (const b of r.body){ sigue(); h.update(b); hecho += b.length; if (n.tam && hecho > n.tam) break; await f.write(b); const p = n.tam ? Math.floor(hecho * 100 / n.tam) : 0; if (p > pc){ pc = p; di(); } }
        await f.sync(); await f.close(); f = null; if (h.digest('hex') !== n.sha){ anotar(`actualización ${n.version}: la descarga no coincide con la publicada; se descarta`); return falla('huella'); }
      } catch (e) { return falla(e && /^E(NOSPC|DQUOT)$/.test(e.code) ? 'espacio' : 'red'); } finally { clearTimeout(reloj); corte.abort(); if (f) await f.close().catch(() => {}); }
      if (tipo === 'deb'){ fs.renameSync(parte, final); for (const x of fs.readdirSync(d)) if (x !== path.basename(final)) fs.rmSync(path.join(d, x), { force: true }); bajada = { version: n.version, archivo: final, sha: n.sha }; anotar(`actualización ${n.version}: descargada`); return { ok: true }; }
      /* El programa en marcha sigue usando el archivo anterior hasta que se cierra */
      if (!fs.existsSync(propio)) return falla('movido'); respaldo(); fs.chmodSync(parte, 0o755); fs.renameSync(parte, propio); lista = n.version; hay = null; anotar(`actualización a ${n.version}: puesta; se usará al volver a abrir`); return { ok: true };
    } catch (e) { anotar(`actualización ${n.version}: ${e.code || e.message}`); return falla('carpeta'); } finally { fs.rmSync(parte, { force: true }); va = ''; di(); }
  }
  /* Solo el DEB, y solo cuando el usuario lo pide */
  async function instalar(){
    if (va) return { ok: false, error: 'ya' }; if (tipo !== 'deb' || !bajada) return falla('archivo'); const b = bajada; va = 'instala'; error = ''; di();
    try {
      if (await huella(b.archivo).catch(() => '') !== b.sha){ bajada = null; return falla('archivo'); }
      const m = await orden('dpkg-deb', ['-f', b.archivo, 'Package', 'Version'], 15000), c = k => (m.t.match(new RegExp(`^${k}: (.+)$`, 'm')) || [])[1]; if (!m.ok || c('Package') !== PAQUETE || c('Version') !== b.version){ bajada = null; return falla('archivo'); }
      respaldo(); const r = await orden('pkexec', ['/usr/bin/apt-get', 'install', '-y', b.archivo], 15 * 6e4); anotar(`actualización a ${b.version}: ${r.ok ? 'instalada' : 'código ' + r.codigo}`);
      if (!r.ok) return falla(r.codigo === 126 || r.codigo === 127 ? 'permiso' : r.codigo === 'ENOENT' ? 'pkexec' : 'apt'); lista = b.version; hay = bajada = null; fs.rmSync(guarda, { recursive: true, force: true }); return { ok: true, version: lista };
    } finally { va = ''; di(); }
  }
  /* Busca y, si hay algo nuevo, lo deja listo */
  async function sola(){ const r = await buscar(); if (r.ok && r.hay && tipo) await bajar(); return estado(); }
  return { estado, buscar, bajar, instalar, sola };
}
module.exports = { crearActualizar, compara, nombreDe, REPO };
