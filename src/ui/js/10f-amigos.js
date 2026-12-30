/* ===== Home › Amigos: chat e invitaciones, con los amigos a la izquierda =====
   Todo sale de la interfaz de Steam por la conexión interna (src/steam/agente.js). Sin ella, elegir un amigo abre su chat en Steam.
   Con un juego delante el menú se dibuja encima y no recibe el teclado: ahí se lee y se aceptan invitaciones; para escribir se pasa al launcher. */
const CHT = {quien:'', tab:'chat', l:null, ms:null, de:'', firma:'', no:false}; let chtR = 0, invPend = null;
const conChat = () => enlaceE==='listo' && !CHT.no, faceA = f => `<span class="fa" style="background:${f.c};--fs:${f.s==='p' ? '#4ade80' : f.s==='off' ? '#77809a' : '#66c0f4'}">${f.img ? `<img src="${f.img}" alt="">` : f.n[0]}</span>`;
const infoA = id => (CHT.l || {})[id] || {sin:0, ult:0, inv:[]}, invsA = id => infoA(id).inv, porAceptar = id => invsA(id).filter(i => i.vale).length;
const estadoA = f => f.s==='p' ? `${tx('Jugando a {0}', f.gn)}` : f.s==='off' ? (f.w ? `${tx('Última conexión: {0}', f.w)}` : tx('Desconectado')) : tx('En línea');
/* Primero quien ha escrito o ha invitado, después quien está jugando o en línea */
function amigosOrden(){ const v = f => (porAceptar(f.id) ? 8 : 0)+(infoA(f.id).sin ? 4 : 0)+(f.s==='p' ? 2 : f.s==='off' ? 0 : 1); return [...FRIENDS].sort((a,b) => v(b)-v(a) || infoA(b.id).ult-infoA(a.id).ult || a.n.localeCompare(b.n,LOC)).slice(0, 60); }
const horaC = t => { const d = new Date(t*1000), h = new Date(), z = n => String(n).padStart(2,'0'), hm = `${z(d.getHours())}:${z(d.getMinutes())}`; return d.toDateString()===h.toDateString() ? hm : `${z(d.getDate())}/${z(d.getMonth()+1)} ${hm}`; };
const tituloApp = (app, n) => (GAMES.find(g => g.id===app) || {}).title || limpio(n) || tx('un juego');
function mensajesH(){
  if (CHT.ms===null) return `<p class="amv" role="status">${tx('Leyendo la conversación…')}</p>`; if (!CHT.ms.length) return `<p class="amv">${tx('Todavía no hay mensajes.')}</p>`;
  return CHT.ms.map(m => `<div class="amm ${m.yo ? 'yo' : ''}"><span>${m.inv ? `<b>${m.yo ? tx('Le has invitado a jugar a {0}', tituloApp(m.inv)) : tx('Te ha invitado a jugar a {0}', tituloApp(m.inv))}</b>` : ''}${escA(m.x)}</span><em>${horaC(m.t)}</em></div>`).join('');
}
function invitacionesH(f){
  const l = invsA(f.id); if (!l.length) return `<p class="amv">${tx('{0} no te ha enviado ninguna invitación.', f.n)}</p>`;
  return l.map(i => { const t = tituloApp(i.app, i.juego), hay = st(i.app).status==='installed'; return `<div class="ami"><img src="${GAMES.some(g => g.id===i.app) ? cabDe(i.app) : `tienda/${i.app}/cabecera`}" alt=""><div><b>${t}</b><span>${i.hecha ? tx('Aceptada') : !i.vale ? tx('Caducada') : hay ? tx('Te invita a su partida') : tx('No lo tienes instalado')} · ${haceTxt(i.t)===tx('hoy') ? horaC(i.t) : haceTxt(i.t)}</span></div>${i.vale && hay ? `<button class="btn" data-h="aminv:${f.id}:${i.t}:${i.app}">${tx('Aceptar')}</button>` : ''}</div>`; }).join('');
}
function panelAmigos(){
  const t = `<h3>${tx('Amigos')}</h3>`; if (!APIS.conectada) return t+`<p>${tx('Conecta tu cuenta en Ajustes › Cuenta.')}</p>`; if (!FRIENDS.length) return t+`<p>${tx('No hay amigos que mostrar.')}</p>`;
  if (!conChat()) return t+(FRIENDS.filter(f => f.s!=='off').slice(0,7).map(f => `<button class="ni ${f.s==='p' ? 'fplay' : ''}" data-h="amigo:${f.id}">${faceA(f)}<div><b>${f.n}</b><span>${estadoA(f)}</span></div></button>`).join('') || `<p>${tx('Ahora no hay nadie en línea.')}</p>`)+`<p class="hmn">${CHT.no ? tx('Esta versión de Steam no permite leer el chat desde aquí: se abre en Steam.') : tx('Para chatear y aceptar invitaciones aquí, activa la integración en Ajustes › Steam. Sin ella, el chat se abre en Steam.')}</p>`;
  const l = amigosOrden(), f = l.find(x => x.id===CHT.quien) || l[0]; CHT.quien = f.id; const n = porAceptar(f.id);
  return `<div class="am"><div class="aml" data-sc="aml">${l.map(x => { const k = porAceptar(x.id) + infoA(x.id).sin; return `<button class="amf ${x.id===f.id ? 'on' : ''} ${x.s==='off' ? 'off' : ''}" data-h="amq:${x.id}" aria-label="${escA(x.n)}">${faceA(x)}${k ? `<i class="ndot">${k}</i>` : ''}<em>${x.n}</em></button>`; }).join('')}</div>
    <div class="amd"><div class="amh"><div><b>${f.n}</b><span>${estadoA(f)}</span></div><div class="amt" role="tablist"><button role="tab" class="${CHT.tab==='chat' ? 'on' : ''}" aria-selected="${CHT.tab==='chat'}" data-h="amt:chat">${tx('Chat')}</button><button role="tab" class="${CHT.tab==='inv' ? 'on' : ''}" aria-selected="${CHT.tab==='inv'}" data-h="amt:inv">${tx('Invitaciones')}${n ? `<i class="ndot">${n}</i>` : ''}</button></div></div>
    <div class="amc ${CHT.tab}" data-sc="amc">${CHT.tab==='chat' ? mensajesH() : invitacionesH(f)}</div>${CHT.tab!=='chat' ? '' : homeS ? `<button class="btn ame" data-h="amesc">${tx('Escribir')}</button>` : `<div class="ame"><input id="amtx" data-h="amtx" type="text" maxlength="1500" placeholder="${tx('Escribe a {0}', escA(f.n))}" aria-label="${tx('Mensaje para {0}', escA(f.n))}" autocomplete="off"><button class="btn" data-h="amenv">${tx('Enviar')}</button></div>`}</div></div>`;
}
/* Solo se cambia la parte que lo necesita: lo que se esté escribiendo y el botón elegido se quedan como estaban */
function pintarCharla(fin){
  const e = $('home'), c = e && e.querySelector('.amc'); if (!c || homeP!=='amigos') return; const f = FRIENDS.find(x => x.id===CHT.quien); if (!f) return;
  const abajo = fin || c.scrollHeight-c.scrollTop-c.clientHeight < 60; c.innerHTML = CHT.tab==='chat' ? mensajesH() : invitacionesH(f); if (CHT.tab==='chat' && abajo) c.scrollTop = c.scrollHeight; espejar();
}
async function leerCharla(){
  if (!S.home || homeP!=='amigos' || enlaceE!=='listo') return; const id = CHT.quien, r = await window.launcher.enlace('charlas').catch(() => null); if (!S.home || homeP!=='amigos') return;
  if (r && r.ok && !r.v){ CHT.no = true; pintarHome(); return; } if (!r || !r.ok) return; const antes = JSON.stringify(CHT.l), ab = CHT.l===null; CHT.l = r.v;
  if (id && CHT.tab==='chat'){ const m = await window.launcher.enlace('charla', {id, leida:true}).catch(() => null); if (CHT.quien===id && m && m.ok && m.v){ const k = id+JSON.stringify(m.v); if (k!==CHT.firma){ const nueva = CHT.de!==id; CHT.firma = k; CHT.de = id; CHT.ms = m.v; pintarCharla(nueva); } } }
  if (JSON.stringify(CHT.l)!==antes){ const i = $('amtx'), v = i ? i.value : ''; if (ab && !i) pintarHome(); else if (!v){ const c = $('home').querySelector('.amc'), y = c ? c.scrollTop : 0; pintarHome(); const d = $('home').querySelector('.amc'); if (d) d.scrollTop = y; } }
}
function abrirAmigos(){ clearInterval(chtR); CHT.ms = null; CHT.firma = CHT.de = ''; window.launcher.amigos(); leerCharla(); chtR = setInterval(() => { if (!S.home || homeP!=='amigos'){ clearInterval(chtR); return; } leerCharla(); }, 2000); }
function verAmigo(id, tab){ if (CHT.quien!==id){ CHT.quien = id; CHT.ms = null; CHT.firma = CHT.de = ''; } CHT.tab = tab || (porAceptar(id) ? 'inv' : 'chat'); pintarHome(); leerCharla(); }
async function enviarMensaje(){
  const i = $('amtx'), t = i ? i.value.trim() : ''; if (!t) return; i.value = ''; i.focus({preventScroll:true}); const r = await window.launcher.enlace('decir', {id:CHT.quien, texto:t}).catch(() => ({ok:false}));
  if (!r.ok){ if ($('amtx')) $('amtx').value = t; vtoast(tx('Steam no envió el mensaje. Inténtalo otra vez.')); } leerCharla();
}
/* Aceptar una invitación: si el juego ya está abierto se une a la partida; si no, se abre como cualquier otro, y si hay otro delante se pregunta */
function aceptarInvitacion(quien, t, app){
  const g = GAMES.find(x => x.id===app), f = FRIENDS.find(x => x.id===quien); if (!g || st(app).status!=='installed'){ vtoast(tx('Instala el juego para aceptar la invitación.')); return; }
  if (enJuego===app){ if (S.home && homeS) cerrarHome(); else if (S.home) volverAlJuego(); window.launcher.enlace('invitacion', {id:quien, t, si:true, app}).then(r => avisoBajo(r.ok ? {titulo:f ? `${tx('Uniéndote a la partida de {0}', f.n)}` : tx('Uniéndote a la partida'), texto:g.title, icono:AI(ICA.gente)} : {titulo:tx('La invitación ya no es válida'), texto:g.title, icono:AI(ICA.gente), son:'close'})); return; }
  invPend = {app, quien, t}; const abre = () => { setFilter('installed'); if (GAMES.some(x => x.id===app)) select(app); if (enJuego) abrirVentana({tipo:'otro', id:app, volver:'#row .tile.sel'}); else empezarJuego(app); };
  if (S.home) irDesdeHome(abre); else irAlLauncher(abre);
}
/* Pasar al launcher desde un aviso, con el juego delante o sin él */
async function irAlLauncher(f){
  if (boot) return; if (S.home) quitarHome(); if (S.cmodal) closeCover(); if (S.det) soltarDet(); if (lanz) soltarLanzamiento(); if (enJuego) verVolver = enJuego; repintar(); callarFoco(); f(); cr = null; snapT = performance.now()+320; if (enJuego) await window.launcher.juego('salir');
}
function verLogrosDe(id, cj){ irAlLauncher(() => { setFilter('installed'); S.sel = id; render(); act('trophies'); if (cj && eligiendo()){ S.tset = cj; renderTro(); } if (S.tro){ $('tscr').focus({preventScroll:true}); troSet(0); } }); }

/* ===== Trofeos. Los lleva src/main/trofeos.js; aquí se celebra cada uno al llegar: primero los de los DLC, después el del juego base y al final el del 100 % ===== */
const GRADO = {dlc:tx('Trofeo épico'), juego:tx('Trofeo legendario'), total:tx('Trofeo mítico')};
function ganado(id, tipo, cj){
  const g = GAMES.find(x => x.id===id); if (!g) return; const c = tipo==='dlc' ? cj : tipo==='juego' ? cj || 'base' : undefined, parte = tipo==='juego' && !!cj, t = achOf(id, c)[1], n = tipo==='dlc' ? nombreConj(id, cj) : parte ? `${g.title}: ${nombreConj(id, cj)}` : g.title;
  const que = {dlc:tx('Has desbloqueado todos los logros del DLC'), juego:parte ? tx('Has desbloqueado todos los logros del conjunto') : tx('Has desbloqueado todos los logros del juego base'), total:tx('Has completado el 100 % del juego')}[tipo], ico = {dlc:TC(TIERS.dlc[1],40), juego:TC(TIERS.plat[1],40), total:TP(36)}[tipo];
  avisoBajo({titulo:que, texto:`${GRADO[tipo]} · ${tx('{0} · {1} de {2} logros', n, t, t)}`, icono:ico, son:'done', ms:10000, pie:tx('para ver sus logros'), man:() => verLogrosDe(id, c), anim:{tipo, nombre:n, logros:t, ...(parte ? {titulo:que} : {})}});
}
/* antes: los trofeos que ya se conocían. Un juego que no estaba es la primera lectura, y no hay nada que celebrar, salvo que se acabe de estrenar: su último logro es de hace menos de tres horas */
const recienU = id => Date.now()/1000-Math.max(0, ...(LOG[id] || []).map(a => a.ok ? a.u : 0)) < 10800;
function nuevosTrofeos(antes, datos){
  /* Lo recuperado de la copia conserva su fecha: ya se celebró en su día */
  const hoy = t => Date.now()-t < 864e5; let i = 0; const pon = (id, tipo, texto, cj) => { avisar(id, texto, datos); setTimeout(ganado, 900+i++, id, tipo, cj); };
  for (const [id, r] of Object.entries(TROF)){
    const q = antes.get(id) || (antes.size && recienU(id) ? {a:0, m:{}, p:0} : null); if (!q || !GAMES.some(g => g.id===id)) continue;
    for (const k of Object.keys(r.m)) if (!q.m[k] && hoy(r.m[k])) pon(id, 'dlc', `${tx('Trofeo épico: {0}', ((CONJ[id] || []).find(x => x.g===+k) || {}).n || 'DLC')}`, +k);
    if (basesDe(id).length){ for (const [k, t] of Object.entries(r.b || {})) if (!(q.b || {})[k] && !q.a && hoy(t)) pon(id, 'juego', `${tx('Trofeo legendario: {0}', nombreConj(id, 'b'+k))}`, 'b'+k); }
    else if (r.a && !q.a && hoy(r.a)) pon(id, 'juego', tx('Trofeo legendario')); if (r.p && !q.p && hoy(r.p)) pon(id, 'total', tx('Trofeo mítico'));
  }
  if (i && datos===S) save();
}
/* Steam avisa de cada logro en el momento: no hace falta esperar a la próxima sincronización */
function marcarLogro(id, nombre){ const q = (LOG[id] || []).filter(x => x.n===nombre && !x.ok), a = q.length===1 && q[0]; if (a){ a.ok = true; a.u = Math.floor(Date.now()/1000); } window.launcher.logro(id, nombre || '').catch(() => {}); }
