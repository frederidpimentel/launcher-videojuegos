'use strict';
/* Avisos del launcher por encima de un juego. La interfaz está detrás, así que el aviso se dibuja en una página aparte que no se ve
   (src/ui/aviso.html, con el mismo diseño) y su imagen se la enseña el ayudante. */
const pausa = ms => new Promise(r => setTimeout(r, ms));
function crearAvisos({ BrowserWindow, ayudante, anotar = () => {}, escritorio }){
  let v = null, lista = null, reloj = null, cola = Promise.resolve();
  function pagina(){
    clearTimeout(reloj); if (v && !v.isDestroyed()) return lista;
    v = new BrowserWindow({ width: 1400, height: 320, show: false, frame: false, transparent: true, backgroundColor: '#00000000', webPreferences: { offscreen: true, sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
    v.webContents.setFrameRate(10); return lista = v.loadURL('app://launcher/aviso.html');
  }
  async function pintar(o, ms, sobre){
    await pagina(); const w = v, t = await escritorio(), z = Math.max(1, Math.min(2.5, (t ? t[0] : 1536) / 1536)); w.webContents.setZoomFactor(z);
    const r = await w.webContents.executeJavaScript(`ponerAviso(${JSON.stringify(o)})`); await pausa(140); if (!r) return false;
    const im = await w.webContents.capturePage({ x: 0, y: 0, width: Math.min(1400, Math.ceil(r.an * z)), height: Math.min(320, Math.ceil(r.al * z)) }), { width: ancho, height: alto } = im.getSize(); reloj = setTimeout(() => { if (v === w) v = null; if (!w.isDestroyed()) w.destroy(); }, 30000);
    return ancho > 0 && ayudante.aviso({ ancho, alto, datos: im.toBitmap() }, ms, sobre);
  }
  return {
    /* De uno en uno. Se resuelve cuando ha desaparecido */
    pintar: (o, ms = 4500, sobre = '') => { const p = cola.then(() => pintar(o, ms, sobre)).catch(e => { anotar('aviso: ' + e.message); return false; }); cola = p; return p; },
    cerrar(){ clearTimeout(reloj); if (v && !v.isDestroyed()) v.destroy(); v = null; }
  };
}
module.exports = { crearAvisos };
