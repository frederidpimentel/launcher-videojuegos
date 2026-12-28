/* ===== Carrito y contenido descargable =====
   El carrito es el de la cuenta de Steam: lo que se añade o se quita aquí cambia también allí. El pago se termina siempre en la página de Steam. */
let CARRO = null, carroE = '', carroV = false, carroX = false;
const enCarro = id => CARRO && CARRO.items.find(x => x.id===id || x.juegos.includes(id));
const NOCAR = {gratis:tx('Es gratuito: se añade a tu cuenta desde su página de Steam.'), venta:tx('Steam no lo vende por separado en este momento.'), rechazo:tx('Steam no aceptó el cambio en el carrito.'), red:tx('No hay conexión con Steam. Tu carrito no ha cambiado.')};
function pintarCarro(){
  if (S.view==='store' && !S.tro){ const b = document.querySelector('[data-k="f-cart"]'); if (b) b.innerHTML = cartIc(); if (S.sg || S.sfil==='cart') pintarTienda(); }
  if (S.det && S.dabout==='dlc' && !abCierra) renderDet();
}
async function pedirCarro(que = 'ver', v, volver){
  if (que==='ver' && carroV) return {ok:false}; if (que==='ver') carroV = true;
  const r = await window.launcher.carrito(que, v).catch(() => ({ok:false, error:'red'})); if (que==='ver') carroV = false;
  if (r.ok){ CARRO = r.v; carroE = ''; sesionT = true; } else if (que==='ver' || r.error==='sesion') carroE = r.error;
  pintarCarro(); if (r.ok || que==='ver') return r;
  if (r.error==='sesion'){ sesionT = false; if (!S.cmodal) abrirVentana({tipo:'sesion', motivo:'carrito', volver, luego:() => pedirCarro(que, v, volver)}); return r; }
  vtoast(NOCAR[r.error] || NOCAR.rechazo); return r;
}
const cartIc = () => CARTSVG + (CARRO && CARRO.items.length ? `<i class="ndot">${CARRO.items.length}</i>` : '');
/* Añade un juego o un DLC, o lo quita si ya estaba */
async function alCarro(id, volver){
  const x = enCarro(id), r = await pedirCarro(x ? 'quitar' : 'poner', x ? x.linea : id, volver); if (r.ok) vtoast(x ? tx('Eliminado del carrito.') : tx('Añadido al carrito.')); return r;
}
function cartBody(){
  const c = CARRO, n = c ? c.items.length : 0, tit = `<h2>${tx('Tu carrito')}${c ? ` (${txp(n,'{0} artículo','{0} artículos')})` : ''}</h2>`;
  if (!c) return `<div class="vres">${tit}${carroE==='sesion' ? `<p class="vempty">${tx('Steam pide la sesión de tu cuenta para enseñar tu carrito. Se inicia en su página oficial; el launcher no ve tu contraseña.')}</p><div class="actions" data-z="act"><button class="btn primary" data-x="cses" data-k="cses">${tx('Iniciar sesión en Steam')}</button></div>` : carroE ? `<p class="vempty">${tx('No se pudo leer tu carrito de Steam.')}</p><div class="actions" data-z="act"><button class="btn primary" data-x="crei" data-k="crei">${tx('Reintentar')}</button></div>` : `<p class="vempty" role="status">${tx('Leyendo tu carrito de Steam…')}</p>`}</div>`;
  if (!n) return `<div class="vres">${tit}<p class="vempty">${tx('Tu carrito está vacío.')}</p><div class="actions" data-z="act"><button class="btn primary" data-x="fil:home" data-k="cseg">${tx('Seguir comprando')}</button></div></div>`;
  const fila = x => `<div class="crf" data-z="p"><button class="crg" ${x.id ? `data-x="game:${x.id}" data-gid="${x.id}"` : 'data-x="nada"'} data-k="cg-${x.linea}"><span class="fimg"><img src="${x.id ? `tienda/${x.id}/cabecera` : ''}" alt="" draggable="false"></span><span class="crn"><b>${x.t}</b>${x.lote ? `<em>${tx('Lote')}</em>` : ''}${x.regalo ? `<em>${tx('Para regalar')}</em>` : ''}${x.vale ? '' : `<em class="mal">${tx('Steam no permite comprarlo ahora')}</em>`}</span></button>${priceH({...x, date:' '})}<button class="vchip" data-x="cq:${x.linea}" data-k="cq-${x.linea}" aria-label="${tx('Eliminar {0} del carrito', x.t)}">${tx('Eliminar')}</button></div>`;
  return `<div class="vres">${tit}<div class="crc"><div class="crl">${c.items.map(fila).join('')}</div><aside class="crs" data-z="act"><div class="crt"><span>${tx('Total estimado')}</span><b>${c.total || '—'}</b></div><p>${tx('Los impuestos se calculan durante el pago, si corresponden.')}</p>
    <button class="btn primary" data-x="compra" data-k="compra">${tx('Finalizar tu compra en Steam')}</button><button class="btn" data-x="fil:home" data-k="cseg">${tx('Seguir comprando')}</button><button class="btn" data-x="cvac" data-k="cvac">${carroX ? tx('¿Seguro? Pulsa otra vez') : tx('Eliminar todos los artículos')}</button></aside></div></div>`;
}
/* Lo pulsado dentro del carrito. Devuelve true si era suyo */
function accionCarro(k, v){
  if (k!=='cvac' && carroX) carroX = false;
  if (k==='cq'){ const l = CARRO ? CARRO.items : [], i = l.findIndex(x => x.linea===v), otro = l[i+1] || l[i-1]; if (otro){ const b = document.querySelector(`[data-k="cq-${otro.linea}"]`); if (b) b.focus({preventScroll:true}); } pedirCarro('quitar', v, '[data-k="f-cart"]'); return true; }
  if (k==='cvac'){ if (!carroX){ carroX = true; pintarTienda(); return true; } carroX = false; pedirCarro('vaciar', undefined, '[data-k="f-cart"]'); return true; }
  if (k==='compra'){ pedirSteam('compra', undefined, tx('Abriendo el pago en Steam…')); return true; }
  if (k==='cses'){ abrirVentana({tipo:'sesion', motivo:'carrito', volver:'[data-k="f-cart"]', luego:() => pedirCarro()}); return true; }
  if (k==='crei'){ carroE = ''; pintarTienda(); pedirCarro(); return true; }
  if (k==='cadd'){ alCarro(S.sg, '#view [data-k="cadd"]'); return true; }
  return k==='nada';
}
/* Al volver de pagar, el carrito y lo comprado se leen otra vez */
window.addEventListener('focus', () => { if (S.view==='store' && (S.sfil==='cart' || S.sg) && CARRO) pedirCarro(); if (S.det && S.dabout==='dlc') pedirDlc(current().id, true); });

/* ===== DLC: recuadro de la ficha, como el de detalles ===== */
const DLCS = {}, CHK = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.500 12.500l4.300 4.300L18.500 8"/></svg>';
async function pedirDlc(id, otra){
  const c = DLCS[id] = DLCS[id] || {}; if (c.va || (c.v && !otra)) return; c.va = true; c.err = false;
  const r = await window.launcher.dlc(id).catch(() => ({ok:false})); c.va = false; if (r.ok){ c.v = r.v; c.ses = r.sesion; } else c.err = true;
  if (S.det && S.dabout==='dlc' && current().id===id && !abCierra) renderDet(); if (r.ok && r.sesion && !CARRO) pedirCarro();
}
function dlcCard(g){
  const c = DLCS[g.id] || {}, l = c.v || [], n = l.filter(x => x.tengo).length, caja = t => `<section class="dcard dabout ddlc" id="dabout" aria-label="${tx('Contenido descargable de {0}', escA(g.title))}">${t}</section>`;
  if (!c.v) return caja(c.err ? `<div class="ddh"><h3>${tx('Contenido descargable')}</h3></div><p>${tx('No se pudo leer de la tienda de Steam.')}</p><button class="dchip" data-dn="dlcre" data-dlc="otra">${tx('Reintentar')}</button>` : `<div class="ddh"><h3>${tx('Contenido descargable')}</h3></div><p role="status">${tx('Leyendo la tienda de Steam…')}</p>`);
  if (!l.length) return caja(`<div class="ddh"><h3>${tx('Contenido descargable')}</h3></div><p>${tx('Este juego no tiene contenido descargable.')}</p>`);
  const fila = x => { const car = !x.tengo && enCarro(x.id); return `<div class="dlr"><img src="tienda/${x.id}/cabecera" alt="" loading="lazy"><div><b>${x.t}</b><span>${[x.gratis ? tx('Contenido gratuito') : tx('De pago'), x.fecha].filter(Boolean).join(' · ')}</span></div>${x.tengo ? `<span class="dlp">${tx('En tu biblioteca')}</span>` : priceH({...x, date:x.fecha || tx('No disponible')})}`
    + (x.tengo ? `<button class="dlk on" data-dn="dlk-${x.id}" aria-label="${escA(x.t)}: ya lo tienes" title="${tx('Ya lo tienes')}" aria-disabled="true">${CHK}</button>`
      : (x.venta ? `<button class="btn dcb" data-dn="dlb-${x.id}" data-dlc="compra:${x.id}">${tx('Comprar')}</button><button class="btn round dlc2" data-dn="dlc-${x.id}" data-dlc="carro:${x.id}" aria-pressed="${!!car}" aria-label="${car ? tx('Eliminar del carrito') : tx('Añadir al carrito')}" title="${car ? tx('Eliminar del carrito') : tx('Añadir al carrito')}">${CARTSVG}</button>` : `<button class="btn dcb" data-dn="dlb-${x.id}" data-dlc="ver:${x.id}">${tx('Ver en Steam')}</button>`) + `<span class="dlk" role="img" aria-label="${tx('No lo tienes')}"></span>`) + '</div>'; };
  return caja(`<div class="ddh"><h3>${tx('Contenido descargable ({0})', l.length)}</h3><span>${n ? `${tx('Tienes {0} de {1}', n, l.length)}` : ''}</span></div>${c.ses ? '' : `<div class="ddn"><p>${tx('Para saber con certeza cuáles tienes y usar el carrito, Steam pide la sesión de tu cuenta.')}</p><button class="dchip" data-dn="dlcses" data-dlc="sesion">${tx('Iniciar sesión en Steam')}</button></div>`}<div class="dll">${l.map(fila).join('')}</div>`);
}
async function accionDlc(q){
  const [k, id] = q.split(':'), g = current(), volver = `#det [data-dn="${document.activeElement.dataset.dn || 'dlc'}"]`;
  if (k==='otra'){ DLCS[g.id] = {}; pedirDlc(g.id); renderDet(); return; }
  if (k==='sesion'){ abrirVentana({tipo:'sesion', motivo:'carrito', volver:'#det [data-p="dlc"]', luego:() => { pedirDlc(g.id, true); pedirCarro(); }}); return; }
  if (k==='ver'){ pedirSteam('tienda', id, tx('Abriendo su página en Steam…')); return; }
  if (k==='carro'){ alCarro(id, volver); return; }
  if (k==='compra'){ if (!enCarro(id)){ const r = await pedirCarro('poner', id, volver); if (!r.ok) return; } pedirSteam('carrito', undefined, tx('Abriendo tu carrito en Steam…')); }
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#det [data-dlc]'); if (!b) return; e.stopImmediatePropagation(); SND.play('ok'); accionDlc(b.dataset.dlc); }, true);
