'use strict';
/* Mandos conectados: nombre, batería y botón central (Xbox, PS, Home). Se leen del núcleo (/sys y /dev/input), que es lo que permite
   atender ese botón también con un juego delante. Solo lectura: el juego recibe sus pulsaciones igual que siempre. */
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const NOMBRES = { '054c:0ce6': 'DualSense', '054c:0df2': 'DualSense Edge', '054c:05c4': 'DualShock 4', '054c:09cc': 'DualShock 4', '054c:0ba0': 'DualShock 4', '054c:0268': 'DualShock 3', '045e:0b12': 'Mando Xbox Series', '045e:0b13': 'Mando Xbox Series',
  '045e:02d1': 'Mando Xbox One', '045e:02dd': 'Mando Xbox One', '045e:02ea': 'Mando Xbox One', '045e:02e0': 'Mando Xbox One', '045e:02fd': 'Mando Xbox One', '045e:0b20': 'Mando Xbox One', '045e:02e3': 'Mando Xbox Elite', '045e:0b00': 'Mando Xbox Elite', '045e:0b05': 'Mando Xbox Elite', '045e:0b22': 'Mando Xbox Elite',
  '045e:028e': 'Mando Xbox 360', '045e:0291': 'Mando Xbox 360', '045e:0719': 'Mando Xbox 360', '057e:2009': 'Mando Pro de Switch', '057e:2069': 'Mando Pro de Switch 2', '057e:200e': 'Joy-Con' };
const BOTON = 304, CENTRO = 316, INICIO = 172, EV_KEY = 1, EV_ABS = 3;
const lee = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return ''; } };
/* Mapa de teclas de /sys: palabras hexadecimales de 64 bits, la más alta primero */
function tiene(mapa, n){ const l = mapa.split(/\s+/).reverse(), w = l[Math.floor(n / 64)]; try { return !!w && (BigInt('0x' + w) >> BigInt(n % 64) & 1n) === 1n; } catch { return false; } }
const limpio = t => t.replace(/[^\p{L}\p{N} .+-]/gu, ' ').replace(/\b(Sony|Interactive|Entertainment|Microsoft|Nintendo Co ?\.? ?Ltd\.?|Controller|Wireless|Gamepad|Computer)\b/gi, ' ').replace(/\s+/g, ' ').trim();
const nombreDe = (v, p, n) => NOMBRES[`${v}:${p}`] || limpio(n) || 'Mando';

/* Batería: tres rayas por encima del 50 %, dos hasta el 11 %, una por debajo, y 0 cuando está a punto de apagarse */
const rayas = pc => pc > 50 ? 3 : pc > 10 ? 2 : pc > 1 ? 1 : 0;
const NIVELES = { full: 3, high: 3, normal: 2, low: 1, critical: 0 };
/* La que comunica el núcleo. null si va por cable o el mando no la da por ahí */
function bateria(dir){
  let d = dir; for (let i = 0; i < 4; i++, d = path.dirname(d)){
    let l; try { l = fs.readdirSync(path.join(d, 'power_supply')); } catch { continue; }
    for (const x of l){
      const q = path.join(d, 'power_supply', x), c = lee(path.join(q, 'capacity')), nv = lee(path.join(q, 'capacity_level')).toLowerCase(), carga = /^(charging|full)$/i.test(lee(path.join(q, 'status')));
      if (/^\d+$/.test(c)) { const pc = Math.min(100, +c); return { pc, n: rayas(pc), carga }; }
      if (Object.hasOwn(NIVELES, nv)) return { pc: null, n: NIVELES[nv], carga };
    }
  }
  return null;
}

/* La que comunica el Bluetooth. Los mandos que usan bajo consumo (los Xbox Series, por ejemplo) la dan ahí y no siempre en el núcleo.
   uniq: dirección del mando · texto: respuesta de BlueZ o de «upower --dump» */
function deBluez(t, uniq){
  const i = t.indexOf(`dev_${uniq.toUpperCase().replace(/:/g, '_')}': {`); if (i < 0) return null; const q = t.slice(i), f = q.search(/\}\}, '\/org\//), m = (f < 0 ? q : q.slice(0, f)).match(/'org\.bluez\.Battery1': \{[^}]*'Percentage': <byte 0x([0-9a-f]{2})>/i);
  if (!m) return null; const pc = Math.min(100, parseInt(m[1], 16)); return { pc, n: rayas(pc), carga: false };
}
function deUpower(t, uniq){
  for (const b of t.split(/\n(?=Device: )/)){
    if (!b.toLowerCase().includes(uniq.toLowerCase())) continue; const p = b.match(/^\s*percentage:\s*(\d+)/m), carga = /^\s*state:\s*(charging|fully-charged)/m.test(b); if (!p || /should be ignored/.test((b.match(/^\s*percentage:.*$/m) || [''])[0])) continue;
    const pc = Math.min(100, +p[1]); return { pc, n: rayas(pc), carga };
  }
  return null;
}
const pide = (c, a) => new Promise(r => execFile(c, a, { timeout: 2500, maxBuffer: 4e6 }, (e, t) => r(e ? '' : String(t))));
async function bateriaBt(uniq, correr = pide){
  if (!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(uniq)) return null;
  return deBluez(await correr('gdbus', ['call', '--system', '--dest', 'org.bluez', '--object-path', '/', '--method', 'org.freedesktop.DBus.ObjectManager.GetManagedObjects']), uniq) || deUpower(await correr('upower', ['--dump']), uniq);
}

/* alHome(): toque del botón central · alPulsar(): el mismo botón, en cuanto baja · alUsar(): se ha pulsado algo
   alCambiar(evento, mando, lista): 'conectado' · 'desconectado' (con agotado: true si se quedó sin batería) · 'bateria' (se conoce o cambia;
   primera: true si es la primera vez que se sabe) · 'nivel' (ha bajado de escalón mientras se usa: 2, 1 o 0 rayas) */
function crearMandos({ dev = '/dev/input', sys = '/sys/class/input', alHome = () => {}, alPulsar = () => {}, alUsar = () => {}, alCambiar = () => {}, anotar = () => {}, paso = 35, repaso = 2000, largo = 900, cada = 30000, externa = bateriaBt } = {}){
  const abiertos = new Map(), ultimas = new Map(); let reloj = null, buscar = null, vigia = null, primera = true, usoT = 0, bat = 0, pronto = null;
  const publico = m => ({ id: m.id, nombre: m.nombre, marca: m.v === '054c' ? 'ps' : m.v === '057e' ? 'switch' : 'xbox', bat: m.bat, boton: m.fd !== null });
  const lista = () => [...abiertos.values()].map(publico);
  function repasar(){
    let l = []; try { l = fs.readdirSync(sys).filter(x => /^event\d+$/.test(x)); } catch { return; }
    for (const [k, m] of abiertos) if (!l.includes(k)) quitar(k, m);
    for (const k of l){
      const ya = abiertos.get(k); if (ya){ if (ya.fd === null) abrir(k, ya); continue; }
      const d = path.join(sys, k, 'device'); if (!tiene(lee(path.join(d, 'capabilities/key')), BOTON)) continue;
      const v = lee(path.join(d, 'id/vendor')).toLowerCase(), p = lee(path.join(d, 'id/product')).toLowerCase(); let dir = d; try { dir = fs.realpathSync(d); } catch { /* tal cual */ }
      if (v === '28de' && p === '11ff') continue;                                    /* el mando virtual que crea Steam repite lo que hace el de verdad */
      const uniq = lee(path.join(d, 'uniq')), m = { id: k, v, p, dir, uniq, nombre: nombreDe(v, p, lee(path.join(d, 'name'))), fd: null, bat: bateria(dir), abajo: 0, nivel: null, intentos: 0, t: Date.now(), prueba: 0 };
      abiertos.set(k, m); abrir(k, m); if (m.bat) m.nivel = m.bat.n; anotar(`mando: ${m.nombre} (${v}:${p})${m.bat ? ` · batería ${m.bat.pc ?? m.bat.n + '/3'}` : ''}${m.fd === null ? ' · sin acceso a sus botones' : ''}`);
      if (!primera) alCambiar('conectado', publico(m), lista()); if (!m.bat) insistir(m);
    }
    primera = false; if (Date.now() - bat > cada){ bat = Date.now(); for (const m of abiertos.values()) medir(m).catch(() => {}); }
  }
  const viva = m => abiertos.get(m.id) === m;
  async function medir(m){ const b = bateria(m.dir) || await externa(m.uniq); if (b && viva(m)) nueva(m, b); return !!b; }
  /* Recién conectado, el mando tarda un momento en decir cuánta batería tiene */
  async function insistir(m){ for (const ms of [250, 400, 600, 900, 1500, 2500, 5000, 10000, 20000]){ await new Promise(r => setTimeout(r, ms)); if (!viva(m) || m.bat) return; if (await medir(m).catch(() => false)) return; } }
  function nueva(m, b){
    const a = m.bat, igual = JSON.stringify(a) === JSON.stringify(b); m.bat = b; if (m.uniq) ultimas.set(m.uniq, b); if (igual) return;
    if (!a){ m.nivel = b.n; anotar(`mando: ${m.nombre}: batería ${b.pc ?? b.n + '/3'}`); } alCambiar('bateria', { ...publico(m), primera: !a }, lista()); if (!a) return;
    /* Un aviso por escalón y descarga: vuelve a contar cuando se carga */
    if (b.carga || b.n > m.nivel) m.nivel = b.n; else if (b.n < m.nivel){ m.nivel = b.n; alCambiar('nivel', publico(m), lista()); }
  }
  function abrir(k, m){ if (m.intentos > 5) return; m.intentos++; try { m.fd = fs.openSync(path.join(dev, k), fs.constants.O_RDONLY | fs.constants.O_NONBLOCK); } catch { m.fd = null; } }
  function quitar(k, m){ if (m.fd !== null) try { fs.closeSync(m.fd); } catch { /* ya estaba cerrado */ } abiertos.delete(k); const b = m.bat || (Date.now() - m.t < 15000 && ultimas.get(m.uniq)); alCambiar('desconectado', { ...publico(m), agotado: !!b && !b.carga && (b.pc === null ? b.n === 0 : b.pc <= 3), pronto: Date.now() - m.t < 15000 }, lista()); }
  const buf = Buffer.alloc(24 * 64);
  function leer(){
    for (const [k, m] of abiertos){
      if (m.fd === null) continue;
      for (let v = 0; v < 8; v++){
        let n; try { n = fs.readSync(m.fd, buf, 0, buf.length, null); } catch (e){ if (e.code !== 'EAGAIN') quitar(k, m); break; }
        for (let i = 0; i + 24 <= n; i += 24){
          const t = buf.readUInt16LE(i + 16), c = buf.readUInt16LE(i + 18), x = buf.readInt32LE(i + 20);
          if ((t === EV_KEY && x === 1) || (t === EV_ABS && (c === 16 || c === 17) && x)){ const h = Date.now(); if (h - usoT > 400){ usoT = h; alUsar(); } }
          /* Al soltar, y solo si fue un toque: mantenerlo sirve para apagar el mando */
          if (t === EV_KEY && (c === CENTRO || c === INICIO)){ if (x === 1){ m.abajo = Date.now(); alPulsar(); } else if (x === 0 && m.abajo){ if (Date.now() - m.abajo < largo) alHome(publico(m)); m.abajo = 0; } }
        }
        if (n < buf.length) break;
      }
    }
  }
  return {
    empezar(){ if (reloj) return; repasar(); reloj = setInterval(leer, paso); buscar = setInterval(repasar, repaso); try { vigia = fs.watch(dev, () => { clearTimeout(pronto); pronto = setTimeout(repasar, 350); }); vigia.on('error', () => {}); } catch { /* basta con el repaso */ } },
    parar(){ clearInterval(reloj); clearInterval(buscar); clearTimeout(pronto); reloj = null; if (vigia) vigia.close(); for (const m of abiertos.values()) if (m.fd !== null) try { fs.closeSync(m.fd); } catch { /* da igual */ } abiertos.clear(); },
    lista, repasar
  };
}
module.exports = { crearMandos, bateria, deBluez, deUpower, tiene, nombreDe };
