/* ===== Filtrar y ordenar: un solo botón para las dos cosas. Biblioteca 1 (S.b1) y Biblioteca 2 (S.b2) llevan cada una lo suyo, y se guarda =====
   v.fil: qué juegos (todos, míos, de la familia, favoritos, colecciones) · v.f: casillas por grupo · v.col: colección · v.sort y v.rev: orden */
const FIL = [['all','Todos los juegos'],['mine','Mis juegos'],['fam','Grupo familiar'],['fav','Favoritos']], FIL1 = FIL.concat([['col','Colecciones']]);
/* Grupos de casillas. Dentro de un grupo vale cualquiera de las marcadas, salvo en las características, donde el juego debe tenerlas todas */
const CASI = {
  inst:[['si','Instalados'],['no','No instalados']], jug:[['si','Jugados'],['no','Sin jugar']],
  modo:[['2','Un jugador'],['1,36,49,20,37','Multijugador'],['9,38','Cooperativo'],['24,37,39','Multijugador local']],
  car:[['22','Logros'],['23','Partidas en la nube'],['62','Préstamo familiar'],['44','Remote Play Together'],['29','Cromos'],['30','Workshop']],
  eq:[['28','Mando: total'],['18','Mando: parcial'],['linux','Nativo de Linux'],['deck','Steam Deck'],['31,53,54','Realidad virtual']],
  idi:[['1','Textos en español'],['2','Voces en español']]
};
const CATID = {}, GENS = {}, IDIOMA = {}, LINUX = new Set();      /* de la ficha de la tienda: qué ofrece cada juego, géneros, español (1 textos, 2 voces) y si es nativo */
let MARCAS = null, marcasT = 0;      /* etiquetas de la tienda y Steam Deck: se piden la primera vez que se abre el panel */
async function pedirMarcas(){ if (MARCAS || Date.now()-marcasT < 6e4) return; marcasT = Date.now(); const r = await window.launcher.tienda('marcas').catch(() => null); if (!r || !r.ok || !r.v) return; MARCAS = r.v; if (S.menu) renderSort(); else if (S.det && S.dorg) renderDet(); }
const etiqDe = id => ((MARCAS || {})[id] || {}).et || [], tieneEq = (id, k) => k==='linux' ? LINUX.has(id) : k==='deck' ? ((MARCAS || {})[id] || {}).deck>=2 : tieneCat(id, k);
const vista = () => S.det ? S.b2 : S.b1;
const filNom = k => (FIL1.find(f => f[0]===k) || FIL1[0])[1];
const marcadas = (v, g) => (v.f || {})[g] || [];
const cuantas = v => Object.values(v.f || {}).reduce((a,l) => a+l.length, 0), hayFiltro = v => !!(cuantas(v) || v.fil!=='all' || (v===S.b2 && v.col));
const tieneCat = (id, k) => k.split(',').some(c => (CATID[id] || []).includes(+c));
const pasaCasillas = (g, v) => { const m = q => marcadas(v, q), si = (q, x) => !m(q).length || m(q).includes(x ? 'si' : 'no');
  return si('inst', st(g.id).status==='installed') && si('jug', g.min>0) && (!m('modo').length || m('modo').some(k => tieneCat(g.id, k))) && m('car').every(k => tieneCat(g.id, k)) && m('eq').every(k => tieneEq(g.id, k)) && m('idi').every(k => (IDIOMA[g.id]||0) >= +k) && (!m('gen').length || m('gen').some(k => (GENS[g.id] || []).includes(k))) && (!m('et').length || m('et').some(k => etiqDe(g.id).includes(k))); };
const pasaFil = (g, v) => (v.fil==='mine' ? !FAM.has(g.id) : v.fil==='fam' ? FAM.has(g.id) : v.fil==='fav' ? !!(S.favs||{})[g.id] : true) && pasaCasillas(g, v);

/* ===== Orden personalizado: uno solo para las dos bibliotecas. Lo que se añada después va al final ===== */
const ordenMio = () => { const p = new Map((S.orden || []).map((x,i) => [x,i])), n = id => p.has(id) ? p.get(id) : 1e6+BOUGHT.length-BOUGHT.indexOf(id); return (a, b) => n(a.id)-n(b.id); };
function moverOrden(id, ref, tras){
  const l = [...GAMES].sort(ordenMio()).map(g => g.id).filter(x => x!==id), i = l.indexOf(ref); l.splice(i+(tras ? 1 : 0), 0, id); S.orden = l; save();
}
function ordenar(l, v){
  const num = x => parseFloat(String(x).replace(',','.')) || 0, m = v.sort || 'bought';
  if (m==='custom') return l.sort(ordenMio());
  if (m==='recent') l.sort((a,b) => (AGO[a.id]??1e9)-(AGO[b.id]??1e9));
  else if (m==='az') l.sort((a,b) => a.title.localeCompare(b.title,'es'));
  else if (m==='size') l.sort((a,b) => num(b.size)-num(a.size));
  else if (m==='hours') l.sort((a,b) => num(b.hours)-num(a.hours));
  else l.sort((a,b) => BOUGHT.indexOf(a.id)-BOUGHT.indexOf(b.id));
  if ((v.rev||{})[m]) l.reverse(); return l;
}
const SORTS = [['custom','Personalizado'],['recent','Recién jugados'],['bought','Recién agregados'],['az','Nombre (A–Z)'],['size','Tamaño (mayor)'],['hours','Horas jugadas (mayor)']];
const REVL = {recent:'Jugados hace más tiempo', bought:'Agregados hace más tiempo', az:'Nombre (Z–A)', size:'Tamaño (menor)', hours:'Horas jugadas (menor)'};
const RVSVG = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
const FOSVG = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>';
const FOCHK = '<i aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.600 4.600L19 7.600"/></svg></i>';
/* Panel, como el de filtros de la biblioteca de Steam: todo a la vista, y la lista cambia mientras se elige */
function foPanel(v, det){
  const dn = k => det ? ` data-dn="fo-${escA(k)}"` : '', uno = (k, t, on) => `<button class="foo ${on ? 'on' : ''}" role="menuitemradio" aria-checked="${on}" data-fo="${escA(k)}"${dn(k)}>${t}</button>`, sk = v.sort || 'bought';
  const chk = (g, l) => l.map(([k,t]) => { const on = marcadas(v, g).includes(k); return `<button class="foc2" role="menuitemcheckbox" aria-checked="${on}" data-fo="c:${g}:${escA(k)}"${dn('c:'+g+':'+k)}>${FOCHK}<span>${t}</span></button>`; }).join('');
  const orden = SORTS.map(([k,l]) => { const rv = !!(v.rev||{})[k], b = uno('s:'+k, rv && REVL[k] ? REVL[k] : l, sk===k); return REVL[k] ? `<div class="srow">${b}<button class="rv ${rv ? 'flip' : ''}" data-fo="r:${k}"${dn('r:'+k)} aria-label="Invertir orden: ${rv ? l : REVL[k]}" title="Invertir orden">${RVSVG}</button></div>` : b; }).join('');
  pedirMarcas(); /* los más repetidos en la biblioteca, por orden alfabético */
  const masDe = (de, grupo, no = []) => { const c = {}; GAMES.forEach(g => de(g.id).forEach(k => { if (!no.includes(k)) c[k] = (c[k] || 0)+1; })); marcadas(v, grupo).forEach(k => { c[k] = c[k] || 0; }); return Object.keys(c).sort((a,b) => c[b]-c[a] || a.localeCompare(b,'es')).slice(0, 11).sort((a,b) => a.localeCompare(b,'es')); };
  const gl = masDe(id => GENS[id] || [], 'gen'), gen = gl.map(k => [k, escA(k)]), eti = masDe(etiqDe, 'et', gl).map(k => [k, escA(k)]);
  const cn = det ? Object.keys(S.cols || {}).sort((a,b) => a.localeCompare(b,'es')) : [], h = t => `<h3>${t}</h3>`, n = det ? lista2().length : visible().length - (enCols() ? 1 : 0);
  return `<div class="foh"><b>Filtrar y ordenar</b><span>${enCols() && !det ? `${n} ${n===1 ? 'colección' : 'colecciones'}` : `${n} ${n===1 ? 'juego' : 'juegos'}`}</span><button class="dchip" data-fo="x"${dn('x')} ${hayFiltro(v) ? '' : 'disabled'}>Quitar filtros</button></div><div class="fog">`
    + `<section>${h('Ordenar por')}${orden}</section>`
    + `<section>${h('Mostrar')}${(det ? FIL : FIL1).map(([k,t]) => uno('f:'+k, t, v.fil===k && !(det && v.col))).join('')}${cn.length ? h('Colección') + cn.map(c => uno('k:'+c, escA(c), v.col===c)).join('') : ''}${h('Idioma')}${chk('idi', CASI.idi)}</section>`
    + `<section>${h('Estado del juego')}${chk('inst', CASI.inst)}${chk('jug', CASI.jug)}${h('Jugadores')}${chk('modo', CASI.modo)}</section>`
    + `<section>${h('Características')}${chk('car', CASI.car)}${h('Equipo')}${chk('eq', CASI.eq)}</section>`
    + `<section>${h('Género')}${gen.length ? chk('gen', gen) : '<p>Se están leyendo de la tienda.</p>'}</section>`
    + `<section>${h('Etiquetas')}${eti.length ? chk('et', eti) : `<p>${MARCAS ? 'No hay etiquetas.' : 'Se están leyendo de la tienda.'}</p>`}</section></div>`;
}
function elegirFo(x){
  const v = vista(), det = S.det, i = x.indexOf(':'), k = i<0 ? x : x.slice(0,i), q = i<0 ? '' : x.slice(i+1), antes = visible().map(g => g.id); v.f = v.f || {};
  if (k==='s'){ if (q==='custom' && !(S.orden || []).length) S.orden = ordenar([...GAMES], {...v}).map(g => g.id); v.sort = q; if (q==='custom') vtoast('Elige un juego y pulsa Opciones para moverlo.'); }
  else if (k==='r'){ v.rev = v.rev || {}; v.rev[q] = !v.rev[q]; v.sort = q; }
  else if (k==='f'){ v.fil = q; v.col = ''; }
  else if (k==='k') v.col = v.col===q ? '' : q;
  else if (k==='c'){ const j = q.indexOf(':'), g = q.slice(0,j), c = q.slice(j+1), l = v.f[g] = [...marcadas(v, g)], n = l.indexOf(c); if (n>=0) l.splice(n, 1); else l.push(c); }
  else if (k==='x'){ v.fil = 'all'; v.col = ''; v.f = {}; }
  cr = null; S.keepY = true;
  if (!det){ const l = visible(); if (!l.some(g => g.id===S.sel)) S.sel = l[0] ? l[0].id : S.sel; if (window.scrollY>0) window.scrollTo({top:0, behavior:'instant'}); }
  render(); S.keepY = false; const l = $(det ? 'det' : 'sortm').querySelector(`[data-fo="${CSS.escape(x)}"]:not(:disabled)`) || $(det ? 'det' : 'sortm').querySelector('[data-fo]:not(:disabled)'); if (l) l.focus({preventScroll:true}); save();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fo]'); if (!b) return; e.stopImmediatePropagation(); SND.play('ok'); elegirFo(b.dataset.fo); }, true);
/* El cruce de columnas va por cercanía; arriba y abajo, dentro de la columna */
function foNav(box, key){
  const l = [...box.querySelectorAll('[data-fo]:not(:disabled)')].filter(e => e.offsetParent!==null), ae = document.activeElement, s = ae.closest && ae.closest('.fog section'), v = key==='ArrowDown' || key==='ArrowUp';
  let t = null; if (v && s) t = cercano(l.filter(e => s.contains(e)), ae, key); if (!t) t = cercano(l, ae, key); if (t){ t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest'}); }
}
/* Al leer un estado guardado antes de juntar los dos botones */
function pasarFiltros(v){ v.f = v.f || {}; if (v.fil==='inst' || v.fil==='avail'){ v.f.inst = [v.fil==='inst' ? 'si' : 'no']; v.fil = 'all'; } }
