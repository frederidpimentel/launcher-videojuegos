/* ===== Menú de la foto de perfil ===== */
const PFI = {
  foto:'M4 7.5h3.5l1.5-2.5h6l1.5 2.5H20v11.5H4zM12 9.700a3.3 3.3 0 1 0 0 6.600a3.3 3.3 0 1 0 0-6.600z',
  who:'M9 4.500a3.500 3.500 0 1 0 0 7a3.500 3.500 0 1 0 0-7zM2.500 19.500a6.500 5.500 0 0 1 13 0M17 7l3 3-3 3M20 10h-5.500', steam:'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM4.500 20a7.500 6 0 0 1 15 0', salir:'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  apagar:'M12 3.500v8M7 6.500a7.500 7.500 0 1 0 10 0'
};
const PFO = [['who',tx('Cambiar de perfil')],['foto',tx('Cambiar foto de perfil')],['steam',tx('Ver perfil de Steam')],['salir',tx('Volver a la pantalla de inicio')],['apagar',tx('Apagar el PC')]];
function renderPerfil(){
  const m = $('profm'), b = $('avatar'), fi = m.contains(document.activeElement) ? document.activeElement.dataset.a : ''; m.hidden = !S.pmenu; b.setAttribute('aria-expanded', !!S.pmenu);
  if (!S.pmenu){ if (fi) b.focus({preventScroll:true}); return; }
  const q = PROFILES[0], f = (APIS.ficha || {});
  m.innerHTML = `<div class="pfh"><i>${pface(q)}</i><div><b>${q.n}</b><span>${q.anon ? tx('Sin cuenta conectada') : estadoTxt(f)}</span></div></div>` + PFO.map(([k,t]) => `<button class="pmi" role="menuitem" data-a="pf-${k}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${PFI[k]}"/></svg>${t}</button>`).join('');
  const n = fi && m.querySelector(`[data-a="${fi}"]`); if (n) n.focus({preventScroll:true});
}
const estadoTxt = f => f.juego ? `${tx('Jugando a {0}', f.juego)}` : ({1:tx('En línea'),2:tx('Ocupado'),3:tx('Ausente'),4:tx('Ausente'),5:tx('En línea'),6:tx('En línea')})[f.estado] || tx('Desconectado');
const bajando = () => GAMES.filter(g => st(g.id).status==='installing');
function opcionPerfil(k){
  if (k==='who'){ if (S.view) leaveView(); setFilter('installed'); bootStart('who'); return; }
  if (k==='salir'){ if (S.view) leaveView(); setFilter('installed'); bootStart('salir'); return; }
  if (k==='foto'){ if (!APIS.conectada){ vtoast(tx('Conecta tu cuenta en Ajustes › Cuenta para cambiar tu foto.')); $('avatar').focus({preventScroll:true}); return; } openCover('', 'avatar'); return; }
  if (k==='steam'){ if (!APIS.conectada){ vtoast(tx('Conecta tu cuenta en Ajustes › Cuenta para ver tu perfil.')); $('avatar').focus({preventScroll:true}); return; } if (S.view!=='perfil' || S.tro) setView('perfil'); $('avatar').focus({preventScroll:true}); return; }
  abrirVentana({tipo:k, volver:'#avatar'});
}
function vEnergia(){
  const l = bajando(), n = l.length===1 ? l[0].title : txp(l.length,'{0} juego','{0} juegos');
  return `<div class="wses"><h2>${tx('¿Apagar el PC?')}</h2><p class="wp">${tx('Se cerrarán todos los programas abiertos.')}</p>${l.length ? `<p class="wn mal">${tx('Se está descargando {0}: la descarga se detendrá y seguirá cuando vuelvas a abrir Steam.', n)}</p>` : ''}</div>
    <div class="wb"><button class="btn" data-w="energia">${tx('Apagar')}</button><button class="btn primary" data-w="no">${tx('Cancelar')}</button></div>`;
}
async function energia(k){
  saveNow(); const r = await window.launcher.energia(k).catch(() => ({ok:false})); if (!r.ok) vtoast(tx('El sistema no permitió apagar el PC. Puede haber otro programa que lo impida.'));
}

/* ===== Perfil de Steam ===== */
function perfilBody(){
  const q = PROFILES[0], f = APIS.ficha || {}, propios = GAMES.filter(g => !FAM.has(g.id)), jug = GAMES.filter(g => g.min>0), horas = Math.floor(jug.reduce((a,g) => a+g.min, 0)/60);
  const tot = GAMES.reduce((a,g) => a+(LOG[g.id] || []).filter(x => x.ok).length, 0), suma = f => GAMES.reduce((a,g) => a+f(g.id), 0), cien = GAMES.filter(g => plata(g.id) || azul(g.id) || morados(g.id)), mejor = id => plata(id) ? TP(24) : TC(TIERS[azul(id) ? 'plat' : 'dlc'][1],24), num = n => n.toLocaleString(LOC);
  const rec = GAMES.filter(g => AGO[g.id]!==undefined).sort((a,b) => AGO[a.id]-AGO[b.id]).slice(0,12), mas = [...jug].sort((a,b) => b.min-a.min).slice(0,12);
  const logros = GAMES.flatMap(g => (LOG[g.id]||[]).map((a,i) => ({a, i, g})).filter(x => x.a.ok)), ult = logros.filter(x => x.a.u).sort((x,y) => y.a.u-x.a.u).slice(0,9), raros = logros.filter(x => x.a.p!==null && x.a.p>0).sort((x,y) => x.a.p-y.a.p).slice(0,9);
  const sec = (t, l) => l.length ? `<section class="vsec"><h2>${t}</h2><div class="vrow" data-z="row">${l.join('')}</div></section>` : '';
  const juego = (g, s) => { const [n, t] = achOf(g.id); return `<button class="vcard" data-x="ir:${g.id}" data-k="${s}-${g.id}"><span class="fimg"><img src="${cabDe(g.id)}" alt="" loading="lazy"></span><span class="vct">${g.title}</span><span class="pfs">${g.hours} · ${g.last}</span>${t ? `<span class="pfb ${n>=t ? 'full' : ''}"><i><b style="width:${pctOf(n,t)}%"></b></i>${n}/${t}</span>` : ''}</button>`; };
  const logro = (x, s, sub) => `<button class="pfl" data-x="log:${x.g.id}" data-k="${s}-${x.g.id}-${x.i}"><img src="logro/${x.g.id}/${x.i}/1" alt="" loading="lazy"><span><b>${x.a.n}</b><em>${x.g.title}</em><em>${sub(x.a)}</em></span></button>`;
  const dato = (n, t, ic) => `<div>${ic||''}<b>${n}</b><span>${t}</span></div>`, fondo = f.fondo ? 'perfil/fondo' : mas[0] ? BANNERS[mas[0].id] : '';
  return `<div class="pfban ${f.fondo ? 'st' : ''}">${fondo ? `<img src="${fondo}" alt="">` : ''}</div>
    <div class="pfcab"><div class="pfav"><i>${pface(q)}</i>${f.marco ? '<img class="marco" src="perfil/marco" alt="">' : ''}</div><div class="pfn"><h1>${q.n}</h1><p><i class="${f.juego ? 'j' : f.estado ? 'on' : ''}"></i>${estadoTxt(f)}${f.creada ? ' · '+tx('En Steam desde {0}', new Date(f.creada*1000).getFullYear()) : ''}</p></div>${f.nivel ? `<div class="pfniv" title="${tx('Nivel de Steam')}"><b>${f.nivel}</b><span>${tx('Nivel')}</span></div>` : ''}</div>
    <div class="actions" data-z="act"><button class="btn primary" data-x="pfsteam" data-k="pfsteam">${tx('Abrir en Steam')}</button><button class="btn" data-x="back" data-k="back">${tx('Volver')}</button></div>
    <div class="pfd">${dato(num(propios.length), tx('Juegos'))}${dato(num(horas), tx('Horas jugadas'))}${dato(num(suma(plata)), tx('Míticos'), TP(30))}${dato(num(suma(azul)), tx('Legendarios'), TC(TIERS.plat[1],30))}${dato(num(suma(morados)), tx('Épicos'), TC(TIERS.dlc[1],30))}${dato(num(tot), tx('Logros'), MD('#fff',30))}${f.insignias ? dato(num(f.insignias), tx('Insignias')) : ''}${dato(num(FRIENDS.length), tx('Amigos'))}</div>`
    + sec(tx('Jugado recientemente'), rec.map(g => juego(g,'r'))) + sec(tx('Vitrina de trofeos'), cien.map(g => `<button class="vcard p" data-x="log:${g.id}" data-k="t-${g.id}"><span class="fimg"><img src="${COVERS[g.id]}" alt="" loading="lazy"><span class="pft">${mejor(g.id)}</span></span><span class="vct">${g.title}</span></button>`))
    + sec(tx('Últimos logros'), ult.map(x => logro(x, 'u', a => haceTxt(a.u)))) + sec(tx('Tus logros más raros'), raros.map(x => logro(x, 'x', a => `${tx('Lo tiene el {0} %', dec(a.p))}`))) + sec(tx('Más jugados'), mas.map(g => juego(g,'m')))
    + sec(tx('Amigos'), FRIENDS.slice(0,24).map(a => `<button class="pfa ${a.s}" data-x="chat:${a.id}" data-k="a-${a.id}"><span class="fa" style="background:${a.c};--fs:${a.s==='off' ? '#6d7a96' : a.s==='p' ? '#4ade80' : '#66c0f4'}">${a.img ? `<img src="${a.img}" alt="">` : a.n[0]}</span><b>${a.n}</b><em>${a.s==='p' ? a.gn : a.s==='on' ? tx('En línea') : tx('Desconectado')}</em></button>`));
}
/* Al llegar datos nuevos se redibuja sin perder el sitio */
function refrescarPerfil(){
  const v = $('view'), k = v.contains(document.activeElement) ? document.activeElement.dataset.k : '', y = scrollY, xs = [...v.querySelectorAll('.vrow')].map(r => r.scrollLeft); v.innerHTML = perfilBody(); v.querySelectorAll('.vrow').forEach((r,i) => { r.scrollLeft = xs[i] || 0; }); vfades();
  const e = k && [...v.querySelectorAll('[data-k]')].find(x => x.dataset.k===k); if (e) e.focus({preventScroll:true}); window.scrollTo({top:y, behavior:'instant'});
}
