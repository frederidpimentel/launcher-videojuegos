/* ===== Colecciones: crear, cambiar el nombre, elegir sus juegos y eliminar ===== */
const SUGERIDAS = ['Pendientes','Terminados','Cooperativos','Cortos','De acción','Para el sofá'];
VENTANAS.col = () => {
  const v = vent, libres = SUGERIDAS.filter(n => !(S.cols||{})[n]);
  return `<div class="wses"><h2>${v.antes ? 'Cambiar nombre' : 'Nueva colección'}</h2><p class="wp">${v.antes ? `Ahora se llama «${escA(v.antes)}».` : 'Escribe un nombre o elige uno de estos.'}</p><label class="srch wtx"><input id="colin" data-w="colin" type="text" maxlength="30" placeholder="Nombre de la colección" aria-label="Nombre de la colección" autocomplete="off" spellcheck="false" value="${escA(v.texto ?? v.antes ?? '')}"></label>
    ${libres.length ? `<div class="wsug">${libres.map(n => `<button class="dchip" data-w="colsug:${escA(n)}">${n}</button>`).join('')}</div>` : ''}<p class="wn mal">${v.error || ''}</p></div>
    <div class="wb"><button class="btn primary" data-w="colok">${v.antes ? 'Guardar' : 'Crear'}</button><button class="btn" data-w="no">Cancelar</button></div>`;
};
VENTANAS.colx = () => `<div class="wses"><h2>¿Eliminar «${escA(vent.col)}»?</h2><p class="wp">Solo se elimina la colección. Tus juegos siguen en la Biblioteca.</p></div><div class="wb"><button class="btn primary" data-w="no">Cancelar</button><button class="btn" data-w="colfuera">Eliminar</button></div>`;
VENTANAS.colj = () => { const c = (S.cols||{})[vent.col] || []; return `<div class="wses"><h2>Juegos de «${escA(vent.col)}»</h2></div><div class="wjs" role="group">${[...GAMES].sort((a,b) => a.title.localeCompare(b.title,'es')).map(g => `<button class="wck" role="checkbox" aria-checked="${c.includes(g.id)}" data-w="colju:${g.id}"><i aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg></i><img src="${tsrc(g.id)}" alt="" loading="lazy">${g.title}</button>`).join('')}</div><div class="wb"><button class="btn primary" data-w="no">Listo</button></div>`; };
function elegirJuegos(n){ abrirVentana({tipo:'colj', col:n, volver:'#row .tile.sel,#row .vacio button'}); const f = $('cmodal').querySelector('.wjs button'); if (f) f.focus({preventScroll:true}); }
function guardarCol(n){
  const v = vent; n = String(n||'').replace(/\s+/g,' ').trim().slice(0, 30); S.cols = S.cols || {}; const mal = t => { v.texto = n; v.error = t; pintarVentana(); $('colin').focus(); };
  if (!n) return mal('Falta el nombre.'); if (n!==v.antes && Object.keys(S.cols).some(k => k.toLowerCase()===n.toLowerCase() && k!==v.antes)) return mal('Ya hay una colección con ese nombre.');
  if (v.antes){ if (n!==v.antes){ S.cols[n] = S.cols[v.antes]; delete S.cols[v.antes]; ['b1','b2'].forEach(k => { if (S[k].col===v.antes) S[k].col = n; }); } } else S.cols[n] = [];
  S.sel = 'col:'+n; cerrarVentana(); render(); save(); if (!v.antes) elegirJuegos(n); else enfocarInicio();
}
document.addEventListener('click', e => {
  const b = vent && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const i = b.dataset.w.indexOf(':'), k = i<0 ? b.dataset.w : b.dataset.w.slice(0,i), x = i<0 ? '' : b.dataset.w.slice(i+1);
  if (k==='colok') guardarCol($('colin').value); else if (k==='colsug') guardarCol(x);
  else if (k==='colfuera'){ const c = vent.col; delete S.cols[c]; if (S.b1.col===c) S.b1.col = ''; if (S.b2.col===c) S.b2.col = ''; S.sel = 'col:'; cerrarVentana(); render(); save(); enfocarInicio(); vtoast(`Colección «${c}» eliminada.`); }
  else if (k==='colju'){ const c = S.cols[vent.col] = S.cols[vent.col] || [], j = c.indexOf(x); if (j>=0) c.splice(j, 1); else c.push(x); b.setAttribute('aria-checked', j<0); vent.cambio = true; save(); }
  else return; e.stopImmediatePropagation();
});

/* ===== Confirmar antes de abrir un juego desde Biblioteca ===== */
VENTANAS.jugar = () => { const g = GAMES.find(x => x.id===vent.id) || NULO; return `<div class="whd"><img src="${cabDe(g.id)}" alt=""><div><h2>¿Abrir este juego?</h2><b>${g.title}</b></div></div><div class="wb"><button class="btn primary" data-w="jugarsi">Jugar</button><button class="btn" data-w="no">Cancelar</button></div>`; };
/* Con un juego abierto no se abre otro encima */
VENTANAS.otro = () => { const a = GAMES.find(x => x.id===enJuego) || NULO, g = GAMES.find(x => x.id===vent.id) || NULO; return `<div class="whd"><img src="${cabDe(a.id)}" alt=""><div><h2>${a.title} está abierto</h2></div></div><p class="wp">Hay que cerrarlo antes de abrir ${g.title}. Se perderá lo que no hayas guardado.</p><div class="wb"><button class="btn primary" data-w="otrono">Volver a ${a.title}</button><button class="btn" data-w="otrosi">Cerrarlo y abrir el otro</button></div>`; };
document.addEventListener('click', e => {
  const b = vent && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const k = b.dataset.w, id = vent.id;
  if (k==='jugarsi'){ e.stopImmediatePropagation(); cerrarVentana(); SND.play('play'); empezarJuego(id); }
  else if (k==='otrono'){ e.stopImmediatePropagation(); cerrarVentana(); volverAlJuego(); }
  else if (k==='otrosi'){ e.stopImmediatePropagation(); luego = id; cerrarVentana(); cerrarJuego(); }
}, true);
function empezarJuego(id){
  const g = GAMES.find(x => x.id===id); if (!g || lanz || abriendo===id || performance.now()-lanzT < 2500) return;
  lanzT = performance.now(); prepararLanzamiento(id); (S.played = S.played || {})[id] = 1; save(); abriendo = id; decirLanz(ENL[enlaceE] || `Iniciando ${g.title}…`);
  const inv = invPend && invPend.app===id ? invPend : null; invPend = null;
  (inv ? window.launcher.enlace('invitacion', {id:inv.quien, t:inv.t, si:true, app:id}).then(r => r.ok) : window.launcher.steam('jugar', id)).then(ok => { if (!ok){ abriendo = ''; decirLanz(''); vtoast(inv ? 'La invitación ya no es válida.' : 'No se pudo abrir Steam. Comprueba que esté instalado.'); } });
}
