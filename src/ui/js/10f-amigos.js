/* ===== Home › Amigos: chat e invitaciones, con los amigos a la izquierda =====
   Todo sale de la interfaz de Steam por la conexión interna (src/steam/agente.js). Sin ella, elegir un amigo abre su chat en Steam.
   Con un juego delante el menú se dibuja encima y no recibe el teclado: ahí se lee y se aceptan invitaciones; para escribir se pasa al launcher. */
const CHT = {quien:'', tab:'chat', l:null, ms:null, de:'', firma:'', no:false}; let chtR = 0, invPend = null;
const conChat = () => enlaceE==='listo' && !CHT.no, faceA = f => `<span class="fa" style="background:${f.c};--fs:${f.s==='p' ? '#4ade80' : f.s==='off' ? '#77809a' : '#66c0f4'}">${f.img ? `<img src="${f.img}" alt="">` : f.n[0]}</span>`;
const infoA = id => (CHT.l || {})[id] || {sin:0, ult:0, inv:[]}, invsA = id => infoA(id).inv, porAceptar = id => invsA(id).filter(i => i.vale).length;
const estadoA = f => f.s==='p' ? 'Jugando a '+f.gn : f.s==='off' ? (f.w ? 'Última conexión: '+f.w : 'Desconectado') : 'En línea';
/* Primero quien ha escrito o ha invitado, después quien está jugando o en línea */
function amigosOrden(){ const v = f => (porAceptar(f.id) ? 8 : 0)+(infoA(f.id).sin ? 4 : 0)+(f.s==='p' ? 2 : f.s==='off' ? 0 : 1); return [...FRIENDS].sort((a,b) => v(b)-v(a) || infoA(b.id).ult-infoA(a.id).ult || a.n.localeCompare(b.n,'es')).slice(0, 60); }
const horaC = t => { const d = new Date(t*1000), h = new Date(), z = n => String(n).padStart(2,'0'), hm = `${z(d.getHours())}:${z(d.getMinutes())}`; return d.toDateString()===h.toDateString() ? hm : `${z(d.getDate())}/${z(d.getMonth()+1)} ${hm}`; };
const tituloApp = (app, n) => (GAMES.find(g => g.id===app) || {}).title || limpio(n) || 'un juego';
function mensajesH(){
  if (CHT.ms===null) return '<p class="amv" role="status">Leyendo la conversación…</p>'; if (!CHT.ms.length) return '<p class="amv">Todavía no hay mensajes.</p>';
  return CHT.ms.map(m => `<div class="amm ${m.yo ? 'yo' : ''}"><span>${m.inv ? `<b>${m.yo ? 'Le has invitado' : 'Te ha invitado'} a jugar a ${tituloApp(m.inv)}</b>` : ''}${escA(m.x)}</span><em>${horaC(m.t)}</em></div>`).join('');
}
function invitacionesH(f){
  const l = invsA(f.id); if (!l.length) return `<p class="amv">${f.n} no te ha enviado ninguna invitación.</p>`;
  return l.map(i => { const t = tituloApp(i.app, i.juego), hay = st(i.app).status==='installed'; return `<div class="ami"><img src="${GAMES.some(g => g.id===i.app) ? cabDe(i.app) : `tienda/${i.app}/cabecera`}" alt=""><div><b>${t}</b><span>${i.hecha ? 'Aceptada' : !i.vale ? 'Caducada' : hay ? 'Te invita a su partida' : 'No lo tienes instalado'} · ${haceTxt(i.t)==='hoy' ? horaC(i.t) : haceTxt(i.t)}</span></div>${i.vale && hay ? `<button class="btn" data-h="aminv:${f.id}:${i.t}:${i.app}">Aceptar</button>` : ''}</div>`; }).join('');
}
function panelAmigos(){
  const t = '<h3>Amigos</h3>'; if (!APIS.conectada) return t+'<p>Conecta tu cuenta en Ajustes › Cuenta.</p>'; if (!FRIENDS.length) return t+'<p>No hay amigos que mostrar.</p>';
  if (!conChat()) return t+(FRIENDS.filter(f => f.s!=='off').slice(0,7).map(f => `<button class="ni ${f.s==='p' ? 'fplay' : ''}" data-h="amigo:${f.id}">${faceA(f)}<div><b>${f.n}</b><span>${estadoA(f)}</span></div></button>`).join('') || '<p>Ahora no hay nadie en línea.</p>')+`<p class="hmn">${CHT.no ? 'Esta versión de Steam no permite leer el chat desde aquí: se abre en Steam.' : 'Para chatear y aceptar invitaciones aquí, activa la integración en Ajustes › Steam. Sin ella, el chat se abre en Steam.'}</p>`;
  const l = amigosOrden(), f = l.find(x => x.id===CHT.quien) || l[0]; CHT.quien = f.id; const n = porAceptar(f.id);
  return `<div class="am"><div class="aml" data-sc="aml">${l.map(x => { const k = porAceptar(x.id) + infoA(x.id).sin; return `<button class="amf ${x.id===f.id ? 'on' : ''} ${x.s==='off' ? 'off' : ''}" data-h="amq:${x.id}" aria-label="${escA(x.n)}">${faceA(x)}${k ? `<i class="ndot">${k}</i>` : ''}<em>${x.n}</em></button>`; }).join('')}</div>
    <div class="amd"><div class="amh"><div><b>${f.n}</b><span>${estadoA(f)}</span></div><div class="amt" role="tablist"><button role="tab" class="${CHT.tab==='chat' ? 'on' : ''}" aria-selected="${CHT.tab==='chat'}" data-h="amt:chat">Chat</button><button role="tab" class="${CHT.tab==='inv' ? 'on' : ''}" aria-selected="${CHT.tab==='inv'}" data-h="amt:inv">Invitaciones${n ? `<i class="ndot">${n}</i>` : ''}</button></div></div>
    <div class="amc ${CHT.tab}" data-sc="amc">${CHT.tab==='chat' ? mensajesH() : invitacionesH(f)}</div>${CHT.tab!=='chat' ? '' : homeS ? '<button class="btn ame" data-h="amesc">Escribir</button>' : `<div class="ame"><input id="amtx" data-h="amtx" type="text" maxlength="1500" placeholder="Escribe a ${escA(f.n)}" aria-label="Mensaje para ${escA(f.n)}" autocomplete="off"><button class="btn" data-h="amenv">Enviar</button></div>`}</div></div>`;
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
  if (!r.ok){ if ($('amtx')) $('amtx').value = t; vtoast('Steam no envió el mensaje. Inténtalo otra vez.'); } leerCharla();
}
/* Aceptar una invitación: si el juego ya está abierto se une a la partida; si no, se abre como cualquier otro, y si hay otro delante se pregunta */
function aceptarInvitacion(quien, t, app){
  const g = GAMES.find(x => x.id===app), f = FRIENDS.find(x => x.id===quien); if (!g || st(app).status!=='installed'){ vtoast('Instala el juego para aceptar la invitación.'); return; }
  if (enJuego===app){ if (S.home && homeS) cerrarHome(); else if (S.home) volverAlJuego(); window.launcher.enlace('invitacion', {id:quien, t, si:true, app}).then(r => avisoBajo(r.ok ? {titulo:`Uniéndote a la partida${f ? ' de '+f.n : ''}`, texto:g.title, icono:AI(ICA.gente)} : {titulo:'La invitación ya no es válida', texto:g.title, icono:AI(ICA.gente), son:'close'})); return; }
  invPend = {app, quien, t}; const abre = () => { setFilter('installed'); if (GAMES.some(x => x.id===app)) select(app); if (enJuego) abrirVentana({tipo:'otro', id:app, volver:'#row .tile.sel'}); else empezarJuego(app); };
  if (S.home) irDesdeHome(abre); else irAlLauncher(abre);
}
/* Pasar al launcher desde un aviso, con el juego delante o sin él */
async function irAlLauncher(f){
  if (boot) return; if (S.home) quitarHome(); if (S.cmodal) closeCover(); if (S.det) soltarDet(); if (lanz) soltarLanzamiento(); if (enJuego) verVolver = enJuego; repintar(); callarFoco(); f(); cr = null; snapT = performance.now()+320; if (enJuego) await window.launcher.juego('salir');
}
function verLogrosDe(id){ irAlLauncher(() => { setFilter('installed'); S.sel = id; render(); act('trophies'); }); }

/* ===== Juego completado: todos sus logros. Se avisa una vez; si más adelante le añaden logros, otra vez al conseguirlos ===== */
function completado(id){
  const g = GAMES.find(x => x.id===id); if (!g) return; const t = achOf(id)[1]; avisar(id, 'Todos los logros conseguidos'); NOTIFS.unshift({id:S.avisos[0].id, g:id, t:g.title, m:'Todos los logros conseguidos', w:'ahora mismo'}); renderNotif(); save();
  avisoBajo({titulo:'Juego completado', texto:`${g.title} · ${t} de ${t} logros`, icono:TC('currentColor',40), clase:'cien', son:'cien', ms:10000, pie:'para ver sus logros', man:() => verLogrosDe(id)});
}
/* antes: juegos cuyos logros ya se conocían. En los demás es la primera lectura y no hay nada que celebrar */
function revisarCien(antes, datos = S){ const c = datos.cien = datos.cien || {}; for (const id of Object.keys(LOG)){ const n = LOG[id].length; if (!full(id) || (c[id]||0) >= n) continue; c[id] = n; if (antes.has(id)) setTimeout(completado, 900, id); } }
/* Steam avisa de cada logro en el momento: no hace falta esperar a la próxima sincronización */
function marcarLogro(id, nombre){ const l = LOG[id], a = l && l.find(x => x.n===nombre && !x.ok); if (!a) return; a.ok = true; a.u = Math.floor(Date.now()/1000); revisarCien(new Set([id])); save(); }
