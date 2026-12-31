/* ===== Ayudas en pantalla: dicen siempre lo que hará cada botón sobre lo que está elegido en ese momento ===== */
const ALAP = {drec1:tx('Responder'), drec2:tx('Responder'), drec3:tx('Responder')};
const AYA = {
  steam:tx('Abrir Steam'), tall:tx('Ir a Logros'), install:tx('Instalar'), trophies:tx('Ver logros'), modos:tx('Elegir'), cover:tx('Cambiar'), banner:tx('Cambiar'), cabecera:tx('Cambiar'), pinmv:tx('Mover'), orden:tx('Mover'), pinl:tx('Mover'), pinr:tx('Mover'), uninstall:tx('Desinstalar'),
  coljuegos:tx('Elegir juegos'), colnom:tx('Cambiar nombre'), colborrar:tx('Eliminar'), colquitar:tx('Quitar'), dcolv:tx('Ver colecciones'), dcolb:tx('Volver'), dcolnew:tx('Crear'), dtab:tx('Abrir en Steam'), nreadall:tx('Marcar como leído'), coverpick:tx('Buscar imagen'), covermias:tx('Ver imágenes'), coverreset:tx('Restablecer'), coverclose:tx('Cerrar'),
  fondovid:tx('Buscar vídeo'), 'pf-who':tx('Cambiar de perfil'), 'pf-foto':tx('Cambiar foto'), avponer:tx('Cambiar la foto'), avsesion:tx('Iniciar sesión'), 'pf-steam':tx('Ver perfil'), 'pf-salir':tx('Volver al inicio'), 'pf-apagar':tx('Apagar')
};
const AYX = {
  game:tx('Ver juego'), gen:tx('Filtrar'), cart:tx('Abrir en Steam'), verbib:tx('Ver en Biblioteca'), ir:tx('Ver juego'), log:tx('Ver logros'), chat:tx('Abrir chat'), pfsteam:tx('Abrir en Steam'), wv:tx('Cambiar vista'), ws:tx('Ordenar'), wup:tx('Subir'), wdn:tx('Bajar'), wq:tx('Quitar'), fondo:tx('Cambiar'), sinfondo:tx('Quitar'),
  informe:tx('Copiar'), registro:tx('Exportar'), copia:tx('Elegir'), cap:tx('Ampliar'), reint:tx('Reintentar'), back:tx('Volver'), conectar:tx('Conectar'), clave:tx('Obtener clave'), entrarT:tx('Iniciar sesión'), salirT:tx('Cerrar sesión'), sincro:tx('Sincronizar'), desconectar:tx('Desconectar'), who:tx('Cambiar de perfil'), avatar:tx('Cambiar foto'), intro:tx('Ver animación'), seg:tx('Elegir'), hear:tx('Escuchar'),
  rumble:tx('Probar'), un:tx('Desinstalar'), reset:tx('Restablecer'), buy:tx('Abrir en Steam')
};
const deMenu = (abierto, t) => abierto ? tx('Cerrar') : t;
/* Lo que hace A (o Intro) sobre el elemento elegido. '' si no hace nada */
function ayudaA(){
  const f = document.activeElement, e = f && f.closest && f.closest('button,input,.tile,[data-dn="act"]'), x = st(current().id);
  if (S.tro && (!e || e.closest('.tl'))){ const r = document.querySelector('.trow.on'); return !r ? '' : S.tall || eligiendo() ? tx('Ver logros') : ''; }
  if (!e || e.classList.contains('tile')){
    if (S.cmodal || S.view || S.det || !current().id) return '';
    if (current().id==='col:') return tx('Crear colección');
    return S.filter==='library' ? tx('Abrir') : '';      /* en Juegos se juega con su botón, no con la portada */
  }
  if (e.dataset.dn==='act') return '';
  if (e.tagName==='INPUT') return tx('Escribir');
  const d = e.dataset, a = d.a, on = e.getAttribute('aria-checked')==='true', corto = () => { const t = (e.textContent.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g,' '); return t && t.length<=24 ? t : tx('Elegir'); };
  if (e.closest('.nav') && (d.f || d.v)) return `${tx('Ir a {0}', e.textContent.trim())}`;
  if (e.id==='sbtn') return deMenu(S.view==='settings' && !S.tro, tx('Abrir ajustes'));
  if (e.id==='fbtn') return deMenu(S.fmenu, tx('Ver amigos')); if (e.id==='nbtn') return deMenu(S.nmenu, tx('Ver notificaciones')); if (e.id==='avatar') return deMenu(S.pmenu, tx('Abrir menú'));
  if (a){
    if (a==='cancel') return enCancelacion(current().id) ? '' : tx('Cancelar descarga');
    if (a==='optmenu') return deMenu(S.omenu, tx('Ver opciones')); if (a==='dmenu') return deMenu(S.dmenu, tx('Ver opciones'));
    if (a==='sortmenu') return deMenu(S.menu, tx('Filtrar y ordenar')); if (a==='dorg') return deMenu(S.dorg, tx('Filtrar y ordenar')); if (a==='tsortmenu') return deMenu(S.tmenu, tx('Ordenar'));
    if (a==='play') return txtJugar(current().id);
    if (a==='pin') return (S.pins||[]).includes(current().id) ? tx('Desfijar') : tx('Fijar');
    if (a==='dfav') return (S.favs||{})[current().id] ? tx('Quitar de favoritos') : tx('Añadir a favoritos');
    if (a==='dabout') return S.dabout==='info' ? tx('Ocultar detalles') : tx('Ver detalles'); if (a==='dtab-dlc') return S.dabout==='dlc' ? tx('Ocultar DLC') : tx('Ver DLC'); if (a==='dtab-mods') return tx('Mods'); if (a.startsWith('dtab-')) return cfg('steamEn')==='web' ? tx('Abrir en el navegador') : tx('Abrir en Steam');
    return AYA[a] || ALAP[a] || ALAP[a.slice(0,4)] || corto();
  }
  if (d.dlc) return d.dlc.startsWith('carro') ? (e.getAttribute('aria-pressed')==='true' ? tx('Quitar del carrito') : tx('Añadir al carrito')) : corto(); if (e.classList.contains('dlk')) return '';
  if (d.g) return tx('Ver juego'); if (d.c!==undefined) return on ? tx('Quitar') : tx('Añadir'); if (d.fo) return d.fo[0]==='s' ? tx('Ordenar') : d.fo[0]==='r' ? tx('Invertir orden') : d.fo[0]==='c' ? (on ? tx('Desmarcar') : tx('Marcar')) : d.fo==='x' ? tx('Quitar filtros') : tx('Filtrar'); if (d.ts) return tx('Ordenar');
  if (d.n) return e.classList.contains('rd') ? '' : tx('Marcar como leído'); if (d.nc) return tx('Cancelar descarga'); if (d.fr) return tx('Abrir chat'); if (d.img || d.we) return d.we ? tx('Usar este vídeo') : tx('Usar esta imagen');
  if (d.w){ const k = d.w.split(':')[0]; return k==='esc' || k==='menu' ? (on ? tx('Desmarcar') : tx('Marcar')) : k==='en' ? tx('Elegir unidad') : corto(); }
  if (d.x){
    const j = d.x.indexOf(':'), k = j<0 ? d.x : d.x.slice(0,j), v = j<0 ? '' : d.x.slice(j+1);
    if (k==='fil') return v==='wish' ? tx('Ver lista de deseos') : v==='cart' ? tx('Ver carrito') : e.closest('.vbar') ? tx('Filtrar') : corto(); if (k==='cadd') return enCarro(S.sg) ? tx('Quitar del carrito') : tx('Añadir al carrito'); if (k==='compra') return tx('Finalizar compra'); if (k==='cq') return tx('Eliminar'); if (k==='wish') return wish(S.sg) ? tx('Quitar de deseos') : tx('Añadir a deseos'); if (k==='tog') return on ? tx('Desactivar') : tx('Activar');
    if (k==='vol') return v[0]==='-' ? tx('Bajar volumen') : tx('Subir volumen'); if (k==='stop') return enCancelacion(v) ? '' : tx('Cancelar descarga'); if (k==='sec') return ''; if (k==='padtest') return padTest ? tx('Terminar') : tx('Empezar'); if (k==='fondo') return S.fondo ? tx('Cambiar') : tx('Elegir');
    return AYX[k] || corto();
  }
  return corto();
}
const hayMenu = () => !!(S.lmenu || S.omenu || S.menu || S.nmenu || S.fmenu || S.pmenu || S.dmenu || S.dorg || (S.tro && S.tmenu));
/* Lista de ayudas de la pantalla actual: [teclas, botones, texto] */
function ayudas(){
  if (pinMv || padTest || lanz || boot || S.home) return [];                                      /* estas pantallas llevan las suyas */
  const a = ayudaA(), m = hayMenu(), l = [], pon = (t, b, x) => l.push([t, b, x]);
  if (S.tro && !m && !enTop() && document.querySelector('.trow')) pon(['↑','↓'], ['dv'], tx('Navegar'));
  { const oc = S.tro && !S.tall && !m && !enTop() && document.querySelector('.trow.on [data-oc]'); if (oc) pon(['X'], ['x'], 'ver' in oc.dataset ? tx('Ocultar la descripción') : tx('Ver la descripción')); }
  if (capI>=0){ pon(['←','→'], ['dh'], tx('Cambiar')); pon(['Esc'], ['b'], tx('Cerrar')); return l; }
  if (a && !(a===tx('Cerrar') && m)) pon(['Enter'], ['a'], a);       /* con un menú abierto, cerrar ya lo dice la línea siguiente */
  if (m || S.cmodal) pon(['Esc'], ['b'], tx('Cerrar')); else if (navR || S.tro || S.det || S.view || enCol()) pon(['Esc'], ['b'], tx('Volver'));
  if (m || S.cmodal) return l;
  if (navR){ pon([tx('Re Pág'),tx('Av Pág')], ['l','r'], tx('Secciones')); return l; }
  const id = current().id, tab = !S.tro && !S.view && !S.det;
  if (!S.tro && !S.view && id && id!=='col:') pon(['O'], ['m'], S.det && movible() && document.activeElement.closest('.dgi') ? tx('Mover') : tx('Opciones'));
  if (tab){
    pon(['F'], ['y'], S.filter==='library' ? tx('Ir a Juegos') : tx('Ir a Biblioteca'));
    if (id && st(id).status==='installed' && modo!=='mando') pon([tx('Supr')], ['x'], tx('Desinstalar'));
    if (id && S.filter!=='library') pon(['P'], null, (S.pins||[]).includes(id) ? tx('Desfijar') : tx('Fijar'));
    pon(['M'], null, S.snd===false ? tx('Activar sonido') : tx('Silenciar'));
  }
  pon([tx('Re Pág'),tx('Av Pág')], ['l','r'], tx('Secciones')); if (tab) pon([ATAJO], ['home'], tx('Menú'));
  return l;
}
function pintarAyudas(){
  if (!abierto || !S.games) return; const tf = S.tro && document.querySelector('.tro .tf'), pi = document.getElementById('pist'), ke = document.querySelector('.keys:not(.bkeys)');
  const l = ayudas(), k = JSON.stringify(l), h = q => q.map(([t,b,x]) => b ? pista(t, b, x) : `<span class="pi kt">${t.map(tecla).join('')}<em>${x}</em></span>`).join('');
  const en = (e, q) => { if (e && e.dataset.k!==k){ e.dataset.k = k; e.innerHTML = h(q); } };
  if (S.tro) en(tf, l); else { en(ke, l); en(pi, l.filter(q => q[1])); }
  if (pi) pi.classList.toggle('nada', !l.length);
}
['focusin','click'].forEach(n => document.addEventListener(n, () => setTimeout(pintarAyudas, 0)));
setInterval(pintarAyudas, 120);
