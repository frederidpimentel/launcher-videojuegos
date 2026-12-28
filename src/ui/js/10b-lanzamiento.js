/* ===== Abrir un juego =====
   Al pulsar Jugar solo queda el mensaje de abajo mientras Steam prepara el juego; sus ventanas informativas las oculta src/main/juego.js.
   Cuando el juego arranca empieza la animación: arte a pantalla completa, logotipo y negro. Ese negro se queda puesto detrás del juego hasta
   que se cierra, tarde lo que tarde en cargar, así que el menú nunca asoma entre medias. Con el botón Home se puede salir de él. */
let lanz = null, lanzT = -1e9, abriendo = '', enJuego = '', luego = '', verVolver = '';  /* lanz: animación en pantalla · lanzT: última vez que se pulsó Jugar · abriendo: juego que Steam está preparando · enJuego: juego en marcha · luego: el que se abrirá al cerrar el actual · verVolver: juego cuyo botón dice «Volver al juego» */
const LZ = {logo:900, negro:3100, fin:3700, soltar:900};
/* Las imágenes se piden al pulsar Jugar, para que estén listas cuando el juego arranque */
function prepararLanzamiento(id){ [imagenDe(id, 'banner'), `arte/${id}/logo`].forEach(u => { const i = new Image(); i.src = u; }); }

/* Mensaje de abajo: se queda mientras dura la preparación */
function decirLanz(t){
  let e = $('lzmsg'); if (!t){ if (e){ e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) e.remove(); }, 300); } return; }
  if (!e){ e = document.createElement('div'); e.id = 'lzmsg'; e.className = 'vtoast'; e.setAttribute('role','status'); document.body.appendChild(e); }
  if (e.textContent!==t) e.textContent = t; e.getBoundingClientRect(); e.classList.add('on');
}
const PASOS = [[/Shader/i,tx('Preparando los gráficos (Vulkan)…')],[/Cloud/i,tx('Sincronizando la partida guardada…')],[/InstallScript|Prerequisite/i,tx('Preparando el juego por primera vez…')],[/Update|Download/i,tx('Actualizando el juego…')]];
let pasoT = 0;
function pasoLanz(id, tipo){   /* solo se cuenta un paso si dura lo bastante para leerlo */
  clearTimeout(pasoT); const g = GAMES.find(x => x.id===id), p = PASOS.find(q => q[0].test(tipo)); if (!g) return;
  const base = `${tx('Iniciando {0}…', g.title)}`; if (!p){ decirLanz(base); return; } pasoT = setTimeout(() => { if (abriendo===id) decirLanz(`${g.title}: ${p[1][0].toLowerCase()+p[1].slice(1)}`); }, 1500);
}

function lanzar(id, ya){
  const g = GAMES.find(x => x.id===id); if (!g || boot || lanz) return;
  const e = document.createElement('div'), t0 = performance.now(), quieto = reduce(); e.id = 'lanza'; e.setAttribute('role','status'); e.setAttribute('aria-label', `${tx('Abriendo {0}', g.title)}`);
  e.innerHTML = `<div class="lzf"></div><div class="lzg"><img class="lza" src="${imagenDe(id, 'banner')}" alt=""><div class="lzs"></div><div class="lzl"><img src="arte/${id}/logo" alt=""><b hidden>${g.title}</b></div></div><div class="lzn"></div><p class="lzp" hidden></p>`;
  const li = e.querySelector('.lzl img'); li.onerror = () => { li.remove(); e.querySelector('.lzl b').hidden = false; };
  document.body.appendChild(e); lanz = {e, id, t0:ya ? -1e9 : t0, g, visto:false, hay:!!ya};
  if (ya){ e.querySelector('.lzn').style.opacity = 1; return; }                       /* el juego ya está delante: solo hace falta el negro de detrás */
  const A = (q, k, o) => e.querySelector(q).animate(k, {fill:'both', easing:'cubic-bezier(.22,.8,.3,1)', ...o});
  e.animate([{opacity:0},{opacity:1}], {duration:quieto ? 1 : 420, easing:'ease-out', fill:'backwards'});
  if (!quieto) A('.lza', [{transform:'scale(1.08)'},{transform:'scale(1)'}], {duration:LZ.fin, easing:'cubic-bezier(.16,.6,.3,1)'});
  A('.lzs', [{opacity:0},{opacity:1}], {duration:900, delay:LZ.logo-200});
  A('.lzl', quieto ? [{opacity:0},{opacity:1}] : [{opacity:0, transform:'scale(.94)'},{opacity:1, transform:'scale(1)'}], {duration:quieto ? 1 : 1000, delay:quieto ? 0 : LZ.logo});
  A('.lzn', [{opacity:0},{opacity:1}], {duration:LZ.fin-LZ.negro, delay:LZ.negro, easing:'ease-in'});
}
/* El selector vuelve al juego en el menú principal; en las demás pantallas se queda donde estaba */
function selectorAlJuego(id){
  if (S.det || S.tro || S.view || S.cmodal) return; if (S.sel!==id && GAMES.some(g => g.id===id) && $('row').querySelector(`.tile[data-id="${id}"]`)) select(id);
  const t = $('row').querySelector('.tile.sel'); if (t){ t.focus({preventScroll:true}); if (S.filter!=='library') window.scrollTo({top:0, behavior:'instant'}); soltarMarco(); }
}
/* Quita el negro de detrás del juego y deja el menú. Por ahora, al cerrar un juego no hay animación */
function soltarLanzamiento(){ const L = lanz; if (!L) return; lanz = null; clearTimeout(L.pT); bootPadHeld = true; selectorAlJuego(L.id); L.e.remove(); }
/* Pulsar algo sobre el negro no lo quita: dice qué está pasando */
function tocarLanzamiento(){
  if (!lanz || S.home || performance.now()-lanz.t0 < LZ.fin) return; const p = lanz.e.querySelector('.lzp'), L = lanz;
  p.innerHTML = `<span>${L.hay || L.visto ? tx('{0} sigue abierto.', L.g.title) : `${tx('{0} se está abriendo.', L.g.title)}`}</span>${pista([ATAJO], ['home'], tx('Menú'))}`; p.hidden = false; clearTimeout(L.pT); L.pT = setTimeout(() => { p.hidden = true; }, 3500);
}
window.addEventListener('keydown', e => { if (!lanz || S.home || /^F\d+$|^Shift$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tocarLanzamiento(); }, true);
window.addEventListener('pointerdown', e => { if (!lanz || S.home) return; e.preventDefault(); e.stopImmediatePropagation(); tocarLanzamiento(); }, true);
/* Si se llega aquí con el juego abierto (por ejemplo, con Alt+Tab), se dice cómo seguir */
window.addEventListener('focus', () => setTimeout(() => { if (lanz && lanz.hay && document.hasFocus()) tocarLanzamiento(); }, 500));
/* Volver al juego: el negro se pone detrás antes de que su ventana pase delante */
function volverAlJuego(){ if (!enJuego) return; if (!lanz) lanzar(enJuego, true); quitarHome(); window.launcher.juego('volver'); }
function cerrarJuego(){ const g = GAMES.find(x => x.id===enJuego); if (g) decirLanz(`${tx('Cerrando {0}…', g.title)}`); window.launcher.juego('cerrar').then(ok => { if (!ok){ luego = ''; decirLanz(''); vtoast(tx('No se pudo cerrar el juego.')); } }); }

/* Steam necesita una respuesta: ventana propia que explica qué pide. Steam solo admite la respuesta en la suya, que se enseña al continuar */
const PIDE = {
  ShowEula:[tx('Condiciones de uso'), tx('El editor pide que aceptes sus condiciones antes de jugar. Steam solo las registra en su propia ventana, y solo la primera vez.'), tx('Leer y aceptar')],
  ShowLaunchOption:[tx('Elige cómo abrirlo'), tx('Este juego se puede abrir de varias maneras. Si marcas en Steam que recuerde tu elección, no volverá a preguntar.'), tx('Elegir')],
  ShowGameArgs:[tx('Opciones de inicio'), tx('Steam quiere confirmar las opciones con las que se va a abrir el juego.'), tx('Revisar')],
  ShowInterstitials:[tx('Aviso sobre el juego'), tx('Steam quiere enseñarte un aviso antes de empezar, por ejemplo sobre el uso del mando.'), tx('Ver aviso')],
  SynchronizingCloud:[tx('Partida guardada'), tx('La partida de este PC y la de la nube no coinciden, o sigue abierta en otro equipo. Hay que elegir cuál se usa.'), tx('Elegir')],
  ShowSteamPlayWarning:[tx('Juego de Windows'), tx('Este juego se abre con Proton y Steam quiere confirmarlo la primera vez.'), tx('Continuar')],
  fallo:[tx('Steam no pudo abrir el juego'), tx('Steam explica el motivo en su ventana.'), tx('Ver el motivo')],
  quieto:[tx('Está tardando más de lo normal'), tx('Steam lleva un rato sin avanzar. Puedes seguir esperando o mirar qué ocurre en su ventana.'), tx('Ver Steam')]
};
const pideDe = t => PIDE[t] || (/Cloud/i.test(t) ? PIDE.SynchronizingCloud : [tx('Steam necesita una respuesta'), tx('Steam pregunta algo antes de abrir el juego.'), tx('Ver la pregunta')]);
VENTANAS.lanzar = () => {
  const [t, x, b] = pideDe(vent.pide), g = GAMES.find(y => y.id===vent.id) || NULO;
  return `<div class="whd"><img src="${cabDe(vent.id)}" alt=""><div><h2>${t}</h2><b>${g.title}</b></div></div><p class="wp">${x}</p><div class="wb"><button class="btn primary" data-w="lzver">${b}</button>${vent.pide==='quieto' ? `<button class="btn" data-w="no">${tx('Seguir esperando')}</button>` : ''}<button class="btn" data-w="lzno">${vent.pide==='fallo' ? tx('Cerrar') : tx('No abrir el juego')}</button></div>`;
};
document.addEventListener('click', e => { const b = vent && vent.tipo==='lanzar' && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const k = b.dataset.w; if (k!=='lzver' && k!=='lzno') return; e.stopImmediatePropagation(); const id = vent.id; cerrarVentana(); if (k==='lzno') responderNo(id); else window.launcher.responder('ver'); }, true);

const repintar = () => { if (S.tro || S.view || boot) return; S.keepY = true; render(); S.keepY = false; };
window.launcher.alJugar(({id, estado, tipo, det, datos, pc, ya, hay, estaba}) => {
  const mia = lanz && lanz.id===id, cerrarAviso = () => { clearTimeout(pregT); if (vent && (vent.tipo==='lanzar' || (vent.tipo==='steam' && vent.pide!=='fallo2'))) cerrarVentana(); };
  if (estado==='paso'){ avanceS = 0; if (abriendo===id){ if (vent && vent.tipo==='steam' && !new RegExp(tipo).test(vent.pide)) cerrarAviso(); if (!(vent && vent.tipo==='steam')) pasoLanz(id, tipo); } }
  else if (estado==='avance') avanceSteam(id, tipo, pc);
  else if (estado==='fallo'){ cerrarAviso(); abriendo = ''; clearTimeout(pasoT); decirLanz(''); preguntaSteam(id, 'fallo2', tipo); }
  else if (estado==='pregunta' && (datos!==undefined || tipo==='lento')){ if (abriendo===id) preguntaSteam(id, tipo, det, datos); }
  else if (estado==='pregunta'){ if (!abriendo || S.cmodal || boot) return; clearTimeout(pasoT); decirLanz(''); abrirVentana({tipo:'lanzar', id, pide:tipo, volver:S.det ? '#det [data-dn="play"]' : '#row .tile.sel', alSalir:tipo==='quieto' ? null : () => responderNo(id)}); }
  else if (estado==='respondida') cerrarAviso();
  else if (estado==='abierto'){ abriendo = ''; enJuego = id; clearTimeout(pasoT); decirLanz(''); cerrarAviso(); if (estaba){ verVolver = id; repintar(); } else lanzar(id, ya); }
  else if (estado==='ventana'){ if (mia){ lanz.hay = hay; if (hay) lanz.visto = true; } }
  else {
    if (estado==='nada' && abriendo===id && enlaceE==='listo') vtoast(`${tx('Steam no llegó a abrir {0}. Inténtalo otra vez.', (GAMES.find(x => x.id===id) || NULO).title)}`);
    if (abriendo===id) abriendo = ''; if (enJuego===id){ enJuego = verVolver = ''; manoV = false; } if (estado==='cerrado') callarFoco();      /* el selector vuelve al juego sin sonar */
    clearTimeout(pasoT); decirLanz(''); cerrarAviso(); if (S.home) quitarHome(); if (mia) soltarLanzamiento(); repintar(); if (estado==='cerrado' && !mia) selectorAlJuego(id);
    if (luego && estado==='cerrado'){ const n = luego; luego = ''; lanzT = -1e9; setTimeout(() => empezarJuego(n), 1200); }
  }
});
