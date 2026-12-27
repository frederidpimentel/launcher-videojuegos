/* ===== Filtros y orden. Biblioteca 1 (S.b1) y Biblioteca 2 (S.b2) llevan cada una los suyos, y se guardan ===== */
const FIL = [['all','Todos los juegos'],['mine','Mis juegos'],['fam','Grupo familiar'],['fav','Favoritos'],['inst','Instalados'],['avail','No instalados']];
const FIL1 = FIL.concat([['col','Colecciones']]);
const vista = () => S.det ? S.b2 : S.b1;
const filNom = k => (FIL1.find(f => f[0]===k) || FIL1[0])[1];
const pasaFil = (g, k) => k==='mine' ? !FAM.has(g.id) : k==='fam' ? FAM.has(g.id) : k==='fav' ? !!(S.favs||{})[g.id] : k==='inst' ? st(g.id).status==='installed' : k==='avail' ? st(g.id).status!=='installed' : true;
function ordenar(l, v){
  const num = x => parseFloat(String(x).replace(',','.')) || 0, m = v.sort || 'bought';
  if (m==='recent') l.sort((a,b) => (AGO[a.id]??1e9)-(AGO[b.id]??1e9));
  else if (m==='az') l.sort((a,b) => a.title.localeCompare(b.title,'es'));
  else if (m==='size') l.sort((a,b) => num(b.size)-num(a.size));
  else if (m==='hours') l.sort((a,b) => num(b.hours)-num(a.hours));
  else l.sort((a,b) => BOUGHT.indexOf(a.id)-BOUGHT.indexOf(b.id));
  if ((v.rev||{})[m]) l.reverse(); return l;
}
const busca = (l, q) => { q = (q||'').trim().toLowerCase(); return q ? l.filter(g => g.title.toLowerCase().includes(q)) : l; };
/* Colecciones: en su filtro ocupan el sitio de las portadas. La primera casilla crea una nueva */
const esCol = id => String(id||'').startsWith('col:');
const enCols = () => S.filter==='library' && S.b1.fil==='col' && !S.b1.col;
function casillas(){
  const n = Object.keys(S.cols||{}).sort((a,b) => a.localeCompare(b,'es')).map(c => ({...NULO, id:'col:'+c, title:c, col:c, ids:S.cols[c].filter(id => GAMES.some(g => g.id===id))}));
  return [{...NULO, id:'col:', title:'Crear nueva colección', nueva:true}].concat(busca(n, S.q));
}
function visible(){
  if (S.filter==='library'){
    if (enCols()) return casillas(); const v = S.b1, c = v.fil==='col' ? (S.cols||{})[v.col] || [] : null;
    return ordenar(busca(GAMES.filter(g => c ? c.includes(g.id) : pasaFil(g, v.fil)), S.q), v);
  }
  const l = GAMES.filter(g => ['installed','installing'].includes(st(g.id).status));
  /* En Juegos, lo que se está descargando va delante y lo recién descargado cuenta como reciente */
  const hace = g => st(g.id).status==='installing' ? -1 : Math.min(AGO[g.id]??1e9, (S.bajados||{})[g.id] ? (Date.now()-S.bajados[g.id])/864e5 : 1e9);
  l.sort((a,b) => hace(a)-hace(b));
  if ((S.pins||[]).length){ const p = S.pins.map(id => l.find(g => g.id===id)).filter(Boolean); return p.concat(l.filter(g => !p.includes(g))); }
  return l;
}
/* Lista lateral de Biblioteca 2 */
const lista2 = () => ordenar(busca(GAMES.filter(g => pasaFil(g, S.b2.fil) && (!S.b2.col || ((S.cols||{})[S.b2.col]||[]).includes(g.id))), S.q2), S.b2);
/* Botones «Filtrar» y de orden de Biblioteca 1. S.menu: false, 'ord' o 'fil' */
function renderSort(){
  const m = $('sortm'), f = $('filtm'), lib = S.filter==='library', v = S.b1; if (!lib) S.menu = false; if (S.menu===true) S.menu = 'ord';
  const cols = enCols(), ab = S.menu==='fil' ? f : m, fi = [...ab.querySelectorAll('button')].indexOf(document.activeElement), den = m.contains(document.activeElement) || f.contains(document.activeElement);
  $('sortb').parentElement.hidden = !lib || cols; $('filb').parentElement.hidden = !lib;
  m.hidden = S.menu!=='ord'; f.hidden = S.menu!=='fil'; $('sortb').setAttribute('aria-expanded', S.menu==='ord'); $('filb').setAttribute('aria-expanded', S.menu==='fil'); $('filb').classList.toggle('on', v.fil!=='all');
  m.innerHTML = sortRows(v.sort||'bought', false); f.innerHTML = filas(FIL1, v.fil);
  const n = lib ? visible().length - (cols ? 1 : 0) : 0, un = (k, a, b) => `${k} ${k===1 ? a : b}`;
  $('filt').textContent = !lib ? '' : cols ? un(n, 'colección', 'colecciones') : (v.fil==='col' ? v.col+' · ' : v.fil==='all' ? '' : filNom(v.fil)+' · ')+un(n, 'juego', 'juegos');
  if (den){ const b = S.menu ? ab.querySelectorAll('button')[Math.max(0,fi)] : null; if (b) b.focus({preventScroll:true}); else if (!S.menu) $(f.contains(document.activeElement) ? 'filb' : 'sortb').focus({preventScroll:true}); }
}
const filas = (l, act, dn) => l.map(([k,t]) => `<button role="menuitemradio" aria-checked="${act===k}" class="${act===k ? 'on' : ''}" data-fl="${k}"${dn ? ` data-dn="fl-${k}"` : ''}>${t}</button>`).join('');
function ponerFil(k){
  const v = vista(), det = S.det; v.fil = k; v.col = ''; S.menu = S.dorg = false; cr = null; S.keepY = true;
  if (!det){ const l = visible(); if (!l.some(g => g.id===S.sel)) S.sel = l[0] ? l[0].id : S.sel; window.scrollTo({top:0, behavior:'instant'}); }
  render(); S.keepY = false; if (!det){ stackTiles(); $('filb').focus({preventScroll:true}); } else { const b = $('det').querySelector('[data-dn="dfilm"]'); if (b) b.focus({preventScroll:true}); } save();
}
/* Abrir una colección y volver a la lista de todas */
function abrirCol(id){ if (id==='col:'){ abrirVentana({tipo:'col', volver:'#row .tile.sel'}); return; } S.b1.col = id.slice(4); S.sel = ''; const f = visible()[0]; S.sel = f ? f.id : ''; cr = null; window.scrollTo({top:0, behavior:'instant'}); render(); stackTiles(); enfocarInicio(); }
function cerrarCol(){ const c = S.b1.col; S.b1.col = ''; S.sel = 'col:'+c; cr = null; render(); stackTiles(); enfocarInicio(); }
function current(){
  const l = visible(), g = l.find(x => x.id===S.sel); if (g) return g;
  /* En Biblioteca, si la búsqueda o el filtro no lo incluyen, sigue a la vista el juego que ya estaba elegido */
  if (S.det) return GAMES.find(x => x.id===S.sel) || GAMES[0] || NULO;
  return l[0] || NULO;
}
let saveT = 0;
function saveNow(){ clearTimeout(saveT); saveT = 0; if (!abierto) return; window.launcher.guardar(JSON.stringify(S)); }
function save(){ if (!saveT) saveT = setTimeout(saveNow, 400); }
window.addEventListener('pagehide', saveNow);

let scId = null;
const srcOf = () => 'Steam';
/* Tarjetas de información del juego elegido; cambian solas */
let cardId = '', cardI = 0;
const DI = d => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${d}"/></svg>`;
const DPAD = 'M7 6h10a6 6 0 0 1 6 6v3a3.5 3.5 0 0 1-6.2 2.2L15.5 16h-7l-1.3 1.2A3.5 3.5 0 0 1 1 15v-3a6 6 0 0 1 6-6zM6.5 9v2h-2v2h2v2h2v-2h2v-2h-2V9zM16 9.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM18.5 12a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z';
function aboutCard(g){
  const x = INFO[g.id] || ['—','—',''], f = FICHA[g.id] || ['—', x[1]];
  const feats = (FEATS[g.id]||[]).map(([d,t]) => [d==='logros' ? MD('currentColor',22) : DI(d), t]);
  return `<section class="dcard dabout" id="dabout" aria-label="Detalles de ${escA(g.title)}"><span class="dab-c"><img src="${COVERS[g.id]}" alt=""></span><p class="dab-t">${x[2]}</p><dl><dt>Desarrollador:</dt><dd class="dv">${g.dev.toLowerCase()}</dd><dt>Editor:</dt><dd>${f[0]}</dd><dt>Fecha de lanzamiento:</dt><dd>${f[1]}</dd><dt>Género:</dt><dd>${x[0]}</dd></dl><ul>${feats.map(([i,t]) => `<li>${i}<span>${t}</span></li>`).join('')}</ul></section>`;
}
const INFOSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM12 5.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM10.4 10.6v7.4h3.2v-7.4z"/></svg>';
function infoCards(g){
  const box = $('ginfo'); if (!box || cardId===g.id) return; cardId = g.id; cardI = 0;
  const x = INFO[g.id] || ['—','—',''], [n, tot] = dachv(g.id), p = pctOf(n, tot);
  const c = [['Sobre el juego', `<p>${x[2] || 'Sin descripción todavía.'}</p>`],
    ['Logros', `<p class="big">${n} de ${tot}</p><div class="bar ${n>=tot ? 'full' : ''}"><i style="width:${p}%"></i></div>`],
    ['Ficha', `<dl><dt>Género</dt><dd>${x[0]}</dd><dt>Lanzamiento</dt><dd>${x[1]}</dd><dt>Desarrollador</dt><dd class="dv">${g.dev.toLowerCase()}</dd></dl>`]];
  if (!tot) c.splice(1, 1);   /* sin logros o sin conectar */
  box.innerHTML = `<div class="gstack">${c.map((q,i) => `<div class="gcard ${i ? '' : 'on'}"><h2>${q[0]}</h2>${q[1]}</div>`).join('')}</div><div class="gdots" aria-hidden="true">${c.map((q,i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
}
setInterval(() => {
  const box = $('ginfo'); if (!box || !box.offsetParent) return;
  const cs = box.querySelectorAll('.gcard'), ds = box.querySelectorAll('.gdots i'); if (!cs.length) return;
  cardI = (cardI+1) % cs.length;
  cs.forEach((e,i) => e.classList.toggle('on', i===cardI)); ds.forEach((e,i) => e.classList.toggle('on', i===cardI));
}, 6000);
function render(){
  const y0 = window.scrollY, list = visible(), sel = current(), s = st(sel.id);
  const hadFocus = $('row').contains(document.activeElement);
  if (sel.id && !esCol(sel.id)) colorDe(sel.id);
  luzK = '';
  renderSort(); if (abierto) pintarAyudas();
  document.querySelectorAll('.nav [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f===S.filter));
  $('filters').style.display = S.filter==='library' ? '' : 'none';

  $('row').classList.toggle('grid', S.filter==='library');
  const rowEl = $('row'), same = !enCols() && list.length>0 && rowEl.children.length===list.length && list.every((g,i) => rowEl.children[i].dataset.id===g.id);
  const html = list.map(g => {
    if (esCol(g.id)) return casilla(g, g.id===sel.id);
    const x = st(g.id);
    const label = g.title + (x.status==='installed' ? ', instalado' : x.status==='installing' ? ', instalando' : ', por instalar');
    let badge = '';
    if (x.status!=='installing' && S.filter==='library') badge = '';   /* el estado solo se indica en el botón Instalar de la ficha */
    
    const isNew = S.filter==='library' && g.last==='nunca' && g.hours==='—' && !(S.played||{})[g.id] && x.status!=='installing';
    if (isNew && badge) badge = badge.replace('class="badge"','class="badge stk"');
    if (isNew) badge = '<span class="newb">Recién agregado</span>' + badge;
    if (x.status==='installing') badge = dlPortada(g, x);
    return `<button class="tile ${g.id===sel.id?'sel':''} ${x.status==='available'?'avail':x.status==='installing'?'dl':''}" data-id="${g.id}" ${S.filter!=='library' && (S.pins||[]).includes(g.id) ? 'draggable="true"' : ''} role="option" aria-selected="${g.id===sel.id}" aria-label="${label}"><img src="${COVERS[g.id]}" alt="" draggable="false" loading="lazy"><span class="scrim"></span><span class="tname">${g.title}</span>${badge}</button>`;
  });
  if (same){
    list.forEach((g,i) => {
      const el = rowEl.children[i], n = document.createElement('div');
      n.innerHTML = html[i];
      const nb = n.firstElementChild;
      el.className = nb.className;
      if (nb.getAttribute('draggable')) el.setAttribute('draggable','true'); else el.removeAttribute('draggable');
      el.setAttribute('aria-selected', nb.getAttribute('aria-selected'));
      el.setAttribute('aria-label', nb.getAttribute('aria-label'));
      const baja = el.querySelector('.dlc') && nb.querySelector('.dlc'), q = baja ? '.badge,.newb' : '.badge,.dlc,.newb';   /* la barra de descarga se queda en su sitio */
      el.querySelectorAll(q).forEach(b => b.remove());
      nb.querySelectorAll(q).forEach(b => el.appendChild(b));
    });
  } else {
    const old = {};
    [...rowEl.children].forEach(el => { if (el.dataset.id){ const r = el.getBoundingClientRect(); old[el.dataset.id] = [r.left+r.width/2+window.scrollX, r.top+r.height/2+window.scrollY]; } });
    rowEl.innerHTML = list.length ? html.join('') : filaVacia();
    if (!reduce() && !S.noanim && Object.keys(old).length){
      [...rowEl.children].forEach(el => {
        if (!el.dataset.id || !el.animate) return;
        const r = el.getBoundingClientRect(), o = old[el.dataset.id];
        if (o){
          const dx = o[0]-(r.left+r.width/2+window.scrollX), dy = o[1]-(r.top+r.height/2+window.scrollY);
          if (Math.abs(dx)>1 || Math.abs(dy)>1) el.animate([{translate:`${dx}px ${dy}px`},{translate:'0 0'}], {duration:550, easing:'cubic-bezier(.22,.8,.3,1)'});
        } else el.animate([{opacity:0, translate:'0 14px'},{opacity:1, translate:'0 0'}], {duration:450, easing:'cubic-bezier(.22,.8,.3,1)'});
      });
    }
  }

  document.body.classList.toggle('libm', S.filter==='library');
  if (enCols()){ $('ginfo').hidden = true; $('actions').innerHTML = ''; }
  document.querySelector('.info').hidden = S.filter==='library' || !sel.id;
  $('ginfo').hidden = !sel.id || esCol(sel.id);
  $('dev').textContent = sel.dev;
  $('title').textContent = sel.title;
  $('size').textContent = sel.size;
  $('src').textContent = srcOf(sel);
  if (sel.id && !esCol(sel.id)) infoCards(sel);
  $('hours').textContent = sel.hours;
  $('last').textContent = sel.last;
  const pins = S.pins||[], pi = pins.indexOf(sel.id);
  const pinBtns = S.filter==='library' ? '' : `<button class="btn" data-a="pin">${pi>=0?'Desfijar':'Fijar'}</button>` + (pi>=0 ? `<button class="btn" data-a="pinl" aria-label="Mover fijado a la izquierda" ${pi===0?'disabled':''}>←</button><button class="btn" data-a="pinr" aria-label="Mover fijado a la derecha" ${pi===pins.length-1?'disabled':''}>→</button>` : '');
  const lib = S.filter==='library', opt = (a, label, o = {}) => `<button role="menuitem" data-a="${a}" ${o.off ? 'disabled' : ''} ${o.cls ? `class="${o.cls}"` : ''}>${label}</button>`, items = [];
  if (!lib && s.status==='installed'){
    items.push(opt('pin', pi>=0 ? 'Desfijar' : 'Fijar'));
    if (pi>=0 && pins.length>1) items.push(opt('pinmv', 'Mover'));
  }
  items.push(opt('cover', 'Cambiar portada'));
  if ((S.modos||{})[sel.id]!==undefined && s.status==='installed') items.push(opt('modos', 'Elegir modo de inicio'));
  if (s.status==='installed') items.push(opt('uninstall', `${ICON.trash}Desinstalar`, {cls:'danger'}));
  const MORE = `<div class="optw"><button class="btn round" data-a="optmenu" aria-label="Más opciones" aria-haspopup="menu" aria-expanded="${!!S.omenu}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="optm" id="optm" role="menu" ${S.omenu ? '' : 'hidden'}>${items.join('')}</div></div>`;
  const af = $('actions').contains(document.activeElement) ? (document.activeElement.dataset.a || '') : null;
  $('actions').innerHTML = s.status==='installed'
    ? `<button class="btn primary" data-a="play">${txtJugar(sel.id)}</button><button class="btn" data-a="trophies">Logros</button>${MORE}`
    : s.status==='available'
    ? `<button class="btn primary" data-a="install">Instalar</button><button class="btn" data-a="trophies">Logros</button>${MORE}`
    : `${dlFicha(sel.id, s)}<button class="btn" data-a="cancel">${txtCancelar(sel.id)}</button><button class="btn" data-a="trophies">Logros</button>${MORE}`;
  if (af!==null){ const inm = $('optm') && $('optm').querySelector(`[data-a="${af}"]`), b = (inm && S.omenu ? inm : null) || [...$('actions').querySelectorAll('button')].find(x => x.dataset.a===af && !x.closest('.optm')) || (af==='play' || af==='install' || af==='cancel' ? $('actions').querySelector('button') : $('actions').querySelector('[data-a="optmenu"]')); if (b) b.focus({preventScroll:true}); }
  $('toast').textContent = S.toast;

  const t = $('row').querySelector('.tile.sel');
  if (t){
    if (hadFocus) t.focus({preventScroll:true});
    if ($('row').classList.contains('grid') && !S.keepY && !S.tro && !S.det && scId!==sel.id){ if (t.offsetTop===rowEl.children[0].offsetTop) toTop(); else t.scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'}); }
    scId = sel.id;
    /* el centrado de la fila lo hace chase(), junto con el marco */
  }
  pintarDescargas();
  if (S.keepY) window.scrollTo({top:y0, behavior:'instant'});
  if (S.det) renderDet();
  if (S.view==='settings' && S.sec==='disk') renderPanel();
  save();
}

/* «Volver al juego» solo aparece cuando se sale al menú con el juego abierto, nunca mientras se abre */
const txtJugar = id => enJuego && enJuego===id && verVolver===id ? 'Volver al juego' : 'Jugar';
const MAS = '<svg aria-hidden="true" width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.6"/><path d="M12 7.6v8.8M7.6 12h8.8"/></svg>';
function casilla(c, sel){
  if (c.nueva) return `<button class="tile colt nueva ${sel ? 'sel' : ''}" data-id="col:" role="option" aria-selected="${sel}">${MAS}<b>Crear nueva colección</b></button>`;
  const q = c.ids.slice(0,4); return `<button class="tile colt ${sel ? 'sel' : ''}" data-id="${escA(c.id)}" role="option" aria-selected="${sel}" aria-label="Colección ${escA(c.col)}, ${c.ids.length} juegos"><span class="cq n${q.length}">${q.map(id => `<img src="${COVERS[id]}" alt="" loading="lazy">`).join('')}</span><span class="cqn"><b>${escA(c.col)}</b><em>${c.ids.length} ${c.ids.length===1 ? 'juego' : 'juegos'}</em></span></button>`;
}
/* Mensaje de la fila cuando no hay juegos que mostrar */
function filaVacia(){
  const v = (t, d, x, b) => `<div class="vacio"><h2>${t}</h2><p>${d}</p>${b ? `<button class="btn primary" data-v0="${x}">${b}</button>` : ''}</div>`;
  if (S.filter==='library' && S.b1.fil==='col' && S.b1.col && !(S.q||'').trim()) return v(escA(S.b1.col), 'Esta colección todavía no tiene juegos.', 'coladd', 'Añadir juegos');
  if (S.filter==='library' && GAMES.length){ const f = sinFamilia(); return f ? v(f.t, f.d, f.x, f.b) : `<p class="empty">${(S.q||'').trim() ? 'Ningún juego coincide con la búsqueda.' : S.b1.fil==='fav' ? 'Todavía no has marcado ningún juego como favorito.' : 'No hay juegos con este filtro.'}</p>`; }
  if (GAMES.length) return v('No hay juegos instalados', 'Elige uno en tu Biblioteca para instalarlo.', 'library', 'Ir a Biblioteca');
  if (APIS.conectada) return v(APIS.trabajando ? 'Leyendo tu biblioteca…' : 'Tu biblioteca está vacía', APIS.trabajando ? 'Tus juegos de Steam aparecerán aquí en un momento.' : APIS.error ? ERR[APIS.error] : 'Los juegos que consigas en Steam aparecerán aquí.', 'store', APIS.trabajando ? '' : 'Ir a la Tienda');
  return v('Todavía no hay juegos', STEAM ? 'Conecta tu cuenta de Steam para ver tu biblioteca, o instala un juego.' : 'No encuentro Steam en este PC. Instálalo e inicia sesión para ver aquí tus juegos.', 'cuenta', 'Conectar con Steam');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-v0]'); if (!b) return; const k = b.dataset.v0; if (k==='library'){ setFilter('library'); const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true}); } else if (k==='coladd') elegirJuegos(S.b1.col); else if (k==='store') setView('store'); else if (k==='famre') reintentarFamilia(); else if (k==='famses') window.launcher.salir().then(() => { sesionT = false; abrirVentana({tipo:'sesion', motivo:'familia', volver:'#row .vacio button,#det [data-dn="famb"]'}); }); else if (k==='familia') abrirVentana({tipo:'sesion', motivo:'familia', volver:'#row .vacio button,#det [data-dn="famb"]'}); else { S.sec = 'user'; setView('settings'); const i = $('skey'); if (i) i.focus({preventScroll:true}); } });
/* Primer elemento con el marco al entrar: el juego elegido o, si no hay, el botón del mensaje */
function enfocarInicio(){ const t = $('row').querySelector('.tile.sel') || $('row').querySelector('.vacio button') || document.querySelector('.nav .on'); if (t) t.focus({preventScroll:true}); }
let optDesde = '';
/* Un menú que no cabe a la derecha se abre hacia la izquierda desde su botón */
function cuadrar(m){ if (!m || m.hidden) return; m.classList.remove('izq'); if (m.getBoundingClientRect().right > innerWidth-20) m.classList.add('izq'); }
function renderOpt(){
  const m = $('optm'), b = document.querySelector('[data-a="optmenu"]');
  if (m){ m.hidden = !S.omenu; cuadrar(m); }
  if (b) b.setAttribute('aria-expanded', !!S.omenu);
  if (!S.omenu){ const t = optDesde==='tile' && $('row').querySelector('.tile.sel'); optDesde = ''; if (m && b && m.contains(document.activeElement)) (t || b).focus({preventScroll:true}); }
}
function select(id){ S.sel = id; S.toast = ''; S.omenu = false; render(); }
function move(d){
  hovSel = false;
  const list = visible(), i = list.findIndex(g => g.id===current().id);
  const j = Math.max(0, Math.min(list.length-1, i+d));
  if (list[j]) select(list[j].id);
}
function stackTiles(d0 = 0){
  if (reduce()) return;
  [...$('row').children].forEach((el,i) => { if (el.animate) el.animate([{opacity:0, translate:'0 22px'},{opacity:1, translate:'0 0'}], {duration:480, delay:d0+Math.min(i,12)*35, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'}); });
}
function setFilter(k){ soltarDet(); if (S.tro){ S.tro = false; S.tall = false; S.from = false; renderTro(); } leaveView(); S.filter = k; S.toast = ''; S.sel = ''; { const f = visible()[0]; if (f) S.sel = f.id; } S.noanim = true; cr = null; sc = null; render(); S.noanim = false;
  window.scrollTo({top:0, behavior:'instant'}); hovSel = false;
  if (!reduce()){
    stackTiles();
    $('cur').animate([{opacity:0},{opacity:1}], {duration:380, delay:220, fill:'backwards'});
  }
}
function nextFilter(){ const i = FILTERS.findIndex(f => f[0]===S.filter); setFilter(FILTERS[(i+1)%FILTERS.length][0]); }

/* Menú de opciones del juego elegido: botón Options/Menú del mando, tecla O o clic derecho.
   En Juegos es el mismo de los tres puntos; en Biblioteca se abre junto a la portada. */
function opciones(){
  if (S.cmodal || S.tro || S.view || boot || pinMv || !current().id) return;
  if (S.filter==='library' && S.sel==='col:' && !S.det) return;
  if (S.det){ act('dmenu'); const f = $('det').querySelector('.dinfo2 .optm button'); if (f) f.focus({preventScroll:true}); return; }
  if (S.filter==='library'){ S.lmenu = !S.lmenu; renderLm(); return; }
  if (S.omenu){ S.omenu = false; renderOpt(); return; }
  const enJuego = document.activeElement.classList.contains('tile') || document.activeElement===document.body;
  S.omenu = true; renderOpt(); optDesde = enJuego ? 'tile' : '';
  const f = $('optm') && $('optm').querySelector('button:not(:disabled)'); if (f) f.focus({preventScroll:true}); if ($('optm')) $('optm').scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'});
}
function renderLm(){
  let m = $('lmenu'); const t = $('row').querySelector('.tile.sel');
  if (!S.lmenu || !t){ S.lmenu = false; if (m){ const f = m.contains(document.activeElement); m.remove(); if (f && t) t.focus({preventScroll:true}); } return; }
  if (!m){ m = document.createElement('div'); m.id = 'lmenu'; m.className = 'optm'; m.setAttribute('role','menu'); $('app').appendChild(m); }
  if (esCol(current().id)){ m.innerHTML = '<button role="menuitem" data-a="coljuegos">Elegir juegos</button><button role="menuitem" data-a="colnom">Cambiar nombre</button><button role="menuitem" data-a="colborrar" class="danger">'+ICON.trash+'Eliminar colección</button>'; ponerLm(m, t); return; }
  const g = current(), x = st(g.id), o = (a, l, c) => `<button role="menuitem" data-a="${a}"${c ? ` class="${c}"` : ''}>${l}</button>`;
  m.innerHTML = o('cover','Cambiar portada') + o('dfav', (S.favs||{})[g.id] ? 'Quitar de favoritos' : 'Añadir a favoritos') + (S.b1.fil==='col' && S.b1.col ? o('colquitar', 'Quitar de la colección') : '') + (x.status==='available' ? o('install','Instalar') : x.status==='installed' ? o('play', txtJugar(g.id)) + ((S.modos||{})[g.id]!==undefined ? o('modos', 'Elegir modo de inicio') : '') + o('uninstall', ICON.trash+'Desinstalar', 'danger') : x.status==='installing' ? o('cancel', txtCancelar(g.id), 'danger') : '');
  ponerLm(m, t);
}
function ponerLm(m, t){
  const r = t.getBoundingClientRect(), w = 268, dcha = r.right+14+w < innerWidth-16;
  Object.assign(m.style, {left:(dcha ? r.right+14 : r.left-14-w)+'px', top:Math.max(window.scrollY+12, Math.min(window.scrollY+innerHeight-m.offsetHeight-16, r.top+window.scrollY))+'px', bottom:'auto'});
  m.querySelector('button').focus({preventScroll:true});
}
document.addEventListener('contextmenu', e => { const t = e.target.closest && e.target.closest('#row .tile'); if (!t) return; e.preventDefault(); if (S.sel!==t.dataset.id) select(t.dataset.id); t.focus({preventScroll:true}); S.lmenu = false; opciones(); });
function toggleCol(n){
  const g = current(), arr = ((S.cols = S.cols || {})[n] = S.cols[n] || []), i = arr.indexOf(g.id);
  if (i>=0) arr.splice(i, 1); else arr.push(g.id);
  S.dtoast = i>=0 ? `${g.title} quitado de «${n}».` : `${g.title} añadido a «${n}».`;
  renderDet(); save();
}
/* Acceso directo a Steam, con el logotipo facilitado por el usuario */
const STEAM_LOGO = 'img/steam.png';
$('stb').innerHTML = `<img src="${STEAM_LOGO}" alt="">`;
/* Mecanismo en blanco: se repinta lo negro del logotipo y el gris del círculo se conserva */
{ const im = new Image();
  im.onload = () => {
    const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, w, h), p = d.data, lum = i => .299*p[i] + .587*p[i+1] + .114*p[i+2];
    const k = (Math.round(h*.05)*w + Math.round(w*.5))*4, bg = [p[k], p[k+1], p[k+2]], bl = lum(k), solid = p[k+3] > 200 && bl > 12;
    for (let i = 0; i < p.length; i += 4){
      if (!p[i+3]) continue;
      if (solid){ const t = Math.max(0, Math.min(1, 1 - lum(i)/bl)); if (t > .02) for (let j = 0; j < 3; j++) p[i+j] = bg[j] + (255-bg[j])*t; }
      else if (lum(i) < 110) p[i] = p[i+1] = p[i+2] = 255;
    }
    x.putImageData(d, 0, 0);
    $('stb').querySelector('img').src = c.toDataURL('image/png');
  };
  im.src = STEAM_LOGO;
}
/* Pide algo a Steam; si no responde, se avisa */
async function pedirSteam(accion, id, msg){ const ok = await window.launcher.steam(accion, id); vtoast(ok ? msg : 'No se pudo abrir Steam. Comprueba que esté instalado.'); return ok; }
/* Filtro «Grupo familiar» sin juegos: se explica por qué y se puede arreglar ahí mismo */
let famVa = false;
function sinFamilia(){
  if (vista().fil!=='fam' || (S.det ? S.q2 : S.q || '') || FAM.size) return null;
  if (!APIS.conectada) return {t:'Tu grupo familiar', d:'Conecta tu cuenta de Steam para ver los juegos que comparte tu familia.', x:'cuenta', b:'Conectar con Steam'};
  if (famVa) return {t:'Leyendo los juegos de tu familia…', d:'Aparecerán aquí en un momento.', x:'', b:''};
  const re = (t, d) => ({t, d, x:'famre', b:'Reintentar'});
  if (FAMILIA==='sesion' || !FAMILIA) return {t:'Falta un paso para ver los juegos de tu familia', d:'Steam solo entrega los juegos del grupo familiar con la sesión de tu cuenta: la clave de la API no basta. Inicia sesión una vez en su página oficial y aparecerán aquí.', x:'familia', b:'Iniciar sesión en Steam'};
  if (FAMILIA==='permiso') return {t:'Steam no aceptó la sesión guardada', d:'Hay que iniciar sesión otra vez en la página oficial de Steam para leer los juegos de tu grupo familiar.', x:'famses', b:'Iniciar sesión en Steam'};
  if (FAMILIA==='nogrupo') return re('No estás en un grupo familiar', 'Steam dice que esta cuenta no pertenece a ninguno. Si acabas de unirte, vuelve a intentarlo.');
  if (FAMILIA==='red') return re('No se pudieron leer los juegos de tu familia', 'Steam no respondió como se esperaba. Si sigue igual, copia el informe de problemas en Ajustes › Sistema: ahí queda el motivo.');
  return re('Tu familia no comparte otros juegos', 'Todos los juegos que se pueden compartir ya están en tu propia biblioteca.');
}
/* Vuelve a pedir los juegos de la familia sin salir de la pantalla */
async function reintentarFamilia(){
  if (famVa) return; famVa = true; const pinta = () => { S.keepY = true; render(); S.keepY = false; }, donde = S.det; pinta();
  const r = await window.launcher.familia().catch(() => 'red'); famVa = false; FAMILIA = r || FAMILIA; if (S.view) return; pinta();
  const b = document.querySelector(donde ? '#det [data-dn="famb"],#det .dgi.on' : '#row .vacio button,#row .tile.sel'); if (b && !S.tro && (document.activeElement===document.body || donde)) b.focus({preventScroll:true});
}
function openSteam(){ pedirSteam('abrir', undefined, 'Abriendo Steam…'); }
function act(a){
  if (S.lmenu){ S.lmenu = false; renderLm(); }
  if (a==='steam'){ openSteam(); return; }
  if (a==='detclose'){ closeDet(); return; }
  if (a==='dabout'){ if (abCierra) return; S.dmenu = false; S.dorg = false; if (S.dabout){ cerrarDetalles(); return; } S.dabout = true; abT = performance.now(); renderDet(); const b = $('det').querySelector('[data-dn="about"]'); if (b) b.focus({preventScroll:true}); return; }
  if (a==='dmenu'){ S.dmenu = !S.dmenu; S.dcolv = false; S.dorg = false; renderDet(); if (S.dmenu) enMenu($('det').querySelector('.dinfo2 .optm')); return; }
  if (a==='dfilm'){ S.dorg = S.dorg==='fil' ? false : 'fil'; S.dmenu = false; S.dcolv = false; renderDet(); if (S.dorg) enMenu($('det').querySelector('.dorgm')); return; }
  if (a==='filmenu'){ S.menu = S.menu==='fil' ? false : 'fil'; renderSort(); if (S.menu) enMenu($('filtm')); return; }
  if (a==='colquitar'){ const c = (S.cols||{})[S.b1.col] || [], i = c.indexOf(current().id), t = current().title; if (i>=0) c.splice(i, 1); S.keepY = true; render(); S.keepY = false; save(); vtoast(`${t} quitado de «${S.b1.col}».`); enfocarInicio(); return; }
  if (a==='coljuegos'){ elegirJuegos(S.sel.slice(4)); return; }
  if (a==='colnom'){ abrirVentana({tipo:'col', antes:S.sel.slice(4), volver:'#row .tile.sel'}); return; }
  if (a==='colborrar'){ abrirVentana({tipo:'colx', col:S.sel.slice(4), volver:'#row .tile.sel'}); return; }
  if (a==='dorg'){ S.dorg = S.dorg==='ord' ? false : 'ord'; S.dmenu = false; S.dcolv = false; renderDet(); if (S.dorg) enMenu($('det').querySelector('.dorgm')); return; }
  if (a==='dcolv' || a==='dcolb'){
    S.dcolv = a==='dcolv'; renderDet();
    const f = $('det').querySelector(a==='dcolv' ? '.optm [data-dn]' : '.optm [data-dn="m3"]'); if (f) f.focus({preventScroll:true});
    return;
  }
  if (a==='dcolnew'){
    const inp = $('dcn'), nm = inp ? inp.value.trim().slice(0, 30) : '';
    if (!nm) { if (inp) inp.focus(); return; }
    S.cols = S.cols || {}; const arr = S.cols[nm] = S.cols[nm] || [], id = current().id;
    if (!arr.includes(id)) arr.push(id);
    S.dtoast = `${current().title} añadido a «${nm}».`; inp.value = ''; renderDet(); save();
    const f = $('det').querySelector('.optm [data-dn="dcn"]'); if (f) f.focus({preventScroll:true});
    return;
  }
  if (S.dmenu || S.dorg){ S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); }
  if (a==='dtab'){ const n = +((document.activeElement.dataset.dn||'').slice(3)); pedirSteam(['tienda','dlc','comunidad','puntos','discusiones','guias','soporte'][n], current().id, 'Abriendo en Steam…'); return; }
  if (a==='dfav'){ S.favs = S.favs || {}; const fid = current().id, on = S.favs[fid] = !S.favs[fid]; if (S.det){ SND.play(on ? 'open' : 'close'); sndChg = performance.now(); } renderDet(); save(); return; }
  if (a==='drec1' || a==='drec2' || a==='drec3'){ S.rec = S.rec || {}; S.rec[current().id] = a; renderDet(); save(); return; }
  if (a==='optmenu'){ S.omenu = !S.omenu; renderOpt(); return; }
  if (S.omenu){ S.omenu = false; renderOpt(); }
  if (a==='perfil'){ S.pmenu = !S.pmenu; if (S.nmenu){ S.nmenu = false; renderNotif(); } if (S.fmenu){ S.fmenu = false; renderFriends(); } renderPerfil(); return; }
  if (S.pmenu){ S.pmenu = false; renderPerfil(); }
  if (a.startsWith('pf-')){ opcionPerfil(a.slice(3)); return; }
  if (a==='friends'){ S.fmenu = !S.fmenu; if (S.fmenu) window.launcher.amigos(); if (S.nmenu){ S.nmenu = false; renderNotif(); } renderFriends(); return; }
  if (S.fmenu){ S.fmenu = false; renderFriends(); }
  if (a==='notif'){ S.nmenu = !S.nmenu; renderNotif(); return; }
  if (a==='nreadall'){ S.nread = NOTIFS.map(x => x.id); renderNotif(); save(); return; }
  if (a==='covermias'){ misImagenes(); return; }
  if (a==='cover'){ openCover(current().id); return; }
  if (a==='banner' || a==='cabecera'){ openCover(current().id, a); return; }
  if (a==='fondovid'){ fondoVideo('elegir'); return; }
  if (a==='coverpick'){ const f = $('cfile'); if (f) f.click(); return; }
  if (a==='coverreset'){ resetCover(); return; }
  if (a==='avponer'){ ponerAvatar(); return; } if (a==='avsesion'){ sesionAvatar(); return; }
  if (a==='coverclose'){ closeCover(); return; }
  if (a==='trophies' || a==='tall'){ const m = sinLogros(a==='tall' ? null : current()); if (m){ vtoast(m); return; } }
  if (a==='trophies'){ S.tmenu=false; S.tro=true; S.tall=false; S.from=false; troI=0; renderTro(); return; }
  if (a==='tall'){ if (S.tro && S.tall) return; if (S.det) soltarDet(); if (!S.tro) selBk = S.sel; troNavF = true; S.tmenu=false; S.tro=true; S.tall=true; S.from=false; troI=0; renderTro(); return; }
  if (a==='opengame'){ const g = orderedGames()[troI]; if (!g) return; S.back=troI; S.sel=g.id; S.tall=false; S.from=true; troI=0; render(); renderTro(); return; }
  if (a==='closetro'){ if (S.tro) troBack(); return; }
  if (/^pin/.test(a) && !current().id) return;
  if (a==='modos'){ delete S.modos[current().id]; S.omenu = S.lmenu = false; save(); render(); vtoast('Te lo preguntaré la próxima vez que lo abras.'); return; }
  if (a==='pinmv'){ render(); pinStart(current().id); return; }
  if (a==='pin' || a==='pinl' || a==='pinr'){
    const id = current().id; S.pins = S.pins||[]; const i = S.pins.indexOf(id);
    if (a==='pin'){ if (i>=0) S.pins.splice(i,1); else { S.pins.push(id); if (visible().filter(g => S.pins.includes(g.id)).length>1){ S.toast = ''; render(); pinStart(id); return; } } }
    else if (i>=0){ const j = i + (a==='pinl' ? -1 : 1); if (j>=0 && j<S.pins.length){ [S.pins[i],S.pins[j]] = [S.pins[j],S.pins[i]]; } }
    S.toast = ''; render(); return;
  }
  if (['play','install','cancel','uninstall'].includes(a)) accionReal(a, current(), st(current().id));
}
