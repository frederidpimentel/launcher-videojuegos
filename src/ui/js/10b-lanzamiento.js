/* ===== Abrir y cerrar un juego =====
   Al pulsar Jugar solo queda el mensaje de abajo mientras Steam prepara el juego; sus ventanas informativas las oculta src/main/juego.js.
   Cuando el juego arranca empieza la animación: arte a pantalla completa, logotipo y negro. Ese negro se queda puesto detrás del juego hasta
   que se cierra, tarde lo que tarde en cargar, así que el menú nunca asoma entre medias. Al cerrarse, el arte vuelve y deja paso al menú. */
let lanz = null, lanzT = -1e9, abriendo = '';  /* lanz: animación en pantalla · lanzT: última vez que se pulsó Jugar · abriendo: juego que Steam está preparando */
const LZ = {logo:900, negro:3100, fin:3700, soltar:900};
/* Las imágenes se piden al pulsar Jugar, para que estén listas cuando el juego arranque */
function prepararLanzamiento(id){ [imagenDe(id, 'banner'), `arte/${id}/logo`].forEach(u => { const i = new Image(); i.src = u; }); }

/* Mensaje de abajo: se queda mientras dura la preparación */
function decirLanz(t){
  let e = $('lzmsg'); if (!t){ if (e){ e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) e.remove(); }, 300); } return; }
  if (!e){ e = document.createElement('div'); e.id = 'lzmsg'; e.className = 'vtoast'; e.setAttribute('role','status'); document.body.appendChild(e); }
  if (e.textContent!==t) e.textContent = t; e.getBoundingClientRect(); e.classList.add('on');
}
const PASOS = [[/Shader/i,'Preparando los gráficos (Vulkan)…'],[/Cloud/i,'Sincronizando la partida guardada…'],[/InstallScript|Prerequisite/i,'Preparando el juego por primera vez…'],[/Update|Download/i,'Actualizando el juego…']];
let pasoT = 0;
function pasoLanz(id, tipo){   /* solo se cuenta un paso si dura lo bastante para leerlo */
  clearTimeout(pasoT); const g = GAMES.find(x => x.id===id), p = PASOS.find(q => q[0].test(tipo)); if (!g) return;
  const base = `Iniciando ${g.title} con Steam…`; if (!p){ decirLanz(base); return; } pasoT = setTimeout(() => { if (abriendo===id) decirLanz(`${g.title}: ${p[1][0].toLowerCase()+p[1].slice(1)}`); }, 1500);
}

function lanzar(id, ya){
  const g = GAMES.find(x => x.id===id); if (!g || boot || lanz) return;
  const e = document.createElement('div'), t0 = performance.now(), quieto = reduce(); e.id = 'lanza'; e.setAttribute('role','status'); e.setAttribute('aria-label', 'Abriendo '+g.title);
  e.innerHTML = `<div class="lzf"></div><div class="lzg"><img class="lza" src="${imagenDe(id, 'banner')}" alt=""><div class="lzs"></div><div class="lzl"><img src="arte/${id}/logo" alt=""><b hidden>${g.title}</b></div></div><div class="lzn"></div><p class="lzp" hidden></p>`;
  const li = e.querySelector('.lzl img'); li.onerror = () => { li.remove(); e.querySelector('.lzl b').hidden = false; };
  document.body.appendChild(e); lanz = {e, id, t0, g, visto:false, hay:!!ya, cierre:false};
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
/* Cierre, primera parte: del negro vuelve el arte. Se queda ahí si el juego todavía está terminando, y se deshace si abre otra ventana */
function empezarCierre(){
  if (!lanz || lanz.cierre) return; lanz.cierre = true; clearTimeout(lanz.pT); const {e} = lanz, n = e.querySelector('.lzn'); e.querySelector('.lzp').hidden = true;
  const o = getComputedStyle(n).opacity; n.getAnimations().forEach(a => a.cancel()); lanz.an = n.animate([{opacity:o},{opacity:0}], {duration:reduce() ? 1 : 620, easing:'ease-out', fill:'forwards'});
  if (!reduce()) e.querySelector('.lza').animate([{transform:'scale(1)'},{transform:'scale(1.03)'}], {duration:5000, easing:'ease-out', fill:'forwards'});
}
function deshacerCierre(){ if (!lanz || !lanz.cierre) return; lanz.cierre = false; const n = lanz.e.querySelector('.lzn'); n.animate([{opacity:getComputedStyle(n).opacity},{opacity:1}], {duration:200, fill:'forwards'}); }
/* Segunda parte: el logotipo se apaga, el arte se aleja y aparece el menú */
function terminarLanzamiento(){
  if (!lanz || lanz.fuera) return; const L = lanz; L.fuera = true; const falta = L.cierre ? 0 : 1; empezarCierre();
  setTimeout(() => {
    const {e} = L, q = reduce(); if (lanz===L) lanz = null; bootPadHeld = true; selectorAlJuego(L.id);
    e.style.background = 'none'; e.querySelector('.lzf').animate([{opacity:1},{opacity:0}], {duration:q ? 1 : 620, easing:'ease-out', fill:'forwards'});
    e.querySelector('.lzl').animate([{opacity:1},{opacity:0}], {duration:q ? 1 : 300, fill:'forwards'});
    const a = e.querySelector('.lzg').animate(q ? [{opacity:1},{opacity:0}] : [{opacity:1, transform:'scale(1)'},{opacity:0, transform:'scale(.94)'}], {duration:q ? 1 : 640, easing:'cubic-bezier(.4,0,.2,1)', fill:'forwards'});
    a.onfinish = () => e.remove(); setTimeout(() => e.remove(), 1200);
  }, reduce() ? 0 : falta ? 1150 : 350);
}
/* Volver al menú con el juego abierto: solo si se mantiene pulsado Atrás. Hasta que haya botón «home» */
function soltarLanzamiento(){ const L = lanz; if (!L || L.fuera) return; L.fuera = true; lanz = null; bootPadHeld = true; selectorAlJuego(L.id); const a = L.e.animate([{opacity:1},{opacity:0}], {duration:reduce() ? 1 : 380, easing:'ease-out', fill:'forwards'}); a.onfinish = () => L.e.remove(); setTimeout(() => L.e.remove(), 700); }
/* Pulsar algo sobre el negro no lo quita: dice qué está pasando */
function tocarLanzamiento(){
  if (!lanz || lanz.cierre || performance.now()-lanz.t0 < LZ.fin) return; const p = lanz.e.querySelector('.lzp'), L = lanz;
  p.innerHTML = `<span>${L.hay || L.visto ? `${L.g.title} sigue abierto.` : `${L.g.title} se está abriendo.`}</span>${pista(['Esc'], ['b'], 'Mantener para volver al menú')}`; p.hidden = false; clearTimeout(L.pT); L.pT = setTimeout(() => { p.hidden = true; }, 3500);
}
let atrasT = 0; const atrasLanz = on => { clearTimeout(atrasT); atrasT = on && lanz && performance.now()-lanz.t0 > LZ.fin ? setTimeout(soltarLanzamiento, LZ.soltar) : 0; };
window.addEventListener('keydown', e => { if (!lanz || /^F\d+$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; tocarLanzamiento(); if (e.key==='Escape') atrasLanz(true); }, true);
window.addEventListener('keyup', e => { if (e.key==='Escape') atrasLanz(false); }, true);
window.addEventListener('pointerdown', e => { if (!lanz) return; e.preventDefault(); e.stopImmediatePropagation(); tocarLanzamiento(); }, true);
/* El launcher recupera el foco con el juego sin ventanas y después de un buen rato jugando: se está cerrando */
window.addEventListener('blur', () => { atrasLanz(false); if (!lanz) return; lanz.desde = lanz.desde || performance.now(); if (!lanz.fuera) deshacerCierre(); });
const JUGADO = 15000;
function mirarCierre(){ const v = lanz && (lanz.visto || lanz.desde); if (v && !lanz.hay && document.hasFocus() && performance.now()-v > JUGADO) empezarCierre(); }
window.addEventListener('focus', () => setTimeout(mirarCierre, 60));

/* Steam necesita una respuesta: ventana propia que explica qué pide. Steam solo admite la respuesta en la suya, que se enseña al continuar */
const PIDE = {
  ShowEula:['Condiciones de uso', 'El editor pide que aceptes sus condiciones antes de jugar. Steam solo las registra en su propia ventana, y solo la primera vez.', 'Leer y aceptar'],
  ShowLaunchOption:['Elige cómo abrirlo', 'Este juego se puede abrir de varias maneras. Si marcas en Steam que recuerde tu elección, no volverá a preguntar.', 'Elegir'],
  ShowGameArgs:['Opciones de inicio', 'Steam quiere confirmar las opciones con las que se va a abrir el juego.', 'Revisar'],
  ShowInterstitials:['Aviso sobre el juego', 'Steam quiere enseñarte un aviso antes de empezar, por ejemplo sobre el uso del mando.', 'Ver aviso'],
  SynchronizingCloud:['Partida guardada', 'La partida de este PC y la de la nube no coinciden, o sigue abierta en otro equipo. Hay que elegir cuál se usa.', 'Elegir'],
  ShowSteamPlayWarning:['Juego de Windows', 'Este juego se abre con Proton y Steam quiere confirmarlo la primera vez.', 'Continuar'],
  fallo:['Steam no pudo abrir el juego', 'Steam explica el motivo en su ventana.', 'Ver el motivo'],
  quieto:['Está tardando más de lo normal', 'Steam lleva un rato sin avanzar. Puedes seguir esperando o mirar qué ocurre en su ventana.', 'Ver Steam']
};
const pideDe = t => PIDE[t] || (/Cloud/i.test(t) ? PIDE.SynchronizingCloud : ['Steam necesita una respuesta', 'Steam pregunta algo antes de abrir el juego.', 'Ver la pregunta']);
VENTANAS.lanzar = () => {
  const [t, x, b] = pideDe(vent.pide), g = GAMES.find(y => y.id===vent.id) || NULO;
  return `<div class="whd"><img src="${cabDe(vent.id)}" alt=""><div><h2>${t}</h2><b>${g.title}</b></div></div><p class="wp">${x}</p><div class="wb"><button class="btn primary" data-w="lzver">${b}</button>${vent.pide==='quieto' ? '<button class="btn" data-w="no">Seguir esperando</button>' : ''}<button class="btn" data-w="lzno">${vent.pide==='fallo' ? 'Cerrar' : 'No abrir el juego'}</button></div>`;
};
document.addEventListener('click', e => { const b = vent && vent.tipo==='lanzar' && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const k = b.dataset.w; if (k!=='lzver' && k!=='lzno') return; e.stopImmediatePropagation(); cerrarVentana(); if (k==='lzno'){ abriendo = ''; decirLanz(''); } window.launcher.responder(k==='lzver' ? 'ver' : 'no'); }, true);

window.launcher.alJugar(({id, estado, tipo, ya, hay}) => {
  const mia = lanz && lanz.id===id, cerrarAviso = () => { if (vent && vent.tipo==='lanzar') cerrarVentana(); };
  if (estado==='paso'){ if (abriendo===id) pasoLanz(id, tipo); }
  else if (estado==='pregunta'){ if (!abriendo || S.cmodal || boot) return; clearTimeout(pasoT); decirLanz(''); abrirVentana({tipo:'lanzar', id, pide:tipo, volver:S.det ? '#det [data-dn="play"]' : '#row .tile.sel'}); }
  else if (estado==='respondida') cerrarAviso();
  else if (estado==='abierto'){ abriendo = ''; clearTimeout(pasoT); decirLanz(''); cerrarAviso(); lanzar(id, ya); if (lanz && ya) lanz.visto = performance.now(); }
  else if (estado==='ventana'){ if (!mia) return; lanz.hay = hay; if (hay){ lanz.visto = lanz.visto || performance.now(); deshacerCierre(); } else setTimeout(mirarCierre, 700); }
  else { if (abriendo===id) abriendo = ''; clearTimeout(pasoT); decirLanz(''); cerrarAviso(); if (estado==='cerrado'){ if (mia) terminarLanzamiento(); else if (!lanz) selectorAlJuego(id); } }
});
