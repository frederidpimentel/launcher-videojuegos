'use strict';
/* Lo que el launcher dibuja encima de un juego (el menú Home y los avisos) sin ponerse delante de él. El juego no pierde el foco, así que
   sigue en marcha, a pantalla completa y sin cambiar de tamaño. Una página que no se ve dibuja la interfaz y el ayudante enseña sus píxeles
   en una ventana transparente que no recibe ratón ni teclado. El mismo ayudante retiene los mandos mientras se le pide. */
const { spawn } = require('node:child_process');
const { rutaDe } = require('./ayudante');
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Partición de las páginas que se dibujan sin verse */
const PARTICION = 'lienzo';
const orden = (letra, ...n) => { const b = Buffer.alloc(4 + n.length * 4); b[0] = letra.charCodeAt(0); b[1] = n.length; n.forEach((v, i) => b.writeInt32LE(v | 0, 4 + i * 4)); return b; };
/* pagina: dirección · tam: {an, al} en píxeles de diseño, o null para toda la pantalla · mandos: carpeta de los mandos, o '-' si no se usan
   alTecla(letra, bajada): lo que se pulsa mientras están retenidos */
function crearLienzo({ BrowserWindow, pagina, tam = null, mandos = '-', anotar = () => {}, alTecla = () => {}, ruta = rutaDe(), base = 1536 }){
  let c = null, v = null, medida = null, escala = 1, esperas = [], resto = '', tiene = 0, cola = Promise.resolve();
  const di = b => { if (c && c.stdin.writable) c.stdin.write(b); };
  function proceso(){
    if (c || !ruta) return !!c;
    const p = c = spawn(ruta, ['lienzo', mandos], { stdio: ['pipe', 'pipe', 'ignore'] }), fin = () => { if (c !== p) return; c = null; medida = null; resto = ''; tiene = 0; esperas.splice(0).forEach(e => e.r(null)); };
    p.on('error', e => { anotar('lienzo: ' + e.code); fin(); }); p.on('exit', k => { if (k) anotar('lienzo: termina con ' + k); fin(); }); p.stdin.on('error', () => {});
    p.stdout.on('data', t => { const l = (resto + t).split('\n'); resto = l.pop(); for (const x of l){ const [q, ...a] = x.split(' '); if (q.length === 1){ alTecla(q, a[0] === '1', a[1] === '1'); continue; } const i = esperas.findIndex(e => e.q === q); if (i >= 0) esperas.splice(i, 1)[0].r(a.map(Number)); } });
    return true;
  }
  /* Manda la orden y espera la respuesta «q» */
  const pide = (b, q, ms) => new Promise(r => { if (!c) return r(null); const e = { q, r: x => { clearTimeout(t); r(x); } }, t = setTimeout(() => { esperas = esperas.filter(y => y !== e); r(null); }, ms); esperas.push(e); di(b); });
  function pintado(w, dir, im){
    if (v !== w || !c || !medida) return; const t = im.getSize(); if (!t.width) return; if (c.stdin.writableLength > 24e6){ clearTimeout(w._t); w._t = setTimeout(() => { if (!w.isDestroyed()) w.webContents.invalidate(); }, 60); return; }
    const k = Math.max(1, t.width / w.getContentSize()[0]), x = Math.max(0, dir.x), y = Math.max(0, dir.y), an = Math.min(t.width, medida.an, Math.ceil((dir.x + dir.width) * k)) - x, al = Math.min(t.height, medida.al, Math.ceil((dir.y + dir.height) * k)) - y; if (an < 1 || al < 1) return;
    const q = x === 0 && y === 0 && an === t.width && al === t.height ? im : im.crop({ x, y, width: an, height: al }), z = q.getSize(); di(orden('P', x, y, z.width, z.height)); di(q.toBitmap());
  }
  /* La página mide lo mismo que la ventana del ayudante, píxel a píxel, y se agranda con el zoom. Tiene su propia partición porque el zoom es
     común a todas las ventanas de una dirección, y el tamaño se pone después de crearla porque al crearla se recorta al del escritorio */
  async function hoja(){
    const e = Math.max(1, Math.min(3, escala)), { an, al } = medida;
    if (!v || v.isDestroyed()){
      const w = v = new BrowserWindow({ width: 400, height: 200, useContentSize: true, show: false, frame: false, transparent: true, backgroundColor: '#00000000', webPreferences: { offscreen: true, partition: PARTICION, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
      w.webContents.on('paint', (_e, dir, im) => pintado(w, dir, im)); w.webContents.setFrameRate(60); w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', x => x.preventDefault());
      w._lista = w.loadURL(pagina).then(() => true, () => false);
    }
    const w = v, [a, b] = w.getContentSize(); if (a !== an || b !== al) w.setContentSize(an, al); const ok = await w._lista; if (!ok || w.isDestroyed()) return false; if (w._e !== e){ w._e = e; w.webContents.setZoomFactor(e); await pausa(30); } return true;
  }
  async function preparar(ventana = 0, abajo = 0, t0 = tam){
    if (!proceso()) return null; const t = await pide(orden('M', 0, 0, 0, 0, ventana), 'lienzo', 2500); if (!t || !(t[0] > 0)) return null; escala = t[0] / base; const e = Math.max(1, Math.min(3, escala));
    if (t0){ const q = await pide(orden('M', 0, Math.round(abajo * e), Math.round(t0.an * e), Math.round(t0.al * e), ventana), 'lienzo', 2500); if (!q) return null; medida = { an: q[0], al: q[1] }; } else medida = { an: t[0], al: t[1] };
    return await hoja() && medida;
  }
  return {
    /* Deja la ventana y la página listas, sin enseñarlas. ventana: la del juego, para colocarse sobre ella · otro: tamaño distinto del suyo (null, toda la pantalla) */
    preparar: (ventana, abajo, otro) => { const p = cola.then(() => preparar(parseInt(ventana, 16) || 0, abajo, otro)).catch(e => { anotar('lienzo: ' + e.message); return null; }); cola = p; return p; },
    ejecutar: js => v && !v.isDestroyed() ? v.webContents.executeJavaScript(js).catch(() => undefined) : Promise.resolve(undefined),
    fundir: (hasta, ms) => pide(orden('F', hasta, ms), 'quieto', ms + 1500), negro: (on, ms) => pide(orden('N', 0, on ? 256 : 0, ms), 'liso', ms + 1500),
    /* Esconde del todo la ventana del juego mientras el escritorio la minimiza, para que no se vea su animación, y la deja como estaba */
    ver: (ventana, si) => { const n = parseInt(ventana, 16) || 0; return n && c ? pide(orden('O', n, si ? 1 : 0), 'visto', 800) : Promise.resolve(null); },
    /* Espera a que esa ventana ocupe toda la pantalla y se quede quieta */
    llena: async (ventana, ms) => ((await pide(orden('L', parseInt(ventana, 16) || 0, ms), 'lleno', ms + 1000)) || [0])[0] === 1,
    /* on: 2, mandos y teclado; 1, mandos. Devuelve cuántos mandos y teclados retiene */
    soltarTeclado(){ if (c) di(orden('K')); }, async retener(on){ if (!on){ tiene = 0; di(orden('G', 0)); return 0; } if (!proceso()) return 0; tiene = ((await pide(orden('G', on), 'mandos', 1500)) || [0]).reduce((x, y) => x + y, 0); return tiene; }, get reteniendo(){ return tiene > 0; },
    get activo(){ return !!c; }, get medida(){ return medida; },
    cerrar(){ tiene = 0; if (c) try { c.stdin.end(orden('Q')); } catch { /* ya terminó */ } c = null; medida = null; esperas.splice(0).forEach(e => e.r(null)); if (v && !v.isDestroyed()){ clearTimeout(v._t); v.destroy(); } v = null; }
  };
}
module.exports = { crearLienzo, orden, pausa, PARTICION };
