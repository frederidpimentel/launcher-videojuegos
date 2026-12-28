/* ===== Colocar un juego: los demás se oscurecen y la portada se mueve entre ellos hasta confirmar =====
   pin: los fijados de Juegos · rejilla: orden personalizado en Biblioteca 1 · lado: el mismo orden en la lista de Biblioteca 2.
   Se mueve con las flechas, con las que salen a los lados o arrastrándolo con el ratón. */
let pinMv = null, arr = null, soltadoT = -1e9;
const PINF = {l:[tx('Mover a la izquierda'),'M15 5l-7 7 7 7'], r:[tx('Mover a la derecha'),'M9 5l7 7-7 7'], u:[tx('Subir'),'M5 15l7-7 7 7'], d:[tx('Bajar'),'M5 9l7 7 7-7']};
const pinFl = k => `<span role="button" class="pa ${k}" aria-label="${PINF[k][0]}"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${PINF[k][1]}"/></svg></span>`;
const pinShown = () => visible().map(g => g.id).filter(id => S.pins.includes(id));
const pinLista = () => pinMv.tipo==='pin' ? pinShown() : pinMv.tipo==='lado' ? lista2().map(g => g.id) : visible().map(g => g.id);
const pinCaja = () => pinMv.tipo==='lado' ? $('det').querySelector('.dsl') : $('row');
const pinEl = (id = pinMv.id) => [...pinCaja().children].find(e => (e.dataset.g || e.dataset.id)===id);
function pinEnds(){
  const t = pinEl(), l = pinLista(), i = l.indexOf(pinMv.id); if (!t) return;
  t.querySelectorAll('.pa').forEach(a => a.classList.toggle('off', /l|u/.test(a.classList[1]) ? i<=0 : i>=l.length-1));
}
/* Mientras se coloca, el borde forma parte de la portada: se mueve con ella y no puede separarse */
function pinFrame(){
  const t = pinEl(); if (!t || t.querySelector('.pfr')) return;
  const f = document.createElement('span'); f.className = 'bfr pfr'; t.appendChild(f);
  t.insertAdjacentHTML('beforeend', pinMv.tipo==='lado' ? pinFl('u') + pinFl('d') : pinFl('l') + pinFl('r'));
  t.querySelectorAll('.pa').forEach(a => a.onclick = e => { e.preventDefault(); e.stopPropagation(); pinStep(/l|u/.test(a.classList[1]) ? -1 : 1); });
  pinEnds();
}
function pinStart(id, tipo = 'pin'){
  if (pinMv) pinEnd(false); const lado = tipo==='lado', fl = lado ? ['↑','↓'] : tipo==='pin' ? ['←','→'] : ['←','→','↑','↓'];
  const box = document.createElement('div'); box.id = 'pinmv'; box.className = tipo;
  box.innerHTML = `<p role="status">${pista(fl, lado ? ['dv'] : tipo==='pin' ? ['dh'] : ['dh','dv'],tx('Mover'))}${pista(['Enter'],['a'],tx('Confirmar'))}${pista(['Esc'],['b'],tx('Cancelar'))}</p>`;
  document.body.appendChild(box);
  pinMv = {id, tipo, box, prev:(tipo==='pin' ? S.pins : S.orden || []).slice()};
  S.omenu = S.lmenu = false; renderOpt(); renderLm(); if (tipo!=='lado' && S.sel!==id) select(id); void pinCaja().offsetWidth; pinCaja().classList.add('pinmv'); const t = pinEl(); if (!t){ pinEnd(false); return; }
  t.classList.add('mv'); t.focus({preventScroll:true}); pinFrame(); pinPlace(); pinVer();
}
const pinVer = () => { const t = pinMv && pinMv.tipo!=='pin' && !arr && pinEl(); if (t) t.scrollIntoView({block:'nearest', behavior:reduce() ? 'auto' : 'smooth'}); };
/* Lleva el juego al puesto j de los que se ven. Solo se mueve su nodo: las portadas no se vuelven a cargar y cada una viaja desde donde estaba */
function pinA(j){
  const l = pinLista(), i = l.indexOf(pinMv.id); j = Math.max(0, Math.min(l.length-1, j)); if (i<0 || i===j) return false;
  if (pinMv.tipo==='pin') for (let k = i, d = j>i ? 1 : -1; k!==j; k += d){ const a = S.pins.indexOf(pinMv.id), b = S.pins.indexOf(l[k+d]); [S.pins[a],S.pins[b]] = [S.pins[b],S.pins[a]]; }
  else moverOrden(pinMv.id, l[j], j>i);
  const c = pinCaja(), t = pinEl(), ref = pinEl(l[j]), antes = new Map([...c.children].map(e => [e, e.getBoundingClientRect()])); if (j>i) ref.after(t); else ref.before(t);
  if (!reduce()) for (const [e, a] of antes){ if (arr && e===t) continue; const b = e.getBoundingClientRect(), dx = a.left+a.width/2-b.left-b.width/2, dy = a.top+a.height/2-b.top-b.height/2; if (Math.abs(dx)>1 || Math.abs(dy)>1) e.animate([{translate:`${dx}px ${dy}px`},{translate:'0 0'}], {duration:e===t ? 300 : 420, easing:'cubic-bezier(.22,.8,.3,1)'}); }
  pinEnds(); SND.play('nav'); t.focus({preventScroll:true}); pinVer(); return true;
}
function pinStep(d){ if (pinMv) pinA(pinLista().indexOf(pinMv.id)+d); }
const pinFila = () => { const l = [...pinCaja().children]; return l.filter(e => e.offsetTop===l[0].offsetTop).length || 1; };
function pinTecla(key){
  const v = key==='ArrowUp' || key==='ArrowDown', d = key==='ArrowLeft' || key==='ArrowUp' ? -1 : 1, t = pinMv.tipo;
  if (t==='pin' ? !v : t==='lado' ? v : !v) pinStep(d); else if (t==='rejilla'){ const n = pinFila(), l = pinLista(), i = l.indexOf(pinMv.id); if (d<0 ? i-n>=0 : Math.floor(i/n) < Math.floor((l.length-1)/n)) pinA(i+d*n); }
}
function pinEnd(ok){
  if (!pinMv) return; const {tipo, id, prev, box} = pinMv, c = pinCaja(); if (!ok){ if (tipo==='pin') S.pins = prev; else S.orden = prev; }
  box.remove(); pinMv = arr = null; if (c){ c.classList.remove('pinmv'); c.querySelectorAll('.pfr, .pa').forEach(f => f.remove()); [...c.children].forEach(e => { e.classList.remove('mv','cogida'); e.style.translate = ''; }); }
  if (tipo==='lado'){ renderDet(); const t = $('det').querySelector(`[data-g="${id}"]`); if (t){ t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest'}); } }
  else { S.keepY = tipo==='rejilla'; render(); S.keepY = false; const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true}); }
  save(); SND.play(ok ? 'ok' : 'back'); cr = null;
}
function pinPlace(){
  if (!pinMv) return; const t = pinEl(), p = pinMv.box.querySelector('p');
  if (t && pinMv.tipo==='pin') p.style.top = (t.getBoundingClientRect().bottom+18)+'px'; else p.style.top = (innerHeight-70)+'px';
  if (arr && arr.mv) pinArrastra();
  requestAnimationFrame(pinPlace);
}
/* Arrastrar: la portada va con el ratón y cambia de puesto al entrar en el de otra */
function pinArrastra(){
  const c = pinCaja(), t = pinEl(), l = pinLista(), cr0 = c.getBoundingClientRect(); if (!t) return;
  for (const [j, id] of l.entries()){ if (id===pinMv.id) continue; const e = pinEl(id), x = cr0.left+e.offsetLeft-c.offsetLeft-c.scrollLeft, y = cr0.top+e.offsetTop-c.offsetTop-c.scrollTop;
    if (arr.x>x && arr.x<x+e.offsetWidth && arr.y>y && arr.y<y+e.offsetHeight){ if (performance.now()-arr.t > 90){ arr.t = performance.now(); pinA(j); } break; } }
  t.style.translate = 'none'; const b = t.getBoundingClientRect(); t.style.translate = `${pinMv.tipo==='lado' ? 0 : arr.x-arr.dx-b.left}px ${pinMv.tipo==='pin' ? 0 : arr.y-arr.dy-b.top}px`;
  const m = 70; if (pinMv.tipo==='lado'){ if (arr.y < cr0.top+m) c.scrollTop -= 9; else if (arr.y > cr0.bottom-m) c.scrollTop += 9; } else if (pinMv.tipo==='rejilla'){ if (arr.y < m) window.scrollBy(0, -10); else if (arr.y > innerHeight-m) window.scrollBy(0, 10); }
}
window.addEventListener('pointerdown', e => {
  const t = pinMv && !e.button && pinEl(); if (!t || !t.contains(e.target) || e.target.closest('.pa')) return; e.preventDefault(); const r = t.getBoundingClientRect(); arr = {dx:e.clientX-r.left, dy:e.clientY-r.top, x:e.clientX, y:e.clientY, x0:e.clientX, y0:e.clientY, mv:false, t:-1e9};
}, true);
window.addEventListener('pointermove', e => { if (!arr) return; arr.x = e.clientX; arr.y = e.clientY; if (!arr.mv && Math.hypot(arr.x-arr.x0, arr.y-arr.y0) > 5){ arr.mv = true; pinEl().classList.add('cogida'); } }, true);
['pointerup','pointercancel','blur'].forEach(n => window.addEventListener(n, e => {
  if (!arr || (n==='blur' && e.target!==window)) return; const mv = arr.mv, t = pinMv && pinEl(); arr = null; if (!mv || !t) return; soltadoT = performance.now(); t.classList.remove('cogida'); const x = t.style.translate; t.style.translate = ''; if (x && x!=='none' && !reduce()) t.animate([{translate:x},{translate:'0 0'}], {duration:260, easing:'cubic-bezier(.22,.8,.3,1)'});
}, true));
window.addEventListener('keydown', e => {
  if (!pinMv || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.key.startsWith('Arrow')){ if (e.repeat && e.timeStamp-lastMv < 110) return; lastMv = e.timeStamp; pinTecla(e.key); }
  else if (e.key==='Enter' && !e.repeat) pinEnd(true); else if (e.key==='Escape' || e.key==='Backspace') pinEnd(false);
}, true);
window.addEventListener('click', e => {
  if (!pinMv || pinMv.box.contains(e.target) || e.target.closest('.pa')) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.detail && performance.now()-soltadoT > 250) pinEnd(true);
}, true);
['mouseover','mousemove','pointerover','pointermove','dragstart'].forEach(n => window.addEventListener(n, e => { if (pinMv){ e.stopImmediatePropagation(); if (n==='dragstart') e.preventDefault(); } }, true));
/* Con el orden personalizado, desde dónde se puede mover un juego */
const movible = () => S.filter==='library' && !S.view && !S.tro && vista().sort==='custom' && !(S.det ? S.q2 : S.q);
function moverEnLado(id){ if (!movible() || !lista2().some(g => g.id===id)) return false; pinStart(id, 'lado'); return true; }
document.addEventListener('contextmenu', e => { const r = S.det && e.target.closest && e.target.closest('#det .dgi'); if (r && movible()){ e.preventDefault(); moverEnLado(r.dataset.g); } });
