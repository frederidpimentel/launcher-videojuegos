/* ===== Idioma y mando de los juegos =====
   El idioma se elige una vez y vale para el launcher, Steam y todos los juegos instalados. Después, cada juego se puede poner a gusto desde sus opciones.
   Lo hace src/main/configurar.js con Steam cerrado, y solo cuando se confirma aquí. */
let IDIE = null;
const nomIdi = id => ((IDIE ? IDIE.lista : []).find(x => x[0]===id) || [,id])[1];
const NOIDI = {jugando:tx('Hay un juego abierto. Ciérralo antes.'), steam:tx('Steam no se cerró. No se ha cambiado nada.'), ocupado:tx('Un momento…'), disco:tx('No se pudieron cambiar todos los juegos. El motivo queda en el informe de problemas de Ajustes › Sistema.')};
const bIdi = (id, on) => `<button class="wid" role="radio" aria-checked="${on}" data-w="idi:${id}" lang="${id==='spanish' || id==='latam' ? 'es' : ''}">${nomIdi(id)}</button>`;
const sinTrad = id => { const x = IDIE.lista.find(q => q[0]===id); return x && x[2]===false ? `<p class="wn">${tx('Los textos del launcher todavía no están en este idioma y se verán en inglés. Steam y tus juegos sí cambiarán.')}</p>` : ''; };
const nota = () => tx('Steam se cerrará un momento y volverá a abrirse. Antes se guarda una copia de los archivos que cambian. Algunos juegos descargarán los textos y las voces del nuevo idioma.');
function panelIdioma(){
  if (!IDIE) return `<h2>${tx('Idioma')}</h2>`;
  const dif = STEAM && IDIE.steam && IDIE.steam!==IDI.id;
  return `<h2>${tx('Idioma')}</h2><p class="lead">${tx('Es el idioma del launcher, de Steam y de tus juegos.')}</p>`
    + (dif ? vrow(tx('Steam está en otro idioma'), nomIdi(IDIE.steam), vbtn('idiya', tx('Aplicar'))) : '')
    + `<div class="vids" role="radiogroup" aria-label="${tx('Idioma')}">${IDIE.lista.map(([id, n]) => `<button class="vchip${id===IDI.id ? ' on' : ''}" role="radio" aria-checked="${id===IDI.id}" data-x="idi:${id}" data-k="idi-${id}">${n}</button>`).join('')}</div>`
    + `<p class="lead">${tx('Si un juego no está en ese idioma, se usa su otra variante (por ejemplo, el español de Latinoamérica en lugar del de España) y, si tampoco la tiene, el inglés. Para cambiar un solo juego, abre sus opciones y elige «Idioma y mando».')}</p>`;
}
const filaMando = () => STEAM && IDIE ? vrow(tx('Mando listo para jugar'), IDIE.mando ? tx('Steam adapta tu mando a cada juego instalado.') : tx('Para los juegos que no reconocen los botones o enseñan los del teclado: Steam adapta tu mando a cada juego instalado.'), vbtn('idimando', IDIE.mando ? tx('Volver a aplicar') : tx('Activar'))) : '';
/* Primera vez, y también para confirmar un cambio */
function ofrecerIdioma(){
  if (!IDIE || boot || S.cmodal || S.home || S.det || S.tro || S.view || lanz || enJuego || abriendo) return false;
  if (!IDIE.elegido){ abrirVentana({tipo:'idi', id:IDI.id, mando:true, primera:true, volver:'#row .tile.sel', alSalir:() => { IDIE.elegido = true; window.launcher.idioma('poner', {id:IDI.id}); vtoast(tx('Disponible en cualquier momento en Ajustes › Idioma.')); }}); verElegido(); return true; }
  if (STEAM && IDIE.steam && IDIE.steam!==IDI.id && S.idiNo!==IDIE.steam+IDI.id){ abrirVentana({tipo:'idisc', volver:'#row .tile.sel', alSalir:() => { S.idiNo = IDIE.steam+IDI.id; save(); }}); return true; }
  return false;
}
VENTANAS.idi = () => {
  const v = vent; if (v.va) return `<div class="wlisto" role="status"><i class="wgira" aria-hidden="true"></i><h2>${tx('Aplicando los cambios')}</h2><p class="wp">${tx('Steam se cierra un momento para poder cambiarlos.')}</p></div>`;
  const p = v.primera, sw = `<button class="wsw" role="switch" aria-checked="${!!v.mando}" data-w="idm"><span><b>${tx('Mando listo para jugar')}</b><em>${tx('Steam adapta tu mando a cada juego instalado, para que respondan todos los botones.')}</em></span><i></i></button>`;
  return `<div class="wses"><h2>${p ? tx('Elige tu idioma') : v.solo ? tx('Mando listo para jugar') : tx('¿Cambiar a {0}?', nomIdi(v.id))}</h2><p class="wp">${v.solo ? tx('Se activará Steam Input en todos los juegos instalados, salvo en los que tú lo hayas desactivado. Con él, los juegos ven un mando de Xbox y enseñan sus botones.') : tx('Se usará en el launcher, en Steam y en todos los juegos instalados. Después podrás poner cada juego como quieras.')}</p></div>
    ${p ? `<div class="wids" role="radiogroup" aria-label="${tx('Idioma')}">${IDIE.lista.map(([id]) => bIdi(id, id===v.id)).join('')}</div>` : ''}${p && STEAM ? `<div class="wsws">${sw}</div>` : ''}
    ${v.solo ? '' : sinTrad(v.id)}<p class="wn ${v.error ? 'mal' : ''}" role="status">${v.error || (STEAM ? nota() : '')}</p>
    <div class="wb"><button class="btn primary" data-w="idsi">${p ? tx('Aplicar') : v.solo ? tx('Activar') : tx('Cambiar')}</button><button class="btn" data-w="no">${p ? tx('Ahora no') : tx('Cancelar')}</button></div>`;
};
VENTANAS.idisc = () => `<div class="wses"><h2>${tx('Steam está en otro idioma')}</h2><p class="wp">${tx('Steam está en {0} y el launcher en {1}. ¿Cuál quieres usar en los dos y en tus juegos?', nomIdi(IDIE.steam), nomIdi(IDI.id))}</p></div><p class="wn">${nota()}</p>
  <div class="wb"><button class="btn primary" data-w="idde:${IDI.id}">${nomIdi(IDI.id)}</button><button class="btn" data-w="idde:${IDIE.steam}">${nomIdi(IDIE.steam)}</button><button class="btn" data-w="no">${tx('Dejarlo así')}</button></div>`;
async function aplicarIdioma(){
  const v = vent; v.va = true; v.error = ''; const as = v.alSalir; v.alSalir = null; pintarVentana();
  const r = await window.launcher.idioma('poner', {id:v.id, steam:STEAM, ...(v.primera || v.solo ? {mando:!!v.mando} : {})}).catch(() => ({ok:false, error:'disco'})); v.va = false;
  if (r.ok && r.otro){ saveNow(); try { sessionStorage.setItem('vuelve', v.primera ? 'inicio' : 'lang'); } catch { /* se verá la entrada otra vez */ } window.launcher.idioma('recargar'); return; }
  if (!r.ok){ v.error = NOIDI[r.error] || NOIDI.disco; v.alSalir = as; if (vent===v){ pintarVentana(); const b = $('cmodal').querySelector('.btn.primary'); if (b) b.focus({preventScroll:true}); } else vtoast(v.error); return; }
  IDIE = await window.launcher.idioma('estado').catch(() => IDIE); if (vent===v) cerrarVentana(); SND.play('done'); if (S.view==='settings') renderPanel();
  vtoast(v.solo ? tx('Mando listo en tus juegos.') : r.juegos ? txp(r.juegos, 'Idioma puesto en {0} juego.', 'Idioma puesto en {0} juegos.') : tx('Todo estaba ya en ese idioma.'));
}
/* El elegido, a la vista: la lista se desplaza */
function verElegido(){ const e = $('cmodal') && $('cmodal').querySelector('.wids .wid[aria-checked="true"]'); if (e) e.scrollIntoView({block:'nearest'}); }
/* ===== Un solo juego ===== */
async function abrirIdj(id){
  const j = await window.launcher.idioma('juego', id).catch(() => null); if (!j){ vtoast(tx('No se pudieron leer los datos de este juego.')); return; }
  abrirVentana({tipo:'idj', id, j, idioma:j.idioma, mando:j.mando}); verElegido();
}
VENTANAS.idj = () => {
  const v = vent, g = GAMES.find(x => x.id===v.id) || NULO; if (v.va) return VENTANAS.idi(); const l = v.j.hay.length ? v.j.hay : IDIE.lista.map(x => x[0]);
  return `<div class="wses"><h2>${tx('Idioma y mando')}</h2><p class="wp">${g.title}</p></div><div class="wids" role="radiogroup" aria-label="${tx('Idioma')}">${IDIE.lista.filter(x => l.includes(x[0])).map(([id]) => bIdi(id, id===v.idioma)).join('')}</div>
    <div class="wsub"><b>Steam Input</b><span>${tx('Steam adapta el mando al juego. Si con él responde peor, desactívalo aquí.')}</span></div><div class="wids tres" role="radiogroup" aria-label="Steam Input">${[['2',tx('Activado')],['1',tx('Lo que diga Steam')],['0',tx('Desactivado')]].map(([k,t]) => `<button class="wid" role="radio" aria-checked="${v.mando===k}" data-w="idk:${k}">${t}</button>`).join('')}</div>
    <p class="wn ${v.error ? 'mal' : ''}" role="status">${v.error || nota()}</p><div class="wb"><button class="btn primary" data-w="idjsi">${tx('Guardar')}</button><button class="btn" data-w="no">${tx('Cancelar')}</button></div>`;
};
async function guardarIdj(){
  const v = vent, o = {id:v.id}; if (v.idioma && v.idioma!==v.j.idioma) o.idioma = v.idioma; if (v.mando!==v.j.mando) o.mando = v.mando; if (!o.idioma && !o.mando){ cerrarVentana(); return; }
  v.va = true; v.error = ''; pintarVentana(); const r = await window.launcher.idioma('ponerJuego', o).catch(() => ({ok:false})); v.va = false; if (vent!==v) return;
  if (r.ok){ cerrarVentana(); SND.play('done'); vtoast(tx('Cambios guardados.')); } else { v.error = NOIDI[r.error] || NOIDI.disco; pintarVentana(); }
}
document.addEventListener('click', e => {
  const b = vent && ['idi','idisc','idj'].includes(vent.tipo) && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const [k, x] = b.dataset.w.split(':');
  if (k==='idi'){ if (vent.tipo==='idj') vent.idioma = x; else vent.id = x; pintarVentana(); verElegido(); } else if (k==='idk'){ vent.mando = x; pintarVentana(); } else if (k==='idm'){ vent.mando = !vent.mando; pintarVentana(); }
  else if (k==='idsi') aplicarIdioma(); else if (k==='idjsi') guardarIdj(); else if (k==='idde'){ vent = {tipo:'idi', id:x, volver:vent.volver}; aplicarIdioma(); }
});
