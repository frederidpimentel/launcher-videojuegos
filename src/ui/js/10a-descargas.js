/* ===== Descargas: la barra de la portada, la de la ficha y sus textos. Se actualizan en su sitio, sin redibujar la pantalla ===== */
const FASES = {preparando:'Preparando', descargando:'Descargando', pausa:'En pausa', instalando:'Instalando'};
const gb = b => (b/1e9).toFixed(b>=1e10 ? 1 : 2).replace('.', ',');
function dlDatos(x){
  const f = x.fase || 'preparando', p = x.progress || 0, falta = x.vel>0 ? (x.total-x.bajado)/x.vel : 0;
  const t = falta>0 ? (falta<60 ? 'menos de 1 min' : falta<3600 ? Math.ceil(falta/60)+' min' : `${Math.floor(falta/3600)} h ${Math.floor(falta%3600/60)} min`) : '';
  return {f, p, nom:FASES[f], pc:f==='preparando' ? '' : p+' %', gb:x.total>0 && f!=='preparando' ? `${gb(x.bajado||0)} de ${gb(x.total)} GB` : '', mas:x.vel>0 && f==='descargando' ? `${(x.vel/1e6).toFixed(1).replace('.', ',')} MB/s · ${t}` : ''};
}
/* Portada: recupera el color de abajo arriba a medida que baja el juego */
const dlPortada = (g, x) => { const d = dlDatos(x); return `<span class="dlc" data-dl="${g.id}" data-fase="${d.f}" style="--p:${d.p}%"><img src="${COVERS[g.id]}" alt=""><span class="dli"><span class="dl-pc">${d.pc}</span><span class="dl-n">${d.nom}</span><i class="dlb"><b></b></i><span class="dl-gb">${d.gb}</span></span></span>`; };
const dlFicha = (id, x) => { const d = dlDatos(x); return `<div class="dlf" data-dl="${id}" data-fase="${d.f}" style="--p:${d.p}%" role="status"><div><span class="dl-n">${d.nom}</span><span class="dl-pc">${d.pc}</span></div><i class="dlb"><b></b></i><div><span class="dl-gb">${d.gb}</span><span class="dl-mas">${d.mas}</span></div></div>`; };
const dlLinea = (id, x) => { const d = dlDatos(x); return `<span data-dl="${id}" class="dl-t">${d.nom} ${d.pc}</span>`; };
function pintarDescargas(){
  document.querySelectorAll('[data-dl]').forEach(e => {
    const x = st(e.dataset.dl); if (x.status!=='installing') return; const d = dlDatos(x), pon = (c, t) => { const q = e.querySelector(c); if (q && q.textContent!==t) q.textContent = t; };
    if (e.classList.contains('dl-t')){ e.textContent = `${d.nom} ${d.pc}`; return; }
    e.dataset.fase = d.f; e.style.setProperty('--p', d.p+'%'); pon('.dl-pc', d.pc); pon('.dl-n', d.nom); pon('.dl-gb', d.gb); pon('.dl-mas', d.mas);
  });
}

/* ===== Ventanas propias (instalar, iniciar sesión). Comparten sitio y manejo con la de cambiar portada ===== */
let vent = null;   /* {tipo, id, volver, …} */
function abrirVentana(v){ vent = v; S.cmodal = true; S.nmenu = false; renderNotif(); pintarVentana(); const f = $('cmodal').querySelector('.btn.primary:not(:disabled)') || $('cmodal').querySelector('.btn'); if (f) f.focus({preventScroll:true}); }
function cerrarVentana(){
  const v = vent; vent = null; S.cmodal = false; const m = $('cmodal'); m.hidden = true; m.innerHTML = '';
  if (S.det) renderDet(); const b = v.volver && document.querySelector(v.volver) || (S.filter==='library' && !S.view ? $('row').querySelector('.tile.sel') : null) || document.querySelector('.nav .on'); if (b) b.focus({preventScroll:true});
}
function pintarVentana(){
  let m = $('cmodal'); if (!m){ m = document.createElement('div'); m.id = 'cmodal'; m.className = 'cmodal'; document.body.appendChild(m); }
  const k = m.contains(document.activeElement) ? document.activeElement.dataset.w : ''; m.hidden = false;
  m.innerHTML = `<div class="cback" data-w="no"></div><div class="cdlg wdlg" role="dialog" aria-modal="true">${vent.tipo==='instalar' ? vInstalar() : vSesion()}</div>`;
  const f = k && m.querySelector(`[data-w="${k}"]`); if (f) f.focus({preventScroll:true});
}
document.addEventListener('click', e => { const b = vent && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const [k, i] = b.dataset.w.split(':');
  if (k==='no'){ cerrarVentana(); return; }
  if (k==='esc' || k==='menu'){ vent[k] = !vent[k]; pintarVentana(); return; }
  if (k==='en'){ vent.carpeta = +i; pintarVentana(); return; }
  if (k==='instalar'){ empezarInstalacion(); return; }
  if (k==='steam'){ const id = vent.id; cerrarVentana(); pedirSteam('instalar', id, 'Abriendo la instalación en Steam…'); return; }
  if (k==='entrar') iniciarSesion();
});

/* Instalar */
const PORQUE = {
  proton:'Es un juego de Windows y necesita Proton, que todavía no está en este PC. Esta vez tiene que prepararlo Steam; después, los juegos de Windows se instalarán desde aquí.',
  licencia:'Este juego tiene su propia licencia, y es Steam quien debe mostrártela para que la aceptes.',
  datos:'Steam todavía no tiene en este PC los datos de instalación de este juego, así que hay que empezar desde su ventana.',
  steam:'Steam no aceptó la instalación desde el launcher. No se ha quedado nada a medias: puedes hacerla en su ventana.'
};
const FALLO = {jugando:'Hay un juego abierto. Ciérralo antes de instalar otro, porque Steam puede tener que reiniciarse.', espacio:'No hay espacio suficiente en esa unidad.', disco:'No se pudo escribir en esa carpeta de Steam.', ya:'Este juego ya se está instalando.', ocupado:'Todavía se está preparando otra instalación. Espera a que empiece.'};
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
  return `<div class="whd"><img src="arte/${id}/cabecera" alt=""><div><h2>Instalar</h2><b>${g.title}</b>${tam ? `<span>${tam}</span>` : ''}</div></div>`
    + (cab ? `<p class="wp">${PORQUE[cab]}</p>` : `<div class="wcks">${marca('esc','Crear acceso directo en el escritorio')}${marca('menu','Crear acceso directo en el menú de aplicaciones')}</div>
      <p class="wt">Instalar en</p><div class="wds" role="radiogroup" aria-label="Instalar en">${p.carpetas.map((x,i) => { const u = x.total ? (1-x.libre/x.total)*100 : 0, n = x.total ? p.tam/x.total*100 : 0; return `<button class="wd ${i===carpeta ? 'on' : ''}" role="radio" aria-checked="${i===carpeta}" data-w="en:${i}"><span><b>${escA(x.nombre)}</b><em>${gb(x.libre)} GB libres</em></span><i><u style="width:${u}%"></u><s style="width:${Math.min(n, 100-u)}%"></s></i></button>`; }).join('')}</div>
      <p class="wn ${error || !cabe ? 'mal' : ''}">${error ? FALLO[error] || error : !cabe ? FALLO.espacio : p.abierto ? 'Steam lo descarga en segundo plano. Puede reiniciarse un momento, sin salir de aquí.' : 'Steam se abrirá en segundo plano para descargarlo, sin salir de aquí.'}</p>`)
    + `<div class="wb">${cab ? '<button class="btn primary" data-w="steam">Continuar en Steam</button>' : `<button class="btn primary" data-w="instalar" ${cabe ? '' : 'disabled'}>Instalar</button>`}<button class="btn" data-w="no">Cancelar</button></div>`;
}
async function empezarInstalacion(){
  const v = vent, g = GAMES.find(x => x.id===v.id) || NULO; cerrarVentana(); vtoast(`Preparando la descarga de ${g.title}…`);
  const r = await window.launcher.instalar(v.id, {carpeta:v.carpeta, escritorio:v.esc, menu:v.menu}).catch(() => ({ok:false, error:'steam'}));
  if (r.ok){ vtoast(`${g.title} se está descargando.`); return; }
  /* Si se sigue en el mismo juego vuelve la ventana con el motivo; si no, basta con un aviso */
  const m = PORQUE[r.error] || FALLO[r.error] || PORQUE.steam;
  if (S.cmodal || S.view || S.tro || boot || current().id!==v.id){ vtoast(`${g.title}: ${m}`); return; }
  abrirVentana({...v, error:FALLO[r.error] ? r.error : '', p:{...v.p, motivo:FALLO[r.error] ? '' : PORQUE[r.error] ? r.error : 'steam'}});
}

/* ===== Lista de deseos: se cambia en Steam con la sesión de la tienda ===== */
let sesionT = false, deseando = false;
function vSesion(){
  return `<div class="wses"><h2>Inicia sesión en la tienda de Steam</h2><p class="wp">Tu clave de la API solo permite leer. Para añadir o quitar juegos de tu lista de deseos, Steam pide la sesión de tu cuenta.</p><p class="wp">Se abrirá la página oficial de Steam en una ventana aparte; puedes entrar con el código QR de la app móvil. El launcher no lee ni guarda tu contraseña, y puedes cerrar esta sesión cuando quieras en Ajustes › Cuenta.</p><p class="wn mal">${vent.error || ''}</p></div>
    <div class="wb"><button class="btn primary" data-w="entrar" ${vent.va ? 'disabled' : ''}>${vent.va ? 'Esperando a Steam…' : 'Iniciar sesión'}</button><button class="btn" data-w="no">Ahora no</button></div>`;
}
const MALS = {otra:'Has entrado con una cuenta distinta de la que usa este launcher. Entra con la misma.', red:'No hay conexión con Steam.', cancelado:'', abierta:''};
async function iniciarSesion(){
  const v = vent; v.va = true; v.error = ''; pintarVentana();
  const r = await window.launcher.entrar().catch(() => ({ok:false, error:'red'})); v.va = false; sesionT = r.ok || sesionT;
  if (vent!==v){ if (r.ok) vtoast('Sesión iniciada en la tienda de Steam.'); if (S.view==='settings') panelUsuario(); return; }
  if (!r.ok){ v.error = MALS[r.error] ?? MALS.red; pintarVentana(); const b = $('cmodal').querySelector('[data-w="entrar"]'); if (b) b.focus({preventScroll:true}); return; }
  cerrarVentana(); vtoast('Sesión iniciada en la tienda de Steam.'); if (S.view==='settings') panelUsuario(); if (v.id) cambiarDeseo(v.id, v.poner);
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
