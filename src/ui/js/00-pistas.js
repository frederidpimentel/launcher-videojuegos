/* Ayudas en pantalla según lo que se esté usando: teclas con teclado y ratón, botones con el mando. Se cambian solas (estilos.css) */
/* teclas: textos de teclado · botones: a b x y, m (menú), l y r (L1 y R1), dh y dv (cruceta), home (botón central). Los textos de cada pantalla los decide 12b-ayudas.js */
/* Las cuatro flechas se dibujan: la letra de la interfaz solo trae dos y las otras salían con otro diseño */
const FLECHA = {'↑':0, '→':90, '↓':180, '←':270}, tecla = k => FLECHA[k]===undefined ? `<kbd>${k}</kbd>` : `<kbd class="fle" aria-label="${k}"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${FLECHA[k]}deg)"><path d="M12 20.500V4M5 11l7-7 7 7"/></svg></kbd>`;
const pista = (teclas, botones, texto) => `<span class="pi"><span class="kt">${teclas.map(tecla).join('')}</span><span class="kp">${botones.map(b => `<kbd class="gb g-${b}"></kbd>`).join('')}</span><em>${texto}</em></span>`;
let modo = 'raton', padVisto = '';
/* modo: raton, teclado o mando. Con el mando se oculta el puntero; al mover el ratón vuelve */
function ponerModo(m, p){
  if (p && p.id!==padVisto){ padVisto = p.id; estiloMando(); }
  if (m===modo) return; modo = m; document.documentElement.dataset.modo = m;
}
/* Nombres de los botones: los del mando conectado, salvo que en Ajustes se elija otra cosa */
const estiloPad = () => cfg('pads')!=='auto' ? cfg('pads') : typeof mandosL!=='undefined' && mandosL.length ? mandosL[0].marca==='ps' ? 'ps' : 'xbox' : /054c|playstation|dual ?(sense|shock)|wireless controller/i.test(padVisto) && !/xbox|microsoft|045e/i.test(padVisto) ? 'ps' : 'xbox';
function estiloMando(){ document.documentElement.dataset.pad = estiloPad(); }
let mxR = null, myR = 0;
window.addEventListener('pointermove', e => {
  if (e.pointerType==='touch') return; const d = mxR===null ? 0 : Math.hypot(e.screenX-mxR, e.screenY-myR); if (d>=4) ponerModo('raton'); if (mxR===null || d>=4){ mxR = e.screenX; myR = e.screenY; }   /* un roce o un cambio de pantalla no cuentan */
}, {capture:true, passive:true});
window.addEventListener('pointerdown', e => { if (e.pointerType!=='touch') ponerModo('raton'); }, true);
window.addEventListener('keydown', () => { if (modo==='mando') ponerModo('teclado'); }, true);
window.addEventListener('gamepadconnected', e => ponerModo('mando', e.gamepad));
window.addEventListener('gamepaddisconnected', () => { padVisto = ''; ponerModo('raton'); });
