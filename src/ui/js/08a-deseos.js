/* ===== Lista de deseos: en cuadrícula o en lista. En «Tu clasificación» se puede reordenar, y el orden se guarda en Steam ===== */
const WORD = [['rank',tx('Tu clasificación')],['name',tx('Nombre')],['price',tx('Precio')],['off',tx('Descuento')],['date',tx('Lanzamiento')],['rate',tx('Reseñas')],['added',tx('Añadido')]];
const WVI = {grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', list:'M4 5h16v3H4zM4 10.500h16v3H4zM4 16h16v3H4z'};
const wDatos = {}, wPide = () => pide('wish'+[...(APIS.deseos||[])].sort().join(), 'deseos');
/* Lo ya leído se conserva mientras llega lo nuevo: al quitar un juego la lista no parpadea */
function wJuegos(){ (wPide().v || []).forEach(g => { wDatos[g.id] = g; }); return (APIS.deseos||[]).map(x => wDatos[x]).filter(Boolean); }
function wLista(){
  const pos = new Map((APIS.deseos||[]).map((x,i) => [x,i+1])), q = (S.wq||'').trim().toLowerCase(), k = S.ws || 'rank', n = (v, d = 1e12) => v===null || v===undefined || v==='' ? d : v;
  const l = wJuegos().map(g => ({...g, n:pos.get(g.id) || 0})).filter(g => g.n && (!q || g.t.toLowerCase().includes(q)));
  const c = {rank:(a,b) => a.n-b.n, name:(a,b) => a.t.localeCompare(b.t,LOC), price:(a,b) => n(a.cent)-n(b.cent), off:(a,b) => (b.off||0)-(a.off||0), date:(a,b) => (b.sale||0)-(a.sale||0), rate:(a,b) => (b.rate||0)-(a.rate||0), added:(a,b) => (b.anad||0)-(a.anad||0)}[k];
  l.sort(c); if (S.wr) l.reverse(); return l;
}
const wMovible = () => (S.ws||'rank')==='rank' && !S.wr && !(S.wq||'').trim();
function wFila(g, mv, tot){
  const fl = d => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  return `<div class="wr" data-z="wr" data-id="${g.id}" ${mv ? 'draggable="true"' : ''}><div class="wrn">${mv ? `<button data-x="wup:${g.id}" data-k="wup-${g.id}" aria-label="${tx('Subir {0}', g.t)}" aria-disabled="${g.n===1}">${fl('M6 15l6-6 6 6')}</button><input data-wr="${g.id}" data-k="wn-${g.id}" inputmode="numeric" maxlength="4" value="${g.n}" aria-label="${tx('Puesto de {0}', g.t)}" autocomplete="off"><button data-x="wdn:${g.id}" data-k="wdn-${g.id}" aria-label="${tx('Bajar {0}', g.t)}" aria-disabled="${g.n===tot}">${fl('M6 9l6 6 6-6')}</button>` : `<b>${g.n}</b>`}</div>
    <button class="wrg" data-x="game:${g.id}" data-k="c-${g.id}" data-gid="${g.id}"><img src="tienda/${g.id}/cabecera" alt="" loading="lazy" draggable="false"><span class="wri"><b>${g.t}</b><span class="wrt">${(g.et||[]).map(t => `<i>${t}</i>`).join('')}</span><span class="wrd">${g.rate ? `<span class="${g.rate>=70 ? 'bien' : g.rate>=40 ? 'reg' : 'mal'}">${g.res || g.rate+' %'}</span>` : ''}${g.date ? `<span>${g.date}</span>` : ''}${g.anadT ? `<span>${tx('Añadido el {0}', g.anadT)}</span>` : ''}</span></span>${priceH(g)}</button>
    <button class="wrx" data-x="wq:${g.id}" data-k="wq-${g.id}" aria-label="${tx('Quitar {0} de la lista de deseos', g.t)}" title="${tx('Quitar')}">${fl('M6 6l12 12M18 6L6 18')}</button></div>`;
}
const wContenido = () => { const l = wLista(), mv = wMovible(), tot = (APIS.deseos||[]).length; return !l.length ? `<p class="vempty">${tx('Ningún juego de tu lista coincide con la búsqueda.')}</p>` : S.wv==='list' ? `<div class="wlist">${l.map(g => wFila(g, mv, tot)).join('')}</div>` : `<div class="vgrid" data-z="grid">${l.map(g => scard(g)).join('')}</div>`; };
function wishBody(){
  if (!APIS.conectada) return `<div class="vres"><h2>${tx('Lista de deseos')}</h2><p class="vempty">${tx('Conecta tu cuenta en Ajustes › Cuenta para ver tu lista de deseos de Steam.')}</p></div>`;
  const hay = wJuegos().length, c = wPide(), k = S.ws || 'rank', v = S.wv==='list' ? 'list' : 'grid', ic = (m, t) => `<button class="vchip vic${v===m ? ' on' : ''}" data-x="wv:${m}" data-k="wv-${m}" aria-pressed="${v===m}" aria-label="${t}" title="${t}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="${WVI[m]}"/></svg></button>`;
  if (!hay) return rejilla(tx('Lista de deseos'), c, tx('Tu lista de deseos de Steam está vacía o es privada.'));
  return `<div class="vres"><h2>${tx('Lista de deseos ({0})', (APIS.deseos||[]).length)}</h2><div class="wbar" data-z="row"><label class="srch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/></svg><input id="wq" data-k="wqi" type="text" placeholder="${tx('Buscar en tu lista')}" aria-label="${tx('Buscar en tu lista de deseos')}" autocomplete="off" value="${escA(S.wq||'')}"></label>${WORD.map(([q,l]) => `<button class="vchip${k===q ? ' on' : ''}" data-x="ws:${q}" data-k="ws-${q}" aria-pressed="${k===q}">${l}${k===q ? `<span aria-hidden="true"> ${S.wr ? '↑' : '↓'}</span>` : ''}</button>`).join('')}<span class="vright">${ic('grid',tx('Ver en cuadrícula'))}${ic('list',tx('Ver en lista'))}</span></div><div id="wcon">${wContenido()}</div></div>`;
}
/* Mover: se ve al momento y se envía a Steam cuando se deja de mover */
let ordenT = 0, ordenAntes = null;
function moverDeseo(id, a, foco){
  const l = [...(APIS.deseos||[])], i = l.indexOf(id); a = Math.max(0, Math.min(l.length-1, a)); if (i<0 || a===i) return false;
  if (!ordenAntes) ordenAntes = [...l]; l.splice(a, 0, l.splice(i,1)[0]); APIS.deseos = l;
  const y0 = new Map([...document.querySelectorAll('.wr')].map(r => [r.dataset.id, r.getBoundingClientRect().top+scrollY])); const c = $('wcon'); if (c) c.innerHTML = wContenido();
  if (!reduce()) document.querySelectorAll('.wr').forEach(r => { const o = y0.get(r.dataset.id), n = r.getBoundingClientRect().top+scrollY; if (o!==undefined && Math.abs(o-n)>1 && Math.abs(o-n)<innerHeight) r.animate([{translate:`0 ${o-n}px`},{translate:'0 0'}], {duration:260, easing:'cubic-bezier(.22,.8,.3,1)'}); });
  const f = foco && document.querySelector(`#view [data-k="${foco}"]`); if (f){ f.focus({preventScroll:true}); const r = f.closest('.wr').getBoundingClientRect(); if (r.top<140 || r.bottom>innerHeight-60) window.scrollTo({top:scrollY+r.top-innerHeight/2, behavior:reduce() ? 'auto' : 'smooth'}); }
  clearTimeout(ordenT); ordenT = setTimeout(() => guardarOrden([...APIS.deseos]), 1100); return true;
}
async function guardarOrden(l){
  clearTimeout(ordenT); const antes = ordenAntes || [...(APIS.deseos||[])], r = await window.launcher.ordenarDeseos(l).catch(() => ({ok:false, error:'red'}));
  if (r.ok){ ordenAntes = null; vtoast(tx('Orden guardado en Steam.')); return; }
  if (l.join()!==(APIS.deseos||[]).join() && r.error!=='sesion') return;   /* se siguió moviendo: lo intentará el siguiente guardado */
  APIS.deseos = antes; ordenAntes = null; pintarTienda();
  if (r.error==='sesion'){ sesionT = false; if (!S.cmodal) abrirVentana({tipo:'sesion', orden:l, volver:'#view .wrg'}); return; }
  vtoast(r.error==='red' ? tx('No hay conexión con Steam. El orden no ha cambiado.') : tx('Steam no aceptó el nuevo orden. Se queda como estaba.'));
}
function puestoDeseo(e){ const n = parseInt(e.value, 10), id = e.dataset.wr; if (!(n>0) || !moverDeseo(id, n-1, 'wn-'+id)) e.value = (APIS.deseos||[]).indexOf(id)+1; else { const x = document.querySelector(`#view [data-k="wn-${id}"]`); if (x) x.select(); } }
$('view').addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.wr && e.target.isConnected) e.target.value = (APIS.deseos||[]).indexOf(e.target.dataset.wr)+1; });
$('view').addEventListener('input', e => { if (e.target.id!=='wq') return; S.wq = e.target.value; $('wcon').innerHTML = wContenido(); });
/* Arrastrar una fila con el ratón */
let wDrag = '';
$('view').addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('.wr[draggable="true"]'); if (!r) return; wDrag = r.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', wDrag); r.classList.add('va'); });
$('view').addEventListener('dragover', e => { if (!wDrag) return; const r = e.target.closest('.wr'); document.querySelectorAll('.wr.aqui').forEach(x => { if (x!==r) x.classList.remove('aqui'); }); if (r){ e.preventDefault(); if (r.dataset.id!==wDrag) r.classList.add('aqui'); } });
$('view').addEventListener('drop', e => { const r = wDrag && e.target.closest('.wr'); if (r){ e.preventDefault(); moverDeseo(wDrag, (APIS.deseos||[]).indexOf(r.dataset.id), 'c-'+wDrag); } });
$('view').addEventListener('dragend', () => { wDrag = ''; document.querySelectorAll('.wr.va,.wr.aqui').forEach(x => x.classList.remove('va','aqui')); });
