/* ===== Ayudas en pantalla: dicen siempre lo que hará cada botón sobre lo que está elegido en ese momento ===== */
const ALAP = {drec1:'Responder', drec2:'Responder', drec3:'Responder'};
const AYA = {
  steam:'Abrir Steam', tall:'Ir a Logros', install:'Instalar', trophies:'Ver logros', modos:'Elegir', cover:'Cambiar', banner:'Cambiar', cabecera:'Cambiar', pinmv:'Mover', pinl:'Mover', pinr:'Mover', uninstall:'Desinstalar',
  coljuegos:'Elegir juegos', colnom:'Cambiar nombre', colborrar:'Eliminar', colquitar:'Quitar', dcolv:'Ver colecciones', dcolb:'Volver', dcolnew:'Crear', dtab:'Abrir en Steam', nreadall:'Marcar como leído', coverpick:'Buscar imagen', covermias:'Ver imágenes', coverreset:'Restablecer', coverclose:'Cerrar',
  fondovid:'Buscar vídeo', 'pf-who':'Cambiar de perfil', 'pf-foto':'Cambiar foto', avponer:'Cambiar la foto', avsesion:'Iniciar sesión', 'pf-steam':'Ver perfil', 'pf-salir':'Volver al inicio', 'pf-reposo':'Reposo', 'pf-apagar':'Apagar'
};
const AYX = {
  game:'Ver juego', gen:'Filtrar', cart:'Abrir en Steam', verbib:'Ver en Biblioteca', ir:'Ver juego', log:'Ver logros', chat:'Abrir chat', pfsteam:'Abrir en Steam', wv:'Cambiar vista', ws:'Ordenar', wup:'Subir', wdn:'Bajar', wq:'Quitar', fondo:'Cambiar', sinfondo:'Quitar',
  informe:'Copiar', cap:'Ampliar', reint:'Reintentar', back:'Volver', conectar:'Conectar', clave:'Obtener clave', entrarT:'Iniciar sesión', salirT:'Cerrar sesión', sincro:'Sincronizar', desconectar:'Desconectar', who:'Cambiar de perfil', avatar:'Cambiar foto', intro:'Ver animación', seg:'Elegir', hear:'Escuchar',
  rumble:'Probar', un:'Desinstalar', reset:'Restablecer', buy:'Abrir en Steam'
};
const deMenu = (abierto, t) => abierto ? 'Cerrar' : t;
/* Lo que hace A (o Intro) sobre el elemento elegido. '' si no hace nada */
function ayudaA(){
  const f = document.activeElement, e = f && f.closest && f.closest('button,input,.tile,[data-dn="act"]'), x = st(current().id);
  if (S.tro && (!e || e.closest('.tl'))){ const r = document.querySelector('.trow.on'); return !r ? '' : S.tall ? 'Ver logros' : ''; }
  if (!e || e.classList.contains('tile')){
    if (S.cmodal || S.view || S.det || !current().id) return '';
    if (current().id==='col:') return 'Crear colección';
    return S.filter==='library' ? 'Abrir' : x.status==='installed' ? txtJugar(x.id) : x.status==='available' ? 'Instalar' : enCancelacion(x.id) ? '' : 'Cancelar descarga';
  }
  if (e.dataset.dn==='act') return '';
  if (e.tagName==='INPUT') return 'Escribir';
  const d = e.dataset, a = d.a, on = e.getAttribute('aria-checked')==='true', corto = () => { const t = (e.textContent.trim() || e.getAttribute('aria-label') || '').replace(/\s+/g,' '); return t && t.length<=24 ? t : 'Elegir'; };
  if (e.closest('.nav') && (d.f || d.v)) return 'Ir a ' + e.textContent.trim();
  if (e.id==='sbtn') return deMenu(S.view==='settings' && !S.tro, 'Abrir ajustes');
  if (e.id==='fbtn') return deMenu(S.fmenu, 'Ver amigos'); if (e.id==='nbtn') return deMenu(S.nmenu, 'Ver notificaciones'); if (e.id==='avatar') return deMenu(S.pmenu, 'Abrir menú');
  if (a){
    if (a==='cancel') return enCancelacion(current().id) ? '' : 'Cancelar descarga';
    if (a==='optmenu') return deMenu(S.omenu, 'Ver opciones'); if (a==='dmenu') return deMenu(S.dmenu, 'Ver opciones');
    if (a==='sortmenu') return deMenu(S.menu==='ord', 'Ordenar'); if (a==='dorg') return deMenu(S.dorg==='ord', 'Ordenar'); if (a==='tsortmenu') return deMenu(S.tmenu, 'Ordenar');
    if (a==='play') return txtJugar(current().id); if (a==='filmenu') return deMenu(S.menu==='fil', 'Filtrar'); if (a==='dfilm') return deMenu(S.dorg==='fil', 'Filtrar');
    if (a==='pin') return (S.pins||[]).includes(current().id) ? 'Desfijar' : 'Fijar';
    if (a==='dfav') return (S.favs||{})[current().id] ? 'Quitar de favoritos' : 'Añadir a favoritos';
    if (a==='dabout') return S.dabout ? 'Ocultar detalles' : 'Ver detalles';
    return AYA[a] || ALAP[a] || ALAP[a.slice(0,4)] || corto();
  }
  if (d.g) return 'Ver juego'; if (d.c!==undefined) return on ? 'Quitar' : 'Añadir'; if (d.cf!==undefined || d.fl) return 'Filtrar'; if (d.rv) return 'Invertir orden'; if (d.s || d.ts) return 'Ordenar';
  if (d.n) return e.classList.contains('rd') ? '' : 'Marcar como leído'; if (d.nc) return 'Cancelar descarga'; if (d.fr) return 'Abrir chat'; if (d.img || d.we) return d.we ? 'Usar este vídeo' : 'Usar esta imagen';
  if (d.w){ const k = d.w.split(':')[0]; return k==='esc' || k==='menu' ? (on ? 'Desmarcar' : 'Marcar') : k==='en' ? 'Elegir unidad' : corto(); }
  if (d.x){
    const j = d.x.indexOf(':'), k = j<0 ? d.x : d.x.slice(0,j), v = j<0 ? '' : d.x.slice(j+1);
    if (k==='fil') return v==='wish' ? 'Ver lista de deseos' : 'Filtrar'; if (k==='wish') return wish(S.sg) ? 'Quitar de deseos' : 'Añadir a deseos'; if (k==='tog') return on ? 'Desactivar' : 'Activar';
    if (k==='vol') return v[0]==='-' ? 'Bajar volumen' : 'Subir volumen'; if (k==='stop') return enCancelacion(v) ? '' : 'Cancelar descarga'; if (k==='sec') return ''; if (k==='padtest') return padTest ? 'Terminar' : 'Empezar'; if (k==='fondo') return S.fondo ? 'Cambiar' : 'Elegir';
    return AYX[k] || corto();
  }
  return corto();
}
const hayMenu = () => !!(S.lmenu || S.omenu || S.menu || S.nmenu || S.fmenu || S.pmenu || S.dmenu || S.dorg || (S.tro && S.tmenu));
/* Lista de ayudas de la pantalla actual: [teclas, botones, texto] */
function ayudas(){
  if (pinMv || padTest || lanz || boot || S.home) return [];                                      /* estas pantallas llevan las suyas */
  const a = ayudaA(), m = hayMenu(), l = [], pon = (t, b, x) => l.push([t, b, x]);
  if (S.tro && !m && !enTop() && document.querySelector('.trow')) pon(['↑','↓'], ['dv'], 'Navegar');
  { const oc = S.tro && !S.tall && !m && !enTop() && document.querySelector('.trow.on [data-oc]'); if (oc) pon(['X'], ['x'], 'ver' in oc.dataset ? 'Ocultar la descripción' : 'Ver la descripción'); }
  if (capI>=0){ pon(['←','→'], ['dh'], 'Cambiar'); pon(['Esc'], ['b'], 'Cerrar'); return l; }
  if (a && !(a==='Cerrar' && m)) pon(['Intro'], ['a'], a);       /* con un menú abierto, cerrar ya lo dice la línea siguiente */
  if (m || S.cmodal) pon(['Esc'], ['b'], 'Cerrar'); else if (navR || S.tro || S.det || S.view || enCol()) pon(['Esc'], ['b'], 'Volver');
  if (m || S.cmodal) return l;
  if (navR){ pon(['Re Pág','Av Pág'], ['l','r'], 'Secciones'); return l; }
  const id = current().id, tab = !S.tro && !S.view && !S.det;
  if (!S.tro && !S.view && id && id!=='col:') pon(['O'], ['m'], 'Opciones');
  if (tab){
    pon(['F'], ['y'], S.filter==='library' ? 'Ir a Juegos' : 'Ir a Biblioteca');
    if (id && st(id).status==='installed' && modo!=='mando') pon(['Supr'], ['x'], 'Desinstalar');
    if (id && S.filter!=='library') pon(['P'], null, (S.pins||[]).includes(id) ? 'Desfijar' : 'Fijar');
    pon(['M'], null, S.snd===false ? 'Activar sonido' : 'Silenciar');
  }
  pon(['Re Pág','Av Pág'], ['l','r'], 'Secciones'); if (tab) pon(['H'], ['home'], 'Menú');
  return l;
}
function pintarAyudas(){
  if (!abierto || !S.games) return; const tf = S.tro && document.querySelector('.tro .tf'), pi = document.getElementById('pist'), ke = document.querySelector('.keys:not(.bkeys)');
  const l = ayudas(), k = JSON.stringify(l), h = q => q.map(([t,b,x]) => b ? pista(t, b, x) : `<span class="pi kt">${t.map(y => `<kbd>${y}</kbd>`).join('')}<em>${x}</em></span>`).join('');
  const en = (e, q) => { if (e && e.dataset.k!==k){ e.dataset.k = k; e.innerHTML = h(q); } };
  if (S.tro) en(tf, l); else { en(ke, l); en(pi, l.filter(q => q[1])); }
  if (pi) pi.classList.toggle('nada', !l.length);
}
['focusin','click'].forEach(n => document.addEventListener(n, () => setTimeout(pintarAyudas, 0)));
setInterval(pintarAyudas, 120);
