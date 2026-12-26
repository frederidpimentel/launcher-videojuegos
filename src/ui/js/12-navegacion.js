/* Flechas dentro de un menú abierto: arriba y abajo recorren las opciones; izquierda y derecha, el botón de invertir orden */
function menuNav(box, key){
  const ae = document.activeElement, row = ae && ae.closest ? ae.closest('.srow') : null, onRv = !!(ae && ae.classList && ae.classList.contains('rv'));
  if (key==='ArrowRight' || key==='ArrowLeft'){ if (row && box.contains(row)){ const t = key==='ArrowRight' ? row.querySelector('.rv') : row.firstElementChild; if (t) t.focus(); } return; }
  const its = [...box.querySelectorAll('button:not(:disabled):not(.rv), input')].filter(x => x.offsetParent!==null); if (!its.length) return;
  const i = its.indexOf(onRv ? row.firstElementChild : ae), d = key==='ArrowDown' ? 1 : -1;
  let t = its[i<0 ? (d>0 ? 0 : its.length-1) : (i+d+its.length) % its.length];      /* del final se pasa al principio, y al revés */
  if (onRv){ const r2 = t.closest('.srow'); if (r2 && r2.querySelector('.rv')) t = r2.querySelector('.rv'); }
  t.focus({preventScroll:true}); if (box.scrollHeight>box.clientHeight) t.scrollIntoView({block:'nearest'});
}
/* Botón al que pertenece el menú abierto: el marco no sale de él hasta que el menú se cierra */
function menuOwner(){
  if (S.cmodal) return null;
  const q = S.det && !S.tro ? (S.dmenu ? '#det [data-dn="gear"]' : S.dorg ? `#det [data-dn="${S.dorg==='fil' ? 'dfilm' : 'dorg'}"]` : '')
    : S.nmenu ? '#nbtn' : S.fmenu ? '#fbtn' : S.pmenu ? '#avatar' : S.tro ? (S.tmenu ? '.tsw .sortb' : '') : S.menu ? (S.menu==='fil' ? '#filb' : '#sortb') : S.omenu ? '#actions [data-a="optmenu"]' : '';
  const el = q && document.querySelector(q);
  return el && el.offsetParent!==null ? el : null;
}
document.addEventListener('focusin', e => {
  const t = e.target; if (!t.closest) return;
  if (S.omenu && !t.closest('#actions .optw')){ S.omenu = false; renderOpt(); }
  if (S.lmenu && !t.closest('#lmenu')){ S.lmenu = false; renderLm(); }
  if (S.menu && !t.closest('.sortw')){ S.menu = false; renderSort(); }
  if (S.nmenu && (!t.closest('.notifw') || t.closest('.frw,.pfw'))){ S.nmenu = false; renderNotif(); }
  if (S.fmenu && !t.closest('.frw')){ S.fmenu = false; renderFriends(); }
  if (S.pmenu && !t.closest('.pfw')){ S.pmenu = false; renderPerfil(); }
  if (S.tmenu && !t.closest('.tsw')) menuTro(false);
});
/* Desplazamiento suave: cabecera y buscador se ven siempre enteros cuando el marco llega a ellos */
function toTop(){ if (window.scrollY>0) window.scrollTo({top:0, behavior: reduce() ? 'auto' : 'smooth'}); }
function goTo(el, top){ el.focus({preventScroll:true}); if (top) toTop(); else el.scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'}); }
/* Ratón: el marco sigue al cursor por juegos y botones. En los juegos espera un instante, para no cambiar de selección al cruzar por encima de camino a otro botón. */
let mx = -99, my = -99, hovT = 0, hovId = null, hovSel = false, rowMov = false, typedAt = -1e9;
document.addEventListener('input', () => { typedAt = performance.now(); }, true);
document.addEventListener('pointermove', e => {
  if (e.pointerType==='touch' || e.buttons || Math.hypot(e.clientX-mx, e.clientY-my) < 3) return;
  mx = e.clientX; my = e.clientY;
  if (boot){ const b = boot.st===2 && e.target.closest && e.target.closest('.bpf'); if (b && !b.classList.contains('on')) bootPick([...boot.el.querySelectorAll('.bpf')].indexOf(b)); return; }
  if (!e.target.closest || performance.now()-typedAt < 1500) return;
  hoverAt(e.target);
}, {passive:true});
function hoverAt(t){
  const foc = el => { if (el && !el.disabled && document.activeElement!==el) el.focus({preventScroll:true}); };
  const tile = t.closest('#row .tile'), id = tile ? tile.dataset.id : null;
  if (id!==hovId){ clearTimeout(hovT); hovId = null; }
  
  if (S.home){ foc(t.closest('#home button')); return; }
  if (S.cmodal){ foc(t.closest('#cmodal button')); return; }
  if (S.menu || S.lmenu || S.omenu || S.nmenu || S.fmenu || S.pmenu || S.dmenu || S.dorg || (S.tro && S.tmenu)){ foc(t.closest('.optm button,.sortm button,.notifm button,.optm input')); return; }
  if (S.tro){
    const r = t.closest('.trow');
    if (r){ if (+r.dataset.t!==troI || $('tro').classList.contains('away')){ foc($('tscr')); troSet(+r.dataset.t, true); } }
    else foc(t.closest('.nav button,#fbtn,#nbtn,#sbtn,#avatar,.tsw>.sortb'));
    return;
  }
  if (S.view){ const sr = t.closest('#view .srch'); foc(sr ? sr.querySelector('input') : t.closest('#view button,.nav button,#fbtn,#nbtn,#sbtn,#avatar')); return; }
  if (S.det){ const sr = t.closest('#det .srch'); foc(sr ? $('dq') : t.closest('#det button,#det [tabindex]')); return; }
  if (id){
    if (hovId===id || rowMov) return;
    hovId = id;
    hovT = setTimeout(() => {
      if (S.tro || S.det || S.cmodal || S.omenu || S.menu || S.nmenu || S.fmenu || S.pmenu || !tile.isConnected) return;
      hovSel = true; tile.focus({preventScroll:true});
      if (S.sel!==id){ const k = S.keepY; S.keepY = true; select(id); S.keepY = k; }
    }, 90);
    return;
  }
  const sr = t.closest('#filters .srch'); foc(sr ? $('q') : t.closest('.nav button,#fbtn,#nbtn,#sbtn,#avatar,#filters button,#actions button,.vacio button'));
}
/* Cruceta: las flechas recorren todo el launcher (cabecera, filtros, juegos y botones), como la cruceta de un mando */
function dpad(key){
  const ae = document.activeElement;
  const mm = [[S.menu, $(S.menu==='fil' ? 'filtm' : 'sortm')], [S.nmenu, $('notifm')], [S.fmenu, $('friendm')], [S.pmenu, $('profm')], [S.omenu, $('optm')], [S.lmenu, $('lmenu')]].find(m => m[0] && m[1] && !m[1].hidden);
  if (mm){
    menuNav(mm[1], key); return;
  }
  if (S.view){ dpadView(key); return; }
  const ok = el => el && !el.disabled && el.offsetParent !== null;
  const tiles = [...$('row').querySelectorAll('.tile')];
  const zones = [
    [...document.querySelectorAll('.nav button'), $('fbtn'), $('nbtn'), $('sbtn'), $('avatar')].filter(ok),
    S.filter==='library' ? [$('q'), $('filb'), $('sortb')].filter(ok) : [],
    tiles,
    [...document.querySelectorAll('#row .vacio button,#actions button')].filter(ok)
  ];
  let zi = zones.findIndex((z,i) => i!==2 && z.includes(ae));
  if (zi < 0) zi = 2;
  const h = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0;
  if (h){
    if (zi===2){ move(h); return; }
    const z = zones[zi], i = z.indexOf(ae);
    z[Math.max(0, Math.min(z.length-1, i<0 ? 0 : i+h))].focus();
    return;
  }
  const v = key==='ArrowDown' ? 1 : -1;
  if (zi===2 && $('row').classList.contains('grid') && tiles.length){
    const c = tiles.filter(x => x.offsetTop===tiles[0].offsetTop).length || 1, cur = Math.max(0, tiles.findIndex(x => x.classList.contains('sel')));
    const row = Math.floor(cur/c), last = Math.floor((tiles.length-1)/c);
    if (v>0 && row<last){ move(Math.min(c, tiles.length-1-cur)); return; }
    if (v<0 && row>0){ move(-c); return; }
    if (rafaga) return;
  }
  let k = zi + v;
  while (k>=0 && k<zones.length && !zones[k].length) k += v;
  if (k<0 || k>=zones.length) return;
  if (k===2){ if (zi===0) deNav(ae); const t = $('row').querySelector('.tile.sel') || tiles[0]; if (t) goTo(t, S.filter!=='library' || t.offsetTop===tiles[0].offsetTop); return; }
  if (k===3 && zi===2){ goTo(zones[3][0]); return; }
  const from = zi===2 ? ($('row').querySelector('.tile.sel') || ae) : ae;
  const fr = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, cx = fr ? fr.left + fr.width/2 : 0;
  let best = null, bd = 1e9;
  zones[k].forEach(el => { const r = el.getBoundingClientRect(), d = Math.abs(r.left + r.width/2 - cx); if (d < bd){ bd = d; best = el; } });
  if (zi===0) deNav(ae);
  if (k===0){ aNav(best); toTop(); return; }                   /* arriba: al botón de la cabecera del que se bajó */
  if (best) goTo(best, k<=1);
}
$('q').addEventListener('input', e => { S.q = e.target.value; S.toast = ''; S.sel = current().id; render(); });
document.addEventListener('focusin', e => { const t = $('tro'); if (t) t.classList.toggle('away', !!(S.tro && e.target.closest && e.target.closest('.nav,.right,.tsw'))); });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button,.tile,[data-a],[role=menuitem]'); if (!b) return;
  const a = b.dataset && b.dataset.a;
  if (a==='play') { SND.play('play'); return; }
  setTimeout(() => { if (performance.now() - sndChg > 140) SND.play('ok'); }, 70);   /* si algo se abrió o se cerró, ya ha sonado */
}, true);
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if ((e.key==='i' || e.key==='I') && !(e.target.matches && e.target.matches('input')) && !S.det && !S.tro && !S.cmodal){ S.q = ''; $('q').value = ''; setFilter('installed'); bootStart(); return; }
  if ((e.key==='s' || e.key==='S') && !(e.target.matches && e.target.matches('input'))){ if (S.det || S.tro || S.cmodal) return; S.sec = 'snd'; if (S.view==='settings') renderView(true); else setView('settings'); vgo(document.querySelector('.vcol .on')); return; }
  if ((e.key==='m' || e.key==='M') && !(e.target.matches && e.target.matches('input'))){
    S.snd = S.snd === false; save(); vtoast(S.snd ? 'Sonidos activados.' : 'Sonidos silenciados. Pulsa M para activarlos.'); SND.init(); SND.play('tick'); if (S.view==='settings') renderPanel(); return;
  }
  if ((e.key==='h' || e.key==='H') && !(e.target.matches && e.target.matches('input'))){ e.preventDefault(); abrirHome(); return; }
  if (vent && vent.tipo==='pin' && (/^[0-9]$/.test(e.key) || e.key==='Backspace' || (e.key==='Enter' && vent.tecleo))){ e.preventDefault(); if (!e.repeat || e.key==='Backspace') teclaVent(e.key==='Backspace' ? '<' : e.key==='Enter' ? 'ok' : e.key, true); return; }
  if (e.target.matches && e.target.matches('input')){
    if (e.target.id==='colin'){ if (e.key==='Enter'){ e.preventDefault(); guardarCol(e.target.value); } else if (e.key==='Escape'){ e.preventDefault(); closeCover(); } else if (e.key==='ArrowDown'){ e.preventDefault(); covNav(e.key); } return; }
    if (e.target.id==='dcn' && e.key==='Enter'){ e.preventDefault(); act('dcolnew'); return; }
    if (e.target.id==='dcn' && e.key==='Escape'){ e.preventDefault(); S.dmenu = false; S.dcolv = false; renderDet(); const gb = $('det').querySelector('[data-dn="gear"]'); if (gb) gb.focus(); return; }
    if (e.target.id==='skey' && e.key==='Enter'){ e.preventDefault(); conectarSteam(); return; }
    if (e.target.dataset.wr && e.key==='Enter'){ e.preventDefault(); puestoDeseo(e.target); return; }
    if (S.view && e.key==='Escape'){ e.preventDefault(); viewBack(); return; }
    if (e.key==='Escape' || e.key==='Enter') e.target.blur();
    else if (e.key==='ArrowDown' || e.key==='ArrowUp'){ e.preventDefault(); if (S.det) dpadDet(e.key); else dpad(e.key); }
    else if (e.key==='ArrowRight' || e.key==='ArrowLeft'){
      const el = e.target, a0 = el.selectionStart, a1 = el.selectionEnd, n = el.value.length;
      if ((e.key==='ArrowRight' && a0===n && a1===n) || (e.key==='ArrowLeft' && a0===0 && a1===0)){ e.preventDefault(); if (S.det) dpadDet(e.key); else dpad(e.key); }
    }
    return;
  }
  if (S.cmodal){
    if (e.key==='Escape'){ e.preventDefault(); closeCover(); }
    else if (e.key.startsWith('Arrow')){ e.preventDefault(); covNav(e.key); }
    else if (e.key==='Tab'){
      const f = [...$('cmodal').querySelectorAll('button:not(:disabled)')];
      if (f.length){ e.preventDefault(); const i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    }
    return;
  }
  if ((e.key==='o' || e.key==='O' || e.key==='ContextMenu') && !S.tro && !S.view){ e.preventDefault(); opciones(); return; }
  if (S.det && !S.tro){
    if (e.key==='Escape' || e.key==='Backspace'){
      e.preventDefault();
      if (S.dmenu || S.dorg){ const wo = S.dorg; S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); const gb = $('det').querySelector(wo ? `[data-dn="${wo==='fil' ? 'dfilm' : 'dorg'}"]` : '[data-dn="gear"]'); if (gb) gb.focus(); }
      else closeDet();
      return;
    }
    if (e.key.startsWith('Arrow')){ e.preventDefault(); if (e.repeat && e.timeStamp-lastMv < 110) return; lastMv = e.timeStamp; dpadDet(e.key); return; }
    return;
  }
  if (S.lmenu && e.key==='Escape'){ e.preventDefault(); S.lmenu = false; renderLm(); return; }
  if (S.menu && e.key==='Escape'){ e.preventDefault(); const mb = S.menu==='fil' ? 'filb' : 'sortb'; S.menu = false; renderSort(); $(mb).focus({preventScroll:true}); return; }
  if (S.omenu && e.key==='Escape'){ e.preventDefault(); S.omenu = false; renderOpt(); return; }
  if (S.fmenu && e.key==='Escape'){ e.preventDefault(); S.fmenu = false; renderFriends(); $('fbtn').focus(); return; }
  if (S.pmenu && e.key==='Escape'){ e.preventDefault(); S.pmenu = false; renderPerfil(); $('avatar').focus(); return; }
  if (S.nmenu && e.key==='Escape'){ e.preventDefault(); S.nmenu = false; renderNotif(); $('nbtn').focus(); return; }
  if (S.tro){
    if (S.tmenu && e.key==='Escape'){ e.preventDefault(); menuTro(false); document.querySelector('.tsw .sortb').focus({preventScroll:true}); return; }
    if (e.key==='Escape' || e.key==='Backspace'){ e.preventDefault(); act('closetro'); }
    else if (e.key.startsWith('Arrow')){ e.preventDefault(); if (e.repeat && e.timeStamp-lastMv < 85) return; lastMv = e.timeStamp; rafaga = e.repeat; troNav(e.key); rafaga = false; }
    else if (e.key==='Home'){ e.preventDefault(); troSet(0); }
    else if (e.key==='End'){ e.preventDefault(); troSet(document.querySelectorAll('.trow').length-1); }
    else if (e.key==='x' || e.key==='X'){ e.preventDefault(); revelar(); }
    else if (e.key==='Enter' && S.tall && !(document.activeElement && document.activeElement.closest('button,#avatar'))){ e.preventDefault(); act('opengame'); }
    else if (e.key==='Delete' || e.key.startsWith('Arrow') || e.key.toLowerCase()==='f'){ e.preventDefault(); }
    return;
  }
  if (S.view){
    if (e.key.startsWith('Arrow')){ e.preventDefault(); if (e.repeat && e.timeStamp-lastMv < 110) return; lastMv = e.timeStamp; dpad(e.key); }
    else if (e.key==='Escape' || e.key==='Backspace'){ e.preventDefault(); SND.play('back'); viewBack(); }
    return;
  }
  if (e.key==='Escape' && enCol()){ e.preventDefault(); SND.play('back'); cerrarCol(); return; }
  if ((e.key==='p' || e.key==='P') && S.filter!=='library'){ act('pin'); return; }
  if (e.shiftKey && (e.key==='ArrowRight' || e.key==='ArrowLeft') && S.filter!=='library'){ e.preventDefault(); act(e.key==='ArrowRight' ? 'pinr' : 'pinl'); return; }
  if (e.key==='ArrowRight' || e.key==='ArrowLeft' || e.key==='ArrowDown' || e.key==='ArrowUp'){
    e.preventDefault();
    if (e.repeat && e.timeStamp-lastMv < 85) return;   /* al mantener la tecla, un paso cada ~85 ms */
    lastMv = e.timeStamp; rafaga = e.repeat; dpad(e.key); rafaga = false;
  }
  else if (e.key==='Delete' || e.key==='Backspace'){ act('uninstall'); }
  else if (e.key==='f' || e.key==='F'){ nextFilter(); }
  else if (e.key==='Enter' && !e.target.closest('button:not(.tile),#avatar')){ e.preventDefault(); primary(); }
});

/* Dentro de una colección, Atrás vuelve a la lista de colecciones */
const enCol = () => S.filter==='library' && !S.det && !S.view && !S.tro && S.b1.fil==='col' && !!S.b1.col;
/* Mantener arriba o abajo con un menú abierto lo recorre deprisa, sin depender de la repetición de teclas del sistema */
let mantT = 0, mantK = '';
const suelta = () => { clearTimeout(mantT); mantK = ''; };
window.addEventListener('keydown', e => {
  if (e.key!=='ArrowUp' && e.key!=='ArrowDown'){ if (!e.repeat) suelta(); return; }
  if (e.isTrusted && e.repeat && mantK===e.key && hayMenu()){ e.preventDefault(); e.stopImmediatePropagation(); return; }      /* la repetición la marca el temporizador */
  if (!e.isTrusted || e.repeat) return; suelta(); mantK = e.key;
  const paso = () => { if (mantK!==e.key || !hayMenu()) return; lastMv = -1e9; (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', {key:e.key, bubbles:true, cancelable:true})); mantK = e.key; mantT = setTimeout(paso, 75); }; mantT = setTimeout(paso, 280);
}, true);
window.addEventListener('keyup', e => { if (e.key===mantK) suelta(); }, true); window.addEventListener('blur', suelta);
/* Botón «atrás» del ratón: lo mismo que Atrás en el teclado o el mando */
window.addEventListener('mouseup', e => { if (e.button!==3 || boot || lanz) return; e.preventDefault(); document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true})); });
