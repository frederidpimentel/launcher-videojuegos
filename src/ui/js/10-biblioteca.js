const BOUGHT = ['zzz','tlou','got','dg','ff7','bb','hades','blasph','nier','sotc','gow'];
const AGO = {zzz:0,gow:1,got:2,nier:3,bb:5,ff7:7,hades:14,tlou:21,dg:30};
function visible(){
  const q = S.filter==='library' ? (S.q||'').trim().toLowerCase() : '';
  const l = GAMES.filter(g => {
    const s = st(g.id).status;
    const fm = ({in:'fam', out:'mine'})[S.dfam] || S.dfam || 'all';
    if (S.filter==='library' && (fm==='fam' ? !FAM.has(g.id) : fm==='mine' ? FAM.has(g.id) : false)) return false;
    if (S.filter==='library' && S.onlyfav && !(S.favs||{})[g.id]) return false;
    return (S.filter==='library' || s==='installed') && (!q || g.title.toLowerCase().includes(q));
  });
  const num = v => parseFloat(String(v).replace(',','.')) || 0;
  if (S.sort==='za'){ S.sort = 'az'; (S.rev = S.rev || {}).az = true; }
  const m = S.filter==='library' ? S.sort : 'recent';
  if (m==='recent') l.sort((a,b) => (AGO[a.id]??1e9)-(AGO[b.id]??1e9));
  else if (m==='az') l.sort((a,b) => a.title.localeCompare(b.title,'es'));
  else if (m==='za') l.sort((a,b) => b.title.localeCompare(a.title,'es'));
  else if (m==='size') l.sort((a,b) => num(b.size)-num(a.size));
  else if (m==='hours') l.sort((a,b) => num(b.hours)-num(a.hours));
  else l.sort((a,b) => BOUGHT.indexOf(a.id)-BOUGHT.indexOf(b.id));
  if (REVL[m] && (S.rev||{})[m]) l.reverse();
  if (S.filter!=='library' && (S.pins||[]).length){
    const p = S.pins.map(id => l.find(g => g.id===id)).filter(Boolean);
    return p.concat(l.filter(g => !p.includes(g)));
  }
  return l;
}
function renderSort(){
  const m = $('sortm');
  const lib = S.filter==='library';
  if (!lib) S.menu = false;
  $('sortb').parentElement.hidden = !lib;
  m.hidden = !S.menu;
  $('sortb').setAttribute('aria-expanded', !!S.menu);
  const fm = ({in:'fam', out:'mine'})[S.dfam] || S.dfam || 'all', fi = [...m.querySelectorAll('button')].indexOf(document.activeElement);
  m.innerHTML = sortRows(S.sort||'bought', false)
    + `<p class="og">Grupo familiar</p>` + [['all','Todos los juegos'],['mine','Mis juegos'],['fam','Grupo familiar']].map(([k,l]) => `<button data-sf="${k}" class="${fm===k?'on':''}">${l}</button>`).join('')
    + `<p class="og">Favoritos</p><button data-sv="1" class="${S.onlyfav?'on':''}">Solo favoritos</button>`;
  if (fi>=0){ const b = S.menu ? m.querySelectorAll('button')[fi] : $('sortb'); if (b) b.focus({preventScroll:true}); }
}
function current(){
  const list = visible();
  return list.find(g => g.id===S.sel) || list[0] || GAMES[0];
}
let saveT = 0;
function saveNow(){ clearTimeout(saveT); saveT = 0; if (!abierto) return; window.launcher.guardar(JSON.stringify(S)); }
function save(){ if (!saveT) saveT = setTimeout(saveNow, 400); }
window.addEventListener('pagehide', saveNow);

let scId = null;
/* Origen de cada juego. Datos de ejemplo: en la aplicación real saldrá de la carpeta de instalación */
const EPIC = new Set(['zzz','ff7']);
const srcOf = g => EPIC.has(g.id) ? 'Epic' : 'Steam';
/* Fondo del menú principal: arte panorámico de Steam; si no carga, se usa el banner o la portada */
const APPID = {gow:1593500, nier:524220, hades:1145360, blasph:774361, ff7:1462040, dg:1259420, tlou:1888930, got:2215430};
let hbgId = '';
function heroBg(g){
  const box = $('hbg'); if (!box || hbgId===g.id) return; hbgId = g.id;
  const im = new Image(); im.alt = '';
  const local = () => { im.onerror = null; if (!BANNERS[g.id]) im.classList.add('cov'); im.src = BANNERS[g.id] || COVERS[g.id]; };
  im.onload = () => { if (hbgId!==g.id) return; box.appendChild(im); void im.offsetWidth; im.classList.add('on');
    [...box.children].forEach(o => { if (o!==im){ o.classList.remove('on'); setTimeout(() => o.remove(), 700); } }); };
  if (APPID[g.id]){ im.onerror = local; im.src = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${APPID[g.id]}/library_hero.jpg`; } else local();
}
/* Tarjetas de información del juego elegido; cambian solas */
const INFO = {
  gow:['Acción y aventura','2018','Kratos y su hijo Atreus recorren los reinos de la mitología nórdica.'],
  sotc:['Aventura','2018','Un joven se adentra en una tierra prohibida para abatir dieciséis colosos.'],
  nier:['Acción y rol','2017','Unos androides luchan por recuperar una Tierra tomada por las máquinas.'],
  hades:['Roguelike de acción','2020','El hijo de Hades intenta escapar una y otra vez del inframundo.'],
  blasph:['Metroidvania','2019','El Penitente recorre la tierra maldita de Cvstodia.'],
  ff7:['Rol de acción','2020','Cloud se une a Avalancha para enfrentarse a la corporación Shinra.'],
  zzz:['Rol de acción','2024','Combates urbanos en Nueva Eridu y sus peligrosas Cavidades.'],
  dg:['Acción y supervivencia','2019','Un motero sobrevive en un Oregón arrasado por una pandemia.'],
  tlou:['Aventura de acción','2022','Joel escolta a Ellie a través de un país devastado.'],
  bb:['Rol de acción','2015','Un cazador se adentra en la ciudad maldita de Yharnam.'],
  got:['Aventura de acción','2020','Jin Sakai defiende Tsushima de la invasión mongola.']
};
let cardId = '', cardI = 0;
/* Ficha de detalles: editor y fecha de estreno original. Datos de ejemplo hasta usar la API de Steam. */
const FICHA = {
  gow:['Sony Interactive Entertainment','20 abr 2018'], sotc:['Sony Interactive Entertainment','6 feb 2018'],
  nier:['Square Enix','23 feb 2017'], hades:['Supergiant Games','17 sep 2020'], blasph:['Team17','10 sep 2019'],
  ff7:['Square Enix','10 abr 2020'], zzz:['HoYoverse','4 jul 2024'], dg:['Sony Interactive Entertainment','26 abr 2019'],
  tlou:['Sony Interactive Entertainment','2 sep 2022'], bb:['Sony Interactive Entertainment','24 mar 2015'],
  got:['Sony Interactive Entertainment','17 jul 2020']
};
const DI = d => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${d}"/></svg>`;
const FEATS = {};   /* características reales de cada juego, según la tienda de Steam */
const DPAD = 'M7 6h10a6 6 0 0 1 6 6v3a3.5 3.5 0 0 1-6.2 2.2L15.5 16h-7l-1.3 1.2A3.5 3.5 0 0 1 1 15v-3a6 6 0 0 1 6-6zM6.5 9v2h-2v2h2v2h2v-2h2v-2h-2V9zM16 9.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM18.5 12a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z';
function aboutCard(g){
  const x = INFO[g.id] || ['—','—',''], f = FICHA[g.id] || ['—', x[1]];
  const feats = REAL ? (FEATS[g.id]||[]).map(([d,t]) => [d==='logros' ? MD('currentColor',22) : DI(d), t]) : [
    [DI('M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM4 21c0-4.4 3.600-7.500 8-7.500s8 3.100 8 7.500z'), 'Un jugador'],
    [MD('currentColor',22), 'Logros'],
    [DI('M7 19a5 5 0 0 1-.6-9.960 6 6 0 0 1 11.500 1.500A4.250 4.250 0 0 1 17.500 19z'), 'Partidas guardadas en la nube'],
    ...(FAM.has(g.id) ? [[DI('M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-3.300 2.700-6 6-6s6 2.700 6 6zM15.500 19c0-2.200-.8-4.200-2.200-5.600A6 6 0 0 1 22 19z'), 'Grupo familiar']] : []),
    [DI(DPAD), 'Compatibilidad con mando']];
  return `<section class="dcard dabout" id="dabout" aria-label="Detalles de ${escA(g.title)}"><img src="${COVERS[g.id]}" alt=""><p class="dab-t">${x[2]}</p><dl><dt>Desarrollador:</dt><dd class="dv">${g.dev.toLowerCase()}</dd><dt>Editor:</dt><dd>${f[0]}</dd><dt>Fecha de lanzamiento:</dt><dd>${f[1]}</dd><dt>Género:</dt><dd>${x[0]}</dd></dl><ul>${feats.map(([i,t]) => `<li>${i}<span>${t}</span></li>`).join('')}</ul></section>`;
}
const INFOSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM12 5.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM10.4 10.6v7.4h3.2v-7.4z"/></svg>';
function infoCards(g){
  const box = $('ginfo'); if (!box || cardId===g.id) return; cardId = g.id; cardI = 0;
  const x = INFO[g.id] || ['—','—',''], [n, tot] = dachv(g.id), p = pctOf(n, tot);
  const c = [['Sobre el juego', `<p>${x[2] || 'Sin descripción todavía.'}</p>`],
    ['Logros', `<p class="big">${n} de ${tot}</p><div class="bar ${n>=tot ? 'full' : ''}"><i style="width:${p}%"></i></div>`],
    ['Ficha', `<dl><dt>Género</dt><dd>${x[0]}</dd><dt>Lanzamiento</dt><dd>${x[1]}</dd><dt>Desarrollador</dt><dd class="dv">${g.dev.toLowerCase()}</dd></dl>`]];
  if (REAL && !tot) c.splice(1, 1);   /* sin logros o sin conectar */
  if (hasDlc(g)) c.push(['Contenido adicional', `<p class="big">${DLCS[g.id].join(', ')}</p>`]);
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
  const n = S.games.filter(x => x.status==='installed').length;
  if (!S.view) document.documentElement.style.setProperty('--glow', sel.glow);

  if (REAL) colorDe(sel.id);
  renderSort();
  document.querySelectorAll('.nav [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f===S.filter));
  $('filters').style.display = S.filter==='library' ? '' : 'none';

  $('row').classList.toggle('grid', S.filter==='library');
  const rowEl = $('row'), same = list.length>0 && rowEl.children.length===list.length && list.every((g,i) => rowEl.children[i].dataset.id===g.id);
  const html = list.map(g => {
    const x = st(g.id);
    const label = g.title + (x.status==='installed' ? ', instalado' : x.status==='installing' ? ', instalando' : ', por instalar');
    let badge = '';
    if (x.status!=='installing' && S.filter==='library') badge = '';   /* el estado solo se indica en el botón Instalar de la ficha */
    
    const isNew = S.filter==='library' && (!REAL || NUEVOS.has(g.id)) && g.last==='nunca' && !(S.played||{})[g.id] && x.status!=='installing';
    if (isNew && badge) badge = badge.replace('class="badge"','class="badge stk"');
    if (isNew) badge = '<span class="newb">Recién agregado</span>' + badge;
    if (x.status==='installing') badge = `<span class="prog">Instalando ${x.progress}%<b><i style="width:${x.progress}%"></i></b></span>`;
    return `<button class="tile ${g.id===sel.id?'sel':''} ${x.status==='available'?'avail':''}" data-id="${g.id}" ${S.filter!=='library' && (S.pins||[]).includes(g.id) ? 'draggable="true"' : ''} role="option" aria-selected="${g.id===sel.id}" aria-label="${label}"><img src="${COVERS[g.id]}" alt="" draggable="false" loading="lazy"><span class="scrim"></span><span class="tname">${g.title}</span>${badge}</button>`;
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
      el.querySelectorAll('.badge,.prog,.newb').forEach(b => b.remove());
      nb.querySelectorAll('.badge,.prog,.newb').forEach(b => el.appendChild(b));
    });
  } else {
    const old = {};
    [...rowEl.children].forEach(el => { if (el.dataset.id){ const r = el.getBoundingClientRect(); old[el.dataset.id] = [r.left+r.width/2+window.scrollX, r.top+r.height/2+window.scrollY]; } });
    rowEl.innerHTML = list.length ? html.join('') : '<p class="empty">Ningún juego coincide con la búsqueda.</p>';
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
  document.querySelector('.info').hidden = S.filter==='library';
  $('dev').textContent = sel.dev;
  $('title').textContent = sel.title;
  $('size').textContent = sel.size;
  $('src').textContent = srcOf(sel);
  infoCards(sel);   /* heroBg(sel): fondo desactivado por ahora */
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
  if (s.status==='installed') items.push(opt('uninstall', `${ICON.trash}Desinstalar`, {cls:'danger'}));
  const MORE = `<div class="optw"><button class="btn round" data-a="optmenu" aria-label="Más opciones" aria-haspopup="menu" aria-expanded="${!!S.omenu}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="optm" id="optm" role="menu" ${S.omenu ? '' : 'hidden'}>${items.join('')}</div></div>`;
  const af = $('actions').contains(document.activeElement) ? (document.activeElement.dataset.a || '') : null;
  $('actions').innerHTML = s.status==='installed'
    ? `<button class="btn primary" data-a="play">Jugar</button><button class="btn" data-a="trophies">Logros</button>${MORE}`
    : s.status==='available'
    ? `<button class="btn primary" data-a="install">Instalar</button><button class="btn" data-a="trophies">Logros</button>${MORE}`
    : `<div class="state">Instalando… ${s.progress}%</div><button class="btn" data-a="cancel">Cancelar</button><button class="btn" data-a="trophies">Logros</button>${MORE}`;
  if (af!==null){ const inm = $('optm') && $('optm').querySelector(`[data-a="${af}"]`), b = (inm && S.omenu ? inm : null) || [...$('actions').querySelectorAll('button')].find(x => x.dataset.a===af && !x.closest('.optm')) || (af==='play' || af==='install' || af==='cancel' ? $('actions').querySelector('button') : $('actions').querySelector('[data-a="optmenu"]')); if (b) b.focus({preventScroll:true}); }
  $('toast').textContent = S.toast;

  const t = $('row').querySelector('.tile.sel');
  if (t){
    if (hadFocus) t.focus({preventScroll:true});
    if ($('row').classList.contains('grid') && !S.keepY && !S.tro && !S.det && scId!==sel.id){ if (t.offsetTop===rowEl.children[0].offsetTop) toTop(); else t.scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'}); }
    scId = sel.id;
    /* el centrado de la fila lo hace chase(), junto con el marco */
  }
  if (S.keepY) window.scrollTo({top:y0, behavior:'instant'});
  if (S.det) renderDet();
  if (S.view==='settings' && S.sec==='disk') renderPanel();
  save();
}

function renderOpt(){
  const m = $('optm'), b = document.querySelector('[data-a="optmenu"]');
  if (m) m.hidden = !S.omenu;
  if (b) b.setAttribute('aria-expanded', !!S.omenu);
  if (!S.omenu && m && b && m.contains(document.activeElement)) b.focus({preventScroll:true});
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
function setFilter(k){ if (S.tro){ S.tro = false; S.tall = false; S.from = false; S.tpick = false; S.tdlc = -1; renderTro(); } leaveView(); S.filter = k; S.toast = ''; S.sel = ''; { const f = visible()[0]; if (f) S.sel = f.id; } S.noanim = true; cr = null; sc = null; render(); S.noanim = false;
  window.scrollTo({top:0, behavior:'instant'}); hovSel = false;
  if (!reduce()){
    stackTiles();
    $('cur').animate([{opacity:0},{opacity:1}], {duration:380, delay:220, fill:'backwards'});
  }
}
function nextFilter(){ const i = FILTERS.findIndex(f => f[0]===S.filter); setFilter(FILTERS[(i+1)%FILTERS.length][0]); }

function install(id){
  const x = st(id);
  S.toast = '';
  if (reduce()){ x.status='installed'; x.progress=0; render(); return; }
  x.status='installing'; x.progress=0; render();
  timers[id] = setInterval(() => {
    if (x.status!=='installing'){ clearInterval(timers[id]); return; }
    x.progress = Math.min(100, x.progress+6);
    if (x.progress>=100){ clearInterval(timers[id]); x.status='installed'; x.progress=0; SND.play('done'); }
    render();
  }, 350);
}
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
function openSteam(){ pedirSteam('abrir', undefined, 'Abriendo Steam…'); }
function act(a){
  if (a==='steam'){ openSteam(); return; }
  if (a==='detclose'){ closeDet(); return; }
  if (a==='dabout'){ S.dabout = !S.dabout; S.dmenu = false; S.dorg = false; renderDet(); const b = $('det').querySelector('[data-dn="about"]'); if (b) b.focus({preventScroll:true}); return; }
  if (a==='dmenu'){ S.dmenu = !S.dmenu; S.dcolv = false; S.dorg = false; renderDet(); return; }
  if (a==='dorg'){ S.dorg = !S.dorg; S.dmenu = false; S.dcolv = false; renderDet(); return; }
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
  if (a==='dfavf'){ S.onlyfav = !S.onlyfav; S.dorg = false; renderDet(); save(); const b = $('det').querySelector('[data-dn="dorg"]'); if (b) b.focus({preventScroll:true}); return; }
  if (a.startsWith('dfam')){
    S.dfam = a.slice(4); S.dorg = false; renderDet(); save();
    const b = $('det').querySelector('[data-dn="dorg"]'); if (b) b.focus({preventScroll:true});
    return;
  }
  if (S.dmenu || S.dorg){ S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); }
  if (a.startsWith('dfil')){ S.dfil = a.slice(4); renderDet(); save(); return; }
  if (REAL && a==='dtab'){ const n = +((document.activeElement.dataset.dn||'').slice(3)); pedirSteam(['tienda','dlc','comunidad','puntos','discusiones','guias','soporte'][n], current().id, 'Abriendo en Steam…'); return; }
  if (a==='dtab'){ S.dtoast = 'Esta sección no está incluida en el prototipo.'; renderDet(); return; }
  if (a==='dfav'){ S.favs = S.favs || {}; const fid = current().id; S.favs[fid] = !S.favs[fid]; renderDet(); save(); return; }
  if (a==='drec1' || a==='drec2' || a==='drec3'){ S.rec = S.rec || {}; S.rec[current().id] = a; renderDet(); save(); return; }
  if (a==='optmenu'){ S.omenu = !S.omenu; renderOpt(); return; }
  if (S.omenu){ S.omenu = false; renderOpt(); }
  if (a==='friends'){ S.fmenu = !S.fmenu; if (S.fmenu && REAL) window.launcher.amigos(); if (S.nmenu){ S.nmenu = false; renderNotif(); } renderFriends(); return; }
  if (S.fmenu){ S.fmenu = false; renderFriends(); }
  if (a==='notif'){ S.nmenu = !S.nmenu; renderNotif(); return; }
  if (a==='nreadall'){ S.nread = NOTIFS.map(x => x.id); renderNotif(); save(); return; }
  if (a==='cover'){ openCover(current().id); return; }
  if (a==='coverpick'){ const f = $('cfile'); if (f) f.click(); return; }
  if (a==='coverreset'){ resetCover(); return; }
  if (a==='coverclose'){ closeCover(); return; }
  if (REAL && (a==='trophies' || a==='tall')){ const m = sinLogros(a==='tall' ? null : current()); if (m){ vtoast(m); return; } }
  if (a==='trophies'){ S.tmenu=false; S.tro=true; S.tall=false; S.from=false; S.tdlc=-1; S.tpick=hasDlc(current()); troI=0; renderTro(); return; }
  if (a==='tall'){ if (S.tro && S.tall) return; if (!S.tro) selBk = S.sel; troNavF = true; S.tmenu=false; S.tro=true; S.tall=true; S.from=false; S.tpick=false; S.tdlc=-1; troI=0; renderTro(); return; }
  if (a==='opengame'){ const g = orderedGames()[troI]; if (!g) return; S.back=troI; S.sel=g.id; S.tall=false; S.from=true; S.tdlc=-1; S.tpick=hasDlc(g); troI=0; render(); renderTro(); return; }
  if (a==='tpick'){ if (!S.tpick) return; S.tdlc = troI-1; S.tpick = false; troI = 0; renderTro(); return; }
  if (a==='closetro'){ if (S.tro) troBack(); return; }
  if (a==='pinmv'){ render(); pinStart(current().id); return; }
  if (a==='pin' || a==='pinl' || a==='pinr'){
    const id = current().id; S.pins = S.pins||[]; const i = S.pins.indexOf(id);
    if (a==='pin'){ if (i>=0) S.pins.splice(i,1); else { S.pins.push(id); if (visible().filter(g => S.pins.includes(g.id)).length>1){ S.toast = ''; render(); pinStart(id); return; } } }
    else if (i>=0){ const j = i + (a==='pinl' ? -1 : 1); if (j>=0 && j<S.pins.length){ [S.pins[i],S.pins[j]] = [S.pins[j],S.pins[i]]; } }
    S.toast = ''; render(); return;
  }
  const g = current(), x = st(g.id);
  if (REAL && ['play','install','cancel','uninstall'].includes(a)){ accionReal(a, g, x); return; }
  if (a==='play' && x.status==='installed'){ S.toast = `Iniciando ${g.title} con Steam…`; (S.played=S.played||{})[g.id]=1; }
  else if (a==='install' && x.status==='available') return install(g.id);
  else if (a==='cancel' && x.status==='installing'){ clearInterval(timers[g.id]); x.status='available'; x.progress=0; }
  else if (a==='uninstall' && x.status==='installed'){ x.status='available'; S.toast = `${g.title} desinstalado. Sigue en tu biblioteca.`; }
  else return;
  render();
}
