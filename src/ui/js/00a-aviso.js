/* Aviso de abajo, el mismo para todo. También lo usa aviso.html, la página que se dibuja encima de un juego.
   {titulo, texto, icono (SVG propio), imagen, pila (SVG propio), barra (0 a 100, o -1), ms, luego: un segundo mensaje con la misma forma} */
const nodoA = (t, c) => { const x = document.createElement(t); if (c) x.className = c; return x; };
function textoAviso(o){
  const c = nodoA('span', 'mtx'), b = nodoA('b'); b.textContent = o.titulo || ''; c.append(b); if (o.texto){ const m = nodoA('em'); m.textContent = o.texto; c.append(m); }
  if (o.barra >= 0){ const q = nodoA('i', 'mtb'), r = nodoA('i'); r.style.width = Math.min(100, o.barra) + '%'; q.append(r); c.append(q); }
  /* Lo que se puede hacer manteniendo pulsado el botón central */
  if (o.pie){ const q = nodoA('span', 'mth'); q.append('Mantén', nodoA('kbd', 'gb g-home'), o.pie); c.append(q); } return c;
}
function llenarAviso(e, o){
  e.className = 'vtoast mto' + (o.clase ? ' ' + o.clase : '') + (o.pie ? ' con' : ''); e.dataset.pad = o.marca || 'xbox'; e.removeAttribute('style'); e.replaceChildren(); const ico = () => { const i = nodoA('span', 'mtg'); i.innerHTML = o.icono; return i; };
  if (o.imagen){ const i = nodoA('img', 'mti'); i.alt = ''; i.onerror = () => { if (o.icono) i.replaceWith(ico()); else i.remove(); }; i.src = o.imagen; e.append(i); } else if (o.icono) e.append(ico());
  const v = nodoA('span', 'mtv'); v.append(textoAviso(o)); e.append(v); const p = nodoA('span', 'mtp'); p.innerHTML = o.pila || ''; e.append(p); if (o.pie) e.append(nodoA('i', 'mtf')); return e;
}
let avA = null;      /* el que se está viendo */
const quietoA = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
/* Se resuelve cuando ha desaparecido */
function mostrarAviso(e, o){
  return new Promise(fin => {
    llenarAviso(e, o); e.getBoundingClientRect(); e.classList.add('on'); const a = avA = {e, t0:performance.now(), c:0, pie:!!o.pie}; if (o.clase==='cien') fiesta(e);
    a.cierra = ms => { clearTimeout(a.c); a.c = setTimeout(() => { e.classList.remove('on'); if (avA===a) avA = null; setTimeout(() => fin(true), 320); }, ms); }; a.cierra(o.ms || 4500); if (o.luego) seguirAviso(o.luego);
  });
}
/* Quita antes de tiempo el que se está viendo. con: solo si ofrecía algo */
function cerrarAviso(con){ if (avA && (!con || avA.pie)) avA.cierra(0); }
/* Mientras se mantiene el botón, el aviso se va llenando y no se va */
function apretarAviso(on){ const a = avA; if (!a || !a.pie) return; a.e.classList.toggle('va', !!on); if (on) clearTimeout(a.c); else a.cierra(2600); }
/* Juego completado: el trofeo aparece solo, estalla en destellos y la pastilla se abre a los dos lados */
function fiesta(e){
  const g = e.querySelector('.mtg'), v = e.querySelector('.mtv'); if (!g || quietoA()) return; const w = v.offsetWidth, h = v.offsetHeight, F = 'cubic-bezier(.22,.8,.3,1)';
  for (let i = 0; i < 18; i++){ const p = nodoA('i', 'mch'), an = i/18*Math.PI*2 + (i%2)*.17, r = 62 + (i%3)*26; g.append(p); p.animate([{translate:'0 0', scale:0, opacity:0},{translate:`${Math.cos(an)*r*.55}px ${Math.sin(an)*r*.4}px`, scale:1.2, opacity:1, offset:.3},{translate:`${Math.cos(an)*r}px ${Math.sin(an)*r*.72}px`, scale:.2, opacity:0}], {duration:1150+(i%4)*130, delay:300, easing:'cubic-bezier(.1,.7,.3,1)', fill:'both'}).onfinish = () => p.remove(); }
  const o = nodoA('i', 'mco'); g.append(o); o.animate([{scale:.4, opacity:0},{scale:1, opacity:.9, offset:.25},{scale:2.5, opacity:0}], {duration:900, delay:260, easing:'ease-out', fill:'both'}).onfinish = () => o.remove();
  g.firstElementChild.animate([{scale:0, rotate:'-50deg'},{scale:1.25, rotate:'8deg', offset:.6},{scale:1, rotate:'0deg'}], {duration:640, easing:F, fill:'backwards'});
  v.style.overflow = 'hidden'; v.style.height = h+'px'; v.animate([{width:'0px', opacity:0, marginLeft:'-16px'},{width:w+'px', opacity:0, marginLeft:'0px', offset:.55},{width:w+'px', opacity:1, marginLeft:'0px'}], {duration:900, delay:760, easing:F, fill:'backwards'}).onfinish = () => { v.style.overflow = v.style.height = ''; };
}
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
