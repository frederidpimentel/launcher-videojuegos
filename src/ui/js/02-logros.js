/* Iconos de logros, vectorizados a partir de las imágenes de Steam: trofeo (equivalente al platino) y logro (insignia). */
const SVGI = (d,w,h,c,s) => `<svg aria-hidden="true" width="${(s*w/h).toFixed(1)}" height="${s}" viewBox="0 0 ${w} ${h}" fill="${c}"><path fill-rule="evenodd" d="${d}"/></svg>`;
const TC = (c,s) => SVGI('M3.00 22.64L15.18 22.64L15.18 24.00L3.00 24.00ZM3.48 16.98L5.66 21.51L7.58 21.51L7.58 18.16L5.66 16.98ZM14.70 16.98L12.52 21.51L10.60 21.51L10.60 18.16L12.52 16.98ZM17.33 8.24L14.92 10.65L14.92 14.07L11.50 14.07L9.09 16.48L6.68 14.07L3.26 14.07L3.26 10.65L0.85 8.24L3.26 5.83L3.26 2.41L6.68 2.41L9.09 0.00L11.50 2.41L14.92 2.41L14.92 5.83ZM5.69 8.24a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0Z', 18.18, 24, c, s);
const MD = (c,s) => SVGI('M4.95 16.94L2.30 16.94L0.00 20.90L2.76 20.90L4.40 24.00L7.20 19.20ZM13.23 16.94L15.88 16.94L18.18 20.90L15.42 20.90L13.78 24.00L10.98 19.20ZM17.33 8.24L14.92 10.65L14.92 14.07L11.50 14.07L9.09 16.48L6.68 14.07L3.26 14.07L3.26 10.65L0.85 8.24L3.26 5.83L3.26 2.41L6.68 2.41L9.09 0.00L11.50 2.41L14.92 2.41L14.92 5.83ZM5.69 8.24a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0Z', 18.18, 24, c, s);
/* Trofeo plateado, el del 100 %: dos tonos, con otra estrella delante. Sobresale por arriba y apoya la base a la misma altura que los demás */
const estrella = (cx, cy, R, r, g) => 'M' + Array.from({length:16}, (_,i) => { const a = (i*22.5+g)*Math.PI/180, q = i%2 ? r : R; return (cx+Math.cos(a)*q).toFixed(2)+' '+(cy+Math.sin(a)*q).toFixed(2); }).join('L') + 'Z';
const TP = s => { const y = 6.57, hueco = `M5.01 ${y}a4.08 4.08 0 1 0 8.16 0a4.08 4.08 0 1 0 -8.16 0Z`; return `<svg aria-hidden="true" width="${(s*19.98/24).toFixed(1)}" height="${(s*27.4/24).toFixed(1)}" viewBox="-0.9 -3.4 19.98 27.4" style="margin-top:${(-s*3.4/24).toFixed(1)}px"><path fill="#8592a6" fill-rule="evenodd" d="M3 22.64H15.18V24H3ZM3.48 16.98L5.66 21.51H7.58V18.16L5.66 16.98ZM14.7 16.98L12.52 21.51H10.6V18.16L12.52 16.98Z${estrella(9.09, y, 9.89, 7.57, 0)}${hueco}"/><path fill="#dbe2eb" fill-rule="evenodd" d="${estrella(9.09, y, 8.4, 5.74, 22.5)}${hueco}"/></svg>`; };
/* Con currentColor el mismo icono sirve en positivo (sobre botón negro) y en negativo (sobre botón blanco) */
const MDL = s => MD('currentColor', s);
/* Trofeo y logro con la estrella del mismo tamaño: el trofeo es más estrecho, así que se dibuja algo más alto */
const TCS = TC;  /* trofeo y logro comparten caja y estrella: misma altura y mismo tamaño de estrella */
const tsItem = (icon, val, label, ord) => `<span${ord ? ` style="order:${ord}"` : ''}><span class="tsr">${icon}<b>${val}</b></span><em>${label}</em></span>`;
let troI = 0;
const TSA = [['recent',tx('Recién jugados')],['bought',tx('Recién agregados')],['az',tx('Nombre (A–Z)')],['za',tx('Nombre (Z–A)')],['most',tx('Más completado')],['least',tx('Menos completado')]];
const TSG = [['un',tx('Desbloqueados primero')],['lo',tx('Bloqueados primero')],['rare',tx('Del más raro al menos raro')],['common',tx('Del menos raro al más raro')],['az',tx('Nombre (A–Z)')]];
const LOG = {};   /* logros reales de cada juego: k clave, n nombre, d descripción, o oculto, p % de jugadores, ok conseguido, u fecha, c conjunto si es de un DLC */
const CONJ = {};  /* conjuntos de DLC de cada juego: g número, n nombre, al si se tiene el DLC */
const BASES = {}; /* conjuntos del juego base, solo si el desarrollador hizo varios: g número, n nombre */
const TROF = {};  /* trofeos de cada juego: a juego base entero, b un azul por conjunto si hay varios, m morados por conjunto, p plateado. Los lleva src/main/trofeos.js */
/* Los DLC con logros, se tengan o no: todos cuentan para el 100 % */
const dlcDe = id => CONJ[id] || [], sinTener = (id, c) => typeof c==='number' && dlcDe(id).some(x => x.g===c && (!x.al || ((TROF[id] || {}).x || {})[c]));
/* Logros que cuentan en un juego. cj: 'base', solo los del juego base; 'b' y un número, los de ese conjunto del juego base; un número, los de ese DLC */
function logrosDe(id, cj){ const l = LOG[id] || []; return cj===undefined ? l : l.filter(a => cj==='base' ? !a.c : typeof cj==='string' ? !a.c && 'b'+(a.s||0)===cj : a.c===cj); }
const basesDe = id => BASES[id] || [], dividido = id => basesDe(id).length>0 || dlcDe(id).length>0;
const nombreConj = (id, c) => c==='base' ? tx('Juego base') : typeof c==='string' ? (basesDe(id).find(x => 'b'+x.g===c) || {}).n || tx('Juego base') : ((CONJ[id] || []).find(x => x.g===c) || {}).n || 'DLC';
/* [desbloqueados, total] */
const achOf = (id, cj) => { const l = logrosDe(id, cj); return [l.filter(a => a.ok).length, l.length]; };
const azul = id => { const t = TROF[id]; return !t ? 0 : basesDe(id).length ? Object.keys(t.b || {}).length : t.a ? 1 : 0; }, azulDe = (id, c) => c==='base' ? azul(id) : ((TROF[id] || {}).b || {})[c.slice(1)] ? 1 : 0, morados = id => TROF[id] ? Object.keys(TROF[id].m).length : 0, plata = id => TROF[id] && TROF[id].p ? 1 : 0;
/* Un juego con DLC, o con el juego base dividido, pregunta primero qué logros se quieren ver. S.tset: '' sin elegir, 'base' o el número del conjunto */
const eligiendo = () => !!S.tro && !S.tall && !S.tset && dividido(S.sel);
const conjunto = () => S.tset && dividido(S.sel) ? S.tset : undefined;
const filasConj = id => [...(basesDe(id).length ? basesDe(id).map(x => 'b'+x.g) : achOf(id,'base')[1] ? ['base'] : []), ...dlcDe(id).map(x => x.g)];
/* Siempre hacia abajo: nunca se muestra 100 % si falta algún logro */
const pctOf = (n, t) => t ? Math.floor(n/t*100) : 0;
const full = (id, cj) => { const [n, t] = achOf(id, cj); return t>0 && n>=t; };
/* Un juego entra en el registro de logros cuando se juega por primera vez */
const isPlayed = g => !!(LOG[g.id] && LOG[g.id].length) && (g.last!=='nunca' || g.hours!=='—');
/* Lista de una pantalla de logros: [nombre, descripción, tipo, % de jugadores, conseguido, posición, oculto, fecha] */
const troList = (id, cj) => { const v = new Set(logrosDe(id, cj)); return (LOG[id]||[]).map((a,i) => [a.n, a.d, '', a.p, a.ok, i, a.o, a.u, v.has(a)]).filter(t => t[8]); };
/* Rareza: globo y porcentaje de jugadores que lo tienen. Por debajo del 10 % es raro, el mismo límite que usa Steam, y va en dorado */
const esRaro = p => p!==null && p!==undefined && p < 10;
const GLOBO = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.4"/><ellipse cx="12" cy="12" rx="4.1" ry="9.4"/><path d="M2.6 12h18.8M4.1 7.1c2.2 1.1 4.900 1.700 7.900 1.700s5.700-.6 7.900-1.700M4.100 16.900c2.200-1.100 4.900-1.700 7.900-1.700s5.700.6 7.900 1.700"/></svg>';
const rareza = p => p===null || p===undefined ? '' : `<span class="rz${esRaro(p) ? ' oro' : ''}">${GLOBO}<span><span>${esRaro(p) ? tx('Solo el {0} de los jugadores', `<b>${dec(p)} %</b>`) : tx('El {0} de los jugadores', `<b>${dec(p)} %</b>`)}</span><em>${tx('tiene este logro')}</em></span></span>`;
const fechaN = s => { const d = new Date(s*1000), z = n => String(n).padStart(2,'0'); return `${z(d.getDate())}/${z(d.getMonth()+1)}/${d.getFullYear()}`; };
function orderedGames(){
  const l = GAMES.filter(isPlayed), m = S.tsortA||'recent', n = g => { const [a,t] = achOf(g.id); return a/t; };
  if (m==='recent') l.sort((a,b) => (AGO[a.id]??1e9)-(AGO[b.id]??1e9));
  else if (m==='bought') l.sort((a,b) => BOUGHT.indexOf(a.id)-BOUGHT.indexOf(b.id));
  else if (m==='az') l.sort((a,b) => a.title.localeCompare(b.title,LOC));
  else if (m==='za') l.sort((a,b) => b.title.localeCompare(a.title,LOC));
  else if (m==='most') l.sort((a,b) => n(b)-n(a));
  else if (m==='least') l.sort((a,b) => n(a)-n(b));
  return l;
}
function orderedTro(id, cj){
  const l = troList(id, cj).map(t => [t]), m = S.tsortG||'un';
  const u = ([t]) => t[4], pc = ([t]) => t[3]??101;
  if (m==='un') l.sort((a,b) => u(b)-u(a));
  else if (m==='lo') l.sort((a,b) => u(a)-u(b));
  else if (m==='rare') l.sort((a,b) => pc(a)-pc(b));
  else if (m==='common') l.sort((a,b) => pc(b)-pc(a));
  else if (m==='az') l.sort((a,b) => a[0][0].localeCompare(b[0][0],LOC));
  return l;
}
function tsortW(opts, cur, key){
  return `<div class="sortw tsw"><button class="btn round sortb" data-a="tsortmenu" aria-label="${tx('Ordenar logros')}" aria-haspopup="true" aria-expanded="${!!S.tmenu}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg></button><div class="sortm" ${S.tmenu?'':'hidden'}>${opts.map(([k,l]) => `<button data-ts="${key}:${k}" class="${cur===k?'on':''}">${l}</button>`).join('')}</div></div>`;
}
function troSet(i, still){
  const rows = [...document.querySelectorAll('.trow')];
  if (!rows.length) return;
  troI = Math.max(0, Math.min(rows.length-1, i));
  rows.forEach((r,k) => { r.classList.toggle('on', k===troI); r.setAttribute('aria-selected', k===troI); });
  if (still) return;
  /* La fila elegida queda siempre entera y con parte de la vecina a la vista */
  const l = $('tl'), r = rows[troI], m = Math.min(76, l.clientHeight/5), a = r.offsetTop - l.offsetTop, b = a + r.offsetHeight, y = l._y ?? l.scrollTop;
  const t = troI===0 ? 0 : troI===rows.length-1 ? l.scrollHeight : a - m < y ? a - m : b + m > y + l.clientHeight ? b + m - l.clientHeight : y;
  if (t!==y) desliza(l, t);
}
/* Desplazamiento propio: al mantener una dirección, la lista persigue a la fila elegida sin reiniciar la animación a cada paso */
function desliza(l, t){
  t = Math.max(0, Math.min(l.scrollHeight - l.clientHeight, t)); if (reduce()){ l.scrollTop = t; return; }
  const ya = l._y!==undefined; l._y = t; if (ya) return; let s = l.scrollTop, ant = performance.now();
  const paso = n => { if (l._y===undefined || !l.isConnected) return; const dt = Math.min(50, n-ant)/1000; ant = n; s += (l._y-s)*(1-Math.exp(-dt*14)); if (Math.abs(l._y-s)<.5){ l.scrollTop = l._y; l._y = undefined; return; } l.scrollTop = s; requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
/* Difuminado arriba y abajo: solo por el lado en el que quedan filas fuera de la vista */
function bordesLista(){ const l = document.getElementById('tl'); if (!l) return; const f = 72, y = l.scrollTop; l.style.setProperty('--fa', Math.min(f, y)+'px'); l.style.setProperty('--fb', Math.min(f, Math.max(0, l.scrollHeight-l.clientHeight-y))+'px'); }
document.addEventListener('scroll', e => { if (e.target.id==='tl') bordesLista(); }, true); addEventListener('resize', bordesLista);
document.addEventListener('wheel', e => { const l = e.target.closest && e.target.closest('#tl'); if (l) l._y = undefined; }, {passive:true, capture:true});
/* Logro oculto sin conseguir: su descripción se enseña al pedirla, como en Steam */
const REVELADOS = new Set();
function revelar(){
  if (!S.tro || S.tall || eligiendo()) return; const r = document.querySelector('.trow.on [data-oc]'); if (!r) return;
  const a = (LOG[S.sel] || [])[+r.dataset.oc], k = S.sel+'/'+a.k, ver = !REVELADOS.has(k); if (ver) REVELADOS.add(k); else REVELADOS.delete(k); r.outerHTML = descOculta(S.sel, +r.dataset.oc); SND.play(ver ? 'ok' : 'back');
}
/* La misma tecla la enseña y la vuelve a ocultar */
function descOculta(id, i){ const a = LOG[id][i], v = REVELADOS.has(id+'/'+a.k); return `<span data-oc="${i}"${v ? ' data-ver' : ''}>${v ? `${a.d || SIN_D} ${pista(['X'],['x'],tx('Ocultar'))}` : `${tx('Logro oculto.')} ${pista(['X'],['x'],tx('Ver la descripción'))}`}</span>`; }
const SIN_D = tx('Steam no publica la descripción de este logro.');
/* Contadores, siempre en este orden: míticos (plateado), legendarios (azul), épicos (morado) y logros. null: ese no existe aquí, y los demás se juntan sin dejar hueco */
const sumaTro = (p, a, m, l) => [[TP(40), p, tx('Míticos')], [TC(TIERS.plat[1],40), a, tx('Legendarios')], [TC(TIERS.dlc[1],40), m, tx('Épicos')], [MD('#fff',40), l, tx('Logros')]].filter(x => x[1]!==null).map(x => tsItem(...x)).join('');
const filaTro = (p, a, m, l) => `<span class="tk rk">${[[TP(30), p, txp(p,'trofeo mítico','trofeos míticos')], [TC(TIERS.plat[1],30), a, txp(a,'trofeo legendario','trofeos legendarios')], [TC(TIERS.dlc[1],30), m, txp(m,'trofeo épico','trofeos épicos')], [MD('#fff',30), l, tx('logros')]].filter(x => x[1]!==null).map(([i, v, t]) => `<span class="ri" title="${t}" aria-label="${v} ${t}">${i}<b>${v}</b></span>`).join('')}</span>`;
function renderAll(){
  const el = $('tro'), reg = GAMES.filter(isPlayed);
  const [un, all] = reg.reduce((s,g) => { const [a,t] = achOf(g.id); return [s[0]+a, s[1]+t]; }, [0,0]), pct = pctOf(un, all);
  const suma = f => reg.reduce((s,g) => s + f(g.id), 0), tp = suma(plata), ta = suma(azul), tm = suma(morados);
  const rows = orderedGames().map((g,i) => {
    const [n, t] = achOf(g.id), p = pctOf(n, t);
    return `<div class="trow gm" data-t="${i}" role="option"><span class="ti"><img class="cap" src="${cabDe(g.id)}" alt=""></span><span class="tn"><b>${g.title}</b><span>${tx('{0} de {1} logros desbloqueados', n, t)}</span></span><span class="trr"><i class="${n>=t ? 'full' : ''}"><b style="width:${Math.max(p,3)}%"></b></i>${tx('{0} % completado', p)}</span>${filaTro(plata(g.id), azul(g.id), dlcDe(g.id).length ? morados(g.id) : null, n)}</div>`;
  }).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="${tx('Logros de todos los juegos')}">
    <div class="tbeam"></div>
    <div class="tin">
      
      <div class="thero">
        <div class="tgame"><h2>${tx('Todos los juegos')}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar"><b style="width:${pct}%"></b></i>${tsortW(TSA, S.tsortA||'recent', 'A')}</div><small>${tx('{0} de {1} logros desbloqueados en {2} juegos', un, all, reg.length)}</small></div>
        <div class="tsum"><span class="ttot"><em>${tx('Total')}</em><b>${un + tp + ta + tm}</b></span>${sumaTro(tp, ta, tm, un)}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="${tx('Juegos con logros')}">${rows || `<p class="empty">${tx('Aquí aparecerán tus juegos cuando los juegues por primera vez.')}</p>`}</div>
      <div class="tf"></div>
    </div></div>`;
  if (troNavF){ troNavF = false; const nb = document.querySelector('.nav [data-a="tall"]'); if (nb) nb.focus({preventScroll:true}); }   /* al entrar, el marco se queda en la pestaña */
  troListo();
}
/* Tras dibujar una pantalla de logros. Si es la misma que ya estaba (llegan datos de Steam), nada se mueve: ni la lista ni el selector */
let troQ = null;
function troListo(){
  const q = troQ, s = q && q.sort && document.querySelector('.tsw .sortb'); troQ = null;
  if (s) s.focus({preventScroll:true}); else if (!enTop()) $('tscr').focus({preventScroll:true});
  $('tro').classList.toggle('away', !!s || enTop());
  if (q){ $('tl').scrollTop = q.y; troSet(troI, true); } else troSet(troI);
  bordesLista(); pintarAyudas();
}
/* El menú de orden se abre y se cierra en su sitio, sin redibujar la lista */
function menuTro(on){
  S.tmenu = on; const m = document.querySelector('.tsw .sortm'), b = document.querySelector('.tsw .sortb'); if (!m) return;
  const f = m.contains(document.activeElement); m.hidden = !on; b.setAttribute('aria-expanded', on); if (f && !on) b.focus({preventScroll:true});
}
/* Al abrir un menú de orden sin ratón, el selector entra en la opción en uso */
function enMenu(m){ if (modo==='raton' || !m || m.hidden) return; const o = m.querySelector('button.on') || m.querySelector('button'); if (o) o.focus({preventScroll:true}); }
/* Con la pantalla de logros abierta, la página de detrás no puede desplazarse: si lo hacía, la cabecera subía y por la franja
   superior asomaba la biblioteca. Se guarda la posición y se restaura al cerrar. */
let troY = 0, troNavF = false, troKey = '', troTo = 0, selBk = '';
