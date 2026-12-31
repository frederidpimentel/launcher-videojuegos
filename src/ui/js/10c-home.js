/* ===== Menú Home: se abre con el botón central del mando desde cualquier sección o con un juego delante =====
   Con el juego delante, el menú se dibuja encima de él sin quitarle el foco: aquí vive el menú de verdad y sobre.html enseña una copia. */
const HI = {
  menu:'M3.5 11.2L12 4l8.5 7.2M6 9.5V20h4.5v-5.5h3V20H18V9.5', cerrar:'M6 6l12 12M18 6L6 18', avisos:'M6 15V10a6 6 0 0 1 12 0v5l1.5 2.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0',
  amigos:'M9 4.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7zM2.5 19.5v-.5a6.5 5 0 0 1 13 0v.5zM15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6a5 4.4 0 0 1 3.5 4.4v.5', sonido:'M4 9.5v5h3.5l5 4v-13l-5 4zM16 9a4.2 4.2 0 0 1 0 6M18.8 6.2a8.2 8.2 0 0 1 0 11.6',
  energia:'M12 3.5v8M7 6.5a7.5 7.5 0 1 0 10 0', ajustes:'M4 7h9M17 7h3M15 4.8v4.4M4 17h3M11 17h9M9 14.8v4.4'
};
const hic = k => k==='mando' ? `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${DPAD}"/></svg>` : `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${HI[k]}"/></svg>`;
let homeP = '', homeA = null, homeS = false,      /* homeS: el menú está encima del juego */
   volu = null, mandosL = [];
const barraHome = () => [['menu', enJuego || S.view || S.det || S.tro || S.filter!=='installed' ? tx('Menú principal') : tx('Inicio')], ...(enJuego ? [['cerrar',tx('Cerrar el juego')]] : []), ['avisos',tx('Notificaciones')], ['amigos',tx('Amigos')], ['sonido',tx('Sonido')], ['mando',tx('Mando')], ['ajustes',tx('Ajustes')], ['energia',tx('Apagar')]];
/* Batería: tres rayas, verdes, naranjas o roja según lo que quede */
const pila = b => !b ? '' : `<svg class="pila n${b.n}" role="img" aria-label="${tx('Batería: {0}', b.pc!==null ? b.pc+' %' : [tx('agotada'),tx('baja'),tx('media'),tx('alta')][b.n])}" width="38" height="20" viewBox="0 0 38 20"><rect x="1" y="1" width="32" height="18" rx="4.5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M36 7v6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>${[0,1,2].slice(0, b.n).map(i => `<rect class="ry" x="${5+i*8.8}" y="4.8" width="6.4" height="10.4" rx="1.8"/>`).join('')}</svg>`;
function tarjetas(){
  const g = GAMES.find(x => x.id===enJuego), l = []; if (g){
    const [n, t] = achOf(g.id); l.push(`<button class="hmt gr" data-h="volver"><img class="hmti" src="${imagenDe(g.id,'banner')}" alt=""><span class="hmtl"><img src="arte/${g.id}/logo" alt="${escA(g.title)}"></span><span class="hmtx"><b>${tx('Volver al juego')}</b><em>${g.title}</em></span></button>`);
    if (t) l.push(`<button class="hmt" data-h="logros"><span class="hmtm">${MD('currentColor',46)}</span><span class="hmtx"><b>${tx('Logros')}</b><em>${tx('{0} de {1} ({2} %)', n, t, pctOf(n,t))}</em><i class="dbarm ${n>=t ? 'full' : ''}"><i style="width:${pctOf(n,t)}%"></i></i></span></button>`);
  }
  bajando().slice(0,3).forEach(x => { const s = st(x.id); l.push(`<button class="hmt" data-h="baja:${x.id}"><img class="hmti" src="${cabDe(x.id)}" alt=""><span class="hmtx"><b>${x.title}</b><em>${dlLinea(x.id, s)}</em></span></button>`); });
  return l.join('');
}
function panelHome(){
  const t = (h, c) => `<h3>${h}</h3>${c}`;
  if (homeP==='avisos') return t(tx('Notificaciones'), NOTIFS.slice(0,7).map(x => `<button class="ni ${(S.nread||[]).includes(x.id) ? 'rd' : ''}" data-h="aviso:${x.id}"><img src="${COVERS[x.g]}" alt=""><div><b>${x.t}</b><span>${x.m} · ${x.w}</span></div><i></i></button>`).join('') || `<p>${tx('No hay notificaciones.')}</p>`) + (NOTIFS.length ? `<button class="btn" data-h="vaciar">${tx('Vaciar')}</button>` : '');
  if (homeP==='amigos') return panelAmigos();
  if (homeP==='sonido') return t(tx('Sonido'), !volu ? `<p>${tx('No se puede leer el volumen del sistema.')}</p>` : `<button class="hmv ${volu.mudo ? 'mudo' : ''}" data-h="mudo" role="slider" aria-label="${tx('Volumen')}" aria-valuenow="${volu.v}"><span>${volu.mudo ? tx('Silenciado') : tx('Volumen')}</span><b>${volu.v} %</b><i class="vlev"><i style="width:${Math.min(100, volu.v)}%"></i></i></button><p class="hmn">${pista(['←','→'],['dh'],tx('Subir o bajar'))} ${pista(['Enter'],['a'], volu.mudo ? tx('Activar') : tx('Silenciar'))}</p>`);
  if (homeP==='mando') return t(tx('Mando'), (mandosL.map(m => `<div class="hmm">${hic('mando')}<b>${escA(m.nombre)}</b>${m.bat ? `<span>${m.bat.carga ? (tx('Cargando ·') + ' ') : ''}${m.bat.pc!==null ? m.bat.pc+' %' : ''}</span>${pila(m.bat)}` : `<span>${m.leyendo ? tx('Leyendo la batería…') : tx('Sin datos de batería')}</span>`}</div>`).join('') || `<p>${tx('No hay ningún mando conectado.')}</p>`) + `<button class="btn" data-h="ajmando">${tx('Ajustes del mando')}</button>`);
  if (homeP==='apagar') return t(tx('¿Apagar el PC?'), `<p>${enJuego ? tx('Hay un juego abierto: se perderá lo que no hayas guardado.') : tx('Se cerrarán todos los programas abiertos.')}</p><button class="btn" data-h="atras">${tx('Cancelar')}</button><button class="btn" data-h="apagarsi">${tx('Apagar')}</button>`);
  if (homeP==='cerrar') return t(`${tx('¿Cerrar {0}?', (GAMES.find(x => x.id===enJuego) || NULO).title)}`, `<p>${tx('Se perderá lo que no hayas guardado.')}</p><button class="btn" data-h="atras">${tx('Cancelar')}</button><button class="btn" data-h="cerrarsi">${tx('Cerrar el juego')}</button>`);
  return '';
}
function pintarHome(foco){
  const e = $('home'); if (!e) return; const ae = document.activeElement, k = foco || (e.contains(ae) ? ae.dataset.h : '');
  const ico = {apagar:'energia'}[homeP] || homeP; e.querySelector('.hmc').innerHTML = homeP ? '' : tarjetas();
  e.querySelector('.hmb').innerHTML = barraHome().map(([q,t]) => { const un = q==='avisos' ? NOTIFS.filter(x => !(S.nread||[]).includes(x.id)).length : 0; return `<button class="hmi ${ico===q ? 'on' : ''}" data-h="${q}" aria-label="${t}">${hic(q)}${un ? `<i class="ndot">${un}</i>` : ''}<em>${t}</em></button>`; }).join('');
  e.querySelectorAll('.hmtl img').forEach(i => { i.onerror = () => i.parentNode.remove(); });
  const p = e.querySelector('.hmp'); const sc = {}, txa = $('amtx') ? $('amtx').value : ''; p.querySelectorAll('[data-sc]').forEach(x => { sc[x.dataset.sc] = x.scrollTop; }); p.hidden = !homeP; p.innerHTML = panelHome(); p.classList.toggle('ancho', !!p.querySelector('.am')); e.classList.toggle('conp', !!homeP);
  p.querySelectorAll('[data-sc]').forEach(x => { x.scrollTop = sc[x.dataset.sc] || 0; }); if (txa && $('amtx')) $('amtx').value = tx; { const c = p.querySelector('.amc.chat'); if (c && !sc.amc) c.scrollTop = c.scrollHeight; }
  if (homeP){ const b = e.querySelector('.hmi.on'); if (b){ const r = b.getBoundingClientRect(), w = p.offsetWidth; p.style.left = Math.max(24, Math.min(innerWidth-w-24, r.left+r.width/2-w/2))+'px'; } }
  e.querySelector('.hmy').innerHTML = pista(['Enter'],['a'],tx('Elegir')) + pista(['Esc'],['b'], homeP ? tx('Atrás') : enJuego && lanz ? tx('Volver al juego') : tx('Cerrar'));
  const f = (k && [...e.querySelectorAll('[data-h]')].find(x => x.dataset.h===k)) || e.querySelector(homeP ? '.hmp button' : '.hmt') || e.querySelector('.hmi.on') || e.querySelector('.hmi'); if (f) f.focus({preventScroll:true}); espejar();
}
/* Manda a sobre.html cómo ha quedado el menú. Varios cambios seguidos van en un solo envío */
let espV = false;
function espejar(){
  if (!homeS || espV) return; espV = true; queueMicrotask(() => { espV = false; const e = $('home'); if (!homeS || !e) return; const f = document.activeElement, c = e.cloneNode(true); if (e.contains(f)){ const i = [...e.querySelectorAll('*')].indexOf(f), q = c.querySelectorAll('*')[i]; if (q) q.classList.add('foc'); }
    /* La copia no guarda hasta dónde se ha bajado en cada lista */
    { const o = [...e.querySelectorAll('[data-sc]')]; [...c.querySelectorAll('[data-sc]')].forEach((x,n) => { x.dataset.y = Math.round(o[n].scrollTop); }); }
    c.dataset.pad = document.documentElement.dataset.pad || 'xbox'; c.dataset.casa = casaPad(); c.dataset.modo = modo==='mando' ? 'mando' : 'teclado'; if (!reduce()) c.dataset.anima = 1; window.launcher.sobre('pinta', c.outerHTML).catch(() => {}); });
}
const puedeHome = () => !(boot || pinMv || padTest || S.home);
function abrirHome({foto = '', sobre = false} = {}){
  if (!puedeHome()){ if (sobre) window.launcher.sobre('cierra'); return; } const gj = GAMES.find(x => x.id===enJuego); if (S.cmodal){ if (vent && vent.tipo==='lanzar') return; closeCover(); } homeS = sobre; document.documentElement.classList.toggle('tapado', sobre); if (hayMenu()) cerrarMenus();
  homeA = document.activeElement; homeP = ''; S.home = true; const e = document.createElement('div'); e.id = 'home'; e.className = 'home' + (foto || sobre ? ' foto' : ''); e.setAttribute('role','dialog'); e.setAttribute('aria-label',tx('Menú Home'));
  e.innerHTML = `${foto ? `<img class="hmf" src="${foto}" alt="">` : ''}<div class="hms"></div>${gj ? `<div class="hmn1"><img src="arte/${gj.id}/logo" alt=""><b>${escA(gj.title)}</b></div>` : ''}<span class="clock hmh">${$('clock').textContent}</span><div class="hmc"></div><div class="hmp" hidden></div><div class="hmb"></div><div class="hmy"></div>`;
  { const l = e.querySelector('.hmn1 img'); if (l) l.onerror = () => { l.hidden = true; }; }
  document.body.appendChild(e); $('app').inert = true; pintarHome(enJuego ? 'volver' : 'menu'); SND.play('open'); sndChg = performance.now();
  if (!reduce() && !sobre){ const A = (x, y, d) => x && x.animate([{opacity:0, translate:`0 ${y}px`},{opacity:1, translate:'0 0'}], {duration:340, delay:d, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'}); A(e.querySelector('.hmb'), 40, 0); [...e.querySelectorAll('.hmt')].forEach((x,i) => A(x, 46, 50+i*45)); A(e.querySelector('.hmn1'), -26, 40); e.querySelector('.hms').animate([{opacity:0},{opacity:1}], {duration:240}); }
}
function quitarHome(){ const e = $('home'); if (!e) return; S.home = homeS = false; document.documentElement.classList.remove('tapado'); homeP = ''; soltarTeclas(); $('app').inert = false; e.remove(); if (homeA && homeA.isConnected && homeA!==document.body) homeA.focus({preventScroll:true}); else if (!lanz) enfocarInicio(); homeA = null; bootPadHeld = true; }
/* Cerrar el menú: si se abrió con el juego delante, se vuelve a él */
function cerrarHome(){
  const e = $('home'); if (!e) return; SND.play('close'); sndChg = performance.now(); if (homeS){ quitarHome(); window.launcher.sobre('cierra'); return; } if (enJuego && lanz){ volverAlJuego(); return; }
  if (reduce()){ quitarHome(); return; } const c = e.cloneNode(true); c.removeAttribute('id'); c.inert = true; quitarHome(); document.body.appendChild(c); c.animate([{opacity:1},{opacity:0}], {duration:180, fill:'forwards'}).onfinish = () => c.remove();
}
const atrasHome = () => { if (homeP){ const k = homeP==='apagar' ? 'energia' : homeP; homeP = ''; SND.play('back'); pintarHome(k); } else cerrarHome(); };
/* Salir del menú hacia una parte del launcher; el juego, si hay, sigue abierto detrás. negro: se deja puesto el fondo negro del juego */
function irDesdeHome(f, negro){ const s = homeS; navT = performance.now(); quitarHome(); if (lanz && !negro) soltarLanzamiento(); if (enJuego) verVolver = enJuego; repintar(); callarFoco(); f(); cr = null; snapT = performance.now()+320; if (s) window.launcher.sobre('ir'); }
async function ponerVol(v){ volu = await window.launcher.volumen(v).catch(() => null); if (S.home && homeP==='sonido') pintarHome('mudo'); }
async function hacerHome(x){
  const i = x.indexOf(':'), k = i<0 ? x : x.slice(0,i), v = i<0 ? '' : x.slice(i+1);
  if (k==='volver'){ if (homeS) cerrarHome(); else volverAlJuego(); return; }
  if (k==='menu'){ irDesdeHome(() => { setFilter('installed'); if (enJuego && S.sel!==enJuego) select(enJuego); const b = enJuego && document.querySelector('#actions [data-a="play"]'); if (b) b.focus({preventScroll:true}); else enfocarInicio(); }); return; }      /* con un juego abierto, el selector espera en «Volver al juego» */
  if (k==='logros'){ const id = enJuego; irDesdeHome(() => { setFilter('installed'); S.sel = id; render(); act('trophies'); }); return; }
  if (k==='baja'){ irDesdeHome(() => { setFilter('installed'); select(v); enfocarInicio(); }); return; }
  if (k==='ajustes' || k==='ajmando'){ irDesdeHome(() => { S.sec = k==='ajmando' ? 'pad' : 'user'; if (S.view==='settings') renderView(true); else setView('settings'); vgo(document.querySelector('.vcol .on')); }); return; }
  if (k==='aviso'){ S.nread = [...new Set([...(S.nread||[]), v])]; renderNotif(); save(); pintarHome(); return; }
  if (k==='vaciar'){ vaciarAvisos(); pintarHome('avisos'); return; }
  if (k==='amq'){ verAmigo(v); return; } if (k==='amt'){ verAmigo(CHT.quien, v); return; } if (k==='amenv'){ enviarMensaje(); return; } if (k==='amtx') return;
  if (k==='amesc'){ const id = CHT.quien; irDesdeHome(() => { setTimeout(() => { abrirHome(); homeP = 'amigos'; CHT.quien = id; CHT.tab = 'chat'; pintarHome('amtx'); abrirAmigos(); }, 60); }); return; }
  if (k==='aminv'){ const [q, t, app] = v.split(':'); aceptarInvitacion(q, +t, app); return; }
  if (k==='amigo'){ irDesdeHome(() => pedirSteam('chat', v, tx('Abriendo el chat en Steam…'))); return; }
  if (k==='mudo'){ ponerVol('mudo'); return; }
  if (k==='apagarsi'){ if (homeS) irDesdeHome(() => energia('apagar')); else energia('apagar'); return; }
  if (k==='cerrarsi'){ if (homeS){ irDesdeHome(cerrarJuego, true); return; } homeP = ''; pintarHome('cerrar'); cerrarJuego(); return; }
  if (k==='atras'){ atrasHome(); return; }
  if (k==='sonido' && homeP!==k) volu = await window.launcher.volumen().catch(() => null);
  if (k==='energia'){ homeP = homeP==='apagar' ? '' : 'apagar'; pintarHome(homeP ? '-' : k); return; }
  if (k==='mando') window.launcher.mandos().then(l => { mandosL = l; estiloMando(); if (S.home && homeP==='mando') pintarHome(); }).catch(() => {});
  homeP = homeP===k ? '' : k; if (S.home) pintarHome(homeP ? '-' : k); if (homeP==='amigos') abrirAmigos();
}
function navHome(key){
  const e = $('home'), ae = document.activeElement, dv = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0;
  if (dv && ae.dataset.h==='mudo' && volu){ ponerVol(Math.max(0, Math.min(100, volu.v+dv*5))); return; }
  const barra = [...e.querySelectorAll('.hmi')], i = barra.indexOf(ae); let t;
  if (dv && i>=0) t = barra[(i+dv+barra.length)%barra.length];
  else if (key==='ArrowUp' && i>=0) t = e.querySelector(homeP ? '.hmp button:last-of-type' : '.hmt');
  else { const l = [...e.querySelectorAll('[data-h]')].filter(x => x.offsetParent!==null); t = cercano(l, ae, key) || (key==='ArrowDown' && i<0 ? e.querySelector('.hmi.on') || barra[0] : null); }
  if (t){ t.focus({preventScroll:true}); if (t.closest('[data-sc]')) t.scrollIntoView({block:'nearest'}); else if (key==='ArrowUp' || key==='ArrowDown'){ const c = ae.closest('.amd') && e.querySelector('.amc.chat'); if (c && t.closest('.hmi')) c.scrollTop = c.scrollHeight; } SND.play('nav'); espejar(); }
}
/* Con el juego delante, o detrás del launcher, src/main retiene el mando y manda aquí cada botón: a b x y L R o, y l r u d para la dirección */
const manoR = {}; let repR = 0, manoV = false;
function soltarTeclas(){ clearTimeout(repR); for (const k in manoR) manoR[k] = false; }
function teclaHome(k, v){
  clearTimeout(repR); if (!v) return; const d = {l:'ArrowLeft', r:'ArrowRight', u:'ArrowUp', d:'ArrowDown'}[k];
  if (d){ navHome(d); let n = 0; const otra = () => { if (!homeS || !manoR[k]) return; navHome(d); repR = setTimeout(otra, Math.max(75, 120-(n++)*8)); }; repR = setTimeout(otra, 380); }
  else if (k==='b') atrasHome(); else if (k==='a'){ const f = document.activeElement; if (f && f.dataset && f.dataset.h) f.click(); }
}
window.launcher.alTecla(({k, v, teclado}) => { manoR[k] = v; if (!teclado) manoV = true; ponerModo(teclado ? 'teclado' : 'mando'); if (homeS) teclaHome(k, v); });
document.addEventListener('click', e => { const b = S.home && e.target.closest && e.target.closest('#home [data-h]'); if (b){ e.stopImmediatePropagation(); SND.play('ok'); hacerHome(b.dataset.h); } else if (S.home && e.target.closest('#home')) { e.stopImmediatePropagation(); if (e.target.closest('.hms')) atrasHome(); } }, true);
window.addEventListener('keydown', e => {
  if (!S.home || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return; e.stopImmediatePropagation();
  if (e.target.id==='amtx' && !['ArrowUp','ArrowDown','Escape','Tab'].includes(e.key)){ if (e.key==='Enter' && !e.isComposing){ e.preventDefault(); enviarMensaje(); } return; }
  if (e.key.startsWith('Arrow')){ e.preventDefault(); if (e.repeat && e.timeStamp-lastMv < 85) return; lastMv = e.timeStamp; navHome(e.key); }
  else if (e.key==='Escape' || e.key==='Backspace'){ e.preventDefault(); atrasHome(); } else if (e.key==='Tab') e.preventDefault();
}, true);
window.launcher.alHome(({juego, foto, sobre, pulsa, mantener, teclado}) => {
  if (pulsa!==undefined){ apretarAviso(pulsa); return; } if (mantener){ aceptarAviso(); return; } ponerModo(teclado ? 'teclado' : 'mando'); if (juego && GAMES.some(g => g.id===juego)){ enJuego = juego; if (S.home) quitarHome(); if (!lanz) lanzar(juego, true); abrirHome({foto, sobre}); } else if (S.home) cerrarHome(); else abrirHome(); });

/* ===== Avisos del mando =====
   Al conectarlo: su nombre y, en el mismo aviso, la batería en cuanto se conoce. Mientras se usa: solo la batería, una vez al bajar de cada escalón. */
const ICM = `<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="${DPAD}"/></svg>`, mandoA = (titulo, o) => ({titulo, icono:ICM, son:'open', ms:4500, ...o});
/* Pila tachada: sin batería o a punto de quedarse sin ella */
const PILA0 = `<svg class="pila n0" role="img" aria-label="${tx('Sin batería')}" width="38" height="24" viewBox="0 0 38 24"><rect x="1" y="3" width="32" height="18" rx="4.5" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M36 9v6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M25 1L9 23" stroke="#141a2b" stroke-width="7"/><path d="M25 1L9 23" stroke="#ff5252" stroke-width="2.8" stroke-linecap="round"/></svg>`;
const bateriaTxt = m => m.bat.pc!==null ? `${tx('{0}: batería al {1} % de su capacidad', m.nombre, m.bat.pc)}` : `${tx('{0}: batería {1}', m.nombre, [tx('agotada'),tx('baja'),tx('media'),tx('alta')][m.bat.n])}`;
const avisoBat = (m, o) => m.bat.n ? mandoA(bateriaTxt(m), {pila:pila(m.bat), son:m.bat.n>2 ? 'open' : 'close', ms:6000, ...o}) : mandoA(`${tx('El {0} está a punto de agotarse', m.nombre)}`, {pila:PILA0, son:'close', ms:7000, ...o});
/* Un mando casi sin batería puede apagarse nada más encenderlo: se espera a ver si aguanta antes de darlo por conectado */
const porVer = new Map();
function avisoMando(evento, m){
  const id = 'mando:'+m.id, con = () => avisoBajo(mandoA(m.nombre, {id, texto:tx('Conectado'), luego:m.bat ? avisoBat(m) : null})), espera = porVer.get(id);
  if (evento==='conectado'){ if (m.poca || (m.bat && !m.bat.n && !m.bat.carga)) porVer.set(id, setTimeout(() => { porVer.delete(id); con(); }, 2600)); else con(); }
  else if (evento==='bateria'){ if (m.primera) seguirEnCola(id, avisoBat(m)); } else if (evento==='nivel') avisoBajo(avisoBat(m));
  else if (evento==='desconectado'){
    clearTimeout(espera); porVer.delete(id); if (!m.agotado){ quitarDeCola(id); avisoBajo(mandoA(m.nombre, {texto:tx('Desconectado'), son:'close'})); return; }
    const o = mandoA(m.pronto ? `${tx('El {0} no se puede conectar: no tiene batería', m.nombre)}` : `${tx('El {0} se ha quedado sin batería', m.nombre)}`, {pila:PILA0, son:'close', ms:7000}); if (espera){ avisoBajo(o); return; } quitarDeCola(id); if (m.pronto) seguirEnCola(id, o); else avisoBajo(o);
  }
}
window.launcher.alMandos(({evento, mando, lista}) => {
  mandosL = lista || []; estiloMando(); if (evento==='conectado' || evento==='inicio') ofrecerGuia(); if (mando) avisoMando(evento, mando);
  if (homeS && !mandosL.length) cerrarHome(); else if (S.home && homeP==='mando') pintarHome();
});
/* Si el sistema no deja leer los mandos, el aviso sale con lo que sabe el navegador */
let arranque = performance.now();
window.addEventListener('gamepadconnected', e => { if (performance.now()-arranque < 4000) return; setTimeout(() => { if (!mandosL.length) avisoMando('conectado', {id:'nav', nombre:String(e.gamepad.id).replace(/\s*\(.*$/,'').trim() || tx('Mando'), bat:null}); }, 1500); });

/* ===== Menú que Steam abre con el mismo botón ===== */
let guiaE = '';
function leerGuia(){ if (ajustesS){ ofrecerGuia(); return; } window.launcher.guia().then(v => { const c = guiaE!==v; guiaE = v; ofrecerGuia(); if (c && S.view==='settings' && S.sec==='pad' && !padTest) renderPanel(); }).catch(() => {}); }
/* Con un mando conectado y ese menú activo, se propone quitarlo una sola vez, al entrar */
function ofrecerGuia(){ if (ofrecerIdioma() || ofrecerSteamEn() || ofrecerPrep()) return; if (cfg('enlace') || guiaE!=='si' || !mandosL.length || boot || S.guiaP || S.cmodal || S.home || S.det || S.tro || S.view || lanz || enJuego || abriendo) return; S.guiaP = 1; save(); abrirVentana({tipo:'guia', on:false, primera:true, volver:'#row .tile.sel'}); }
/* Una sola vez, al entrar: dónde se abren las páginas de Steam. Se puede cambiar después en Ajustes › Steam */
function ofrecerSteamEn(){
  if (S.steamP || boot || S.cmodal || S.home || S.det || S.tro || S.view || lanz || enJuego || abriendo) return false;
  abrirVentana({tipo:'steamen', en:cfg('steamEn'), volver:'#row .tile.sel,#row .vacio button', alSalir:() => { S.steamP = 1; save(); ofrecerGuia(); }}); return true;
}
VENTANAS.steamen = () => { const o = (k, t, d) => `<button class="wd wop ${vent.en===k ? 'on' : ''}" role="radio" aria-checked="${vent.en===k}" data-w="sten:${k}" ${vent.en===k ? 'data-foco' : ''}><span><b>${t}</b></span><em>${d}</em></button>`;
  return `<div class="wses"><h2>${tx('¿Dónde quieres abrir Steam?')}</h2><p class="wp">${tx('Se usará para la tienda, el pago del carrito, la comunidad, los perfiles y el chat. Puedes cambiarlo cuando quieras en Ajustes › Steam.')}</p></div>
    <div class="wds" role="radiogroup" aria-label="${tx('Dónde abrir Steam')}">${o('app',tx('Aplicación de Steam'), STEAM ? tx('Debe estar instalada. En este equipo ya lo está.') : tx('Debe estar instalada y no se ha encontrado en este equipo.'))}${o('web',tx('Navegador'),tx('Se abrirá en tu navegador predeterminado, con la sesión que tengas iniciada allí.'))}</div>
    <p class="wn">${tx('Para instalar y abrir juegos, la aplicación de Steam es necesaria en los dos casos.')}</p>
    <div class="wb"><button class="btn primary" data-w="stenok">${tx('Aceptar')}</button>${STEAM ? '' : `<button class="btn" data-w="steninst">${tx('Instalar Steam')}</button>`}</div>`; };
document.addEventListener('click', e => { const b = vent && vent.tipo==='steamen' && e.target.closest && e.target.closest('#cmodal [data-w]'); if (!b) return; const [k, v] = b.dataset.w.split(':'); if (k==='no') return; e.stopImmediatePropagation(); SND.play('ok');
  if (k==='sten'){ vent.en = v; pintarVentana(); } else if (k==='steninst') pedirSteam('instalarSteam', undefined, tx('Abriendo la página de descarga de Steam…')); else { setCfg('steamEn', vent.en); S.steamP = 1; save(); cerrarVentana(); setTimeout(ofrecerGuia, 500); } }, true);
VENTANAS.guia = () => `<div class="wses"><h2>${vent.primera ? tx('Botón Guía exclusivo del launcher') : vent.on ? tx('Activar la interfaz de Steam') : tx('Desactivar la interfaz de Steam')}</h2><p class="wp">${vent.on ? tx('El botón central del mando volverá a abrir también el menú de Steam.') : tx('El botón central del mando dejará de abrir el menú de Steam y solo abrirá el del launcher. El resto de Steam sigue igual.')}</p><p class="wp">${tx('Steam se cerrará un momento y volverá a abrirse en segundo plano. El launcher cambia una sola línea de su configuración y guarda antes una copia.')}${vent.primera ? (' ' + tx('Podrás cambiarlo en Ajustes › Mando.')) : ''}</p><p class="wn mal">${vent.error || ''}</p></div><div class="wb"><button class="btn primary" data-w="guiasi" ${vent.va ? 'disabled' : ''}>${vent.va ? tx('Un momento…') : vent.on ? tx('Activar') : tx('Desactivar')}</button><button class="btn" data-w="no">${vent.primera ? tx('Ahora no') : tx('Cancelar')}</button></div>`;
document.addEventListener('click', async e => {
  const b = vent && vent.tipo==='guia' && e.target.closest && e.target.closest('#cmodal [data-w="guiasi"]'); if (!b) return; const v = vent; v.va = true; v.error = ''; pintarVentana();
  const r = await window.launcher.guia(v.on).catch(() => ({ok:false})); v.va = false; guiaE = await window.launcher.guia().catch(() => ''); const m = r.ok ? '' : ({jugando:tx('Hay un juego abierto. Ciérralo antes.'), steam:tx('Steam no se cerró. No se ha cambiado nada.')})[r.error] || tx('No se pudo cambiar. En Steam está en Ajustes › Mando › «El botón guía activa Steam».');
  if (r.ok) vtoast(v.on ? tx('El menú de Steam vuelve a estar activo.') : tx('Listo: ese botón ya solo abre el menú del launcher.')); if (vent!==v){ if (m) vtoast(m); return; } if (r.ok){ cerrarVentana(); if (v.primera) return; renderPanel(); const f = document.querySelector('[data-k="guia"]'); if (f) f.focus({preventScroll:true}); } else { v.error = m; pintarVentana(); }
});
