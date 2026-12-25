/* ===== Animación al abrir un juego =====
   Empieza cuando el juego arranca de verdad (lo avisa src/main/juego.js), así que las ventanas que Steam muestre antes van primero.
   Arte del juego a pantalla completa, después su logotipo y, al final, negro hasta que aparece la ventana del juego. */
let lanz = null, lanzT = -1e9;                 /* lanz: animación en pantalla · lanzT: última vez que se pulsó Jugar */
const LZ = {logo:900, negro:3100, fin:3700, tope:25000};
/* Las imágenes se piden al pulsar Jugar, para que estén listas cuando el juego arranque */
function prepararLanzamiento(id){ [imagenDe(id, 'banner'), `arte/${id}/logo`].forEach(u => { const i = new Image(); i.src = u; }); }
function lanzar(id){
  const g = GAMES.find(x => x.id===id); if (!g || boot || lanz) return;
  const e = document.createElement('div'), t0 = performance.now(), quieto = reduce(); e.id = 'lanza'; e.setAttribute('role','status'); e.setAttribute('aria-label', 'Abriendo '+g.title);
  e.innerHTML = `<img class="lza" src="${imagenDe(id, 'banner')}" alt=""><div class="lzs"></div><div class="lzl"><img src="arte/${id}/logo" alt=""><b hidden>${g.title}</b></div><div class="lzn"></div>`;
  const li = e.querySelector('.lzl img'), sin = () => { li.remove(); e.querySelector('.lzl b').hidden = false; }; li.onerror = sin;
  document.body.appendChild(e); lanz = {e, id, t0, T:[]};
  const A = (q, k, o) => e.querySelector(q).animate(k, {fill:'both', easing:'cubic-bezier(.22,.8,.3,1)', ...o});
  e.animate([{opacity:0},{opacity:1}], {duration:quieto ? 1 : 420, easing:'ease-out', fill:'both'});
  if (!quieto) A('.lza', [{transform:'scale(1.08)'},{transform:'scale(1)'}], {duration:LZ.fin, easing:'cubic-bezier(.16,.6,.3,1)'});
  A('.lzs', [{opacity:0},{opacity:1}], {duration:900, delay:LZ.logo-200});
  A('.lzl', quieto ? [{opacity:0},{opacity:1}] : [{opacity:0, transform:'scale(.94)'},{opacity:1, transform:'scale(1)'}], {duration:quieto ? 1 : 1000, delay:quieto ? 0 : LZ.logo});
  A('.lzn', [{opacity:0},{opacity:1}], {duration:LZ.fin-LZ.negro, delay:LZ.negro, easing:'ease-in'});
  lanz.T.push(setTimeout(quitarLanzamiento, LZ.tope));        /* si el juego no llega a mostrarse, se vuelve al launcher */
}
function quitarLanzamiento(){
  if (!lanz) return; const {e, T} = lanz; T.forEach(clearTimeout); lanz = null; bootPadHeld = true;
  const a = e.animate([{opacity:getComputedStyle(e).opacity},{opacity:0}], {duration:reduce() ? 1 : 380, easing:'ease-out', fill:'forwards'}); a.onfinish = () => e.remove(); setTimeout(() => e.remove(), 600);
}
/* Una vez en negro, cualquier botón o tecla devuelve el launcher */
const saltarLanzamiento = () => { if (lanz && performance.now()-lanz.t0 > LZ.fin) quitarLanzamiento(); };
window.addEventListener('keydown', e => { if (!lanz || /^F\d+$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) saltarLanzamiento(); }, true);
window.addEventListener('pointerdown', e => { if (!lanz) return; e.preventDefault(); e.stopImmediatePropagation(); saltarLanzamiento(); }, true);
/* Cuando el juego toma la pantalla, el launcher se queda en negro detrás un momento y vuelve a su sitio sin que se vea */
window.addEventListener('blur', () => { if (lanz) lanz.T.push(setTimeout(quitarLanzamiento, 4000)); });
window.addEventListener('focus', () => { if (lanz && performance.now()-lanz.t0 > LZ.fin) quitarLanzamiento(); });
window.launcher.alJugar(({id, estado}) => { if (estado==='abierto') lanzar(id); else if (lanz && lanz.id===id) quitarLanzamiento(); });
