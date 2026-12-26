/* Pantalla de detalle de un juego de la Biblioteca, al estilo de Steam */
function dachv(id){ return achOf(id); }
const escA = t => String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const DTABS = ['Página de la tienda','DLC','Centro de la comunidad','Tienda de puntos','Discusiones','Guías','Soporte'];
function renderDet(){
  try{ renderDet0(); }catch(err){ console.error(err); S.det = false; S.dmenu = false; const d = $('det'); if (d) d.hidden = true; document.documentElement.classList.remove('det-on'); }
}
/* Imágenes ligeras para el detalle: miniaturas, fondo ya desenfocado en pequeño (el navegador lo amplía, sin filtros costosos) y URL en caché del banner */
const SM = new Map();
let prepT = 0;
function prep(src){
  if (!src || SM.has(src)) return;
  SM.set(src, null);
  const im = new Image();
  im.onload = () => {
    const o = {};
    try{
      const draw = (w, h, oy, f, m) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (f) x.filter = f;
        const iw = im.naturalWidth, ih = im.naturalHeight, mw = m||0, mh = m ? m*h/w : 0, k = Math.max((w+2*mw)/iw, (h+2*mh)/ih), sw = (w+2*mw)/k, sh = (h+2*mh)/k;
        x.drawImage(im, (iw-sw)/2, (ih-sh)*oy, sw, sh, -mw, -mh, w+2*mw, h+2*mh);
        return c.toDataURL('image/jpeg', .82);
      };
      o.th = draw(72, 72, .22);
      o.bg = draw(128, 72, .3, 'blur(3px) saturate(1.5)', 14);
    }catch(e){}
    SM.set(src, o);
    if (src.startsWith('data:')) fetch(src).then(r => r.blob()).then(b => { o.url = URL.createObjectURL(b); }).catch(() => {});
    if (S.det){ clearTimeout(prepT); prepT = setTimeout(() => { if (S.det) renderDet(); }, 120); }   /* varias imágenes seguidas, un solo redibujado */
  };
  im.src = src;
}
function tsrc(id){ const u = COVERS[id] || ''; prep(u); const t = SM.get(u); return (t && t.th) || u; }
function finishOut(){
  const d = $('det'); if (!d || S.det) return;
  clearTimeout(dTo); d.hidden = true; d.classList.remove('out'); document.documentElement.classList.remove('det-on');
}
let dTo = 0;
function renderDet0(){
  const d = $('det'); if (!d) return;
  if (!S.det){
    if (!d.hidden && !d.classList.contains('out')){
      if (reduce()) finishOut();
      else { d.classList.add('out'); clearTimeout(dTo); dTo = setTimeout(finishOut, 420); }
    } else if (d.hidden) document.documentElement.classList.remove('det-on');
    return;
  }
  clearTimeout(dTo); d.classList.remove('out'); d.hidden = false; document.documentElement.classList.add('det-on');
  const g = current(), x = st(g.id), ae = document.activeElement, keep = d.contains(ae) ? ae.dataset.dn : null;
  const caret = (ae && (ae.id==='dq' || ae.id==='dcn')) ? [ae.selectionStart, ae.selectionEnd] : null, dcv = (d.querySelector('#dcn') || {}).value || '';
  const oldL = d.querySelector('.dsl'), oldM = d.querySelector('.dmainc'), sT = oldL ? oldL.scrollTop : 0, mT = oldM ? oldM.scrollTop : 0, same = d.dataset.gid===g.id;
  const [u, t] = dachv(g.id), pct = pctOf(u, t), hrs = Math.floor(parseFloat(String(g.hours).replace(',', '.')) || 0);
  const rec = (S.rec||{})[g.id], fav = !!(S.favs||{})[g.id], inst = x.status==='installed';
  const play = inst ? `<button class="btn primary" data-dn="play" data-a="play">${txtJugar(g.id)}</button>`
    : x.status==='available' ? `<button class="btn primary" data-dn="play" data-a="install">Instalar</button>`
    : `${dlFicha(g.id, x)}<button class="btn" data-dn="play" data-a="cancel">${txtCancelar(g.id)}</button>`;
  const rb = (k, l) => `<button class="dchip ${rec===k ? 'on' : ''}" data-dn="${k}" data-a="${k}">${l}</button>`;
  const menuUn = inst ? `<button role="menuitem" data-dn="m2" data-a="uninstall" class="danger">${ICON.trash}Desinstalar</button>` : '';
  const cols = S.cols || {}, cn = Object.keys(cols);
  const menu = !S.dmenu ? '' : !S.dcolv
    ? `<div class="optm" role="menu"><button role="menuitem" data-dn="m1" data-a="cover">Cambiar portada</button><button role="menuitem" data-dn="m4" data-a="banner">Cambiar banner</button><button role="menuitem" data-dn="m5" data-a="cabecera">Cambiar imagen de logros</button><button role="menuitem" data-dn="m3" data-a="dcolv">Añadir a una colección</button>${menuUn}</div>`
    : `<div class="optm" role="menu"><button role="menuitem" data-dn="mb" data-a="dcolb">‹ Volver</button><p class="og">Añadir a una colección</p>`
      + cn.map((n,i) => { const on = (cols[n]||[]).includes(g.id); return `<button role="menuitemcheckbox" aria-checked="${on}" data-dn="c${i}" data-c="${escA(n)}"><span class="ck">${on ? '✓' : ''}</span>${escA(n)}</button>`; }).join('')
      + `<div class="dnew"><input id="dcn" data-dn="dcn" type="text" maxlength="30" placeholder="Nueva colección" aria-label="Nombre de la nueva colección" autocomplete="off" value="${escA(dcv)}"><button data-dn="dcc" data-a="dcolnew">Crear</button></div></div>`;
  const recCard = hrs>=1 ? `<div class="dcard drec"><div><h3 style="margin-bottom:6px">Has jugado ${hrs} ${hrs===1 ? 'hora' : 'horas'}</h3><p>¿Recomendarías este juego a otros jugadores?</p></div><div class="drb">${rb('drec1','Sí')}${rb('drec2','No')}${rb('drec3','Quizás más tarde')}</div></div>` : '';
  const heart = `<svg width="22" height="22" viewBox="0 0 24 24" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/></svg>`;
  const fk = S.b2.fil, cf = S.b2.col || '', sk = S.b2.sort || 'bought', list = lista2(), tag = cf;
  const side = list.length ? list.map(q => { const y = st(q.id), on = q.id===g.id, fm = FAM.has(q.id) ? 'Grupo familiar' : '', state = y.status==='installed' ? (fm ? `<span>${fm}</span>` : '') : y.status==='installing' ? dlLinea(q.id, y) : (fm ? `<span>${fm}</span>` : '');
    return `<button class="dgi ${on ? 'on' : ''} ${keep==='g-'+q.id ? 'hv' : ''} ${y.status==='installed' ? '' : 'off'}" data-dn="g-${q.id}" data-g="${q.id}" aria-current="${on}"><img src="${tsrc(q.id)}" alt="" decoding="async"><div><b>${q.title}</b>${state}</div></button>`; }).join('') : sinFamilia() ? `<p class="dnone">${sinFamilia().d}</p>${sinFamilia().b ? `<button class="dchip" data-dn="famb" data-v0="${sinFamilia().x}">${sinFamilia().b}</button>` : ''}` : '<p class="dnone">Ningún juego coincide.</p>';
  const qv = escA(String(S.q2 || ''));
  const art = BANNERS[g.id], bsrc = art || COVERS[g.id] || ''; prep(bsrc); const pi = SM.get(bsrc), banner = (pi && pi.url) || bsrc;
  const filM = S.dorg!=='fil' ? '' : `<div class="optm dorgm dfilm" role="menu">${filas(FIL, fk, true)}</div>`;
  const orgm = S.dorg!=='ord' ? '' : `<div class="optm dorgm" role="menu"><p class="og">Ordenar por</p>` + sortRows(sk, true)
    + (cn.length ? `<p class="og">Colección</p><button role="menuitemradio" aria-checked="${!cf}" class="${!cf ? 'on' : ''}" data-dn="cf-" data-cf="">Todas</button>` + cn.map((n,i) => `<button role="menuitemradio" aria-checked="${cf===n}" class="${cf===n ? 'on' : ''}" data-dn="cf-${i}" data-cf="${escA(n)}">${escA(n)}</button>`).join('') : '')
    + `</div>`;
  const filBtn = `<div class="optw dsortw dfw"><button class="btn dfilb ${fk!=='all' ? 'on' : ''}" data-dn="dfilm" data-a="dfilm" aria-haspopup="menu" aria-expanded="${S.dorg==='fil'}">${FILSVG}Filtrar</button>${filM}</div>`;
  const orgBtn = `<div class="optw dsortw"><button class="btn round dsortb ${cf ? 'on' : ''}" data-dn="dorg" data-a="dorg" aria-label="Ordenar juegos" aria-haspopup="menu" aria-expanded="${S.dorg==='ord'}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg></button>${orgm}</div>`;
  const cambia = !same && !!d.dataset.gid; if (cambia) detT = performance.now();
  d.innerHTML = `<div class="dbg" aria-hidden="true"></div>`
  + `<aside class="dside"><div class="dsr"><label class="srch"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="dq" data-dn="dq" type="text" placeholder="Buscar juegos" aria-label="Buscar juegos" autocomplete="off" value="${qv}"></label></div>`
  + `<div class="dsr dsr2">${filBtn}${orgBtn}</div>`
  + `<div class="dsc">${filNom(fk)} (${list.length})${tag ? ' · ' + escA(tag) : ''}</div><div class="dsl">${side}</div></aside>`
  + `<div class="dmainc"><div class="dhero"></div>`
  + `<div class="dinfo2"><div class="meta"><span>Tienda: <b>${srcOf(g)}</b></span><span>Tamaño: <b>${g.size}</b></span><span>Última sesión: <b>${g.last}</b></span><span>Tiempo de juego: <b>${g.hours}</b></span></div>`
  + `<div class="actions">${play}<button class="btn" data-dn="logrosb" data-a="trophies">Logros</button>`
  + `<button class="btn round dfav ${fav ? 'on' : ''}" data-dn="fav" data-a="dfav" aria-pressed="${fav}" aria-label="Favorito">${heart}</button>`
  + `<button class="btn round" data-dn="about" data-a="dabout" aria-pressed="${!!S.dabout}" aria-controls="dabout" aria-label="Detalles del juego" title="Detalles del juego">${INFOSVG}</button>`
  + `<div class="optw"><button class="btn round" data-dn="gear" data-a="dmenu" aria-label="Más opciones" aria-haspopup="menu" aria-expanded="${!!S.dmenu}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>${menu}</div></div></div>`
  + (S.dabout ? aboutCard(g) : '')
  + `<div class="dchips">${DTABS.map((l,i) => `<button class="dchip" data-dn="tab${i}" data-a="dtab">${l}</button>`).join('')}</div>`
  + `<div class="dnote" role="status">${S.dtoast || S.toast || ''}</div>`
  + `<div class="dcols"><div class="dcol">${recCard}<div class="dcard" tabindex="0" data-dn="act"><h3>Actividad reciente</h3><div class="dact"><div><p class="dsub">Tu partida</p><div class="dsi"><i></i><div><b>Sesión de juego</b><span>Última sesión: ${g.last}</span></div></div><div class="dsi"><i></i><div><b>Tiempo total</b><span>${g.hours} en tu cuenta</span></div></div></div>${ultimosLogros(g.id)}</div></div></div>`
  + columnaReal(g, u, t, pct) + '</div></div>';
  ponerArte(d, g, banner, pi && pi.bg, !d.dataset.gid); d.dataset.gid = g.id; entrarDet(d); cuadrar(d.querySelector('.dinfo2 .optm'));
  const nl = d.querySelector('.dsl'), nm = d.querySelector('.dmainc');
  if (nl) nl.scrollTop = sT;
  { const k = [fk, cf, sk, JSON.stringify(S.b2.rev||{})].join('|'); if (k!==ladoK){ if (ladoK) ladoT = performance.now(); ladoK = k; } escalonar(); }
  if (nm) nm.scrollTop = same ? mT : 0;
  if (keep){ const el = d.querySelector(`[data-dn="${keep}"]`); if (el){ el.focus({preventScroll:true}); if (caret && (el.id==='dq' || el.id==='dcn')) try{ el.setSelectionRange(caret[0], caret[1]); }catch(e){} } }
}
const FILSVG = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6.2 7.4V18l-3.6 2v-7.6z"/></svg>';
/* ===== Cambio de juego: el banner nuevo aparece encima del anterior y el resto entra con un fundido =====
   La ficha se redibuja varias veces mientras llegan sus datos. El banner y el fondo son siempre los mismos elementos, así que su fundido no
   se corta; lo demás retoma la animación por donde iba. */
let detT = -1e9, abT = -1e9, abCierra = false, arteD = null; const LOGOS = {};
const LENTO = 'cubic-bezier(.3,.1,.3,1)';
function capa(caja, e, ms, ya){   /* pone e encima y retira lo de debajo cuando ha terminado de aparecer */
  const fin = () => { while (caja.firstChild && caja.firstChild!==e && e.parentNode===caja) caja.firstChild.remove(); }; caja.appendChild(e); if (ya || reduce()){ fin(); return; }
  const a = e.animate([{opacity:0},{opacity:1}], {duration:ms, easing:LENTO}); a.onfinish = fin;
}
function ponerArte(d, g, src, bg, primera){
  if (primera || !arteD){ const q = c => { const e = document.createElement('div'); e.className = c; return e; }; arteD = {hero:q('dhero art'), ban:q('dban'), tit:q('dht'), bg:q('dbg'), id:'', src:'', fon:''}; arteD.hero.append(arteD.ban, arteD.tit); }
  const A = arteD, otro = A.id!==g.id; d.querySelector('.dhero').replaceWith(A.hero); d.querySelector('.dbg').replaceWith(A.bg);
  if (A.src!==src){
    A.src = src; const im = new Image(); im.alt = ''; im.decoding = 'async'; const ya = primera || !otro;
    if (ya) A.ban.replaceChildren(im); else im.onload = () => { if (A.src===src) capa(A.ban, im, 640); }; im.src = src;
  }
  if (bg && A.fon!==bg){ const e = document.createElement('div'); e.style.backgroundImage = `url('${bg}')`; capa(A.bg, e, 760, !A.fon); A.fon = bg; }
  const k = g.id+'|'+g.dev; if (A.k!==k){
    A.k = k; const h = document.createElement('div'), b = document.createElement('div'); b.className = 'dev'; b.textContent = g.dev; h.append(b);
    const texto = () => { const t = document.createElement('h1'); t.textContent = g.title; h.append(t); }, entra = () => { if (A.k!==k) return; A.tit.replaceChildren(h); if (otro && !primera && !reduce()) h.animate([{opacity:0, translate:'0 10px'},{opacity:1, translate:'0 0'}], {duration:460, easing:LENTO}); };
    /* El nombre va con el logotipo del juego. Solo si Steam no tiene ninguno se escribe */
    if (LOGOS[g.id]===false){ texto(); entra(); } else { if (otro) A.tit.replaceChildren(); const im = new Image(); im.className = 'dlogo'; im.alt = g.title; im.onload = () => { LOGOS[g.id] = true; h.append(im); entra(); }; im.onerror = () => { LOGOS[g.id] = false; texto(); entra(); }; im.src = `arte/${g.id}/logo`; }
  }
  A.id = g.id;
}
function entrarDet(d){
  if (reduce()) return; const t = performance.now(), ya = t-detT, l = [...d.querySelectorAll('.dinfo2,.dabout,.dchips,.dcols')];
  if (ya < 700) l.forEach((e,i) => { const a = e.animate([{opacity:0, translate:'0 10px'},{opacity:1, translate:'0 0'}], {duration:460, delay:i*45, easing:LENTO, fill:'backwards'}); a.currentTime = ya; });
  const q = t-abT; if (S.dabout && q < 420) desplegar(d.querySelector('.dabout'), false).currentTime = q;
}
/* Recuadro de detalles: se despliega empujando lo de debajo y se recoge igual */
function desplegar(e, cerrar){
  const h = e.offsetHeight, a = {height:'0px', opacity:0, marginTop:'0px', paddingTop:'0px', paddingBottom:'0px'}, c = getComputedStyle(e), b = {height:h+'px', opacity:1, marginTop:c.marginTop, paddingTop:c.paddingTop, paddingBottom:c.paddingBottom}; e.style.overflow = 'hidden';
  const n = e.animate(cerrar ? [b, a] : [a, b], {duration:cerrar ? 300 : 420, easing:'cubic-bezier(.22,.8,.3,1)', fill:cerrar ? 'forwards' : 'none'}); n.addEventListener('finish', () => { if (!cerrar) e.style.overflow = ''; }); return n;
}
function cerrarDetalles(){
  const e = $('det').querySelector('.dabout'), fin = () => { abCierra = false; S.dabout = false; if (!S.det) return; renderDet(); }; if (!e || reduce()){ fin(); return; }
  abCierra = true; desplegar(e, true); setTimeout(fin, 300);
}
/* Al ir a otra sección desde la ficha (por ejemplo, desde sus logros) la ficha se cierra del todo: antes seguía debajo y volvía a aparecer */
function soltarDet(){
  soltarMarco(); if (!S.det) return;
  S.det = S.dmenu = S.dcolv = S.dorg = S.dabout = false; S.dtoast = ''; clearTimeout(dTo); const d = $('det'); d.hidden = true; d.classList.remove('out'); document.documentElement.classList.remove('det-on');
}
/* Los juegos del panel lateral aparecen escalonados, igual que en Juegos y Biblioteca 1 (stackTiles). La ficha se redibuja al poco de
   abrirse, cuando llegan sus imágenes: la animación sigue entonces por donde iba en vez de cortarse */
let ladoK = '', ladoT = -1e9;
function escalonar(){
  const l = $('det').querySelector('.dsl'), ya = performance.now()-ladoT; if (!l || reduce() || ya > 900) return; const y0 = l.scrollTop, y1 = y0+l.clientHeight, t = l.offsetTop;
  [...l.children].filter(e => { const y = e.offsetTop-t; return y+e.offsetHeight > y0 && y < y1; }).forEach((e,i) => { e.getAnimations().forEach(a => a.id==='esc' && a.cancel()); const a = e.animate([{opacity:0, translate:'0 22px'},{opacity:1, translate:'0 0'}], {duration:480, delay:Math.min(i,12)*35, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'}); a.id = 'esc'; a.currentTime = Math.max(0, ya); });
}
function openDet(){
  if (!current().id) return;
  ladoK = ''; ladoT = performance.now();
  S.det = true; S.dabout = abCierra = false; detT = abT = -1e9; S.dmenu = false; S.dcolv = false; S.dorg = false; S.dtoast = ''; S.omenu = false; S.nmenu = false; S.fmenu = false;
  $('det').dataset.gid = ''; renderDet(); const d = $('det');
  const on = d.querySelector('.dgi.on'); if (on) on.scrollIntoView({block:'center'}); escalonar();
  const p = d.querySelector('[data-dn="play"]'); if (p) p.focus({preventScroll:true});
  /* el marco aparece ya colocado en Jugar, sin viajar hasta él */
  cr = null; snapT = performance.now()+480;
  if (!reduce()) $('cur').animate([{opacity:0},{opacity:1}], {duration:280, delay:100, fill:'backwards'});
}
$('det').addEventListener('animationend', e => { if (e.animationName==='detout') finishOut(); });
function closeDet(){
  S.det = false; S.dmenu = false; S.dcolv = false; S.dorg = false; S.dtoast = ''; S.keepY = true; render(); S.keepY = false; renderDet();
  const t = $('row').querySelector('.tile.sel'); if (t) t.focus({preventScroll:true});
}
/* Elemento más próximo en la dirección pedida */
function cercano(l, ae, key){
  if (!l.includes(ae)) return l[0]; const a = ae.getBoundingClientRect(), hz = key==='ArrowRight' || key==='ArrowLeft'; let best = null, bs = 1e12;
  for (const el of l){ if (el===ae) continue; const r = el.getBoundingClientRect(), gap = key==='ArrowRight' ? r.left-a.right : key==='ArrowLeft' ? a.left-r.right : key==='ArrowDown' ? r.top-a.bottom : a.top-r.bottom; if (gap < -2) continue;
    const pp = hz ? Math.max(0, r.top-a.bottom, a.top-r.bottom) : Math.max(0, r.left-a.right, a.left-r.right), sc = gap + pp*3; if (sc < bs){ bs = sc; best = el; } }
  return best;
}
function dpadDet(key){
  const d = $('det'), ae = document.activeElement;
  if (S.dmenu || S.dorg){
    const mb = d.querySelector('.optm'); if (mb) menuNav(mb, key); return;
  }
  const c = [...d.querySelectorAll('[data-dn]')].filter(el => !el.disabled && el.offsetParent!==null && !el.closest('.optm'));
  if (!c.length) return;
  if (!ae || !c.includes(ae)){ c[0].focus({preventScroll:true}); return; }
  /* Solo se consideran elementos que están realmente en esa dirección (por sus bordes); gana el más cercano y mejor alineado */
  const a = ae.getBoundingClientRect(), horiz = key==='ArrowRight' || key==='ArrowLeft';
  let best = null, bs = 1e12; const cand = [];
  for (const el of c){
    if (el===ae) continue;
    const r = el.getBoundingClientRect();
    const gap = key==='ArrowRight' ? r.left - a.right : key==='ArrowLeft' ? a.left - r.right : key==='ArrowDown' ? r.top - a.bottom : a.top - r.bottom;
    /* Las tarjetas de dos columnas no acaban a la misma altura: hacia abajo o arriba basta con que empiecen más allá de la mitad */
    if (horiz ? gap < -2 : key==='ArrowDown' ? r.top < a.top + Math.min(a.height, r.height)*.5 : r.bottom > a.bottom - Math.min(a.height, r.height)*.5) continue;
    const perp = horiz ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right);
    const same = el.closest('.dside')===ae.closest('.dside');
    if (horiz ? (perp > 24 && same) : !same) continue;   /* horizontal: solo lo alineado, salvo al cruzar entre panel y contenido; vertical: siempre dentro de la misma zona, al más cercano por debajo o por encima */
    cand.push({el, r, gap:Math.max(0, gap), perp});
  }
  /* En vertical manda la fila más cercana y, dentro de ella, lo mejor alineado. Así no se salta ninguna */
  const cerca = horiz ? null : cand.reduce((m, x) => !m || x.gap < m.gap ? x : m, null), mx = (a.left+a.right)/2;
  for (const {el, r, gap, perp} of cand){
    if (cerca && Math.min(r.bottom, cerca.r.bottom) - Math.max(r.top, cerca.r.top) < 8) continue;
    const sc = horiz ? gap + perp*3 : perp*100 + Math.abs((r.left+r.right)/2 - mx)*.1 + gap; if (sc < bs){ bs = sc; best = el; }
  }
  const mc = d.querySelector('.dmainc'), b = reduce() ? 'auto' : 'smooth';
  if (best){ best.focus({preventScroll:true}); if (best.closest('.actions')) mc.scrollTo({top:0, behavior:b}); else best.scrollIntoView({block:'nearest', behavior:b}); }
  else if (key==='ArrowDown' && mc.contains(ae)) mc.scrollTo({top:mc.scrollHeight, behavior:b});      /* lo último de la ficha se ve entero */
}
$('det').addEventListener('input', e => {
  if (e.target.id!=='dq') return;
  S.q2 = e.target.value; S.toast = ''; renderDet();
});
function primary(){
  if (S.view || !current().id) return;
  if (S.filter==='library' && !S.det){ if (esCol(current().id)) abrirCol(current().id); else openDet(); return; }
  const x = st(current().id);
  act(x.status==='installed' ? 'play' : x.status==='available' ? 'install' : 'cancel');
}

document.addEventListener('click', e => {
  if (S.dmenu || S.dorg){
    const inm = e.target.closest('#det .optw');
    if (!inm || (S.dmenu && inm.classList.contains('dsortw')) || (S.dorg && !inm.classList.contains('dsortw'))){ S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); }
  }
  if (S.nmenu && !e.target.closest('.notifw')){ S.nmenu = false; renderNotif(); }
  if (S.fmenu && !e.target.closest('.notifw')){ S.fmenu = false; renderFriends(); }
  if (S.pmenu && !e.target.closest('.pfw')){ S.pmenu = false; renderPerfil(); }
  const fr = e.target.closest('[data-fr]');
  if (fr){ pedirSteam('chat', fr.dataset.fr, 'Abriendo el chat en Steam…'); return; }
  if (S.lmenu && !e.target.closest('#lmenu')){ S.lmenu = false; renderLm(); }
  if (S.omenu && !e.target.closest('.optw')){ S.omenu = false; renderOpt(); }
  const vx = e.target.closest('#view [data-x]'); if (vx){ viewAct(vx.dataset.x, vx); return; }
  const nv = e.target.closest('.top [data-v]'); if (nv){ if (S.view!==nv.dataset.v || S.tro || S.sg) setView(nv.dataset.v); else if (nv.id==='sbtn'){ closeSet(); nv.focus({preventScroll:true}); } return; }
  const nn = e.target.closest('[data-n]');
  if (nn){ S.nread = [...new Set([...(S.nread||[]), nn.dataset.n])]; renderNotif(); save(); return; }
  const ts = e.target.closest('[data-ts]'); if (ts){ const [k,v] = ts.dataset.ts.split(':'); const igual = v===(k==='A' ? S.tsortA||'recent' : S.tsortG||'un'); menuTro(false); if (!igual){ if (k==='A') S.tsortA = v; else S.tsortG = v; troI = 0; renderTro(); save(); } document.querySelector('.tsw .sortb').focus({preventScroll:true}); return; }
  if (e.target.closest('[data-a="tsortmenu"]')){ menuTro(!S.tmenu); const tb = document.querySelector('.tsw .sortb'); if (tb) tb.focus({preventScroll:true}); if (S.tmenu) enMenu(document.querySelector('.tsw .sortm')); return; }
  if (S.tmenu && !e.target.closest('.tsw')) menuTro(false);
  const tr = e.target.closest('[data-t]'); if (tr){ if (S.tall){ troI=+tr.dataset.t; act('opengame'); } else { const ya = +tr.dataset.t===troI; troSet(+tr.dataset.t); if (ya) revelar(); } return; }
  const dcc = e.target.closest('#det [data-c]'); if (dcc){ toggleCol(dcc.dataset.c); return; }
  const dcf = e.target.closest('#det [data-cf]'); if (dcf){ S.b2.col = dcf.dataset.cf; S.dorg = false; renderDet(); save(); const b = $('det').querySelector('[data-dn="dorg"]'); if (b) b.focus({preventScroll:true}); return; }
  const fl = e.target.closest('[data-fl]'); if (fl){ ponerFil(fl.dataset.fl); return; }
  const rvb = e.target.closest('[data-rv]'); if (rvb){ const k = rvb.dataset.rv, v = vista(); v.rev = v.rev || {}; v.rev[k] = !v.rev[k]; v.sort = k; cr = null; S.keepY = true; render(); S.keepY = false; if (S.det) renderDet(); save(); const nb = (S.det ? $('det') : document).querySelector(`[data-rv="${k}"]`); if (nb) nb.focus({preventScroll:true}); return; }
  const so = e.target.closest('[data-s]'); if (so){ vista().sort = so.dataset.s; S.menu = false; cr = null; S.keepY = true; if (S.det){ S.dorg = false; } render(); S.keepY = false; if (S.det){ renderDet(); save(); const b = $('det').querySelector('[data-dn="dorg"]'); if (b) b.focus({preventScroll:true}); } return; }
  if (e.target.closest('[data-a="sortmenu"]')){ S.menu = S.menu==='ord' ? false : 'ord'; renderSort(); if (S.menu) enMenu($('sortm')); return; }
  if (S.menu && !e.target.closest('.sortw')){ S.menu = false; renderSort(); }
  const gg = e.target.closest('[data-g]'); if (gg){ select(gg.dataset.g); return; }
  const t = e.target.closest('[data-id]'), f = e.target.closest('[data-f]'), a = e.target.closest('[data-a]');
  if (t){ select(t.dataset.id); if (S.filter==='library') primary(); } else if (f) setFilter(f.dataset.f); else if (a) act(a.dataset.a);
});
let dragId = null;
document.addEventListener('dragstart', e => {
  const t = e.target.closest && e.target.closest('.tile[draggable="true"]');
  if (!t){ return; }
  dragId = t.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
});
document.addEventListener('dragover', e => {
  if (!dragId) return;
  const t = e.target.closest && e.target.closest('.tile[draggable="true"]');
  document.querySelectorAll('.tile.dropt').forEach(x => { if (x!==t) x.classList.remove('dropt'); });
  if (t && t.dataset.id!==dragId){ e.preventDefault(); e.dataTransfer.dropEffect = 'move'; t.classList.add('dropt'); }
});
document.addEventListener('drop', e => {
  if (!dragId) return;
  const t = e.target.closest && e.target.closest('.tile[draggable="true"]');
  if (t && t.dataset.id!==dragId){
    e.preventDefault();
    const p = S.pins||[], a = p.indexOf(dragId), b = p.indexOf(t.dataset.id);
    if (a>=0 && b>=0){ p.splice(b, 0, p.splice(a,1)[0]); S.toast = ''; S.sel = dragId; }
  }
  dragId = null; document.querySelectorAll('.tile.dropt').forEach(x => x.classList.remove('dropt'));
  render();
});
document.addEventListener('dragend', () => { dragId = null; document.querySelectorAll('.tile.dropt').forEach(x => x.classList.remove('dropt')); });
let lastMv = 0;
