/* Conexión con la API de Steam: logros, amigos, avisos y el panel de Ajustes › Cuenta */
let APIS = {conectada:false}, FAMILIA = '', claveMsg = '', probando = false;
const PRIV = tx('En Steam, abre tu perfil › Editar perfil › Privacidad y pon «Detalles de los juegos» en público.');
const ERR = {
  formato:tx('La clave tiene 32 caracteres: números y letras de la A a la F.'), clave:tx('Steam rechazó la clave. Comprueba que esté completa y que siga activa.'),
  red:tx('No hay conexión con Steam. Se muestran los últimos datos guardados.'), limite:tx('Steam pide esperar un poco antes de seguir consultando.'),
  privado:tx('Steam no entrega tu biblioteca.') + ' ' + PRIV, logros:tx('Steam no entrega tus logros.') + ' ' + PRIV,
  cuenta:tx('No sé qué cuenta de Steam usar. Inicia sesión en Steam en este PC.'), disco:tx('No se pudo guardar la clave en el disco.')
};
const hacePoco = t => { const m = Math.floor((Date.now()-t)/6e4); return m<1 ? tx('ahora mismo') : m<60 ? tx('hace {0} min', m) : m<1440 ? tx('hace {0} h', Math.floor(m/60)) : haceTxt(t/1000); };
/* Avisos propios: descargas y logros conseguidos */
function avisar(g, m, datos = S){ const t = Date.now(); (datos.avisos = datos.avisos || []).unshift({id:`${t}-${g}-${datos.avisos.length}`, g, m, ts:t}); datos.avisos.length = Math.min(20, datos.avisos.length); }
/* Al conectar, el perfil neutro pasa a ser el de Steam: nombre y foto */
function ponerPerfil(c){
  const q = c ? {n:limpio(c.nombre), img:c.foto} : ANON, a = PROFILES[0]; if (a.n===q.n && a.img===q.img && !!a.anon===!!q.anon) return;
  PROFILES[0] = q; const e = $('avatar'); e.innerHTML = pface(q); e.setAttribute('aria-label', q.anon ? tx('Perfil sin conectar') : `${tx('Perfil de {0}', q.n)}`);
  if (abierto && !reduce()) e.animate([{transform:'scale(.6)', opacity:0},{transform:'scale(1.15)', opacity:1, offset:.6},{transform:'none', opacity:1}], {duration:620, easing:'cubic-bezier(.22,.8,.3,1)'});
  if (boot && boot.st<3){ const b = boot.el.querySelector('.bpf'); b.innerHTML = `<i>${pface(q)}</i>${q.n}`; }
}
function ponerApi(p, datos){
  ponerPerfil(p.cuenta);
  const orden = ordenAntes && APIS.deseos; FAMILIA = p.familia || '';
  const a = APIS = p.api || {conectada:false}, logros = a.logros || {};
  for (const id of Object.keys(LOG)) if (!logros[id]) delete LOG[id];
  for (const [id, l] of Object.entries(logros)){
    const antes = LOG[id]; LOG[id] = l;
    if (!antes || !antes.length || !GAMES.some(g => g.id===id)) continue;
    const tenia = new Set(antes.filter(x => x.ok).map(x => x.k)), nuevos = l.filter(x => x.ok && !tenia.has(x.k));
    if (nuevos.length>3) avisar(id, txp(nuevos.length, '{0} logro desbloqueado', '{0} logros desbloqueados'), datos); else nuevos.forEach(x => avisar(id, `${tx('Logro desbloqueado: {0}', x.n)}`, datos));
  }
  const antesT = new Map(Object.entries(TROF)); for (const [q, v] of [[CONJ, a.conjuntos], [BASES, a.bases], [TROF, a.trofeos]]){ for (const id of Object.keys(q)) delete q[id]; Object.assign(q, v || {}); }
  nuevosTrofeos(antesT, datos);
  if (orden) a.deseos = orden;                               /* se está ordenando la lista ahora mismo */
  FRIENDS.length = 0;
  const COL = ['#f6c177','#eb6f92','#9ccfd8','#c4a7e7','#a3d9a5','#f0a58f'];
  [...(a.amigosLista || [])].sort((x,y) => x.s==='off' && y.s==='off' ? y.t-x.t : x.n.localeCompare(y.n,LOC)).forEach(f => FRIENDS.push({id:f.id, n:f.n, s:f.s, g:f.jid, gn:f.j || tx('un juego'), w:f.t ? haceTxt(f.t) : '', c:COL[+f.id.slice(-2) % COL.length], img:f.foto ? 'amigo/'+f.foto : ''}));
  NOTIFS.length = 0; (datos.avisos || []).forEach(x => { const g = GAMES.find(q => q.id===x.g); if (g) NOTIFS.push({id:x.id, g:x.g, t:g.title, m:x.m, w:hacePoco(x.ts)}); });
  const e = $('sync').parentElement, n = p.juegos.filter(g => g.installed).length;
  e.classList.toggle('no', !a.conectada); e.classList.toggle('mal', !!a.error); e.classList.toggle('va', !a.error && !!a.trabajando);
  $('sync').textContent = !a.conectada ? tx('Steam sin conectar') : a.trabajando ? tx('Sincronizando…') : !a.error ? tx('Steam sincronizado') : a.error==='red' ? tx('Sin conexión con Steam') : tx('Revisa tu cuenta');
}
const notaAmigos = () => !APIS.conectada ? tx('Conecta tu cuenta en Ajustes › Cuenta para ver a tus amigos.') : APIS.amigos==='privado' ? tx('Steam no entrega tu lista de amigos: ponla en público en la privacidad de tu perfil.') : FRIENDS.length ? tx('Elige un amigo para abrir el chat en Steam.') : APIS.trabajando ? tx('Cargando…') : tx('No hay amigos que mostrar.');
/* Motivo por el que no puede abrirse una pantalla de logros, o '' si se puede. Sin juego: la pantalla general */
function sinLogros(g){
  if (!APIS.conectada) return tx('Conecta tu cuenta en Ajustes › Cuenta para ver tus logros.');
  if (!g) return Object.keys(LOG).length ? '' : APIS.trabajando ? tx('Steam todavía está enviando tus logros.') : APIS.error ? ERR[APIS.error] : '';
  const l = LOG[g.id];
  return l && l.length ? '' : l ? tx('Este juego no tiene logros en Steam.') : g.last==='nunca' && g.hours==='—' ? tx('Los logros aparecerán cuando lo juegues por primera vez.') : APIS.trabajando ? tx('Steam todavía está enviando tus logros.') : tx('No se pudieron leer los logros de este juego.');
}
function ultimosLogros(id){
  const l = (LOG[id] || []).map((a,i) => [a,i]).filter(([a]) => a.ok && a.u).sort((a,b) => b[0].u-a[0].u).slice(0,2);
  return l.length ? `<div><p class="dsub">${tx('Últimos logros')}</p>${l.map(([a,i]) => `<div class="dsi"><img src="logro/${id}/${i}/1" alt=""><div><b>${a.n}</b><span>${haceTxt(a.u)}</span></div></div>`).join('')}</div>` : '<div></div>';
}
function columnaReal(g, u, t, pct){
  const f = FRIENDS.filter(x => x.s==='p' && x.g===g.id);
  const c = (t ? `<button class="dcard" data-dn="logros" data-a="trophies"><h3>${tx('Logros')}</h3><p>${tx('{0} de {1} logros desbloqueados', u, t)} (${pct} %)</p><div class="dbarm ${u>=t ? 'full' : ''}"><i style="width:${pct}%"></i></div></button>` : '')
    + (f.length ? `<div class="dcard"><h3>${tx('Jugando ahora')}</h3><p>${f.map(x => x.n).join(', ')}</p></div>` : '');
  return c ? `<div class="dcol">${c}</div>` : '';
}
/* ===== Ajustes › Cuenta ===== */
function panelSteam(){
  const a = APIS;
  if (!a.conectada) return vrow(tx('Conexión con Steam'), claveMsg || tx('Pega tu clave de la API para traer la biblioteca completa, los logros y los amigos. Se guarda solo en este PC.'),
    `<label class="srch skey"><input id="skey" data-k="skey" type="password" maxlength="64" placeholder="${tx('Clave de la API de Steam')}" aria-label="${tx('Clave de la API de Steam')}" autocomplete="off" spellcheck="false"></label>` + vbtn('conectar', probando ? tx('Comprobando…') : tx('Conectar')) + vbtn('clave', tx('Obtener clave')));
  const n = Object.values(LOG).filter(l => l.length).length;
  return vrow(tx('Conexión con Steam'), a.error ? ERR[a.error] : a.trabajando ? tx('Leyendo tu biblioteca y tus logros…') : `${tx('{0} juegos, {1} con logros. Última sincronización: {2}.', GAMES.length, n, a.t ? hacePoco(a.t) : 'nunca')}`, vbtn('sincro', tx('Sincronizar')) + vbtn('desconectar', tx('Desconectar')))
    + vrow(tx('Sesión de la tienda'), sesionT ? `${tx('Iniciada. {0}', FAMILIA==='ok' ? `${tx('Grupo familiar: {0} juegos compartidos.', FAM.size)}` : FAMILIA==='nogrupo' ? tx('Esta cuenta no está en un grupo familiar.') : tx('Puedes cambiar tu lista de deseos y tu foto de perfil desde aquí.'))}` : tx('Hace falta para ver los juegos de tu grupo familiar y para cambiar tu lista de deseos o tu foto de perfil. Se inicia en la página oficial de Steam.'), sesionT ? vbtn('salirT', tx('Cerrar sesión')) : vbtn('entrarT', tx('Iniciar sesión')));
}
/* Redibuja el panel sin perder lo que se esté escribiendo */
function panelUsuario(){ const i = $('skey'), v = i ? i.value : ''; renderPanel(); const n = $('skey'); if (n) n.value = v; }
async function conectarSteam(){
  const i = $('skey'); if (!i || probando) return;
  const k = i.value.trim(); probando = true; claveMsg = tx('Comprobando la clave con Steam…'); panelUsuario();
  const r = await window.launcher.conectar(k).catch(() => ({ok:false, error:'red'}));
  probando = false; claveMsg = r.ok ? '' : r.error==='red' ? tx('No hay conexión con Steam. Inténtalo de nuevo.') : ERR[r.error] || ERR.clave;
  if (r.ok){ APIS = {...APIS, conectada:true, trabajando:true, error:''}; ponerPerfil(r.cuenta); vtoast(`${tx('¡Conectado, {0}! Leyendo tu biblioteca…', PROFILES[0].n)}`); SND.play('done'); }
  if (S.view==='settings' && S.sec==='user'){ if (r.ok) renderPanel(); else panelUsuario(); const f = document.querySelector(r.ok ? '[data-k="sincro"]' : '#skey'); if (f) f.focus({preventScroll:true}); }
}
async function desconectarSteam(){ sesionT = false; await window.launcher.desconectar(); vtoast(tx('Cuenta desconectada. La clave se borró de este PC.')); }
