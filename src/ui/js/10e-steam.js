/* ===== Avisos: los del launcher y los que Steam iba a enseñar, de uno en uno y con el mismo diseño =====
   Con un juego delante se dibujan encima de él; si no, en la interfaz. */
const colaA = [], RESPIRO = 1200; let avisando = null;      /* RESPIRO: pausa entre una animación y el aviso siguiente, para que un trofeo no pise a otro */
function avisoBajo(o){ if (colaA.length > 6){ const i = colaA.findIndex(x => !x.man && !x.anim), j = i<0 ? colaA.findIndex(x => !x.anim) : i; if (j>=0) colaA.splice(j, 1); }      /* un logro o un trofeo no se pierde nunca */ colaA.push(o); if (!avisando) siguienteAviso(); }
/* Continúa un aviso con otro mensaje: en el mismo si todavía se ve o espera su turno; si no, aparte */
async function seguirEnCola(id, o){
  const c = colaA.find(x => x.id===id && !x.luego); if (c){ c.luego = o; return; }
  if (avisando && avisando.id===id && !avisando.luego){ avisando.luego = o; if (seguirAviso(limpioA(o)) || await window.launcher.seguirAviso(limpioA(o)).catch(() => false)) return; } avisoBajo(o);
}
function quitarDeCola(id){ for (let i = colaA.length; i--;) if (colaA[i].id===id) colaA.splice(i, 1); }
const limpioA = o => ({titulo:o.titulo, texto:o.texto || '', icono:o.icono || '', pila:o.pila || '', imagen:o.imagen || '', barra:o.barra ?? -1, clase:o.clase || '', pie:o.pie || '', marca:document.documentElement.dataset.pad || 'xbox', casa:casaPad(), control:controlPad(), ms:o.ms || Math.max(4500, String(o.texto||'').length*70), luego:o.luego ? limpioA(o.luego) : null});
async function siguienteAviso(){
  const o = colaA.shift(); if (!o){ avisando = null; return; } avisando = o; if (o.anim && await animarLogro(o).catch(() => false)){ if (colaA.length) await new Promise(r => setTimeout(r, RESPIRO)); siguienteAviso(); return; }
  SND.play(o.son || 'open'); const q = limpioA(o);
  if (!await window.launcher.pintarAviso(q).catch(() => false)){
    let e = $('mtoast'); if (!e){ e = document.createElement('div'); e.id = 'mtoast'; e.setAttribute('role','status'); document.body.appendChild(e); } await mostrarAviso(e, q);
  }
  siguienteAviso();
}
/* Logros y trofeos: con su animación y sus sonidos. false: este equipo no puede dibujarla y sale un aviso corriente */
const SONL = t => [t, (t==='raro' ? 'logro' : t)+'-fin'], sonarLogro = (t, r) => { const [a, b] = SONL(t); SND.muestras([[a, r.sonido],[b, r.salida]]); };
async function animarLogro(o){
  const a = {...o.anim, casa:casaPad(), pie:!!o.man, control:controlPad(), quieto:quietoA()}; await SND.prepara(SONL(a.tipo));
  if (await window.launcher.pintarAviso({...limpioA(o), anim:a}).catch(() => false)) return true;
  const r = prepararLogro(a); if (!r) return false; sonarLogro(a.tipo, r); await correrLogro(); return true;
}
/* Encima de un juego lo dibuja otra página: avisa cuando empieza, para que el sonido vaya a la vez */
window.launcher.alSonar(({tipo, ...r}) => { if (tipo) sonarLogro(tipo, r); else SND.play((avisando && avisando.son) || 'open'); });
/* Mantener el botón central, o pulsar el aviso con el ratón, hace lo que ofrece */
function aceptarAviso(){ const o = avisando; if (!o || !o.man || o.hecho) return; o.hecho = true; cerrarAviso(true); SND.calla(); SND.play('ok'); o.man(); }
document.addEventListener('click', e => { if (avisando && avisando.man && e.target.closest && e.target.closest('#mtoast,.lhit')){ e.stopImmediatePropagation(); aceptarAviso(); } }, true);
const AI = d => `<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICA = {campana:HI.avisos, gente:HI.amigos, nube:'M7 18.5a4.5 4.5 0 0 1-.4-9 6 6 0 0 1 11.6 1.3A3.9 3.9 0 0 1 17.5 18.5zM12 10.5v3.2M12 16.1v.1', disco:'M4 6.5h16v11H4zM4 13h16M7.5 15.3v.1', foto:'M4 7.5h3.5l1.5-2h6l1.5 2H20v11H4zM12 9.7a3.1 3.1 0 1 0 0 6.2a3.1 3.1 0 1 0 0-6.2z', reloj:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.5V12l3 2', regalo:'M4.5 11h15v9h-15zM3.5 7.5h17V11h-17zM12 7.5V20M12 7.5C9 7.5 7.5 6.5 7.5 5S10 3 12 7.5C14 3 16.5 3.5 16.5 5S15 7.5 12 7.5z', video:'M3.5 6.5h12v11h-12zM15.5 10.5l5-3v9l-5-3z', etiqueta:'M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5zM8 8v.1'};
/* Imagen de un logro según los datos del launcher, por si Steam no manda la suya */
const imgLogro = (id, n) => { const i = (LOG[id] || []).findIndex(x => x.n===n); return i<0 ? '' : `logro/${id}/${i}/1`; };
/* Lo que Steam iba a decir, dicho por el launcher. null: ya lo cuenta el launcher por su lado, o es publicidad de la propia interfaz de Steam */
function avisoSteam(d){
  const g = GAMES.find(x => x.id===d.id), j = (g && g.title) || d.juego || tx('El juego'), f = FRIENDS.find(x => x.id===d.quien), quien = (f && f.n) || d.titulo || tx('Un amigo'), cara = f && f.img ? f.img : '', arte = g ? `arte/${g.id}/cabecera` : '';
  const A = (titulo, texto, icono, o) => ({titulo, texto, icono:AI(ICA[icono] || ICA.campana), ...o}), min = s => Math.max(1, Math.round(s/60));
  switch (d.tipo){
    case 1: return g ? null : A(tx('Descarga completada'), `${tx('{0} está listo para jugar.', j)}`, 'disco');
    case 3: return A(quien, `${tx('Está jugando a {0}', d.nombre || j)}`, 'gente', {imagen:cara});
    case 4: return A(quien, tx('Se ha conectado'), 'gente', {imagen:cara});
    case 5: return d.hecho && !(d.de>0 && d.van<d.de) ? A(esRaro(((LOG[d.id] || []).find(x => x.n===d.nombre) || {}).p) ? tx('Logro raro desbloqueado') : tx('Logro común desbloqueado'), d.nombre || d.texto, 'campana', {icono:MD('currentColor',38), imagen:d.imagen || imgLogro(d.id, d.nombre), son:'done', ms:6000, anim:{tipo:esRaro(((LOG[d.id] || []).find(x => x.n===d.nombre) || {}).p) ? 'raro' : 'logro', nombre:d.nombre || d.texto, imagen:d.imagen || imgLogro(d.id, d.nombre) || 'logro/0/0/1'}}) : A(d.nombre || tx('Progreso de un logro'), d.de>0 ? `${tx('{0} de {1}', d.van, d.de)}` : d.texto, 'campana', {icono:MD('currentColor',38), imagen:d.imagen || imgLogro(d.id, d.nombre), barra:d.de>0 ? Math.round(d.van*100/d.de) : -1});
    case 6: return A(tx('Batería del PC baja'), d.pc>=0 ? `${tx('Queda un {0} %. Conéctalo pronto.', Math.round(d.pc*(d.pc<=1 ? 100 : 1)))}` : tx('Conéctalo pronto.'), 'reloj', {son:'close', ms:7000});
    case 7: return A(tx('Actualización de Steam'), tx('Se instalará la próxima vez que Steam se reinicie.'), 'campana');
    case 8: if (d.inv && st(d.inv).status==='installed') return A(quien, `${tx('Te invita a jugar a {0}', j)}`, 'gente', {imagen:cara, ms:15000, pie:tx('para aceptar'), man:() => aceptarInvitacion(d.quien, d.invT, d.inv)}); if (d.inv) return A(quien, `${tx('Te invita a jugar a {0}, que no tienes instalado', j)}`, 'gente', {imagen:cara, ms:8000});
    case 9: return A(quien, d.texto || tx('Te ha enviado un mensaje'), 'gente', {imagen:cara, ms:6000});
    case 2: case 10: return A(tx('Solicitud de amistad'), txp(d.n||1,'Tienes {0} solicitud nueva','Tienes {0} solicitudes nuevas'), 'gente');
    case 12: return A(tx('Grupo familiar'), txp(min(d.n),'Alguien de tu familia quiere jugar. {1} se cerrará en {0} minuto.','Alguien de tu familia quiere jugar. {1} se cerrará en {0} minutos.',j), 'reloj', {ms:9000, son:'close'});
    case 14: return A(tx('Captura guardada'), j===tx('El juego') ? '' : j, 'foto');
    case 15: return A(tx('No se pudo subir la partida'), `${tx('{0}: Steam lo volverá a intentar cuando tenga conexión.', j)}`, 'nube', {ms:7000, son:'close'});
    case 16: return A(tx('Las partidas no coinciden'), `${tx('{0}: la de este PC y la de la nube son distintas. Lo elegirás al abrirlo.', j)}`, 'nube', {ms:7000, son:'close'});
    case 17: return A(quien, tx('Te está llamando por Steam'), 'gente', {imagen:cara, ms:8000});
    case 19: return A(tx('Regalo'), d.nombre ? `${tx('{0} te ha enviado un regalo', d.nombre)}` : tx('Has recibido un regalo'), 'regalo');
    case 20: return A(tx('Objetos nuevos'), txp(d.n,'Tienes {0} objeto nuevo en tu inventario','Tienes {0} objetos nuevos en tu inventario'), 'regalo');
    case 21: return A(tx('Encuesta de Steam'), tx('Steam te invita a su encuesta de hardware.'), 'campana');
    case 22: return A(tx('Queda poco espacio'), tx('La unidad de tus juegos está casi llena.'), 'disco', {son:'close'});
    case 23: return A(tx('Temperatura del PC'), d.texto || tx('El equipo puede ir más lento hasta que vuelva a la normalidad.'), 'reloj', {son:'close'});
    case 27: case 39: return A(d.titulo || tx('Comentario nuevo'), d.texto || tx('Tienes un comentario nuevo en Steam'), 'gente');
    case 28: return A(tx('Lista de deseos'), `${tx('{0} está de oferta o ya se puede comprar', j)}`, 'etiqueta', {imagen:arte});
    case 29: case 60: return A(tx('Intercambio'), tx('Tienes una oferta de intercambio en Steam'), 'regalo');
    case 30: return A(tx('Te toca'), tx('{0}: es tu turno', j), 'campana', {imagen:arte});
    case 35: return A(tx('Prueba del juego'), `${tx('{0}: la prueba está a punto de terminar', j)}`, 'reloj');
    case 36: case 66: return A(tx('Steam perdió la conexión'), tx('Volverá a intentarlo solo.'), 'nube', {son:'close'});
    case 37: return A(d.titulo || tx('Ofertas en Steam'), d.texto || tx('Hay ofertas nuevas en la tienda'), 'etiqueta');
    case 38: return A(tx('Temporizador'), tx('Se acabó el tiempo.'), 'reloj', {son:'done'});
    case 40: return A(tx('Controles'), d.texto || d.titulo || tx('Ha cambiado el conjunto de controles'), 'campana');
    case 43: return A('Remote Play', d.si ? tx('Ha empezado la transmisión') : tx('Ha terminado la transmisión'), 'video');
    case 44: return A(tx('Grupo familiar'), tx('Te han invitado a un grupo familiar.'), 'gente');
    case 45: return A(tx('Tiempo de juego'), txp(d.n,'Te queda {0} minuto.','Te quedan {0} minutos.'), 'reloj', {ms:8000, son:'close'});
    case 46: case 48: case 49: return A(tx('Grupo familiar'), tx('Tienes una petición pendiente en Steam.'), 'gente');
    case 47: case 51: case 52: return A(tx('Grupo familiar'), tx('Han respondido a tu petición.'), 'gente');
    case 50: return A(tx('Grabación detenida'), tx('Steam no pudo seguir grabando.'), 'video', {son:'close'});
    case 53: return A(tx('Juego añadido'), `${tx('{0} ya está en tu biblioteca', j)}`, 'regalo', {imagen:arte});
    case 54: case 58: return A(tx('Clip guardado'), tx('Está en las grabaciones de Steam.'), 'video');
    case 55: return A(tx('Grabando'), j===tx('El juego') ? '' : j, 'video'); case 56: return A(tx('Grabación terminada'), tx('Está en las grabaciones de Steam.'), 'video'); case 57: return A(tx('Marca añadida'), tx('En la grabación de Steam.'), 'video');
    case 24: case 26: case 33: case 34: case 41: case 42: case 61: case 62: case 63: case 64: case 65: case 67: case 18: return null;
    default: return d.titulo || d.texto ? A(d.titulo || 'Steam', d.texto, 'campana') : null;
  }
}
window.launcher.alAviso(d => { const o = avisoSteam(d); if (o) avisoBajo(o); if (d.tipo===5 && d.hecho && !(d.de>0 && d.van<d.de)) marcarLogro(d.id, d.nombre); });

/* ===== Conexión con Steam: con ella, sus preguntas y avisos salen aquí ===== */
let enlaceE = 'no', ajustesS = null;
const ENL = {abriendo:tx('Abriendo Steam…'), reiniciando:tx('Reiniciando Steam…'), conectando:tx('Conectando con Steam…')};
window.launcher.alEnlace(({estado}) => {
  enlaceE = estado; if (abriendo && ENL[estado]) decirLanz(ENL[estado]); if (vent && vent.tipo==='prep' && vent.va) prepPaso(ENL[estado] || (estado==='listo' ? tx('Aplicando tus opciones…') : ''));
  if (estado==='listo') leerAjustesS(); else ajustesS = null; if (S.view==='settings' && S.sec==='steam') renderPanel();
});
async function leerAjustesS(){
  if (S.ajP){ const o = S.ajP; if ((await window.launcher.enlace('ajustar', o)).ok){ delete S.ajP; save(); } }
  const r = await window.launcher.enlace('ajustes').catch(() => null); ajustesS = r && r.ok ? r.v : null; if (ajustesS && ajustesS.controller_guide_button_focus_steam!==undefined) guiaE = ajustesS.controller_guide_button_focus_steam===false ? 'no' : 'si';
  if (S.view==='settings' && (S.sec==='steam' || S.sec==='pad') && !padTest) renderPanel();
}
/* Lo que se cambia sin conexión se aplica en cuanto la haya */
async function ajustarSteam(o){ const r = enlaceE==='listo' ? await window.launcher.enlace('ajustar', o).catch(() => ({ok:false})) : {ok:false}; if (!r.ok){ S.ajP = {...S.ajP, ...o}; save(); } if (enlaceE==='listo') await leerAjustesS(); return r.ok; }
async function ponerEnlace(on){ setCfg('enlace', on); if (!on){ await window.launcher.enlace('off'); return {ok:true}; } return window.launcher.enlace('on').catch(() => ({ok:false, error:'canal'})); }
const NOENL = {jugando:tx('Hay un juego abierto. Ciérralo y vuelve a intentarlo.'), steam:tx('Steam no se cerró o no se pudo abrir.'), canal:tx('Steam se abrió, pero no respondió. Puede estar actualizándose: prueba otra vez en un minuto.')};

/* ===== Preparación, la primera vez ===== */
const VUL = {enable_shader_precache:true, enable_shader_background_processing:true};
function ofrecerPrep(){ if (S.prep || boot || S.cmodal || S.home || S.det || S.tro || S.view || lanz || enJuego || abriendo || !STEAM) return false; abrirVentana({tipo:'prep', op:{enlace:true, vulkan:true, sinmando:true, home:true}, volver:'#row .tile.sel', alSalir:prepNo}); return true; }
function prepNo(){ if (S.prep) return; S.prep = 1; save(); vtoast(tx('Disponible en cualquier momento en Ajustes › Steam.')); }
VENTANAS.prep = () => {
  const v = vent, it = (k, t, d) => `<button class="wsw" role="switch" aria-checked="${!!v.op[k] && (k==='enlace' || v.op.enlace)}" data-w="pp:${k}" ${k!=='enlace' && !v.op.enlace ? 'disabled' : ''}><span><b>${t}</b><em>${d}</em></span><i></i></button>`;
  if (v.fin) return `<div class="wlisto" role="status"><svg aria-hidden="true" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.4 12.4l3.1 3.1 6.1-6.6"/></svg><h2>${tx('Integración completada')}</h2><p class="wp">${tx('Steam se ejecuta en segundo plano. Sus diálogos y notificaciones se mostrarán en el launcher.')}</p></div><div class="wb"><button class="btn primary" data-w="no">${tx('Empezar')}</button></div>`;
  if (v.va) return `<div class="wlisto" role="status"><i class="wgira" aria-hidden="true"></i><h2>${tx('Configurando Steam')}</h2><p class="wp" id="ppaso">${v.paso || tx('Un momento…')}</p></div>`;
  return `<div class="wses"><h2>${tx('Integración con Steam')}</h2><p class="wp">${tx('Selecciona las opciones que deseas activar. Podrás modificarlas en Ajustes › Steam.')}</p></div>
    <div class="wsws">${it('enlace',tx('Integrar los diálogos y las notificaciones de Steam'),tx('El launcher los muestra con su propio diseño y desactiva las notificaciones de mando de Steam.'))}${it('vulkan',tx('Procesamiento en segundo plano de los sombreadores Vulkan'),tx('Reduce la espera al iniciar los juegos.'))}${it('sinmando',tx('Omitir la recomendación de mando'),tx('Los juegos se inician sin ese diálogo de Steam.'))}${it('home',tx('Botón Guía exclusivo del launcher'),tx('El botón central del mando no abre la interfaz superpuesta de Steam.'))}</div>
    <p class="wn ${v.error ? 'mal' : ''}">${v.error || (v.op.enlace ? tx('Steam se reiniciará y habilitará una interfaz local de depuración. No es accesible desde internet, pero sí desde otros programas instalados en este equipo.') : tx('Sin la integración, Steam mostrará sus propias ventanas y notificaciones, y el resto de las opciones no estará disponible.'))}</p>
    <div class="wb"><button class="btn primary" data-w="ppsi">${v.op.enlace ? tx('Activar') : tx('Continuar sin cambios')}</button><button class="btn" data-w="ppno">${tx('Ahora no')}</button></div>`;
};
function prepPaso(t){ if (!t || !vent) return; vent.paso = t; const e = $('ppaso'); if (e) e.textContent = t; }
async function preparar(){
  const v = vent, op = v.op; if (!op.enlace){ S.prep = 1; save(); cerrarVentana(); return; }
  v.va = true; v.error = ''; v.alSalir = null; pintarVentana(); S.ajP = {...(op.vulkan ? VUL : {}), ...(op.home ? {controller_guide_button_focus_steam:false} : {})}; setCfg('sinmando', !!op.sinmando); const r = await ponerEnlace(true);
  if (r.ok) await new Promise(q => setTimeout(q, 900)); v.va = false; if (!r.ok){ v.error = NOENL[r.error] || NOENL.canal; if (vent!==v) vtoast(v.error); else { v.alSalir = prepNo; pintarVentana(); const b = $('cmodal').querySelector('.btn.primary'); if (b) b.focus({preventScroll:true}); } return; }
  S.prep = S.guiaP = 1; save(); v.fin = true; if (vent===v){ SND.play('done'); pintarVentana(); $('cmodal').querySelector('.btn').focus({preventScroll:true}); }
}
document.addEventListener('click', e => {
  const b = vent && vent.tipo==='prep' && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const k = b.dataset.w;
  if (k.startsWith('pp:')){ const o = k.slice(3); vent.op[o] = !vent.op[o]; pintarVentana(); } else if (k==='ppsi') preparar(); else if (k==='ppno'){ cerrarVentana(); prepNo(); }
});

/* ===== Steam pregunta algo antes de abrir un juego: se contesta aquí, con la misma información que daría su ventana ===== */
const fechaS = t => t>0 ? new Date(t*1000).toLocaleString(LOC, {weekday:'long', day:'numeric', month:'long', hour:'numeric', minute:'2-digit'}) : tx('fecha desconocida');
const MODOS = {2:tx('Modo seguro'), 3:tx('Multijugador'), 4:tx('Configuración'), 5:tx('Realidad virtual (SteamVR)'), 6:tx('Servidor'), 7:tx('Editor'), 8:tx('Manual'), 9:tx('Prueba de rendimiento'), 13:tx('Realidad virtual (Oculus)'), 16:tx('Realidad virtual (OpenXR)')};
const modoTxt = m => m.texto || MODOS[m.tipo] || tx('Jugar');
/* Por qué Steam no abrió el juego. El número es el suyo */
const NOABRE = {5:tx('Tu cuenta no tiene licencia para este juego.'), 6:tx('No hay conexión a internet.'), 7:tx('Se agotó el tiempo de espera de la conexión.'), 8:tx('El contenido todavía está cifrado: el juego aún no ha salido.'), 10:tx('Hubo un error al leer el disco.'), 11:tx('Hubo un error al escribir en el disco.'), 12:tx('No hay espacio suficiente en el disco.'), 13:tx('Hay archivos del juego dañados.'), 16:tx('Steam cree que el juego sigue abierto. Suele arreglarse solo en unos segundos.'), 17:tx('Falta contenido que este juego comparte con otro.'), 18:tx('El juego no está instalado.'), 19:tx('Hay que actualizar el juego antes de abrirlo.'), 20:tx('Steam está ocupado con este juego.'), 21:tx('No se puede acceder a los servidores de Steam.'), 25:tx('El juego todavía no ha salido.'), 26:tx('El juego no está disponible en tu región.'), 28:tx('No se encuentra el ejecutable del juego.'), 29:tx('El juego no es compatible con este sistema.'), 33:tx('Alguien de tu familia está usando esta copia.'), 34:tx('La compra todavía está pendiente.'), 35:tx('Tu cuenta está jugando en otro equipo.'), 38:tx('Faltan permisos sobre los archivos del juego.'), 45:tx('El control parental no permite este juego.'), 46:tx('El sistema no pudo iniciar el juego.'), 47:tx('Steam necesita actualizarse antes de abrirlo.'), 48:tx('Se ha agotado el tiempo de juego permitido.'), 50:tx('Faltan archivos del juego.'), 51:tx('Proton no se pudo iniciar.'), 56:tx('Se ha agotado el tiempo de juego permitido.'), 57:tx('Steam bloqueó las opciones de inicio de este juego.')};
const falloDe = c => { const n = +(String(c).match(/^AppError_(\d+)/) || [])[1] || 0; return NOABRE[n] || `${tx('Steam no dio más detalles{0}.', n ? ` (error ${n})` : '')}`; };
const redS = r => r && r!=='si' ? (' ' + tx('Ahora mismo Steam no tiene conexión con sus servidores.')) : '';
/* [título, texto, botones [acción, etiqueta]]. «si:X» contesta X a Steam */
function preguntaDe(v){
  const g = GAMES.find(x => x.id===v.id) || NULO, d = v.datos || {}, no = ['no',tx('No abrir')];
  switch (v.pide){
    case 'SynchronizingCloud': case 'SynchronizingControllerConfig': {
      const q = v.pide==='SynchronizingCloud' ? `${tx('las partidas guardadas de {0}', g.title)}` : tx('la configuración del mando');
      if (v.det==='cloudconflict') return [tx('Las partidas no coinciden'), `${tx('Las de este PC y las de la nube son distintas. Las que elijas se usarán en los dos sitios y las otras se perderán.')}`, [['si:KeepRemote', `${tx('Usar las de la nube')}<em>${fechaS(d.nube)}</em>`], ['si:KeepLocal', `${tx('Usar las de este PC')}<em>${fechaS(d.local)}</em>`], ['no',tx('No abrir')]], 'col', 'no'];
      if (v.det==='pendingcloudsessions') return [tx('La nube no está al día'), `${tx('Jugaste a {0} en otro equipo y esa partida todavía no se ha subido. Si juegas ahora, después tendrás que elegir con cuál te quedas.', g.title)}`, [['si:IgnorePendingCloudSessions',tx('Jugar de todos modos')], no]];
      if (v.det==='syncfailed') return [tx('No se puede sincronizar'), `${tx('Steam no pudo sincronizar {0} con la nube.{1} Si juegas ahora, puede que no veas tu progreso más reciente y podrías perderlo.', q, redS(d.red))}`, [['reint',tx('Reintentar')], ['si:IgnoreCloud',tx('Jugar de todos modos')], no]];
      break; }
    case 'ShowLaunchOption': return [tx('¿Cómo quieres abrirlo?'), tx('Este juego se puede abrir de varias maneras.'), [...(d.modos || []).map(m => ['modo:'+m.i, escA(modoTxt(m))]), ['rec', tx('Recordar mi elección')], no], 'col'];
    case 'ShowEula': { const l = (d.licencias || [])[v.li || 0]; if (!l || !l.texto) break; return [tx('Condiciones de uso'), `<span class="wlic">${escA(l.texto)}</span>`, [['acep',tx('Aceptar')], ['no',tx('Cancelar')]]]; }
    case 'RunningInstallScript': return [tx('Falló una parte de la instalación'), tx('No se pudieron instalar algunos componentes que pide el juego. Puedes abrirlo igualmente, aunque podría dar problemas.'), [['si:IgnoreInstallError',tx('Abrir igualmente')], no]];
    case 'KickingOtherSession': return [tx('Ya estás jugando en otro equipo'), `${tx('Tu cuenta tiene abierto {0} en otro equipo. Si sigues, esa partida se desconectará de Steam.', escA(v.det || tx('un juego')))}`, [['si:KickOtherSession',tx('Jugar aquí')], no]];
    case 'ShowGameArgs': return [tx('Opciones de inicio'), `${tx('El juego se va a abrir con estas opciones:')}<code>${escA(v.det || '')}</code>${tx('Si no lo has pedido tú, no lo abras.')}`, [['si:ShowGameArgs',tx('Abrir')], no]];
    case 'ShowVROculusOnly': return [tx('Solo para Oculus'), tx('Este juego está hecho para unas gafas de Oculus y puede no funcionar con otras.'), [['si:1',tx('Abrir igualmente')], no]];
    case 'ShowInterstitials': return d.vr ? [tx('Hacen falta gafas de realidad virtual'), tx('Este juego solo se puede jugar con unas gafas de realidad virtual, y Steam no detecta ninguna.'), [['si:ShowInterstitials',tx('Abrir igualmente')], no]]
      : d.necesita ? [tx('Este juego necesita un mando'), tx('No detecto ninguno conectado. Conéctalo antes de abrirlo.'), [['si:ShowInterstitials',tx('Abrir igualmente')], ['nunca',tx('No volver a avisar')], no]]
      : [tx('Se juega mejor con mando'), tx('El desarrollador recomienda usar un mando con este juego.'), [['si:ShowInterstitials',tx('Abrir')], ['nunca',tx('No volver a avisar')], no]];
    case 'ProcessingShaderCache': return [tx('Preparando los gráficos'), `${v.det==='bajando' ? tx('Steam está descargando los sombreadores de Vulkan de este juego, para que todo esté listo desde la primera partida. Si lo omites, el juego puede dar tirones al principio.') : tx('Steam está procesando los sombreadores de Vulkan. Solo tarda la primera vez o tras una actualización. Si lo omites, el juego puede dar tirones al principio.')}<i class="wprog"><i style="width:${v.pc || 0}%"></i></i><b class="wpc">${v.pc || 0} %</b>`, [['esperar',tx('Seguir esperando')], ['si:skip',tx('Omitir')], no]];
    case 'lento': return /Cloud/.test(v.det) ? [tx('Steam tarda en sincronizar'), `${tx('Está comprobando tus partidas guardadas en la nube.{0}', redS(d.red))}`, [['esperar',tx('Seguir esperando')], ...(d.red && d.red!=='si' ? [['recon',tx('Reconectar Steam')]] : []), no]]
      : [tx('Steam está tardando'), `${tx('Todavía está preparando el juego.{0}', redS(d.red))}`, [['esperar',tx('Seguir esperando')], ...(d.red && d.red!=='si' ? [['recon',tx('Reconectar Steam')]] : []), no]];
    case 'fallo2': return [tx('No se pudo abrir'), falloDe(v.det), [['reint',tx('Reintentar')], ['cerrar',tx('Cerrar')]]];
  }
  return [tx('Steam pregunta algo'), tx('Es una pregunta que el launcher todavía no conoce. Puedes verla en la ventana de Steam.'), [['steam',tx('Ver en Steam')], no]];
}
VENTANAS.steam = () => {
  const v = vent, g = GAMES.find(x => x.id===v.id) || NULO, [t, x, l, c, f] = preguntaDe(v), eula = v.pide==='ShowEula';
  return `<div class="whd"><img src="${cabDe(v.id)}" alt=""><div><h2>${t}</h2><b>${g.title}</b></div></div><div class="wp ${eula ? 'wpl' : ''}">${x}</div><div class="wb ws ${c || ''}">${l.map(([k, q], i) => k==='rec' ? `<button class="wck" role="checkbox" aria-checked="${!!v.rec}" data-w="st:rec"><i aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg></i>${q}</button>` : `<button class="btn ${i===0 && c!=='col' ? 'primary' : ''}" data-w="st:${k}" ${k===f ? 'data-foco' : ''}>${q}</button>`).join('')}</div>`;
};
let pregT = 0, omitido = '';      /* omitido: juego en el que ya se dijo que no se espera a los gráficos */
const CONTESTA = (v, q) => { decirLanz(`${tx('Iniciando {0}…', (GAMES.find(x => x.id===v.id) || NULO).title)}`); window.launcher.responder('si', q); };
/* Llega una pregunta. Las que el usuario ya dejó decididas se contestan solas */
async function preguntaSteam(id, pide, det, datos){
  const d = datos || {}; if (pide==='ShowInterstitials'){
    const pads = mandosL.length || d.mandos, v = {pide, datos:{...d, necesita:d.necesita && !pads}}, visto = (S.vistoM || {})[id];
    if (!d.vr && (cfg('sinmando') || (!v.datos.necesita && (!d.mejor || visto)))){ if (cfg('sinmando') && v.datos.necesita) avisoBajo({titulo:tx('Este juego necesita un mando'), texto:tx('No detecto ninguno conectado.'), icono:hic('mando')}); CONTESTA({id}, 'ShowInterstitials'); return; }
    datos = v.datos; (S.vistoM = S.vistoM || {})[id] = 1; save();
  }
  if (pide==='ShowLaunchOption'){ const l = d.modos || [], m = (S.modos || {})[id]; if (l.length===1 || l.some(x => x.i===m)){ CONTESTA({id}, l.length===1 ? l[0].i : m); return; } }
  if (pide==='ProcessingShaderCache'){ if (det==='bajando') omitido = ''; else if (omitido===id){ omitido = ''; CONTESTA({id}, 'skip'); return; } }
  if (pide==='lento') datos = await window.launcher.enlace('estado').catch(() => ({})); if (abriendo!==id && pide!=='fallo2') return;
  clearTimeout(pregT); const abre = () => { if (S.cmodal && !(vent && vent.tipo==='steam')){ closeCover(); } if (boot) return; clearTimeout(pasoT); decirLanz(''); abrirVentana({tipo:'steam', id, pide, det, datos, pc:avanceS, volver:S.det ? '#det [data-dn="play"]' : '#row .tile.sel', alSalir:pide==='ProcessingShaderCache' || pide==='lento' ? () => {} : pide==='fallo2' ? null : () => responderNo(id)}); };
  if (pide==='ProcessingShaderCache') pregT = setTimeout(() => { if (abriendo===id) abre(); }, 900); else abre();
}
function responderNo(id){ if (abriendo===id) abriendo = ''; decirLanz(''); return window.launcher.responder('no').then(r => { if (r==='steam') vtoast(tx('Cancélalo también en la ventana de Steam.')); return r; }); }
let avanceS = 0;
function avanceSteam(id, tipo, pc){ avanceS = pc; if (vent && vent.tipo==='steam' && vent.pide==='ProcessingShaderCache'){ vent.pc = pc; const m = $('cmodal'), i = m.querySelector('.wprog i'), t = m.querySelector('.wpc'); if (i) i.style.width = pc+'%'; if (t) t.textContent = pc+' %'; } else if (abriendo===id && $('lzmsg')) decirLanz(`${(GAMES.find(x => x.id===id) || NULO).title}: ${/Shader/.test(tipo) ? tx('preparando los gráficos') : 'descargando'}, ${pc} %`); }
document.addEventListener('click', e => {
  const b = vent && vent.tipo==='steam' && e.target.closest && e.target.closest('#cmodal [data-w^="st:"]'); if (!b) return; e.stopImmediatePropagation(); const v = vent, k = b.dataset.w.slice(3), i = k.indexOf(':'), a = i<0 ? k : k.slice(0,i), x = i<0 ? '' : k.slice(i+1);
  if (a==='rec'){ v.rec = !v.rec; pintarVentana(); return; }
  if (a==='acep'){ const l = v.datos.licencias, n = (v.li || 0)+1; if (n<l.length){ v.li = n; pintarVentana(); $('cmodal').querySelector('.btn').focus({preventScroll:true}); return; } cerrarVentana(); window.launcher.enlace('aceptar', {id:v.id, l}).then(() => CONTESTA(v, 'ShowEula')); return; }
  cerrarVentana(); SND.play('ok');
  if (a==='si'){ if (v.det==='bajando') omitido = v.id; CONTESTA(v, x); } else if (a==='modo'){ if (v.rec){ (S.modos = S.modos || {})[v.id] = +x; save(); } CONTESTA(v, x); }
  else if (a==='nunca'){ setCfg('sinmando', true); CONTESTA(v, 'ShowInterstitials'); }
  else if (a==='no') responderNo(v.id); else if (a==='steam'){ decirLanz(''); window.launcher.responder('ver'); }
  else if (a==='esperar') decirLanz(`${tx('Iniciando {0}…', (GAMES.find(y => y.id===v.id) || NULO).title)}`);
  else if (a==='recon'){ decirLanz(tx('Reconectando Steam…')); window.launcher.enlace('reconectar'); }
  else if (a==='reint') (v.pide==='fallo2' ? Promise.resolve() : responderNo(v.id)).then(() => setTimeout(() => { lanzT = -1e9; empezarJuego(v.id); }, 900));
}, true);

/* ===== Desinstalar y licencias, sin la ventana de Steam ===== */
VENTANAS.desinst = () => { const g = GAMES.find(x => x.id===vent.id) || NULO; return `<div class="whd"><img src="${cabDe(vent.id)}" alt=""><div><h2>${tx('¿Desinstalar?')}</h2><b>${g.title}</b><span>${g.size}</span></div></div><p class="wp">${tx('Se borrará de este PC. Seguirá en tu biblioteca y podrás instalarlo cuando quieras. Las partidas que Steam no guarda en la nube podrían perderse.')}</p><div class="wb"><button class="btn primary" data-w="no">${tx('Cancelar')}</button><button class="btn" data-w="desinst">${tx('Desinstalar')}</button></div>`; };
document.addEventListener('click', e => {
  const b = vent && vent.tipo==='desinst' && e.target.closest && e.target.closest('#cmodal [data-w="desinst"]'); if (!b) return; const id = vent.id, g = GAMES.find(x => x.id===id) || NULO; cerrarVentana(); vtoast(`${tx('Desinstalando {0}…', g.title)}`);
  window.launcher.enlace('desinstalar', id).then(r => { if (!r.ok) pedirSteam('desinstalar', id, tx('Steam te pedirá confirmación.')); });
});
function pedirDesinstalar(id){ if (enlaceE==='listo') abrirVentana({tipo:'desinst', id, volver:S.det ? '#det [data-dn="gear"]' : '#row .tile.sel,.vcol .on'}); else pedirSteam('desinstalar', id, tx('Steam te pedirá confirmación.')); }
VENTANAS.licencia = () => { const v = vent, l = (v.l || [])[v.li || 0]; return `<div class="whd"><img src="${cabDe(v.id)}" alt=""><div><h2>${tx('Condiciones de uso')}</h2><b>${(GAMES.find(x => x.id===v.id) || NULO).title}</b></div></div><div class="wp wpl">${l ? `<span class="wlic">${escA(l.texto)}</span>` : tx('Pidiendo las condiciones a Steam…')}</div><div class="wb"><button class="btn primary" data-w="liacep" ${l ? '' : 'disabled'}>${tx('Aceptar')}</button><button class="btn" data-w="no">${tx('Cancelar')}</button></div>`; };
async function leerLicencia(v0){
  const v = {tipo:'licencia', id:v0.id, volver:v0.volver, antes:v0}; abrirVentana(v); const r = await window.launcher.enlace('licencia', v.id).catch(() => ({ok:false})); if (vent!==v) return;
  if (!r.ok){ cerrarVentana(); pedirSteam('instalar', v.id, tx('Abriendo la instalación en Steam…')); return; } v.l = r.l; pintarVentana(); $('cmodal').querySelector('.btn').focus({preventScroll:true});
}
document.addEventListener('click', async e => {
  const b = vent && vent.tipo==='licencia' && e.target.closest && e.target.closest('#cmodal [data-w="liacep"]'); if (!b) return; const v = vent, n = (v.li || 0)+1; if (n<v.l.length){ v.li = n; pintarVentana(); return; }
  const r = await window.launcher.enlace('aceptar', {id:v.id, l:v.l}); if (vent!==v) return; cerrarVentana(); if (!r.ok){ vtoast(tx('Steam no registró la respuesta. Inténtalo otra vez.')); return; } abrirVentana({...v.antes, lic:true, p:{...v.antes.p, motivo:''}});
});
