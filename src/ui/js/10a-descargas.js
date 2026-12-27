/* ===== Descargas: la barra de la portada, la de la ficha y sus textos. Se actualizan en su sitio, sin redibujar la pantalla ===== */
const FASES = {preparando:'Preparando', descargando:'Descargando', pausa:'En pausa', instalando:'Instalando', cancelando:'Cancelando'};
const gb = b => (b/1e9).toFixed(b>=1e10 ? 1 : 2).replace('.', ',');
function dlDatos(x){
  const f = x.fase || 'preparando', p = x.progress || 0, falta = x.vel>0 ? (x.total-x.bajado)/x.vel : 0;
  const t = falta>0 ? (falta<60 ? 'menos de 1 min' : falta<3600 ? Math.ceil(falta/60)+' min' : `${Math.floor(falta/3600)} h ${Math.floor(falta%3600/60)} min`) : '';
  return {f, p, nom:FASES[f], pc:f==='preparando' || f==='cancelando' ? '' : p+' %', gb:x.total>0 && f!=='preparando' ? `${gb(x.bajado||0)} de ${gb(x.total)} GB` : '', mas:x.vel>0 && f==='descargando' ? `${(x.vel/1e6).toFixed(1).replace('.', ',')} MB/s · ${t}` : ''};
}
/* Portada: recupera el color de abajo arriba a medida que baja el juego */
const dlPortada = (g, x) => { const d = dlDatos(x); return `<span class="dlc" data-dl="${g.id}" data-fase="${d.f}" style="--p:${d.p}%"><img src="${COVERS[g.id]}" alt=""><span class="dli"><span class="dl-pc">${d.pc}</span><span class="dl-n">${d.nom}</span><i class="dlb"><b></b></i><span class="dl-gb">${d.gb}</span></span></span>`; };
const dlFicha = (id, x) => { const d = dlDatos(x); return `<div class="dlf" data-dl="${id}" data-fase="${d.f}" style="--p:${d.p}%" role="status"><div><span class="dl-n">${d.nom}</span><span class="dl-pc">${d.pc}</span></div><i class="dlb"><b></b></i><div><span class="dl-gb">${d.gb}</span><span class="dl-mas">${d.mas}</span></div></div>`; };
const dlLinea = (id, x) => { const d = dlDatos(x); return `<span data-dl="${id}" class="dl-t">${d.nom} ${d.pc}</span>`; };
/* Descargas que se están cancelando: desde que se confirma hasta que Steam ha terminado, nada cambia en pantalla */
const cancelando = new Set();
const enCancelacion = id => cancelando.has(id) || st(id).fase==='cancelando';
const txtCancelar = id => enCancelacion(id) ? 'Cancelando…' : 'Cancelar descarga';
function pintarDescargas(){
  document.querySelectorAll('[data-a="cancel"]').forEach(b => { const t = txtCancelar(current().id); if (b.textContent!==t) b.textContent = t; });
  document.querySelectorAll('[data-dl]').forEach(e => {
    const x = st(e.dataset.dl); if (x.status!=='installing') return; const d = dlDatos(x), pon = (c, t) => { const q = e.querySelector(c); if (q && q.textContent!==t) q.textContent = t; };
    if (e.classList.contains('dl-t')){ e.textContent = `${d.nom} ${d.pc}`; return; }
    e.dataset.fase = d.f; e.style.setProperty('--p', d.p+'%'); pon('.dl-pc', d.pc); pon('.dl-n', d.nom); pon('.dl-gb', d.gb); pon('.dl-mas', d.mas);
  });
}

/* ===== Ventanas propias (instalar, iniciar sesión). Comparten sitio y manejo con la de cambiar portada ===== */
let vent = null;   /* {tipo, id, volver, …} */
const VENTANAS = {pin:() => vPin(), instalar:() => vInstalar(), sesion:() => vSesion(), cancelar:() => vCancelar(), apagar:() => vEnergia()};
function abrirVentana(v){ vent = v; S.cmodal = true; S.nmenu = false; renderNotif(); pintarVentana(); const f = $('cmodal').querySelector('[data-foco]') || $('cmodal').querySelector('.btn.primary:not(:disabled)') || $('cmodal').querySelector('.btn'); if (f) f.focus({preventScroll:true}); }
function cerrarVentana(){
  const v = vent; vent = null; S.cmodal = false; const m = $('cmodal'); m.hidden = true; m.innerHTML = '';
  if (v.cambio && !S.view){ S.keepY = true; render(); S.keepY = false; } else if (S.det) renderDet(); const b = v.volver && document.querySelector(v.volver) || (S.filter==='library' && !S.view ? $('row').querySelector('.tile.sel') : null) || document.querySelector('.nav .on'); if (b) b.focus({preventScroll:true});
}
function pintarVentana(){
  let m = $('cmodal'); if (!m){ m = document.createElement('div'); m.id = 'cmodal'; m.className = 'cmodal'; document.body.appendChild(m); }
  const k = m.contains(document.activeElement) ? document.activeElement.dataset.w : '', ya = m.dataset.t===vent.tipo && !m.hidden && !!m.firstChild; m.hidden = false; m.dataset.t = vent.tipo;   /* al redibujarla no vuelve a hacer la animación de entrada */
  m.innerHTML = `<div class="cback" data-w="no"></div><div class="cdlg wdlg${ya ? ' ya' : ''}" role="dialog" aria-modal="true">${VENTANAS[vent.tipo]()}</div>`;
  const f = k && m.querySelector(`[data-w="${k}"]`); if (f) f.focus({preventScroll:true});
}
document.addEventListener('click', e => { const b = vent && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const [k, i] = b.dataset.w.split(':');
  if (k==='no'){ const f = vent.alSalir; cerrarVentana(); if (f) f(); return; }
  if (k==='esc' || k==='menu'){ vent[k] = !vent[k]; pintarVentana(); return; }
  if (k==='en'){ vent.carpeta = +i; pintarVentana(); return; }
  if (k==='leerlic'){ leerLicencia(vent); return; }
  if (k==='instalar'){ empezarInstalacion(); return; }
  if (k==='steam'){ const id = vent.id; cerrarVentana(); pedirSteam('instalar', id, 'Abriendo la instalación en Steam…'); return; }
  if (k==='cancelar'){ cancelarDescarga(); return; }
  if (k==='energia'){ const t = vent.tipo; cerrarVentana(); energia(t); return; }
  if (k==='entrar') iniciarSesion();
});

/* Instalar */
const PORQUE = {
  proton:'Es un juego de Windows y necesita Proton, que todavía no está en este PC. Esta vez tiene que prepararlo Steam; después, los juegos de Windows se instalarán desde aquí.',
  licencia:'Este juego tiene su propia licencia, y es Steam quien debe mostrártela para que la aceptes.',
  datos:'No encuentro en este PC los datos de instalación de este juego. Suele pasar con un juego recién comprado mientras Steam está cerrado: ábrelo un momento y vuelve a intentarlo, o instálalo desde su ventana.',
  steam:'Steam no aceptó la instalación desde el launcher. No se ha quedado nada a medias: puedes hacerla en su ventana.'
};
const FALLO = {jugando:'Hay un juego abierto. Ciérralo antes de instalar otro, porque Steam puede tener que reiniciarse.', espacio:'No hay espacio suficiente en esa unidad.', disco:'No se pudo escribir en esa carpeta de Steam.', ya:'Este juego ya se está instalando.', ocupado:'Todavía se está preparando otra descarga. Espera a que empiece.', cancelado:''};
const FALLOC = {jugandoC:'Hay un juego abierto. Ciérralo antes de cancelar, porque Steam tiene que reiniciarse.', steamC:'Steam no se cerró, así que la descarga sigue como estaba.', completo:'El juego ya terminó de instalarse.', ocupado:'Espera a que termine de prepararse la otra descarga.', disco:'No se pudo borrar la descarga del disco.'};
async function abrirInstalar(g){
  if (S.filter==='library' && !S.det && !S.view) openDet();
  const p = await window.launcher.instalacion(g.id).catch(() => null); if (S.cmodal || current().id!==g.id) return;
  if (!p || p.yaEsta){ pedirSteam('instalar', g.id, 'Abriendo la instalación en Steam…'); return; }
  let c = 0; p.carpetas.forEach((x,i) => { if (p.carpetas[c].libre<p.tam && x.libre>p.carpetas[c].libre) c = i; });
  abrirVentana({tipo:'instalar', id:g.id, p, carpeta:c, esc:false, menu:false, error:'', volver:S.det ? '#det [data-dn="play"]' : '#actions .btn'});
}
function vInstalar(){
  const {p, id, carpeta, error} = vent, g = GAMES.find(x => x.id===id) || NULO, cab = p.motivo, c = p.carpetas[carpeta], cabe = !c || !p.tam || c.libre>=p.tam;
  const marca = (k, t) => `<button class="wck" role="checkbox" aria-checked="${vent[k]}" data-w="${k}"><i aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg></i>${t}</button>`;
  const tam = p.tam ? `Ocupa ${gb(p.tam)} GB${p.bajada ? ` · Descarga de ${gb(p.bajada)} GB` : ''}` : '';
  return `<div class="whd"><img src="${cabDe(id)}" alt=""><div><h2>Instalar</h2><b>${g.title}</b>${tam ? `<span>${tam}</span>` : ''}</div></div>`
    + (cab ? `<p class="wp">${cab==='licencia' && enlaceE==='listo' ? 'Este juego tiene su propia licencia. Léela y acéptala para poder instalarlo.' : PORQUE[cab]}</p>` : `<div class="wcks">${marca('esc','Crear acceso directo en el escritorio')}${marca('menu','Crear acceso directo en el menú de aplicaciones')}</div>
      <p class="wt">Instalar en</p><div class="wds" role="radiogroup" aria-label="Instalar en">${p.carpetas.map((x,i) => { const u = x.total ? (1-x.libre/x.total)*100 : 0, n = x.total ? p.tam/x.total*100 : 0; return `<button class="wd ${i===carpeta ? 'on' : ''}" role="radio" aria-checked="${i===carpeta}" data-w="en:${i}"><span><b>${escA(x.nombre)}</b><em>${gb(x.libre)} GB libres</em></span><i><u style="width:${u}%"></u><s style="width:${Math.min(n, 100-u)}%"></s></i></button>`; }).join('')}</div>
      <p class="wn ${error || !cabe ? 'mal' : ''}">${error ? FALLO[error] || error : !cabe ? FALLO.espacio : p.abierto ? 'Steam lo descarga en segundo plano. Puede reiniciarse un momento, sin salir de aquí.' : 'Steam se abrirá en segundo plano para descargarlo, sin salir de aquí.'}</p>`)
    + `<div class="wb">${cab==='licencia' && enlaceE==='listo' ? '<button class="btn primary" data-w="leerlic">Leer las condiciones</button>' : cab ? '<button class="btn primary" data-w="steam">Continuar en Steam</button>' : `<button class="btn primary" data-w="instalar" ${cabe ? '' : 'disabled'}>Instalar</button>`}<button class="btn" data-w="no">Cancelar</button></div>`;
}
async function empezarInstalacion(){
  const v = vent, g = GAMES.find(x => x.id===v.id) || NULO; cerrarVentana(); vtoast(`Preparando la descarga de ${g.title}…`);
  const r = await window.launcher.instalar(v.id, {carpeta:v.carpeta, escritorio:v.esc, menu:v.menu, licencia:!!v.lic}).catch(() => ({ok:false, error:'steam'}));
  if (r.ok || r.error==='cancelado') return;                   /* el comienzo lo anuncia avisosDescarga */
  /* Si se sigue en el mismo juego vuelve la ventana con el motivo; si no, basta con un aviso */
  const m = PORQUE[r.error] || FALLO[r.error] || PORQUE.steam;
  if (S.cmodal || S.view || S.tro || boot || current().id!==v.id){ vtoast(`${g.title}: ${m}`); return; }
  abrirVentana({...v, error:FALLO[r.error] ? r.error : '', p:{...v.p, motivo:FALLO[r.error] ? '' : PORQUE[r.error] ? r.error : 'steam'}});
}

/* Cancelar una descarga: siempre con confirmación, porque se borra lo ya descargado */
function pedirCancelar(id, volver){
  const x = st(id); if (x.status!=='installing' || enCancelacion(id)) return; if (x.fase==='instalando'){ vtoast('Ya se ha descargado y se está instalando: termina en un momento.'); return; }
  abrirVentana({tipo:'cancelar', id, volver});
}
function vCancelar(){
  const id = vent.id, g = GAMES.find(x => x.id===id) || NULO, x = st(id), d = dlDatos(x);
  return `<div class="whd"><img src="${cabDe(id)}" alt=""><div><h2>¿Cancelar la descarga?</h2><b>${g.title}</b>${d.gb ? `<span>Llevas ${d.gb} (${d.pc})</span>` : ''}</div></div>
    <p class="wp">Se borrará lo que ya se ha descargado. Steam se reiniciará en segundo plano y las demás descargas seguirán solas.</p>
    <div class="wb"><button class="btn primary" data-w="no">Seguir descargando</button><button class="btn" data-w="cancelar">Cancelar descarga</button></div>`;
}
async function cancelarDescarga(){
  const id = vent.id, g = GAMES.find(x => x.id===id) || NULO; cancelando.add(id); Object.assign(st(id), {fase:'cancelando', vel:0}); cerrarVentana(); render(); vtoast(`Cancelando la descarga de ${g.title}…`);
  const r = await window.launcher.cancelar(id).catch(() => ({ok:false, error:'steamC'}));
  cancelando.delete(id); terminarCancelacion(id, r.ok);
  if (r.ok){ if (S.bajando) delete S.bajando[id]; vtoast(`Descarga de ${g.title} cancelada.`); save(); } else vtoast(FALLOC[r.error] || FALLOC.steamC);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nc]'); if (!b) return; S.nmenu = false; renderNotif(); pedirCancelar(b.dataset.nc, '#nbtn'); });
/* Avisos al empezar y al terminar cada descarga. S.bajando recuerda las que están en marcha, también si se cierra el launcher */
function avisosDescarga(juegos, datos, callado){
  const b = datos.bajando = datos.bajando || {}, hay = new Map(juegos.map(g => [g.id, g]));
  const decir = (g, m, t) => { avisar(g.id, m, datos); if (callado) return; vtoast(t); window.launcher.notificar(limpio(g.name), m); };
  for (const g of juegos) if (!g.fuera && !g.installed && !b[g.id] && (g.progress>0 || g.bajado>0 || g.fase==='descargando')){ b[g.id] = 1; decir(g, 'Descarga iniciada', `${limpio(g.name)}: descarga iniciada.`); }
  for (const id of Object.keys(b)){
    const g = hay.get(id); if (g && !g.fuera && !g.installed) continue; delete b[id];
    if (g && g.installed){ (datos.bajados = datos.bajados || {})[id] = Date.now(); if (!callado) SND.play('done'); decir(g, 'Descarga completada', `${limpio(g.name)} está listo para jugar.`); }
  }
}

/* ===== Lista de deseos: se cambia en Steam con la sesión de la tienda ===== */
let sesionT = false, deseando = false;
function vSesion(){
  return `<div class="wses"><h2>Inicia sesión en Steam</h2><p class="wp">${vent.motivo==='carrito' ? 'Tu clave de la API solo permite leer. Para usar tu carrito y saber qué contenido tienes, Steam pide la sesión de tu cuenta.' : vent.motivo==='familia' ? 'La clave de la API no da acceso a los juegos de tu grupo familiar: Steam los entrega solo con la sesión de tu cuenta.' : 'Tu clave de la API solo permite leer. Para cambiar tu lista de deseos, Steam pide la sesión de tu cuenta.'}</p><p class="wp">Se abrirá la página oficial de Steam en una ventana aparte; puedes entrar con el código QR de la app móvil. El launcher no lee ni guarda tu contraseña, y puedes cerrar esta sesión cuando quieras en Ajustes › Cuenta.</p><p class="wn mal">${vent.error || ''}</p></div>
    <div class="wb"><button class="btn primary" data-w="entrar" ${vent.va ? 'disabled' : ''}>${vent.va ? 'Esperando a Steam…' : 'Iniciar sesión'}</button><button class="btn" data-w="no">Ahora no</button></div>`;
}
const MALS = {otra:'Has entrado con una cuenta distinta de la que usa este launcher. Entra con la misma.', red:'No hay conexión con Steam.', cancelado:'', abierta:''};
async function iniciarSesion(){
  const v = vent; v.va = true; v.error = ''; pintarVentana();
  const r = await window.launcher.entrar().catch(() => ({ok:false, error:'red'})); v.va = false; sesionT = r.ok || sesionT;
  if (vent!==v){ if (r.ok && !FAM.size) reintentarFamilia(); if (r.ok) vtoast('Sesión iniciada en la tienda de Steam.'); if (S.view==='settings') panelUsuario(); return; }
  if (!r.ok){ v.error = MALS[r.error] ?? MALS.red; pintarVentana(); const b = $('cmodal').querySelector('[data-w="entrar"]'); if (b) b.focus({preventScroll:true}); return; }
  if (!FAM.size) reintentarFamilia();                           /* los juegos de la familia se están leyendo: se dice en pantalla */
  cerrarVentana(); vtoast('Sesión iniciada en la tienda de Steam.'); if (S.view==='settings') panelUsuario(); if (v.id) cambiarDeseo(v.id, v.poner); if (v.orden) guardarOrden(v.orden); if (v.luego) v.luego();
  if (v.motivo==='familia') vtoast('Leyendo los juegos de tu grupo familiar…');
}
async function cambiarDeseo(id, poner = !wish(id)){
  if (!APIS.conectada){ vtoast('Conecta tu cuenta en Ajustes › Cuenta para usar tu lista de deseos.'); return; }
  if (deseando) return; deseando = true;
  const poner2 = on => { APIS.deseos = (APIS.deseos || []).filter(x => x!==id).concat(on ? [id] : []); pintarTienda(); };
  poner2(poner);                                               /* la estrella responde al instante y se corrige si Steam dice que no */
  const r = await window.launcher.deseo(id, poner).catch(() => ({ok:false, error:'red'})); deseando = false;
  if (r.ok){ sesionT = true; vtoast(poner ? 'Añadido a tu lista de deseos de Steam.' : 'Quitado de tu lista de deseos de Steam.'); return; }
  poner2(!poner);
  if (r.error==='sesion'){ sesionT = false; if (!S.cmodal) abrirVentana({tipo:'sesion', id, poner, volver:'#view [data-k="wish"]'}); return; }
  vtoast(r.error==='red' ? 'No hay conexión con Steam. Tu lista no ha cambiado.' : 'Steam no aceptó el cambio. Tu lista no ha cambiado.');
}

/* ===== Ajustes › Actualizaciones =====
   El launcher no se publica todavía en internet: se busca en Descargas un instalador más nuevo (src/main/actualizar.js) */
const ACT = {va:false, hay:null, visto:false, error:'', lista:''};
const NOACT = {carpeta:'No se pudo leer la carpeta Descargas.', permiso:'No se dio permiso para instalarla. El launcher sigue como estaba.', pkexec:'Este sistema no tiene la ventana de permisos necesaria. Instálala desde la terminal.', apt:'El sistema no pudo instalarla. Prueba desde la terminal.', archivo:'Ese instalador ya no está en Descargas o no es del launcher.', desarrollo:'Esta copia no está instalada en el sistema, así que no se puede actualizar desde aquí.', ya:'Ya se está instalando.'};
function panelAct(){
  const h = ACT.hay, f = h && h.t ? fechaN(h.t/1000) : '';
  return `<h2>Actualizaciones</h2><p class="lead">Versión instalada: ${VERSION}</p>`
    + (ACT.lista ? vrow(`Versión ${ACT.lista} instalada`, enJuego ? 'Se usará la próxima vez que abras el launcher. Con un juego abierto no se puede reiniciar.' : 'Reinicia el launcher para empezar a usarla.', enJuego ? '' : vbtn('actrei','Reiniciar'))
      : h ? vrow(`Versión ${h.version} disponible`, ACT.va==='instala' ? 'Instalando… El sistema te pide la contraseña en su propia ventana.' : `${escA(h.archivo)}${f ? ' · '+f : ''}`, ACT.va==='instala' ? '<span class="vval">Instalando…</span>' : vbtn('actponer','Actualizar')) : '')
    + vrow('Buscar actualizaciones', ACT.va==='busca' ? 'Buscando…' : ACT.error ? NOACT[ACT.error] || NOACT.apt : ACT.visto && !h ? 'No hay ninguna versión más nueva en tu carpeta Descargas.' : 'Busca en tu carpeta Descargas un instalador más nuevo que la versión actual. El launcher todavía no se publica en internet, así que no hay un servidor en el que mirar.', vbtn('actbuscar','Buscar'));
}
const pintarAct = () => { if (S.view==='settings' && S.sec==='act') renderPanel(); };
async function buscarAct(){ if (ACT.va) return; ACT.va = 'busca'; ACT.error = ''; pintarAct(); const r = await window.launcher.actualizar('buscar').catch(() => ({ok:false, error:'carpeta'})); ACT.va = false; ACT.visto = true; ACT.hay = r.ok ? r.hay : null; ACT.error = r.ok ? '' : r.error; pintarAct(); if (ACT.hay){ const b = document.querySelector('#view [data-k="actponer"]'); if (b) b.focus({preventScroll:true}); } }
VENTANAS.actual = () => `<div class="wses"><h2>¿Actualizar a la versión ${ACT.hay.version}?</h2><p class="wp">Se instalará ${escA(ACT.hay.archivo)}, de tu carpeta Descargas. El sistema te pedirá tu contraseña en su propia ventana; el launcher no la ve.</p><p class="wp">Tus juegos, colecciones y ajustes no cambian.</p></div><div class="wb"><button class="btn primary" data-w="actsi">Actualizar</button><button class="btn" data-w="no">Cancelar</button></div>`;
document.addEventListener('click', async e => { const b = vent && vent.tipo==='actual' && e.target.closest && e.target.closest('#cmodal [data-w="actsi"]'); if (!b) return; e.stopImmediatePropagation(); const h = ACT.hay; ACT.va = 'instala'; ACT.error = ''; cerrarVentana(); pintarAct();
  const r = await window.launcher.actualizar('instalar', h.archivo).catch(() => ({ok:false, error:'apt'})); ACT.va = false; if (r.ok){ ACT.lista = r.version; ACT.hay = null; avisoBajo({titulo:`Versión ${r.version} instalada`, texto:'Reinicia el launcher para usarla.', icono:AI(ICA.disco), son:'done'}); } else ACT.error = r.error; pintarAct(); }, true);
async function reiniciarAct(){ saveNow(); if (!await window.launcher.actualizar('reiniciar').catch(() => false)) vtoast(enJuego ? 'Cierra el juego antes de reiniciar el launcher.' : 'Cierra el launcher y vuelve a abrirlo.'); }
