/* ===== Tienda: datos reales de Steam (los pide el proceso principal; aquí solo se dibujan) ===== */
const T = {}, ITEMS = {}, TGLOW = {};
let sqT = 0, capI = -1, heroI = 0;
/* Pide algo a la tienda una vez y redibuja al llegar. T[clave] = {v, err, t} */
function pide(k, que, v){
  const c = T[k]; if (c && (c.va || (c.err ? true : Date.now()-c.t < 20*6e4))) return c;
  const n = T[k] = {v:c && !c.err ? c.v : undefined, va:true, t:Date.now()};
  window.launcher.tienda(que, v).catch(() => ({ok:false})).then(r => {
    n.va = false; n.t = Date.now(); if (r.ok && r.v!==null && r.v!==undefined) n.v = r.v; else if (n.v===undefined) n.err = true;
    const l = Array.isArray(n.v) ? n.v : n.v && n.v.rot ? Object.values(n.v).filter(Array.isArray).flat() : n.v && n.v.id ? [n.v] : [];
    l.forEach(g => { if (g && g.id) ITEMS[g.id] = {...ITEMS[g.id], ...g}; });
    if (S.view==='store' && !S.tro) pintarTienda();
  });
  return n;
}
function olvidarFallo(){ Object.keys(T).forEach(k => { if (T[k].err) delete T[k]; }); }
/* Redibuja lo que se ve sin perder el sitio ni el marco */
function pintarTienda(){
  if (S.view!=='store') return;
  const v = $('view'), ae = v.contains(document.activeElement) ? document.activeElement : null, k = ae && ae.dataset.k, y = window.scrollY, xs = [...v.querySelectorAll('.vrow')].map(r => r.scrollLeft);
  if (S.sg) v.innerHTML = gameBody(S.sg); else { const b = $('vbody'); if (!b) return; b.innerHTML = storeBody(); }
  v.querySelectorAll('.vrow').forEach((r,i) => { if (xs[i]) r.scrollLeft = xs[i]; });
  if (k && !v.contains(document.activeElement)){ const e = [...v.querySelectorAll('[data-k]')].find(x => x.dataset.k===k) || (S.sg ? v.querySelector('[data-k="buy"]') : v.querySelector('.vbar .on') || $('sq')); if (e){ e.focus({preventScroll:true}); if (e.id==='wq') e.setSelectionRange(e.value.length, e.value.length); } }
  window.scrollTo({top:y, behavior:'instant'}); vfades(); viewGlow();
}
/* Color de la luz para un juego de la tienda: se calcula de su imagen la primera vez que el marco pasa por él */
function luzTienda(id){ if (TGLOW[id]!==undefined) return; TGLOW[id] = ''; colorImg(`tienda/${id}/cabecera`).then(c => { TGLOW[id] = c || AZUL; if (S.view==='store') viewGlow(); }); }
const mio = id => GAMES.some(g => g.id===id), wish = id => (APIS.deseos || []).includes(id);
const priceH = g => `<span class="vpr">${g.off ? `<span class="off">−${g.off} %</span><s>${g.p0}</s>` : ''}<b>${g.p || (g.date ? g.date.toLowerCase() : 'Próximamente')}</b></span>`;
const scard = (g, p) => `<button class="vcard${p ? ' p' : ''}" data-x="game:${g.id}" data-k="${p ? 'p' : 'c'}-${g.id}" data-gid="${g.id}"><span class="fimg"><img src="tienda/${g.id}/${p ? 'portada' : 'cabecera'}" alt="" draggable="false" loading="lazy">${mio(g.id) ? '<span class="own">En tu biblioteca</span>' : wish(g.id) ? '<span class="own">En la lista de deseos</span>' : ''}</span><span class="vct">${g.t}</span>${priceH(g)}</button>`;
const SF = [['home','Destacados'],['exp','Explorar'],['new','Novedades'],['off','Ofertas'],['rec','Recomendados']];
const ESQ = p => `<div class="vcard${p ? ' p' : ''} esq" aria-hidden="true"><span class="fimg"></span><span class="vct">&nbsp;</span></div>`;
const cargando = n => `<div class="vgrid" role="status" aria-label="Cargando">${ESQ().repeat(n)}</div>`;
const fallo = '<div class="vacio" data-z="act"><h2>No hay conexión con la tienda de Steam</h2><p>Comprueba tu conexión a internet.</p><button class="btn primary" data-x="reint" data-k="reint">Reintentar</button></div>';
const rejilla = (t, c, vacio) => `<div class="vres"><h2>${t}${c.v ? ` (${c.v.length})` : ''}</h2>${c.v ? (c.v.length ? `<div class="vgrid" data-z="grid">${c.v.map(g => scard(g)).join('')}</div>` : `<p class="vempty">${vacio}</p>`) : c.err ? fallo : cargando(8)}</div>`;
const CARTSVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.6 6.5h15l-1.9 8.5H7.6z"/><path style="fill:none" d="M2.5 3.5h2.4l.7 3"/><circle cx="9" cy="19.5" r="1" fill="currentColor"/><circle cx="17" cy="19.5" r="1" fill="currentColor"/></svg>';
function exploreBody(){
  const gs = pide('generos','generos').v || [], cur = String(S.sgen || ''), n = gs.find(g => String(g[0])===cur);
  return `<div class="vgen" data-z="row">${[['','Más vendidos'], ...gs].map(([k,t]) => `<button class="vchip${cur===String(k) ? ' on' : ''}" aria-pressed="${cur===String(k)}" data-x="gen:${k}" data-k="gen-${k}">${t}</button>`).join('')}</div>` + rejilla(n ? n[1] : 'Más vendidos', pide('gen'+cur, 'genero', cur), 'No hay juegos en esta categoría.');
}
const HERO = () => ((T.inicio || {}).v || {}).rot || [];
function heroIn(g){ return `<span class="vht">${g.rate ? `<span class="k">${g.rate} % de reseñas positivas</span>` : ''}<span class="t">${g.t}</span>${g.d ? `<span class="d">${g.d}</span>` : ''}${priceH(g)}</span>`; }
const dotsH = () => HERO().map((g,i) => `<span data-x="dot:${i}" class="${i===heroI ? 'on' : ''}"><i></i></span>`).join('');
function heroGo(d, auto){
  const l = HERO(), b = document.querySelector('.vhb'); if (!b || l.length<2) return; heroI = (heroI + d + l.length) % l.length; const g = l[heroI];
  b.dataset.x = 'game:'+g.id; b.dataset.gid = g.id; const im = new Image(); im.src = `tienda/${g.id}/banner`; im.alt = ''; const old = [...b.querySelectorAll('img')]; b.insertBefore(im, b.querySelector('.vht'));
  if (!reduce()) im.animate([{opacity:0, transform:`translateX(${d*2.5}%) scale(1.03)`},{opacity:1, transform:'none'}], {duration:650, easing:'cubic-bezier(.22,.8,.3,1)'});
  setTimeout(() => old.forEach(x => x.remove()), reduce() ? 0 : 650);
  b.querySelector('.vht').outerHTML = heroIn(g); if (!reduce()) b.querySelector('.vht').animate([{opacity:0, translate:'0 12px'},{opacity:1, translate:'0 0'}], {duration:480, easing:'cubic-bezier(.22,.8,.3,1)'});
  document.querySelector('.vdots').innerHTML = dotsH(); viewGlow(); if (!auto) SND.play('nav');
}
setInterval(() => { if (S.view==='store' && !S.sg && !boot && !S.tro && document.hasFocus() && !reduce() && window.scrollY<200 && document.querySelector('.vhb') && document.activeElement!==document.querySelector('.vhb')) heroGo(1, true); }, 7000);
function storeBody(){
  const q = (S.sq || '').trim(), f = S.sfil || 'home';
  if (q) return rejilla('Resultados', pide('q'+q.toLowerCase(), 'buscar', q), 'Ningún juego de la tienda coincide con la búsqueda.');
  if (f==='exp') return exploreBody();
  if (f==='new') return rejilla('Novedades', pide('new','lista','novedades'), 'No hay novedades.');
  if (f==='off') return rejilla('Ofertas', pide('off','lista','ofertas'), 'No hay ofertas ahora mismo.');
  if (f==='rec') return GAMES.some(g => parseFloat(g.hours)>=1) ? rejilla('Recomendados según lo que más juegas', pide('rec','recomendados'), 'Todavía no hay recomendaciones.') : `<div class="vres"><h2>Recomendados</h2><p class="vempty">${APIS.conectada ? 'Cuando juegues un poco, aquí verás juegos parecidos.' : 'Conecta tu cuenta en Ajustes › Cuenta para recibir recomendaciones según lo que juegas.'}</p></div>`;
  if (f==='wish') return wishBody(); if (f==='cart') return cartBody();
  const c = pide('inicio','inicio'); if (c.err) return fallo;
  if (!c.v) return `<div class="vhero esq" aria-hidden="true"><div class="vhb"></div></div><section class="vsec"><h2>Cargando la tienda…</h2><div class="vrow">${ESQ().repeat(5)}</div></section>`;
  const v = c.v, l = HERO(), g = l[heroI = Math.min(heroI, Math.max(0, l.length-1))], sec = (t, x, p) => x && x.length ? `<section class="vsec"><h2>${t}</h2><div class="vrow" data-z="row">${x.slice(0,20).map(y => scard(y, p)).join('')}</div></section>` : '';
  return (g ? `<div class="vhero" data-z="hero"><button class="vhb" data-x="game:${g.id}" data-k="hero" data-gid="${g.id}"><img src="tienda/${g.id}/banner" alt="">${heroIn(g)}</button><div class="vdots" aria-hidden="true">${dotsH()}</div></div>` : '')
    + sec('Ofertas especiales', v.ofertas) + sec('Novedades populares', v.novedades, true) + (v.porqueDe ? sec('Porque jugaste a ' + limpio(v.porqueDe), v.porque) : '') + sec('Más vendidos', v.vendidos) + sec('Próximamente', v.proximos, true)
    + (v.viejo ? '<p class="vnote">Sin conexión: estos son los últimos datos guardados. Los precios pueden haber cambiado.</p>' : '');
}
const STAR = on => `<svg width="22" height="22" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/></svg>`;
function gameBody(id){
  const c = pide('j'+id, 'juego', id), g = {t:'', tags:[], ...ITEMS[id], ...(c.v || {})}, on = wish(id), sim = c.v && c.v.et ? (pide('sim'+c.v.et, 'similares', c.v.et).v || []).filter(x => x.id!==id).slice(0,12) : [];
  const dato = (t, v, col) => v ? `<div>${t}<b${col ? ` style="color:${col}"` : ''}>${v}</b></div>` : '';
  return `<div class="vban"><img src="tienda/${id}/banner" alt=""></div><div class="vinf"><div><div class="dev">${(g.dev || '').toUpperCase()}</div><h1>${g.t}</h1><div class="tags">${(g.tags || []).map(t => `<span>${t}</span>`).join('')}</div><p>${g.d || (c.err ? 'No se pudo leer la ficha de este juego.' : c.va ? 'Cargando…' : '')}</p>${priceH(g)}
    <div class="actions" data-z="act">${mio(id) ? '<button class="btn primary" data-x="verbib" data-k="buy">Ver en mi biblioteca</button>' : `<button class="btn primary" data-x="buy" data-k="buy">${g.proximo || !g.p ? 'Ver en Steam' : g.p==='Gratis' ? 'Obtener en Steam' : 'Comprar en Steam'}</button>`}<button class="btn round" data-x="wish" data-k="wish" aria-pressed="${on}" aria-label="Lista de deseos" title="${on ? 'Quitar de la lista de deseos' : 'Añadir a la lista de deseos'}">${STAR(on)}</button>${!mio(id) && g.p && g.p!=='Gratis' ? `<button class="btn round" data-x="cadd" data-k="cadd" aria-pressed="${!!enCarro(id)}" aria-label="${enCarro(id) ? 'Eliminar del carrito' : 'Añadir al carrito'}" title="${enCarro(id) ? 'Eliminar del carrito' : 'Añadir al carrito'}">${CARTSVG}</button>` : ''}</div></div>
    <div class="side2">${dato('Reseñas positivas', g.rate ? g.rate+' %' : '')}${dato('Reseñas', g.resenas ? g.resenas.toLocaleString('es') : '')}${dato('Linux', g.linux ? 'Nativo' : 'Mediante Proton', g.linux ? '#4ade80' : '#66c0f4')}${dato('Lanzamiento', (g.date || '').toLowerCase())}${dato('Espacio', g.tam)}${dato('Editor', g.editor)}</div></div>
    ${g.caps ? `<section class="vsec" style="margin-top:38px"><h2>Capturas</h2><div class="vrow vcp" data-z="row">${Array.from({length:g.caps}, (_,i) => `<button class="vcapb" data-x="cap:${i}" data-k="cap${i}" aria-label="Ampliar captura ${i+1}"><img src="tienda/${id}/captura/${i}" alt="" loading="lazy"></button>`).join('')}</div></section>` : ''}
    ${sim.length ? `<section class="vsec"><h2>Similares</h2><div class="vrow" data-z="row">${sim.map(x => scard(x)).join('')}</div></section>` : ''}`;
}
/* Captura a pantalla completa: izquierda y derecha cambian de imagen; A, B o Esc la cierran */
function verCaptura(i){
  const n = (ITEMS[S.sg] || {}).caps || 0; let b = $('vcapg');
  if (i<0 || i===capI || !n){ capI = -1; if (b) b.remove(); return; }
  capI = i; if (!b){ b = document.createElement('div'); b.id = 'vcapg'; b.onclick = () => verCaptura(-1); document.body.appendChild(b); }
  b.innerHTML = `<img src="tienda/${S.sg}/captura/${i}/grande" alt="Captura ${i+1} de ${n}">`; const f = document.querySelector(`[data-k="cap${i}"]`); if (f) f.focus({preventScroll:true});
}
