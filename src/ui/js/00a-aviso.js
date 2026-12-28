/* Aviso de abajo, el mismo para todo. También lo usa aviso.html, la página que se dibuja encima de un juego.
   {titulo, texto, icono (SVG propio), imagen, pila (SVG propio), barra (0 a 100, o -1), ms, luego: un segundo mensaje con la misma forma} */
const nodoA = (t, c) => { const x = document.createElement(t); if (c) x.className = c; return x; };
/* La frase traducida, con los botones donde caigan en ese idioma */
const trozosA = (k, l) => { const [a, b] = tx(k).split('{0}'); return [a.trim(), ...l, (b || '').trim()].filter(x => x!==''); };
function textoAviso(o){
  const c = nodoA('span', 'mtx'), b = nodoA('b'); b.textContent = o.titulo || ''; c.append(b); if (o.texto){ const m = nodoA('em'); m.textContent = o.texto; c.append(m); }
  if (o.barra >= 0){ const q = nodoA('i', 'mtb'), r = nodoA('i'); r.style.width = Math.min(100, o.barra) + '%'; q.append(r); c.append(q); }
  /* Lo que se puede hacer manteniendo pulsado el botón central */
  if (o.pie){ const q = nodoA('span', 'mth'); const m = nodoA('span', 'cm'), k = nodoA('span', 'ck'), t = x => { const y = nodoA('kbd', 'an'); y.textContent = x; return y; }; m.append(...trozosA('Mantén {0}', [nodoA('kbd', 'gb g-home')])); k.append(...trozosA('Pulsa {0}', [t('Shift'), '+', t('Tab')])); q.append(m, k, o.pie); c.append(q); } return c;
}
function llenarAviso(e, o){
  e.className = 'vtoast mto' + (o.clase ? ' ' + o.clase : '') + (o.pie ? ' con' : ''); e.dataset.pad = o.marca || 'xbox'; e.dataset.casa = o.casa || 'otro'; e.dataset.control = o.control || 'mando'; e.removeAttribute('style'); e.replaceChildren(); const ico = () => { const i = nodoA('span', 'mtg'); i.innerHTML = o.icono; return i; };
  if (o.imagen){ const i = nodoA('img', 'mti'); i.alt = ''; i.onerror = () => { if (o.icono) i.replaceWith(ico()); else i.remove(); }; i.src = o.imagen; e.append(i); } else if (o.icono) e.append(ico());
  const v = nodoA('span', 'mtv'); v.append(textoAviso(o)); e.append(v); const p = nodoA('span', 'mtp'); p.innerHTML = o.pila || ''; e.append(p); if (o.pie) e.append(nodoA('i', 'mtf')); return e;
}
/* Se ha pasado del mando al teclado, o al revés, con un aviso a la vista */
function ponerControl(c, casa){ controlL = c; if (avA) avA.e.dataset.control = c; if (casa && casa!=='no') for (const e of [avA && avA.e, logroA && logroA.e]) if (e) e.dataset.casa = casa; }
let avA = null;      /* el que se está viendo */
const quietoA = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
/* Se resuelve cuando ha desaparecido */
function mostrarAviso(e, o){
  return new Promise(fin => {
    llenarAviso(e, o); e.getBoundingClientRect(); e.classList.add('on'); const a = avA = {e, t0:performance.now(), c:0, pie:!!o.pie};
    a.cierra = ms => { clearTimeout(a.c); a.c = setTimeout(() => { e.classList.remove('on'); if (avA===a) avA = null; setTimeout(() => fin(true), 320); }, ms); }; a.cierra(o.ms || 4500); if (o.luego) seguirAviso(o.luego);
  });
}
/* Quita antes de tiempo el que se está viendo. con: solo si ofrecía algo */
function cerrarAviso(con){ if (logroA){ if (!con || logroA.o.pie) logroA.corta = logroA.corta || .001; return; } if (avA && (!con || avA.pie)) avA.cierra(0); }
/* Mientras se mantiene el botón, el aviso se va llenando y no se va */
function apretarAviso(on){ if (logroA){ logroA.prieta = !!on && !!logroA.o.pie; return; } const a = avA; if (!a || !a.pie) return; a.e.classList.toggle('va', !!on); if (on) clearTimeout(a.c); else a.cierra(2600); }
/* Cambia el mensaje del aviso que se está viendo: la pastilla se alarga hacia los dos lados, el texto sale por arriba y el nuevo entra por abajo */
function seguirAviso(o){ const a = avA; if (!a || a.sigue) return false; a.sigue = true; clearTimeout(a.c); setTimeout(() => cambiarAviso(a, o).then(() => a.cierra(o.ms || 4500)), Math.max(0, 1500-(performance.now()-a.t0))); return true; }
async function cambiarAviso(a, o){
  const e = a.e, v = e.querySelector('.mtv'), viejo = v.querySelector('.mtx'), p = e.querySelector('.mtp'), nuevo = textoAviso(o), w1 = v.offsetWidth, h1 = v.offsetHeight; if (!viejo) return;
  nuevo.style.visibility = 'hidden'; v.append(nuevo); p.innerHTML = o.pila || ''; const w2 = v.offsetWidth, wp = p.offsetWidth, hueco = o.pila ? parseFloat(getComputedStyle(e).columnGap) || 0 : 0;
  if (quietoA()){ viejo.remove(); nuevo.style.visibility = ''; return; }
  p.style.opacity = 0; const T = {duration:420, easing:'cubic-bezier(.3,.75,.25,1)', fill:'forwards'}; v.style.height = h1+'px'; v.style.overflow = 'hidden';
  v.animate([{width:w1+'px'},{width:w2+'px'}], T); const T2 = p.animate([{width:'0px', marginLeft:-hueco+'px'},{width:wp+'px', marginLeft:'0px'}], T); await T2.finished;      /* sigue centrada mientras crece */
  nuevo.style.visibility = ''; viejo.animate([{translate:'0 0', opacity:1},{translate:'0 -115%', opacity:0}], {duration:360, easing:'cubic-bezier(.5,0,.75,.4)', fill:'forwards'});
  await Promise.all([nuevo.animate([{translate:'0 115%', opacity:0},{translate:'0 0', opacity:1}], {duration:440, delay:140, easing:'cubic-bezier(.22,.8,.3,1)', fill:'both'}).finished, p.animate([{opacity:0, scale:.6},{opacity:1, scale:1}], {duration:360, delay:260, easing:'cubic-bezier(.22,.8,.3,1)', fill:'both'}).finished]); viejo.remove();
}
