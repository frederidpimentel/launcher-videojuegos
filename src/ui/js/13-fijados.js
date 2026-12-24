/* Colocar un juego fijado: los demás se oscurecen y la portada se mueve entre los fijados hasta confirmar */
let pinMv = null;
/* Mientras se coloca un fijado, el borde forma parte de la portada: se mueve con ella y no puede separarse */
const PIN_ARROWS = '<span role="button" class="pa l" aria-label="Mover a la izquierda"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></span><span role="button" class="pa r" aria-label="Mover a la derecha"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>';
function pinEnds(t){
  const l = pinShown(), i = l.indexOf(pinMv.id);
  t.querySelector('.pa.l').classList.toggle('off', i<=0); t.querySelector('.pa.r').classList.toggle('off', i>=l.length-1);
}
function pinFrame(){
  const t = $('row').querySelector('.tile.sel'); if (!t || t.querySelector('.pfr')) return;
  const f = document.createElement('span'); f.className = 'bfr pfr'; t.appendChild(f);
  t.insertAdjacentHTML('beforeend', PIN_ARROWS);
  t.querySelectorAll('.pa').forEach(a => a.onclick = e => { e.stopPropagation(); pinStep(a.classList.contains('l') ? -1 : 1); });
  pinEnds(t);
}
function pinStart(id){
  if (pinMv) pinMv.box.remove();
  const box = document.createElement('div'); box.id = 'pinmv';
  box.innerHTML = `<p role="status">${pista(['←','→'],['dh'],'Mover')}${pista(['Intro'],['a'],'Confirmar')}${pista(['Esc'],['b'],'Cancelar')}</p>`;
  document.body.appendChild(box);
  pinMv = {id, box, prev:S.pins.slice()};
  S.omenu = false; renderOpt(); void $('row').offsetWidth; $('row').classList.add('pinmv');
  const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true});
  pinFrame(); pinPlace();
}
const pinShown = () => visible().map(g => g.id).filter(id => S.pins.includes(id));
function pinStep(d){
  if (!pinMv) return;
  const l = pinShown(), i = l.indexOf(pinMv.id), o = l[i+d]; if (i<0 || !o) return;
  const a = S.pins.indexOf(pinMv.id), b = S.pins.indexOf(o); [S.pins[a],S.pins[b]] = [S.pins[b],S.pins[a]];
  render(); pinFrame(); const c = $('row').querySelector('.tile.sel'); if (c) pinEnds(c); SND.play('nav');
  const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true});
}
function pinEnd(ok){
  if (!pinMv) return;
  if (!ok) S.pins = pinMv.prev;
  pinMv.box.remove(); pinMv = null; $('row').classList.remove('pinmv'); $('row').querySelectorAll('.pfr, .pa').forEach(f => f.remove());
  render(); SND.play(ok ? 'ok' : 'back');
  const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true});
}
function pinPlace(){
  if (!pinMv) return;
  const t = $('row').querySelector('.tile.sel');
  if (t){
    const r = t.getBoundingClientRect(), p = pinMv.box.querySelector('p');
    p.style.top = (r.bottom+18)+'px';
  }
  requestAnimationFrame(pinPlace);
}
window.addEventListener('keydown', e => {
  if (!pinMv || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.key==='ArrowLeft') pinStep(-1); else if (e.key==='ArrowRight') pinStep(1);
  else if (e.key==='Enter' && !e.repeat) pinEnd(true); else if (e.key==='Escape' || e.key==='Backspace') pinEnd(false);
}, true);
window.addEventListener('click', e => {
  if (!pinMv || pinMv.box.contains(e.target) || e.target.closest('#row .pa')) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (e.detail) pinEnd(true);
}, true);
['mouseover','mousemove','pointerover','pointermove','dragstart'].forEach(n => window.addEventListener(n, e => { if (pinMv){ e.stopImmediatePropagation(); if (n==='dragstart') e.preventDefault(); } }, true));
