'use strict';
/* Conexión con la interfaz de Steam. Steam es un navegador por dentro y, si se abre con «-cef-enable-debugging», ofrece en este PC el mismo
   canal que usan las herramientas de desarrollo (y programas como Decky Loader). Por ahí se envía src/steam/agente.js, que pasa al launcher
   lo que Steam pregunta o avisa y le lleva las respuestas.
   Solo se usa si el usuario lo activa: cualquier programa de este PC que conozca el puerto podría usar ese canal, así que se elige uno al azar
   en cada arranque de Steam y solo escucha en 127.0.0.1. Nada de lo que pasa por aquí se guarda ni se anota, salvo los nombres de los pasos. */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const { soltar } = require('./proceso');
const pausa = ms => new Promise(r => setTimeout(r, ms));
const AGENTE = () => `window.__launcherIdioma = ${JSON.stringify(require('./idioma').id)};\n` + fs.readFileSync(path.join(__dirname, '../steam/agente.js'), 'utf8');

/* Puerto con el que se abrió Steam, según sus propios procesos. 0: abierto sin canal · -1: cerrado */
function puertoDe(root, l = null){
  let vivo = false; try { l = l || fs.readdirSync('/proc').filter(x => /^\d+$/.test(x)); } catch { return -1; }
  for (const p of l) try {
    const e = path.basename(fs.readlinkSync(`/proc/${p}/exe`)); if (e !== 'steam' && e !== 'steamwebhelper') continue; if (e === 'steam') vivo = true;
    const a = fs.readFileSync(`/proc/${p}/cmdline`, 'latin1').split(/[\0 ]+/), i = a.indexOf('-devtools-port'), m = a.map(x => x.match(/^--remote-debugging-port=(\d+)$/)).find(Boolean), n = i >= 0 ? +a[i + 1] : m ? +m[1] : a.includes('-cef-enable-debugging') ? 8080 : 0;
    if (n > 0 && n < 65536) return n;
  } catch { /* ya no está, o es de otro usuario */ }
  /* Otras herramientas (Decky) dejan este archivo: Steam abre entonces el puerto 8080 */
  if (vivo && root && fs.existsSync(path.join(root, '.cef-enable-remote-debugging'))) return 8080;
  return vivo ? 0 : -1;
}
const puertoLibre = () => new Promise((r, no) => { const s = net.createServer(); s.on('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const pedir = (puerto, ms = 1500) => new Promise(r => { const q = http.get({ host: '127.0.0.1', port: puerto, path: '/json', timeout: ms }, x => { let t = ''; x.on('data', b => { t += b; if (t.length > 2e6) q.destroy(); }); x.on('end', () => { try { r(JSON.parse(t)); } catch { r(null); } }); }); q.on('timeout', () => q.destroy()); q.on('error', () => r(null)); });
/* Steam en su propio grupo de procesos del sistema: si al sistema le falta memoria y cierra el launcher, no se lleva a Steam ni al juego */
async function abrir(cmd, args){
  const sd = `/run/user/${process.getuid()}/systemd/private`, aparte = args.includes('-silent') && fs.existsSync(sd) && fs.existsSync('/usr/bin/systemd-run');
  return (aparte && await soltar(['/usr/bin/systemd-run', '--user', '--scope', '--collect', '--quiet', '--', ...cmd, ...args], 700)) || soltar([...cmd, ...args]);
}

/* alEvento(tipo, datos): lo que manda el agente · alEstado(estado): 'abriendo' | 'reiniciando' | 'conectando' | 'listo' | 'no' */
function crearCliente({ root, cmd, vivo, jugando, anotar = () => {}, alEvento = () => {}, alEstado = () => {}, puerto = puertoDe, arrancar = abrir, agente = AGENTE, latido = 4000, Socket = globalThis.WebSocket }){
  let ws = null, n = 0, pend = new Map(), activo = false, estado = 'no', partes = {}, reloj = null, va = null, vuelve = null, sordo = 0;      /* sordo: puerto que ya no respondió una vez; no se le vuelve a esperar tanto */
  const pon = e => { if (e !== estado){ estado = e; alEstado(e); } };
  function cerrar(){ clearInterval(reloj); reloj = null; const w = ws; ws = null; for (const p of pend.values()) p(null); pend = new Map(); if (w) try { w.close(); } catch { /* ya cerrado */ } }
  const mandar = (metodo, params = {}, ms = 15000) => new Promise(r => { const w = ws; if (!w || w.readyState !== 1) return r(null); const id = ++n, t = setTimeout(() => { pend.delete(id); r(null); }, ms); pend.set(id, x => { clearTimeout(t); r(x); }); try { w.send(JSON.stringify({ id, method: metodo, params })); } catch { pend.delete(id); clearTimeout(t); r(null); } });
  /* Devuelve el valor, o undefined si falló */
  async function evaluar(expression, ms){ const r = await mandar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, ms); if (!r || !r.result || r.result.exceptionDetails) return undefined; return r.result.result ? r.result.result.value : undefined; }
  const pide = (f, ...a) => evaluar(`window.__launcherPuente ? window.__launcherPuente.${f}(${a.map(x => JSON.stringify(x)).join(',')}) : undefined`);
  function recibe(t){
    let m; try { m = JSON.parse(t); } catch { return; } if (m.id){ const p = pend.get(m.id); if (p){ pend.delete(m.id); p(m); } return; }
    if (m.method !== 'Runtime.bindingCalled' || m.params.name !== '__launcherAviso') return; let d; try { d = JSON.parse(m.params.payload); } catch { return; }
    if (d && typeof d.t === 'string') try { alEvento(d.t, d); } catch (e) { anotar('conexión con Steam: ' + e.message); }
  }
  async function inyectar(){ await mandar('Runtime.addBinding', { name: '__launcherAviso' }); const r = await evaluar(agente()); if (r !== 'si') return false; partes = await evaluar('window.__launcherPuente.partes') || {}; const no = Object.keys(partes).filter(k => !partes[k]); anotar(`conexión con Steam: lista${no.length ? ' (sin ' + no.join(', ') + ')' : ''}`); return true; }
  async function enlazar(p){
    const l = await pedir(p); if (!Array.isArray(l)) return false; const q = l.find(x => x && x.title === 'SharedJSContext' && /^ws:\/\/(127\.0\.0\.1|localhost)[:/]/.test(x.webSocketDebuggerUrl || '')); if (!q) return false; cerrar();
    const w = new Socket(q.webSocketDebuggerUrl); const ok = await new Promise(r => { const t = setTimeout(() => r(false), 4000); w.onopen = () => { clearTimeout(t); r(true); }; w.onerror = () => { clearTimeout(t); r(false); }; }); if (!ok){ try { w.close(); } catch { /* sin abrir */ } return false; }
    ws = w; w.onmessage = e => recibe(String(e.data)); w.onclose = w.onerror = () => { if (ws === w){ cerrar(); pon('no'); if (activo) reintentar(); } };
    if (!await inyectar()){ cerrar(); return false; }
    reloj = setInterval(async () => { const v = await pide('vivo'); if (ws === w && v !== true && w.readyState === 1 && !await inyectar()){ cerrar(); pon('no'); reintentar(); } }, latido); if (reloj.unref) reloj.unref(); return true;
  }
  /* Steam se cerró o se reinició por su cuenta: se vuelve a enlazar si sigue teniendo canal */
  function reintentar(){ if (vuelve) return; vuelve = setInterval(async () => { if (!activo || estado === 'listo'){ clearInterval(vuelve); vuelve = null; return; } if (va) return; const p = puerto(root()); if (p > 0 && await enlazar(p)) pon('listo'); }, 3000); if (vuelve.unref) vuelve.unref(); }
  async function hasta(f, ms, paso = 400){ const t = Date.now(); for (;;){ const r = await f(); if (r) return r; if (Date.now() - t > ms) return false; await pausa(paso); } }
  async function abrirCon(mas){ const p = await puertoLibre(); return await arrancar(cmd(), ['-silent', '-cef-enable-debugging', '-devtools-port', String(p), ...mas]) ? p : 0; }
  async function preparar({ reiniciar, tope }){
    let p = puerto(root()); if (p > 0){ pon('conectando'); if (await hasta(() => enlazar(p), p === sordo ? 2500 : 20000)){ pon('listo'); return { ok: true }; } sordo = p; anotar('conexión con Steam: el canal no responde'); pon('no'); return { ok: false, error: 'canal' }; }
    if (p === 0){
      if (!reiniciar){ pon('no'); return { ok: false, error: 'reiniciar' }; } if (jugando()){ pon('no'); return { ok: false, error: 'jugando' }; }
      pon('reiniciando'); anotar('conexión con Steam: se reinicia Steam'); await arrancar(cmd(), ['-shutdown']); if (!await hasta(() => !vivo(), 60000, 300)){ pon('no'); anotar('conexión con Steam: Steam no se cerró'); return { ok: false, error: 'steam' }; } await pausa(900);
    }
    if (estado !== 'reiniciando') pon('abriendo'); p = await abrirCon([]); if (!p){ pon('no'); return { ok: false, error: 'steam' }; }
    if (!await hasta(() => activo && enlazar(p), tope, 700)){ sordo = p; anotar('conexión con Steam: no se pudo enlazar'); pon('no'); return { ok: false, error: 'canal' }; }
    pon('listo'); return { ok: true };
  }
  return {
    get estado(){ return estado; }, get listo(){ return estado === 'listo' && !!ws; }, get partes(){ return partes; }, evaluar, pide,
    /* Deja Steam abierto y enlazado. reiniciar: si estaba abierto sin canal, se le permite reiniciarlo */
    asegurar({ reiniciar = true, tope = 120000 } = {}){ activo = true; if (this.listo) return Promise.resolve({ ok: true }); return va = va || preparar({ reiniciar, tope }).catch(e => { anotar('conexión con Steam: ' + e.message); pon('no'); return { ok: false, error: 'canal' }; }).then(r => { if (!r.ok) reintentar(); return r; }).finally(() => { va = null; }); },
    /* Abre Steam con canal por otro motivo (instalar, por ejemplo); el enlace se hace solo cuando responda */
    async arrancar(mas = []){ const p = await abrirCon(mas); if (p){ activo = true; reintentar(); } return !!p; },
    /* La cuenta ya está dentro y Steam conoce ese juego */
    dentro: (id, ms = 60000) => hasta(async () => await pide('listo', id || 0) === true, ms, 500),
    async soltar(){ activo = false; clearInterval(vuelve); vuelve = null; if (ws) await Promise.race([pide('fin'), pausa(700)]); cerrar(); pon('no'); }
  };
}
module.exports = { crearCliente, puertoDe, abrir };
