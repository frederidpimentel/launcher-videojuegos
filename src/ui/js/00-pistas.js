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
/* El mando que se está usando, si el sistema deja leerlos; si no, lo que dice el navegador */
const padUso = () => typeof mandosL!=='undefined' && mandosL.length ? [...mandosL].sort((a,b) => (b.uso||0)-(a.uso||0))[0] : null;
const marcaPad = () => { const p = padUso(), v = padVisto; return p ? p.marca : /xbox|x-box|microsoft|045e/i.test(v) && !/28de/i.test(v) ? 'xbox' : /28de|steam/i.test(v) ? 'steam' : /054c|playstation|dual ?(sense|shock)|wireless controller/i.test(v) ? 'ps' : 'otro'; };
const estiloPad = () => cfg('pads')!=='auto' ? cfg('pads') : marcaPad()==='ps' ? 'ps' : 'xbox';
/* Icono del botón central: Xbox, PlayStation o Steam según el mando conectado; con cualquier otro, una casa */
const casaPad = () => { const m = marcaPad(); return ['xbox','ps','steam'].includes(m) ? m : 'otro'; };
function estiloMando(){ document.documentElement.dataset.pad = estiloPad(); document.documentElement.dataset.casa = casaPad(); }
let mxR = null, myR = 0;
window.addEventListener('pointermove', e => {
  if (e.pointerType==='touch') return; const d = mxR===null ? 0 : Math.hypot(e.screenX-mxR, e.screenY-myR); if (d>=4) ponerModo('raton'); if (mxR===null || d>=4){ mxR = e.screenX; myR = e.screenY; }   /* un roce o un cambio de pantalla no cuentan */
}, {capture:true, passive:true});
window.addEventListener('pointerdown', e => { if (e.pointerType!=='touch') ponerModo('raton'); }, true);
window.addEventListener('keydown', () => { if (modo==='mando') ponerModo('teclado'); }, true);
window.addEventListener('gamepadconnected', e => ponerModo('mando', e.gamepad));
window.addEventListener('gamepaddisconnected', () => { padVisto = ''; ponerModo('raton'); });
