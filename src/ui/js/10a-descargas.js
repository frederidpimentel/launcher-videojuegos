/* ===== Descargas: la barra de la portada, la de la ficha y sus textos. Se actualizan en su sitio, sin redibujar la pantalla ===== */
const FASES = {preparando:tx('Preparando'), descargando:tx('Descargando'), pausa:tx('En pausa'), instalando:tx('Instalando'), cancelando:tx('Cancelando')};
const gb = b => dec((b/1e9).toFixed(b>=1e10 ? 1 : 2));
function dlDatos(x){
  const f = x.fase || 'preparando', p = x.progress || 0, falta = x.vel>0 ? (x.total-x.bajado)/x.vel : 0;
  const t = falta>0 ? (falta<60 ? tx('menos de 1 min') : falta<3600 ? Math.ceil(falta/60)+' min' : `${Math.floor(falta/3600)} h ${Math.floor(falta%3600/60)} min`) : '';
  return {f, p, nom:FASES[f], pc:f==='preparando' || f==='cancelando' ? '' : p+' %', gb:x.total>0 && f!=='preparando' ? `${tx('{0} de {1} GB', gb(x.bajado||0), gb(x.total))}` : '', mas:x.vel>0 && f==='descargando' ? `${tx('{0} MB/s · {1}', dec((x.vel/1e6).toFixed(1)), t)}` : ''};
}
/* Portada: recupera el color de abajo arriba a medida que baja el juego */
const dlPortada = (g, x) => { const d = dlDatos(x); return `<span class="dlc" data-dl="${g.id}" data-fase="${d.f}" style="--p:${d.p}%"><img src="${COVERS[g.id]}" alt=""><span class="dli"><span class="dl-pc">${d.pc}</span><span class="dl-n">${d.nom}</span><i class="dlb"><b></b></i><span class="dl-gb">${d.gb}</span></span></span>`; };
const dlFicha = (id, x) => { const d = dlDatos(x); return `<div class="dlf" data-dl="${id}" data-fase="${d.f}" style="--p:${d.p}%" role="status"><div><span class="dl-n">${d.nom}</span><span class="dl-pc">${d.pc}</span></div><i class="dlb"><b></b></i><div><span class="dl-gb">${d.gb}</span><span class="dl-mas">${d.mas}</span></div></div>`; };
const dlLinea = (id, x) => { const d = dlDatos(x); return `<span data-dl="${id}" class="dl-t">${d.nom} ${d.pc}</span>`; };
/* Descargas que se están cancelando: desde que se confirma hasta que Steam ha terminado, nada cambia en pantalla */
const cancelando = new Set();
const enCancelacion = id => cancelando.has(id) || st(id).fase==='cancelando';
const txtCancelar = id => enCancelacion(id) ? tx('Cancelando…') : tx('Cancelar descarga');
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
  if (k==='steam'){ const id = vent.id; cerrarVentana(); pedirSteam('instalar', id, tx('Abriendo la instalación en Steam…')); return; }
  if (k==='cancelar'){ cancelarDescarga(); return; }
  if (k==='energia'){ const t = vent.tipo; cerrarVentana(); energia(t); return; }
  if (k==='entrar') iniciarSesion();
});

/* Instalar */
const PORQUE = {
  proton:tx('Es un juego de Windows y necesita Proton, que todavía no está en este PC. Esta vez tiene que prepararlo Steam; después, los juegos de Windows se instalarán desde aquí.'),
  licencia:tx('Este juego tiene su propia licencia, y es Steam quien debe mostrártela para que la aceptes.'),
  datos:tx('No encuentro en este PC los datos de instalación de este juego. Suele pasar con un juego recién comprado mientras Steam está cerrado: ábrelo un momento y vuelve a intentarlo, o instálalo desde su ventana.'),
  steam:tx('Steam no aceptó la instalación desde el launcher. No se ha quedado nada a medias: puedes hacerla en su ventana.')
};
const FALLO = {jugando:tx('Hay un juego abierto. Ciérralo antes de instalar otro, porque Steam puede tener que reiniciarse.'), espacio:tx('No hay espacio suficiente en esa unidad.'), disco:tx('No se pudo escribir en esa carpeta de Steam.'), ya:tx('Este juego ya se está instalando.'), ocupado:tx('Todavía se está preparando otra descarga. Espera a que empiece.'), cancelado:''};
const FALLOC = {jugandoC:tx('Hay un juego abierto. Ciérralo antes de cancelar, porque Steam tiene que reiniciarse.'), steamC:tx('Steam no se cerró, así que la descarga sigue como estaba.'), completo:tx('El juego ya terminó de instalarse.'), ocupado:tx('Espera a que termine de prepararse la otra descarga.'), disco:tx('No se pudo borrar la descarga del disco.')};
async function abrirInstalar(g){
  if (S.filter==='library' && !S.det && !S.view) openDet();
  const p = await window.launcher.instalacion(g.id).catch(() => null); if (S.cmodal || current().id!==g.id) return;
  if (!p || p.yaEsta){ pedirSteam('instalar', g.id, tx('Abriendo la instalación en Steam…')); return; }
  let c = 0; p.carpetas.forEach((x,i) => { if (p.carpetas[c].libre<p.tam && x.libre>p.carpetas[c].libre) c = i; });
  abrirVentana({tipo:'instalar', id:g.id, p, carpeta:c, esc:false, menu:false, error:'', volver:S.det ? '#det [data-dn="play"]' : '#actions .btn'});
}
function vInstalar(){
  const {p, id, carpeta, error} = vent, g = GAMES.find(x => x.id===id) || NULO, cab = p.motivo, c = p.carpetas[carpeta], cabe = !c || !p.tam || c.libre>=p.tam;
  const marca = (k, t) => `<button class="wck" role="checkbox" aria-checked="${vent[k]}" data-w="${k}"><i aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.6"/></svg></i>${t}</button>`;
  const tam = p.tam ? `${tx('Ocupa {0} GB', gb(p.tam))}${p.bajada ? ` ${tx('· Descarga de {0} GB', gb(p.bajada))}` : ''}` : '';
  return `<div class="whd"><img src="${cabDe(id)}" alt=""><div><h2>${tx('Instalar')}</h2><b>${g.title}</b>${tam ? `<span>${tam}</span>` : ''}</div></div>`
    + (cab ? `<p class="wp">${cab==='licencia' && enlaceE==='listo' ? tx('Este juego tiene su propia licencia. Léela y acéptala para poder instalarlo.') : PORQUE[cab]}</p>` : `<div class="wcks">${marca('esc',tx('Crear acceso directo en el escritorio'))}${marca('menu',tx('Crear acceso directo en el menú de aplicaciones'))}</div>
      <p class="wt">${tx('Instalar en')}</p><div class="wds" role="radiogroup" aria-label="${tx('Instalar en')}">${p.carpetas.map((x,i) => { const u = x.total ? (1-x.libre/x.total)*100 : 0, n = x.total ? p.tam/x.total*100 : 0; return `<button class="wd ${i===carpeta ? 'on' : ''}" role="radio" aria-checked="${i===carpeta}" data-w="en:${i}"><span><b>${escA(x.nombre)}</b><em>${tx('{0} GB libres', gb(x.libre))}</em></span><i><u style="width:${u}%"></u><s style="width:${Math.min(n, 100-u)}%"></s></i></button>`; }).join('')}</div>
      <p class="wn ${error || !cabe ? 'mal' : ''}">${error ? FALLO[error] || error : !cabe ? FALLO.espacio : p.abierto ? tx('Steam lo descarga en segundo plano. Puede reiniciarse un momento, sin salir de aquí.') : tx('Steam se abrirá en segundo plano para descargarlo, sin salir de aquí.')}</p>`)
    + `<div class="wb">${cab==='licencia' && enlaceE==='listo' ? `<button class="btn primary" data-w="leerlic">${tx('Leer las condiciones')}</button>` : cab ? `<button class="btn primary" data-w="steam">${tx('Continuar en Steam')}</button>` : `<button class="btn primary" data-w="instalar" ${cabe ? '' : 'disabled'}>${tx('Instalar')}</button>`}<button class="btn" data-w="no">${tx('Cancelar')}</button></div>`;
}
async function empezarInstalacion(){
  const v = vent, g = GAMES.find(x => x.id===v.id) || NULO; cerrarVentana(); vtoast(`${tx('Preparando la descarga de {0}…', g.title)}`);
  const r = await window.launcher.instalar(v.id, {carpeta:v.carpeta, escritorio:v.esc, menu:v.menu, licencia:!!v.lic}).catch(() => ({ok:false, error:'steam'}));
  if (r.ok || r.error==='cancelado') return;                   /* el comienzo lo anuncia avisosDescarga */
  /* Si se sigue en el mismo juego vuelve la ventana con el motivo; si no, basta con un aviso */
  const m = PORQUE[r.error] || FALLO[r.error] || PORQUE.steam;
  if (S.cmodal || S.view || S.tro || boot || current().id!==v.id){ vtoast(`${g.title}: ${m}`); return; }
  abrirVentana({...v, error:FALLO[r.error] ? r.error : '', p:{...v.p, motivo:FALLO[r.error] ? '' : PORQUE[r.error] ? r.error : 'steam'}});
}

/* Cancelar una descarga: siempre con confirmación, porque se borra lo ya descargado */
function pedirCancelar(id, volver){
  const x = st(id); if (x.status!=='installing' || enCancelacion(id)) return; if (x.fase==='instalando'){ vtoast(tx('Ya se ha descargado y se está instalando: termina en un momento.')); return; }
  abrirVentana({tipo:'cancelar', id, volver});
}
function vCancelar(){
  const id = vent.id, g = GAMES.find(x => x.id===id) || NULO, x = st(id), d = dlDatos(x);
  return `<div class="whd"><img src="${cabDe(id)}" alt=""><div><h2>${tx('¿Cancelar la descarga?')}</h2><b>${g.title}</b>${d.gb ? `<span>${tx('Llevas {0} ({1})', d.gb, d.pc)}</span>` : ''}</div></div>
    <p class="wp">${tx('Se borrará lo que ya se ha descargado. Steam se reiniciará en segundo plano y las demás descargas seguirán solas.')}</p>
    <div class="wb"><button class="btn primary" data-w="no">${tx('Seguir descargando')}</button><button class="btn" data-w="cancelar">${tx('Cancelar descarga')}</button></div>`;
}
async function cancelarDescarga(){
  const id = vent.id, g = GAMES.find(x => x.id===id) || NULO; cancelando.add(id); Object.assign(st(id), {fase:'cancelando', vel:0}); cerrarVentana(); render(); vtoast(`${tx('Cancelando la descarga de {0}…', g.title)}`);
  const r = await window.launcher.cancelar(id).catch(() => ({ok:false, error:'steamC'}));
  cancelando.delete(id); terminarCancelacion(id, r.ok);
  if (r.ok){ if (S.bajando) delete S.bajando[id]; vtoast(`${tx('Descarga de {0} cancelada.', g.title)}`); save(); } else vtoast(FALLOC[r.error] || FALLOC.steamC);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nc]'); if (!b) return; S.nmenu = false; renderNotif(); pedirCancelar(b.dataset.nc, '#nbtn'); });
/* Avisos al empezar y al terminar cada descarga. S.bajando recuerda las que están en marcha, también si se cierra el launcher */
function avisosDescarga(juegos, datos, callado){
  const b = datos.bajando = datos.bajando || {}, hay = new Map(juegos.map(g => [g.id, g]));
  const decir = (g, m, t) => { avisar(g.id, m, datos); if (callado) return; vtoast(t); window.launcher.notificar(limpio(g.name), m); };
  for (const g of juegos) if (!g.fuera && !g.installed && !b[g.id] && (g.progress>0 || g.bajado>0 || g.fase==='descargando')){ b[g.id] = 1; decir(g, tx('Descarga iniciada'), tx('{0}: descarga iniciada.', limpio(g.name))); }
  for (const id of Object.keys(b)){
    const g = hay.get(id); if (g && !g.fuera && !g.installed) continue; delete b[id];
    if (g && g.installed){ (datos.bajados = datos.bajados || {})[id] = Date.now(); if (!callado) SND.play('done'); decir(g, tx('Descarga completada'), `${tx('{0} está listo para jugar.', limpio(g.name))}`); }
  }
}

/* ===== Lista de deseos: se cambia en Steam con la sesión de la tienda ===== */
let sesionT = false, deseando = false;
function vSesion(){
  return `<div class="wses"><h2>${tx('Inicia sesión en Steam')}</h2><p class="wp">${vent.motivo==='carrito' ? tx('Tu clave de la API solo permite leer. Para usar tu carrito y saber qué contenido tienes, Steam pide la sesión de tu cuenta.') : vent.motivo==='familia' ? tx('La clave de la API no da acceso a los juegos de tu grupo familiar: Steam los entrega solo con la sesión de tu cuenta.') : tx('Tu clave de la API solo permite leer. Para cambiar tu lista de deseos, Steam pide la sesión de tu cuenta.')}</p><p class="wp">${tx('Se abrirá la página oficial de Steam en una ventana aparte; puedes entrar con el código QR de la app móvil. El launcher no lee ni guarda tu contraseña, y puedes cerrar esta sesión cuando quieras en Ajustes › Cuenta.')}</p><p class="wn mal">${vent.error || ''}</p></div>
    <div class="wb"><button class="btn primary" data-w="entrar" ${vent.va ? 'disabled' : ''}>${vent.va ? tx('Esperando a Steam…') : tx('Iniciar sesión')}</button><button class="btn" data-w="no">${tx('Ahora no')}</button></div>`;
}
const MALS = {otra:tx('Has entrado con una cuenta distinta de la que usa este launcher. Entra con la misma.'), red:tx('No hay conexión con Steam.'), cancelado:'', abierta:''};
async function iniciarSesion(){
  const v = vent; v.va = true; v.error = ''; pintarVentana();
  const r = await window.launcher.entrar().catch(() => ({ok:false, error:'red'})); v.va = false; sesionT = r.ok || sesionT;
  if (vent!==v){ if (r.ok && !FAM.size) reintentarFamilia(); if (r.ok) vtoast(tx('Sesión iniciada en la tienda de Steam.')); if (S.view==='settings') panelUsuario(); return; }
  if (!r.ok){ v.error = MALS[r.error] ?? MALS.red; pintarVentana(); const b = $('cmodal').querySelector('[data-w="entrar"]'); if (b) b.focus({preventScroll:true}); return; }
  if (!FAM.size) reintentarFamilia();                           /* los juegos de la familia se están leyendo: se dice en pantalla */
  cerrarVentana(); vtoast(tx('Sesión iniciada en la tienda de Steam.')); if (S.view==='settings') panelUsuario(); if (v.id) cambiarDeseo(v.id, v.poner); if (v.orden) guardarOrden(v.orden); if (v.luego) v.luego();
  if (v.motivo==='familia') vtoast(tx('Leyendo los juegos de tu grupo familiar…'));
}
async function cambiarDeseo(id, poner = !wish(id)){
  if (!APIS.conectada){ vtoast(tx('Conecta tu cuenta en Ajustes › Cuenta para usar tu lista de deseos.')); return; }
  if (deseando) return; deseando = true;
  const poner2 = on => { APIS.deseos = (APIS.deseos || []).filter(x => x!==id).concat(on ? [id] : []); pintarTienda(); };
  poner2(poner);                                               /* la estrella responde al instante y se corrige si Steam dice que no */
  const r = await window.launcher.deseo(id, poner).catch(() => ({ok:false, error:'red'})); deseando = false;
  if (r.ok){ sesionT = true; vtoast(poner ? tx('Añadido a tu lista de deseos de Steam.') : tx('Quitado de tu lista de deseos de Steam.')); return; }
  poner2(!poner);
  if (r.error==='sesion'){ sesionT = false; if (!S.cmodal) abrirVentana({tipo:'sesion', id, poner, volver:'#view [data-k="wish"]'}); return; }
  vtoast(r.error==='red' ? tx('No hay conexión con Steam. Tu lista no ha cambiado.') : tx('Steam no aceptó el cambio. Tu lista no ha cambiado.'));
}

/* ===== Ajustes › Actualizaciones =====
   Las versiones salen en GitHub y se buscan solas (src/main/actualizar.js); aquí se ve en qué punto está y se termina de poner */
let ACT = {version:'', tipo:'', fase:'', pc:0, hay:'', bajada:false, lista:'', error:'', visto:false}; const avisadas = new Set();
const NOACT = {red:tx('No se pudo consultar GitHub. Comprueba la conexión y vuelve a buscar.'), limite:tx('GitHub ha recibido demasiadas consultas desde esta red. Prueba dentro de una hora.'), incompleta:tx('La versión nueva todavía se está publicando. Prueba dentro de unos minutos.'), huella:tx('La descarga llegó dañada y se ha descartado. Vuelve a buscar.'), espacio:tx('No hay espacio suficiente para descargarla.'),
  carpeta:tx('No se puede escribir en la carpeta del AppImage. Muévelo a tu carpeta personal y vuelve a abrirlo.'), movido:tx('El AppImage ya no está donde se abrió. Cierra el launcher y ábrelo desde su sitio nuevo.'), permiso:tx('No se dio permiso para instalarla. El launcher sigue como estaba.'), pkexec:tx('Este sistema no tiene la ventana de permisos necesaria. Instálala desde la terminal.'), apt:tx('El sistema no pudo instalarla. Prueba desde la terminal.'), archivo:tx('El instalador descargado ya no sirve. Vuelve a buscar.'), desarrollo:tx('Esta copia no está instalada en el sistema, así que no se puede actualizar desde aquí.'), ya:tx('Ya se está instalando.')};
const formatoT = () => ACT.tipo==='appimage' ? ' · AppImage' : ACT.tipo==='deb' ? ' · DEB' : '';
function panelAct(){
  const a = ACT, mb = a.tam ? ` · ${Math.round(a.tam/1e6)} MB` : '';
  return `<h2>${tx('Actualizaciones')}</h2><p class="lead">${tx('Versión instalada: {0}', VERSION)}${formatoT()}</p>`
    + (a.lista ? vrow(tx('Versión {0} instalada', a.lista), enJuego ? tx('Se usará la próxima vez que abras el launcher. Con un juego abierto no se puede reiniciar.') : tx('Reinicia el launcher para empezar a usarla.'), enJuego ? '' : vbtn('actrei',tx('Reiniciar')))
      : a.fase==='baja' ? vrow(tx('Versión {0} disponible', a.hay), tx('Descargando…') + mb, `<span class="vval">${a.pc} %</span>`)
      : a.fase==='instala' ? vrow(tx('Versión {0} disponible', a.hay), tx('Instalando… El sistema te pide la contraseña en su propia ventana.'), `<span class="vval">${tx('Instalando…')}</span>`)
      : a.bajada ? vrow(tx('Versión {0} disponible', a.hay), tx('Ya está descargada. Tus juegos, colecciones, ajustes y trofeos no cambian.'), vbtn('actponer',tx('Actualizar')))
      : a.hay && !a.tipo ? vrow(tx('Versión {0} disponible', a.hay), NOACT.desarrollo, '') : '')
    + vrow(tx('Buscar actualizaciones'), a.fase==='busca' ? tx('Buscando…') : a.error ? NOACT[a.error] || NOACT.red : a.visto && !a.hay && !a.lista ? tx('Tienes la última versión.') : tx('El launcher las busca solo en GitHub al abrirse y cada pocas horas, nunca con un juego en marcha.'), a.fase ? '' : vbtn('actbuscar',tx('Buscar')));
}
const pintarAct = () => { if (S.view==='settings' && (S.sec==='act' || S.sec==='sys')) renderPanel(); };
/* Se avisa una vez por versión, en el menú: nunca durante una partida ni en la entrada */
function avisarAct(){
  const v = ACT.lista || (ACT.bajada ? ACT.hay : ''); if (!v || avisadas.has(v)) return; if (boot || enJuego || lanz || abriendo){ clearTimeout(avisarAct.t); avisarAct.t = setTimeout(avisarAct, 3000); return; } avisadas.add(v);
  avisoBajo({titulo:ACT.lista ? tx('Versión {0} instalada', v) : tx('Versión {0} disponible', v), texto:ACT.lista ? tx('Se usará la próxima vez que abras el launcher.') : tx('Instálala en Ajustes › Actualizaciones.'), icono:AI(ICA.disco), son:'done'});
}
function ponerAct(e){ const f = ACT.fase; ACT = e; if (f!==e.fase || e.fase==='baja') pintarAct(); avisarAct(); }
window.launcher.alVersion(ponerAct); window.launcher.actualizar('estado').then(e => { if (e && 'fase' in e) ponerAct(e); }).catch(() => {});
async function buscarAct(){ if (ACT.fase) return; const e = await window.launcher.actualizar('buscar').catch(() => null); if (e && 'fase' in e) ponerAct(e); pintarAct(); const b = S.view==='settings' && S.sec==='act' && document.querySelector('#view [data-k="actponer"],#view [data-k="actrei"]'); if (b) b.focus({preventScroll:true}); }
VENTANAS.actual = () => `<div class="wses"><h2>${tx('¿Actualizar a la versión {0}?', ACT.hay)}</h2><p class="wp">${tx('El sistema te pedirá tu contraseña en su propia ventana; el launcher no la ve.')}</p><p class="wp">${tx('Tus juegos, colecciones, ajustes y trofeos no cambian.')}</p></div><div class="wb"><button class="btn primary" data-w="actsi">${tx('Actualizar')}</button><button class="btn" data-w="no">${tx('Cancelar')}</button></div>`;
document.addEventListener('click', async e => { const b = vent && vent.tipo==='actual' && e.target.closest && e.target.closest('#cmodal [data-w="actsi"]'); if (!b) return; e.stopImmediatePropagation(); cerrarVentana(); await window.launcher.actualizar('instalar').catch(() => null); pintarAct(); }, true);
async function reiniciarAct(){ saveNow(); if (!await window.launcher.actualizar('reiniciar').catch(() => false)) vtoast(enJuego ? tx('Cierra el juego antes de reiniciar el launcher.') : tx('Cierra el launcher y vuelve a abrirlo.')); }
