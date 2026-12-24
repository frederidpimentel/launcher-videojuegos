/* Ayudas en pantalla según lo que se esté usando: teclas con teclado y ratón, botones con el mando. Se cambian solas (estilos.css) */
/* teclas: textos de teclado · botones: a b x y, m (menú), dh y dv (cruceta) */
const pista = (teclas, botones, texto) => `<span class="pi"><span class="kt">${teclas.map(k => `<kbd>${k}</kbd>`).join('')}</span><span class="kp">${botones.map(b => `<kbd class="gb g-${b}"></kbd>`).join('')}</span><em>${texto}</em></span>`;
let modo = 'raton', padVisto = '';
/* modo: raton, teclado o mando. Con el mando se oculta el puntero; al mover el ratón vuelve */
function ponerModo(m, p){
  if (p && p.id!==padVisto){ padVisto = p.id; estiloMando(); }
  if (m===modo) return; modo = m; document.documentElement.dataset.modo = m;
}
/* Nombres de los botones: los del mando conectado, salvo que en Ajustes se elija otra cosa */
const estiloPad = () => cfg('pads')!=='auto' ? cfg('pads') : /054c|playstation|dual ?(sense|shock)|wireless controller/i.test(padVisto) && !/xbox|microsoft|045e/i.test(padVisto) ? 'ps' : 'xbox';
function estiloMando(){ document.documentElement.dataset.pad = estiloPad(); }
let mxR = null, myR = 0;
window.addEventListener('pointermove', e => {
  if (e.pointerType==='touch') return; const d = mxR===null ? 0 : Math.hypot(e.screenX-mxR, e.screenY-myR); if (d>=4) ponerModo('raton'); if (mxR===null || d>=4){ mxR = e.screenX; myR = e.screenY; }   /* un roce o un cambio de pantalla no cuentan */
}, {capture:true, passive:true});
window.addEventListener('pointerdown', e => { if (e.pointerType!=='touch') ponerModo('raton'); }, true);
window.addEventListener('keydown', () => { if (modo==='mando') ponerModo('teclado'); }, true);
window.addEventListener('gamepadconnected', e => ponerModo('mando', e.gamepad));
window.addEventListener('gamepaddisconnected', () => { padVisto = ''; ponerModo('raton'); });
/* Con el mando, una línea fija abajo a la derecha dice qué hace cada botón en la pantalla actual */
setInterval(() => {
  const e = document.getElementById('pist'); if (!e || modo!=='mando' || !abierto) return;
  const b = S.view || S.det || S.cmodal ? [['a','Elegir'],['b','Volver']] : S.filter==='library' ? [['a','Abrir'],['m','Opciones'],['y','Cambiar de pestaña']] : [['a','Elegir'],['m','Opciones'],['y','Cambiar de pestaña']], k = b.join(); if (e.dataset.k===k) return;
  e.dataset.k = k; e.innerHTML = b.map(([g,t]) => pista([], [g], t)).join('');
}, 150);
/* Pie de Juegos y Biblioteca */
function pintarPistas(){
  const e = document.querySelector('.keys:not(.bkeys)'); if (!e) return; const lib = S.filter==='library', k = lib ? 'l' : 'j'; if (e.dataset.k===k) return; e.dataset.k = k;
  e.innerHTML = pista(['Intro'],['a'], lib ? 'Abrir' : 'Jugar') + pista(['O'],['m'],'Opciones') + pista(['F'],['y'],'Cambiar de pestaña') + pista(['Supr'],['x'],'Desinstalar') + (lib ? '' : `<span class="pi kt"><kbd>P</kbd><em>Fijar</em></span>`) + `<span class="pi kt"><kbd>M</kbd><em>Silenciar</em></span>`;
}
