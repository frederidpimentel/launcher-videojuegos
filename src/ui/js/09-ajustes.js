/* ===== Ajustes ===== */
const SECS = [['user',tx('Cuenta')],['lang',tx('Idioma')],['look',tx('Pantalla')],['snd',tx('Sonido')],['pad',tx('Mando')],['steam','Steam'],['disk',tx('Almacenamiento')],['act',tx('Actualizaciones')],['sys',tx('Sistema')]];
let padTest = false, padHold = 0;
const vrow = (t, d, c) => `<div class="vr" data-z="p"><div><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div><div class="vctl">${c}</div></div>`;
const vtog = (k, on) => `<button class="vtog" role="switch" aria-checked="${!!on}" data-x="tog:${k}" data-k="${k}"></button>`;
const vseg = (k, cur, o) => o.map(([v,l]) => `<button class="vchip${String(cur)===String(v) ? ' on' : ''}" aria-pressed="${String(cur)===String(v)}" data-x="seg:${k}:${v}" data-k="${k}-${v}">${l}</button>`).join('');
const vbtn = (x, l) => `<button class="vchip" data-x="${x}" data-k="${x}">${l}</button>`;
const sizeOf = g => parseFloat(g.size.replace(',','.')) || 0;
const PBN = {xbox:['A','B','X','Y','LB','RB','LT','RT',tx('Ver'),tx('Menú'),'L3','R3','du','dd','dl','dr'], ps:['✕','○','□','△','L1','R1','L2','R2',tx('Crear'),tx('Opc.'),'L3','R3','du','dd','dl','dr']};
/* Copia del registro de trofeos (src/main/copia.js) */
let COPIA = null;
const copiaTxt = () => !COPIA ? tx('Guarda tus trofeos míticos fuera del launcher.') : COPIA.error==='falta' ? `${tx('La carpeta {0} no está disponible. La copia se actualizará cuando vuelva.', escA(COPIA.carpeta))}` : COPIA.error ? `${tx('No se pudo escribir en {0}. Elige otra carpeta.', escA(COPIA.carpeta))}` : `${tx('Se actualiza sola en {0}. Si eliges una carpeta que ya tiene una copia, se recuperan sus trofeos.', escA(COPIA.carpeta))}`;
async function verCopia(que){ const antes = JSON.stringify(COPIA); COPIA = await window.launcher.copia(que).catch(() => COPIA); if (JSON.stringify(COPIA)!==antes && S.view==='settings' && S.sec==='user') renderPanel(); }
function panelBody(k){
  if (k==='user') setTimeout(verCopia, 0, COPIA ? '' : 'ver');
  if (k==='user'){ const q = PROFILES[0]; return `<h2>${tx('Cuenta')}</h2><p class="lead">${tx('Tu perfil y la conexión con Steam.')}</p>`
    + `<div class="vr" data-z="p"><div class="vusr"><i>${pface(q)}</i><div><b>${q.n}</b><span>${q.anon ? tx('Sin cuenta conectada') : tx('Conectado a Steam')}</span></div></div><div class="vctl">${vbtn('who',tx('Cambiar de perfil'))}</div></div>`
    + vrow(tx('Foto de perfil'),tx('El cambio se aplica también a tu cuenta de Steam.'), vbtn('avatar',tx('Cambiar')))
    + panelSteam()
    + vrow(tx('Copia de tus trofeos'), copiaTxt(), vbtn('copia',tx('Elegir carpeta')))
    + vrow(tx('PIN del perfil'), conPin ? tx('Se pide al entrar en tu perfil. Si lo olvidas, borra el archivo pin.json de la carpeta de configuración del launcher.') : tx('Las cifras que quieras, para que nadie entre en tu perfil desde este PC.'), conPin ? vbtn('pincambiar',tx('Cambiar')) + vbtn('pinquitar',tx('Quitar')) : vbtn('pin',tx('Crear PIN')))
    + vrow(tx('Preguntar quién juega al abrir'),tx('Si lo desactivas, el launcher entra directo a Juegos.'), vtog('askp', cfg('askp'))); }
  if (k==='lang') return panelIdioma();
  if (k==='look') return `<h2>${tx('Pantalla')}</h2><p class="lead">${tx('Los cambios se ven al momento.')}</p>`
    + vrow(tx('Animación de entrada'),tx('Luces y partículas al abrir el launcher.'), vbtn('intro',tx('Ver')) + vtog('intro', cfg('intro')))
    + vrow(tx('Fondo de pantalla'), S.fondo ? S.fondo.t==='video' ? tx('Vídeo. Se detiene solo cuando juegas.') : tx('Imagen tuya.') : tx('Una imagen o un vídeo de tu PC, detrás de toda la interfaz.'), (S.fondo ? `<img class="vfon" src="${fondoImg()}" alt="">` : '') + vbtn('fondo', S.fondo ? tx('Cambiar') : tx('Elegir')) + (S.fondo ? vbtn('sinfondo', tx('Quitar')) : ''))
    + (S.fondo ? vrow(tx('Colores del fondo'),tx('La interfaz toma sus colores del fondo.'), vtog('fondoCol', cfg('fondoCol'))) + vrow(tx('Oscurecer el fondo'),tx('Para que los textos se lean bien.'), vseg('fondoOsc', cfg('fondoOsc'), [['poco',tx('Poco')],['medio',tx('Medio')],['mucho',tx('Mucho')]])) : '')
    + vrow(tx('Color de fondo según el juego'),tx('El resplandor toma el tono de la portada.'), vtog('glowbg', cfg('glowbg')))
    + vrow(tx('Portadas por fila en Biblioteca'),'', vseg('cols', cfg('cols'), [[5,'5'],[6,'6'],[7,'7'],[8,'8']]))
    + panelCuadros()
    + vrow(tx('Reducir animaciones'),tx('Quita transiciones y brillos en movimiento.'), vtog('calm', cfg('calm')))
    + vrow(tx('Formato de hora'),'', vseg('h12', cfg('h12'), [[false,tx('24 horas')],[true,tx('12 horas')]]));
  if (k==='snd') return `<h2>${tx('Sonido')}</h2><p class="lead">${tx('Sonidos y música del launcher.')}</p>`
    + vrow(tx('Sonidos de la interfaz'),tx('También con la tecla M.'), vtog('snd', S.snd!==false))
    + vrow(tx('Volumen'),'', `<button class="vstep" data-x="vol:-10" data-k="vol-" aria-label="${tx('Bajar volumen')}">−</button><div class="vlev"><i style="width:${cfg('vol')}%"></i></div><span class="vval">${cfg('vol')} %</span><button class="vstep" data-x="vol:10" data-k="vol+" aria-label="${tx('Subir volumen')}">+</button>`)
    + vrow(tx('Música del menú'),tx('Suena solo en el launcher. Se detiene al abrir un juego o pasar a otra ventana.'), vtog('musica', cfg('musica')))
    + (cfg('musica') ? vrow(tx('Volumen de la música'),'', `<button class="vstep" data-x="mvol:-10" data-k="mvol-" aria-label="${tx('Bajar el volumen de la música')}">−</button><div class="vlev"><i style="width:${cfg('musVol')}%"></i></div><span class="vval">${cfg('musVol')} %</span><button class="vstep" data-x="mvol:10" data-k="mvol+" aria-label="${tx('Subir el volumen de la música')}">+</button>`) : '')
    + vrow(tx('Escuchar uno a uno'),'', [['nav',tx('Navegar')],['ok',tx('Confirmar')],['open',tx('Abrir')],['close',tx('Cerrar')],['play',tx('Jugar')],['done',tx('Descargado')]].map(([v,l]) => vbtn('hear:'+v, l)).join(''));
  if (k==='pad'){ const p = padNow(); setTimeout(leerGuia, 0); return `<h2>${tx('Mando')}</h2><p class="lead" id="padst">${padText(p)}</p>`
    + vrow(tx('Nombres de los botones'),'', vseg('pads', cfg('pads'), [['auto',tx('Automático')],['xbox','A · B · X · Y'],['ps','✕ · ○ · □ · △']]))
    + filaMando()
    + vrow(tx('Probar botones'),tx('Mientras dura la prueba, el mando no mueve el launcher. Para salir, mantén pulsado el segundo botón (B u ○) o pulsa Esc.'), vbtn('padtest', padTest ? tx('Terminar') : tx('Empezar')))
    + `<div class="vpad"><div class="vpb">${PBN[estiloPad()].map((b,i) => `<span data-pb="${i}">${/^d[udlr]$/.test(b) ? `<i class="cz ${b}"></i>` : b}</span>`).join('')}</div><div class="vst"><i data-st="0"></i></div><div class="vst"><i data-st="1"></i></div></div>`
    + vrow(tx('Vibración'),'', vbtn('rumble',tx('Probar vibración')))
    + (guiaE ? vrow(tx('Interfaz superpuesta de Steam con el botón Guía'), guiaE==='si' ? tx('El botón central del mando abre también la interfaz de Steam durante la partida.') : tx('Desactivada. El botón central del mando abre únicamente el menú del launcher.'), vbtn('guia', guiaE==='si' ? tx('Desactivar') : tx('Activar'))) : '')
    + (enlaceE==='listo' ? '' : vrow(tx('Notificaciones de conexión de mandos de Steam'),tx('Pueden coincidir con las del launcher. Se desactivan en los ajustes de notificaciones de Steam.'), vbtn('avisosteam',tx('Abrir en Steam')))); }
  if (k==='steam'){ const li = enlaceE==='listo', on = cfg('enlace'), aj = {...ajustesS, ...S.ajP}, vul = aj.enable_shader_precache!==false && aj.enable_shader_background_processing===true;
    return `<h2>Steam</h2><p class="lead">${!on ? tx('Integración desactivada. Steam muestra sus propias ventanas y notificaciones.') : li ? tx('Integración activa.') : ENL[enlaceE] || tx('Sin conexión con Steam. Se intentará de nuevo al iniciar un juego.')}</p>`
    + vrow(tx('Abrir las páginas de Steam en'), cfg('steamEn')==='web' ? tx('Tienda, carrito, comunidad, perfil y chat se abren en tu navegador. Instalar y abrir juegos necesita siempre la aplicación de Steam.') : STEAM ? tx('Tienda, carrito, comunidad, perfil y chat se abren en la aplicación de Steam, que ya está instalada en este equipo.') : tx('La aplicación de Steam debe estar instalada y no se ha encontrado en este equipo.'), (cfg('steamEn')!=='web' && !STEAM ? vbtn('ponsteam',tx('Instalar Steam')) : '') + vseg('steamEn', cfg('steamEn'), [['app',tx('Aplicación')],['web',tx('Navegador')]]))
    + vrow(tx('Integrar los diálogos y las notificaciones de Steam'),tx('El launcher los muestra con su propio diseño y desactiva las notificaciones de mando de Steam. Al activar esta opción, Steam se reinicia y habilita una interfaz local de depuración: no es accesible desde internet, pero sí desde otros programas instalados en este equipo. Al cerrar el launcher, Steam recupera sus ventanas.'), vtog('enlace', on))
    + (on && !li && !ENL[enlaceE] ? vrow(tx('Restablecer la conexión'),tx('Es posible que Steam se reinicie.'), vbtn('enlazar',tx('Conectar'))) : '')
    + (on ? vrow(tx('Procesamiento en segundo plano de los sombreadores Vulkan'), li || S.ajP ? tx('Steam prepara los sombreadores con antelación y reduce la espera al iniciar los juegos. Corresponde a la opción del mismo nombre en Steam › Descargas.') : tx('Disponible con la integración activa.'), vtog('vulkan', vul)) : '')
    + (on ? vrow(tx('Omitir la recomendación de mando'),tx('Los juegos se inician directamente, sin el diálogo con el que Steam recomienda usar un mando.'), vtog('sinmando', cfg('sinmando'))) : '')
    + vrow(tx('Steam Play (Proton)'),tx('Herramienta de compatibilidad para juegos creados para Windows. Steam la aplica automáticamente.'), `<span class="vval">${tx('Activado')}</span>`); }
  if (k==='disk'){ const l = GAMES.filter(g => ['installed','installing'].includes(st(g.id).status)).sort((a,b) => sizeOf(b)-sizeOf(a)), tot = l.reduce((a,g) => a+sizeOf(g), 0), f = n => dec(n.toFixed(1));
    const it = g => { const x = st(g.id); return `<div class="vr" data-z="p"><div class="vgm"><img src="${COVERS[g.id]}" alt=""><div><b>${g.title}</b><span>${x.status==='installing' ? dlLinea(g.id, x) : g.size}</span></div></div><div class="vctl">${x.status==='installing' ? vbtn('stop:'+g.id, txtCancelar(g.id)) : vbtn('un:'+g.id,tx('Desinstalar'))}</div></div>`; };
    return `<h2>${tx('Almacenamiento')}</h2><p class="lead">${`${tx('{0} GB en juegos', f(tot))}` + (DISCO ? ` ${tx('· {0} GB libres de {1} GB', f(DISCO.libre/1e9), f(DISCO.total/1e9))}` : '')}</p><div class="vdisk"><i style="width:${DISCO ? tot*1e11/DISCO.total : 0}%"></i></div>`
    + (l.length ? `<div class="vlist" id="vlist">${l.map(it).join('')}</div>` : `<p class="vempty">${tx('No hay juegos instalados.')}</p>`); }
  if (k==='act') return panelAct();
  return `<h2>${tx('Sistema')}</h2><p class="lead">${tx('Opciones del launcher en este PC.')}</p>`
    + vrow(tx('Abrir al encender el PC'),tx('Arranca el launcher al iniciar sesión.'), vtog('autostart', cfg('autostart')))
    + vrow(tx('Añadir juegos nuevos solos'),tx('Vigila la carpeta steamapps y añade lo que instales.'), vtog('autodl', cfg('autodl')))
    + vrow(tx('Restablecer ajustes'),tx('No afecta a tus juegos, fijados ni colecciones.'), vbtn('reset', S.rst ? tx('¿Seguro? Pulsa otra vez') : tx('Restablecer')))
    + vrow(tx('Informe de problemas'),tx('Copia al portapapeles lo último que anotaron el launcher, Steam y el sistema, incluido lo que pasó antes del último reinicio. No lleva claves, contraseñas ni tu número de cuenta.'), vbtn('informe',tx('Copiar')))
    + vrow(tx('Exportar el registro'),tx('Guarda en Descargas un archivo con ese informe y todos los errores anotados.'), vbtn('registro',tx('Exportar')))
    + vrow(tx('Versión'),'', `<span class="vval">${tx('Beta {0}', VERSION)}${formatoT()}</span>`);
}
/* Lista con su propio desplazamiento: se desvanece solo por el lado en el que quedan juegos */
function vlistF(){ const l = $('vlist'); if (!l) return; l.style.setProperty('--fa', Math.min(56, l.scrollTop)+'px'); l.style.setProperty('--fb', Math.min(56, Math.max(0, l.scrollHeight-l.clientHeight-l.scrollTop))+'px'); }
document.addEventListener('scroll', e => { if (e.target.id==='vlist') vlistF(); }, true); window.addEventListener('resize', vlistF);
function renderPanel(){ const p = document.querySelector('.vpan'), ly = $('vlist') ? $('vlist').scrollTop : 0; if (!p) return; const k = p.contains(document.activeElement) ? document.activeElement.dataset.k : null; p.innerHTML = panelBody(S.sec); if ($('vlist')) $('vlist').scrollTop = ly; vlistF(); if (k){ const e = [...p.querySelectorAll('[data-k]')].find(x => x.dataset.k===k) || vfoc(p)[0]; if (e) e.focus({preventScroll:true}); } }
function setSec(k){ if (S.sec===k) return; S.sec = k; S.rst = false; padTest = false; document.querySelectorAll('.vcol button').forEach(b => b.classList.toggle('on', b.dataset.k===k)); renderPanel(); stackView(document.querySelectorAll('.vpan>*')); }

/* ===== Marco común de Tienda y Ajustes ===== */
const vfoc = z => [...z.querySelectorAll('button:not(:disabled),input')].filter(e => e.offsetParent!==null);
const vtab = () => S.view==='perfil' ? $('avatar') : document.querySelector(`.top [data-v="${S.view}"]`);
function stackView(l){ if (!reduce()) [...l].forEach((e,i) => e.animate([{opacity:0, translate:'0 22px'},{opacity:1, translate:'0 0'}], {duration:460, delay:Math.min(i,8)*45, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'})); }
function viewGlow(){ const a = document.activeElement, k = S.view!=='store' ? '' : a && a.dataset && a.dataset.gid && $('view').contains(a) ? a.dataset.gid : S.sg || ''; if (!k){ ponerLuz(AZUL); return; } ponerLuz(TGLOW[k] || AZUL); if (!TGLOW[k]) luzTienda(k); }
function renderView(anim){
  const v = $('view'), on = !!S.view; v.hidden = !on; document.documentElement.classList.toggle('view-on', on); $('sbtn').setAttribute('aria-expanded', S.view==='settings'); document.documentElement.classList.toggle('vdet', S.view==='store' && !!S.sg);
  if (!on){ v.innerHTML = ''; return; }
  if (S.view==='settings') v.innerHTML = `<div class="vset"><div class="vcol" data-col="1">${SECS.map(([k,l]) => `<button data-x="sec:${k}" data-k="${k}" class="${S.sec===k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="vpan">${panelBody(S.sec)}</div></div>`;
  else if (S.view==='perfil') v.innerHTML = perfilBody();
  else if (S.sg) v.innerHTML = gameBody(S.sg);
  else v.innerHTML = `<div class="vbar" data-z="bar"><label class="srch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="sq" type="search" placeholder="${tx('Buscar en la tienda')}" aria-label="${tx('Buscar en la tienda')}" autocomplete="off" value="${escA(S.sq||'')}"></label>${SF.map(([k,l]) => `<button class="vchip${(S.sfil||'home')===k ? ' on' : ''}" data-x="fil:${k}" data-k="f-${k}">${l}</button>`).join('')}<span class="vright"><button class="vchip vic${S.sfil==='wish' ? ' on' : ''}" data-x="fil:wish" data-k="f-wish" aria-label="${tx('Lista de deseos')}" title="${tx('Lista de deseos')}">${STAR(false)}</button><button class="vchip vic${S.sfil==='cart' ? ' on' : ''}" data-x="fil:cart" data-k="f-cart" aria-label="${tx('Carrito')}" title="${tx('Carrito')}">${cartIc()}</button></span></div><div id="vbody">${storeBody()}</div>`;
  viewGlow(); vfades(); vlistF(); if (anim) stackView(S.view==='settings' ? v.querySelectorAll('.vcol button,.vpan>*') : S.view==='perfil' ? v.children : S.sg ? v.querySelectorAll('.vinf>*,.vsec') : v.querySelectorAll('.vbar,.vhero,.vsec,.vres'));
}
function vfade(r){ const m = r.scrollWidth-r.clientWidth; r.style.setProperty('--fl', Math.min(90, r.scrollLeft)+'px'); r.style.setProperty('--fr', Math.min(90, Math.max(0, m-r.scrollLeft))+'px'); }
function vfades(){ document.querySelectorAll('.vrow').forEach(vfade); }
/* Al cerrar Ajustes se vuelve a la sección desde la que se abrió */
function closeSet(){ if (S.vp==='store') setView('store'); else setFilter(S.vp || 'installed'); }
function setView(k){
  soltarDet(); if (['settings','perfil'].includes(k) && !['settings','perfil'].includes(S.view)) S.vp = S.view || S.filter;
  if (S.tro){ S.tro = S.tall = S.from = false; troY = 0; renderTro(); }
  S.omenu = false; S.menu = false; S.toast = ''; S.view = k; S.sg = ''; S.sfil = 'home'; S.sq = ''; S.sec = S.sec || 'user'; S.rst = false; padTest = false;
  window.scrollTo({top:0, behavior:'instant'}); renderView(true); if (k==='store' && sesionT) pedirCarro();
}
function leaveView(){ if (!S.view) return; verCaptura(-1); S.view = ''; S.sg = ''; padTest = false; sc = null; renderView(); }
function openShop(id, from){ S.sgb = from || S.sgb || ''; S.sg = id; window.scrollTo({top:0, behavior:'instant'}); renderView(true); const b = document.querySelector('[data-k="buy"]'); if (b) b.focus({preventScroll:true}); cr = null; snapT = performance.now()+520; viewGlow(); }
function viewBack(){
  if (capI>=0){ verCaptura(-1); return; }
  if (padTest){ padTest = false; renderPanel(); return; }
  if (S.sg){ const k = S.sgb; S.sg = ''; S.sgb = ''; renderView(true); const e = [...document.querySelectorAll('#view [data-k]')].find(x => x.dataset.k===k) || vtab(); e.focus({preventScroll:true}); if ($('view').contains(e)) e.scrollIntoView({block:'center', inline:'center', behavior:'instant'}); cr = null; snapT = performance.now()+520; viewGlow(); return; }
  if (S.view==='settings' && document.activeElement.closest && document.activeElement.closest('.vpan')){ vgo(document.querySelector('.vcol .on')); return; }
  if (S.view==='perfil'){ closeSet(); const t = S.view ? vtab() : document.querySelector(`.nav [data-f="${S.filter}"]`); if (t) t.focus({preventScroll:true}); return; }
  if (document.activeElement!==vtab()){ vtab().focus({preventScroll:true}); toTop(); viewGlow(); } else if (S.view==='settings'){ closeSet(); const t = S.view ? vtab() : document.querySelector(`.nav [data-f="${S.filter}"]`); if (t) t.focus({preventScroll:true}); } else setFilter('installed'), document.querySelector('.nav [data-f="installed"]').focus({preventScroll:true});
}
function viewAct(x, el){
  const i = x.indexOf(':'), k = i<0 ? x : x.slice(0,i), v = i<0 ? '' : x.slice(i+1), re = () => renderPanel();
  if (k!=='reset' && S.rst){ S.rst = false; }
  if (k==='game'){ openShop(v, S.sg ? S.sgb : el.dataset.k); return; }
  if (k==='dot'){ const d = +v-heroI; if (d) heroGo(d); return; }
  if (k==='gen'){ S.sgen = v; pintarTienda(); const b = $('vbody').querySelector(`[data-k="gen-${v}"]`); if (b) b.focus({preventScroll:true}); return; }
  if (k==='fil'){ if (S.sfil===v && !S.sq) olvidarFallo(); if (v==='cart') pedirCarro(); const foco = !el.closest('.vbar'); S.sfil = v; S.sq = ''; $('sq').value = ''; document.querySelectorAll('.vbar .vchip').forEach(b => b.classList.toggle('on', b.dataset.x==='fil:'+v)); $('vbody').innerHTML = storeBody(); if (foco){ const b = document.querySelector('.vbar .on'); if (b) b.focus({preventScroll:true}); toTop(); } vfades(); stackView(document.querySelectorAll('#vbody>.vhero,#vbody>.vsec,#vbody .vgrid>*,#vbody .vcart>*')); return; }
  if (accionCarro(k, v)) return;
  if (k==='buy'){ pedirSteam('tienda', S.sg, tx('Abriendo la página del juego en Steam…')); return; }
  if (k==='wish'){ cambiarDeseo(S.sg); return; }
  if (k==='ir' || k==='log'){ setFilter('library'); S.sel = v; render(); openDet(); if (k==='log') act('trophies'); return; }
  if (k==='chat'){ pedirSteam('chat', v, tx('Abriendo el chat en Steam…')); return; }
  if (k==='pfsteam'){ pedirSteam('perfil', undefined, tx('Abriendo tu perfil en Steam…')); return; }
  if (k==='wv'){ S.wv = v; save(); pintarTienda(); return; }
  if (k==='ws'){ if ((S.ws||'rank')===v) S.wr = !S.wr; else { S.ws = v; S.wr = false; } save(); pintarTienda(); return; }
  if (k==='wup' || k==='wdn'){ moverDeseo(v, (APIS.deseos||[]).indexOf(v)+(k==='wup' ? -1 : 1), k+'-'+v); return; }
  if (k==='wq'){ const r = el.closest('.wr'), n = r.nextElementSibling || r.previousElementSibling, f = n && n.querySelector('.wrx'); if (f) f.focus({preventScroll:true}); cambiarDeseo(v, false); return; }
  if (k==='fondo'){ openCover('0', 'fondo'); return; }
  if (k==='sinfondo'){ quitarFondo(); re(); return; }
  if (k==='copia'){ verCopia('elegir'); return; }
  if (k==='informe'){ window.launcher.informe().then(() => vtoast(tx('Informe copiado. Ya puedes pegarlo donde quieras.'))); return; }
  if (k==='registro'){ window.launcher.informe('guardar').then(r => vtoast(r.ok ? tx('Guardado en {0}: {1}', escA(r.carpeta), escA(r.archivo)) : tx('No se pudo guardar el registro.'))); return; }
  if (k==='verbib'){ const id = S.sg; setFilter('library'); S.sel = id; render(); openDet(); return; }
  if (k==='cap'){ verCaptura(+v); return; }
  if (k==='reint'){ olvidarFallo(); pintarTienda(); return; }
  if (k==='back'){ viewBack(); return; }
  if (k==='sec'){ setSec(v); return; }
  if (k==='soon'){ vtoast(v); return; }
  if (k==='conectar'){ conectarSteam(); return; }
  if (k==='clave'){ pedirSteam('clave', undefined, tx('Abriendo la página en el navegador…')); return; }
  if (k==='entrarT'){ abrirVentana({tipo:'sesion', volver:'#view [data-k="entrarT"],#view [data-k="salirT"]'}); return; }
  if (k==='salirT'){ window.launcher.salir().then(() => { sesionT = false; panelUsuario(); vtoast(tx('Sesión de la tienda cerrada.')); }); return; }
  if (k==='sincro'){ window.launcher.sincronizar(); return; }
  if (k==='desconectar'){ desconectarSteam(); return; }
  if (k==='who'){ setFilter('installed'); bootStart('who'); return; }
  if (k==='avatar'){ if (APIS.conectada) openCover('', 'avatar'); else vtoast(tx('Primero conecta tu cuenta, aquí debajo.')); return; }
  if (k==='intro'){ setFilter('installed'); bootStart('intro'); return; }
  if (k==='tog' && v==='autostart'){ window.launcher.autoinicio(!cfg('autostart')).then(on => { setCfg('autostart', on); re(); }); return; }
  if (k==='tog' && v==='enlace'){ const on = !cfg('enlace'); el.setAttribute('aria-checked', on); ponerEnlace(on).then(r => { re(); if (!r.ok) vtoast(NOENL[r.error] || NOENL.canal); else if (!on) vtoast(tx('Integración desactivada. La interfaz local se cerrará cuando Steam se reinicie.')); }); re(); return; }
  if (k==='tog' && v==='vulkan'){ const on = el.getAttribute('aria-checked')!=='true'; el.setAttribute('aria-checked', on); ajustarSteam(on ? VUL : {enable_shader_background_processing:false}).then(re); return; }
  if (k==='idi'){ if (v!==IDI.id || (IDIE.steam && IDIE.steam!==v)) abrirVentana({tipo:'idi', id:v, volver:`[data-k="idi-${v}"]`}); return; }
  if (k==='idiya'){ abrirVentana({tipo:'idi', id:IDI.id, volver:'[data-k="idiya"]'}); return; }
  if (k==='idimando'){ abrirVentana({tipo:'idi', solo:true, mando:true, id:IDI.id, volver:'[data-k="idimando"]'}); return; }
  if (k==='enlazar'){ window.launcher.enlace('on').then(r => { re(); if (!r.ok) vtoast(NOENL[r.error] || NOENL.canal); }); return; }
  if (k==='tog' && v==='musica'){ setCfg('musica', !cfg('musica')); musica(); re(); return; }
  if (k==='tog'){ if (v==='snd'){ S.snd = S.snd===false; save(); if (S.snd) SND.play('ok'); } else setCfg(v, !cfg(v)); el.setAttribute('aria-checked', el.getAttribute('aria-checked')!=='true'); viewGlow(); return; }
  if (k==='seg'){ const j = v.indexOf(':'), n = v.slice(0,j), q = v.slice(j+1); setCfg(n, n==='cols' ? +q : n==='h12' ? q==='true' : q); re(); return; }
  if (k==='vol'){ setCfg('vol', Math.max(0, Math.min(100, cfg('vol') + +v))); re(); return; }
  if (k==='mvol'){ setCfg('musVol', Math.max(0, Math.min(100, cfg('musVol') + +v))); if (MUS.on) musSubir(musGan(), .15); re(); return; }
  if (k==='hear'){ SND.play(v); return; }
  if (k==='padtest'){ padTest = !padTest; padHold = 0; re(); if (padTest && !padNow()) vtoast(tx('No detecto ningún mando. Conéctalo y pulsa uno de sus botones.')); return; }
  if (k==='pin' || k==='pincambiar' || k==='pinquitar'){ pedirPin({pin:'crear', pincambiar:'cambiar', pinquitar:'quitar'}[k]); return; }
  if (k==='guia' && enlaceE==='listo'){ const on = guiaE!=='si'; ajustarSteam({controller_guide_button_focus_steam:on}).then(ok => { re(); vtoast(!ok ? tx('Steam no aceptó el cambio.') : on ? tx('Interfaz superpuesta de Steam activada con el botón Guía.') : tx('El botón Guía abre únicamente el menú del launcher.')); }); return; }
  if (k==='guia'){ abrirVentana({tipo:'guia', on:guiaE!=='si', volver:'#view [data-k="guia"]'}); return; }
  if (k==='ponsteam'){ pedirSteam('instalarSteam', undefined, tx('Abriendo la página de descarga de Steam…')); return; }
  if (k==='sgponer'){ ponerSgdb(); return; } if (k==='sgclave'){ window.launcher.steam('sgdb').then(() => vtoast(tx('Abriendo SteamGridDB en el navegador…'))); return; }
  if (k==='sgquitar'){ window.launcher.cuadroClave('').then(() => { sgdb = false; sgMsg = ''; otrosCuadros(); panelPantalla(); }); return; }
  if (k==='actbuscar'){ buscarAct(); return; } if (k==='actponer'){ abrirVentana({tipo:'actual', volver:'#view [data-k="actponer"],.vcol .on'}); return; } if (k==='actrei'){ reiniciarAct(); return; }
  if (k==='avisosteam'){ pedirSteam('avisos', undefined, tx('Abriendo los ajustes de Steam…')); return; }
  if (k==='rumble'){ const p = padNow(), a = p && p.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', {duration:450, strongMagnitude:.8, weakMagnitude:.6}).catch(() => vtoast(tx('Este mando o navegador no permite la vibración.'))); else vtoast(p ? tx('Este mando o navegador no permite la vibración.') : tx('No detecto ningún mando.')); return; }
  if (k==='stop'){ pedirCancelar(v, `#view [data-k="stop:${v}"],.vcol .on`); return; }
  if (k==='un'){ accionReal('uninstall', GAMES.find(x => x.id===v), st(v)); return; }
  if (k==='reset'){ if (!S.rst){ S.rst = true; re(); return; } S.rst = false; S.set = {}; S.snd = true; applyCfg(); save(); re(); vtoast(tx('Ajustes restablecidos.')); }
}
function vgo(el){
  if (!el) return; el.focus({preventScroll:true}); viewGlow();
  if (el.closest('[data-z="bar"],[data-z="hero"],[data-z="act"],.vcol')) toTop();
  else if (el.closest('.vlist')){ const l = el.closest('.vlist'), q = el.getBoundingClientRect(), a = l.getBoundingClientRect(); l.scrollTo({top:l.scrollTop + q.top + q.height/2 - a.top - a.height/2, behavior:reduce() ? 'auto' : 'smooth'}); toTop(); }      /* Almacenamiento: solo se mueve la lista */
  else if (S.view==='settings' && document.querySelector('.vpan [data-z]')===el.closest('[data-z]')) toTop();
  else { const b = reduce() ? 'auto' : 'smooth', r = el.closest('.vrow'), q = el.getBoundingClientRect(); if (r) r.scrollTo({left:r.scrollLeft + q.left + q.width/2 - r.clientWidth/2, behavior:b}); window.scrollTo({top:window.scrollY + q.top + q.height/2 - innerHeight/2, behavior:b}); }
}
function dpadView(key){
  const v = $('view'), ae = document.activeElement, h = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0, d = key==='ArrowDown' ? 1 : -1;
  if (capI>=0){ const n = (ITEMS[S.sg] || {}).caps || 1; if (h && n>1) verCaptura((capI+h+n)%n); return; }
  const nav = [...document.querySelectorAll('.nav button'), $('fbtn'), $('nbtn'), $('sbtn'), $('avatar')].filter(e => e.offsetParent!==null), toTab = () => { aNav(vtab()); toTop(); viewGlow(); };
  if (!v.contains(ae)){
    if (h){ const i = nav.indexOf(ae); nav[Math.max(0, Math.min(nav.length-1, (i<0 ? nav.indexOf(vtab()) : i)+h))].focus({preventScroll:true}); }
    else if (d>0) deNav(ae), vgo(S.view==='settings' ? v.querySelector('.vcol .on') : v.querySelector('.vbar .on,[data-k="buy"]') || vfoc(v)[0]);
    return;
  }
  const near = (l, x) => l.reduce((b,e) => { const r = e.getBoundingClientRect(), q = Math.abs(r.left+r.width/2-x); return !b || q<b[1] ? [e,q] : b; }, null)[0];
  const a = ae.getBoundingClientRect(), cx = a.left+a.width/2, col = ae.closest('[data-col]');
  if (col){
    const l = vfoc(col), i = l.indexOf(ae);
    if (h>0){ const f = vfoc(v.querySelector('.vpan'))[0]; if (f) vgo(f); } else if (!h){ if (i+d<0) toTab(); else if (l[i+d]){ vgo(l[i+d]); setSec(l[i+d].dataset.k); } }
    return;
  }
  const zs = [...v.querySelectorAll('[data-z]')].filter(z => vfoc(z).length), z = ae.closest('[data-z]'), zi = zs.indexOf(z), l = z ? vfoc(z) : [];
  /* Carrito: la lista a un lado y el total al otro */
  if (h && ae.closest('.crc')){ const lado = ae.closest('.crs'); if (h>0 && !lado && (ae.matches('.vchip') || !z.querySelector('.vchip'))){ vgo(v.querySelector('.crs .btn')); return; } if (h<0 && lado){ const f = vfoc(v.querySelector('.crl')).filter(e => e.matches('.vchip')); vgo(f.reduce((b,e) => Math.abs(e.getBoundingClientRect().top-a.top) < Math.abs(b.getBoundingClientRect().top-a.top) ? e : b, f[0])); return; } }
  if (h){
    if (z && z.dataset.z==='hero'){ heroGo(h); return; }
    const s = l.filter(e => { const r = e.getBoundingClientRect(); return Math.abs(r.top+r.height/2-a.top-a.height/2) < 24; }), t = s[s.indexOf(ae)+h];
    if (t) vgo(t); else if (h<0 && S.view==='settings') vgo(v.querySelector('.vcol .on'));
    return;
  }
  const edge = (c, down) => { const y = e => { const r = e.getBoundingClientRect(); return r.top+r.height/2; }, m = (down ? Math.min : Math.max)(...c.map(y)); return c.filter(e => Math.abs(y(e)-m) < 24); };
  const same = l.filter(e => { const r = e.getBoundingClientRect(); return d>0 ? r.top >= a.bottom-4 : r.bottom <= a.top+4; });
  if (same.length){ vgo(near(edge(same, d>0), cx)); return; }
  const nz = zs[zi+d]; if (!nz){ if (d<0) toTab(); return; }
  vgo(near(edge(vfoc(nz), d>0), cx));
}
$('view').addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('vrow')) vfade(e.target); }, true);
$('view').addEventListener('input', e => { if (e.target.id!=='sq') return; S.sq = e.target.value; if (S.sq && S.sfil!=='home'){ S.sfil = 'home'; document.querySelectorAll('.vbar .vchip').forEach(b => b.classList.toggle('on', b.dataset.k==='f-home')); } clearTimeout(sqT); sqT = setTimeout(pintarTienda, 350); });
$('view').addEventListener('focusin', viewGlow);
/* Mando: estado y prueba de botones */
/* Mientras hay un juego abierto detrás, el mando lo retiene src/main para que no lo reciba también el juego: aquí se ve como si estuviera conectado al navegador */
const PADR = {a:0, b:1, x:2, y:3, L:4, R:5, o:9, u:12, d:13, l:14, r:15};
const padNow = () => { try{ const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) || null; if (!enJuego || !manoV) return p; const b = Array.from({length:17}, () => ({pressed:false, value:0})); for (const k in PADR) if (manoR[k]) b[PADR[k]] = {pressed:true, value:1}; return {id:p ? p.id : padVisto, buttons:b, axes:[0,0,0,0]}; }catch(e){ return null; } };
const padText = p => mandosL.length ? tx('Conectado:') + ' ' + mandosL.map(m => escA(m.nombre) + (m.bat && m.bat.pc!==null ? ` (${m.bat.pc} %)` : '')).join(', ') + '.' : p ? tx('Conectado:') + ' ' + escA(String(p.id).replace(/\s*\(.*$/,'')) + '.' : tx('Ningún mando detectado. Conéctalo y pulsa uno de sus botones.');
function padShow(p, now){
  document.querySelectorAll('[data-pb]').forEach(e => { const b = p.buttons[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15][+e.dataset.pb]]; e.classList.toggle('on', !!(b && b.pressed)); });
  document.querySelectorAll('[data-st]').forEach(e => { const i = +e.dataset.st*2; e.style.transform = `translate(${(p.axes[i]||0)*30}px,${(p.axes[i+1]||0)*30}px)`; });
  if (p.buttons[1] && p.buttons[1].pressed){ if (!padHold) padHold = now; else if (now-padHold > 1200){ padTest = false; padHold = 0; renderPanel(); } } else padHold = 0;
}
['gamepadconnected','gamepaddisconnected'].forEach(n => window.addEventListener(n, () => { const e = $('padst'); if (e) e.innerHTML = padText(padNow()); }));

const FILTERS = [['installed',tx('Instalados')],['library',tx('Biblioteca')]];
