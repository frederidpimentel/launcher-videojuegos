/* Amigos (datos de ejemplo hasta conectar la API de Steam): p = jugando, on = en línea, off = desconectado */
const FRIENDS = [
  {id:'f1', n:'Mateo', s:'p', g:'hades', c:'#f6c177'}, {id:'f2', n:'Valeria', s:'p', g:'zzz', c:'#eb6f92'},
  {id:'f3', n:'Andrés', s:'on', c:'#9ccfd8'}, {id:'f4', n:'Camila', s:'on', c:'#c4a7e7'},
  {id:'f5', n:'Sofía', s:'off', w:'hace 3 h', c:'#a3d9a5'}, {id:'f6', n:'Diego', s:'off', w:'ayer', c:'#f0a58f'}
];
let frMsg = '';
function renderFriends(){
  const m = $('friendm'), b = $('fbtn'), fi = [...m.querySelectorAll('button')].indexOf(document.activeElement);
  m.hidden = !S.fmenu; b.setAttribute('aria-expanded', !!S.fmenu);
  if (!S.fmenu){ frMsg = ''; if (fi>=0) b.focus({preventScroll:true}); return; }
  const grp = (k, t) => { const l = FRIENDS.filter(f => f.s===k); return l.length ? `<div class="fgr">${t} (${l.length})</div>` + l.map(f => `<button class="ni ${k==='off' ? 'foff' : k==='p' ? 'fplay' : ''}" data-fr="${f.id}"><span class="fa" style="background:${f.c};--fs:${k==='off' ? '#6d7a96' : k==='p' ? '#4ade80' : '#66c0f4'}">${f.img ? `<img src="${f.img}" alt="">` : f.n[0]}</span><div><b>${f.n}</b><span>${k==='p' ? 'Jugando a ' + (f.gn || GAMES.find(g => g.id===f.g).title) : k==='on' ? 'En línea' : (f.w ? 'Última conexión: ' + f.w : 'Desconectado')}</span></div></button>`).join('') : ''; };
  m.innerHTML = `<div class="nh">Amigos</div>` + grp('p','Jugando') + grp('on','En línea') + grp('off','Desconectados') + `<div class="nnote" role="status">${frMsg || (REAL ? notaAmigos() : 'Datos de ejemplo.')}</div>`;
  if (fi>=0){ const x = m.querySelectorAll('button')[fi]; if (x) x.focus({preventScroll:true}); }
}
function renderNotif(){
  const rd = S.nread || [], un = NOTIFS.filter(x => !rd.includes(x.id)).length;
  const d = $('ndot'); d.hidden = !un; d.textContent = un;
  const m = $('notifm'), b = $('nbtn');
  m.hidden = !S.nmenu; b.setAttribute('aria-expanded', !!S.nmenu);
  if (!S.nmenu) return;
  m.innerHTML = `<div class="nh">Notificaciones<button data-a="nreadall" ${un ? '' : 'disabled'}>Marcar todo como leído</button></div>` +
    NOTIFS.map(x => `<button class="ni ${rd.includes(x.id) ? 'rd' : ''}" data-n="${x.id}"><img src="${COVERS[x.g]}" alt=""><div><b>${x.t}</b><span>${x.m} · ${x.w}</span></div><i></i></button>`).join('') +
    `<div class="nnote">${REAL ? (NOTIFS.length ? '' : 'No hay notificaciones.') : 'Datos de ejemplo.'}</div>`;
}

/* Portada personalizada: por defecto la de Steam; el usuario puede sustituirla por una imagen suya */
const STEAMCOV = {...COVERS};
let covId = null;
function applyCover(id){
  const u = COVERS[id];
  document.querySelectorAll(`.tile[data-id="${id}"] img`).forEach(i => { i.src = u; });
  if (S.nmenu) renderNotif();
}
function renderCover(msg){
  let m = $('cmodal');
  if (!m){ m = document.createElement('div'); m.id = 'cmodal'; m.className = 'cmodal'; document.body.appendChild(m); }
  m.hidden = !S.cmodal;
  if (!S.cmodal){ m.innerHTML = ''; return; }
  const g = GAMES.find(x => x.id===covId) || GAMES[0], custom = !!(S.covers && S.covers[g.id]);
  m.innerHTML = `<div class="cback" data-a="coverclose"></div><div class="cdlg" role="dialog" aria-modal="true" aria-labelledby="ctitle"><img class="cprev" src="${COVERS[g.id]}" alt="Portada actual de ${g.title}"><div class="cbody"><h2 id="ctitle">Portada de ${g.title}</h2><p>${custom ? 'Estás usando una portada personalizada.' : 'Estás usando la portada de Steam.'}</p><div class="cbtns"><button class="btn primary" data-a="coverpick">Elegir imagen…</button><button class="btn" data-a="coverreset" ${custom ? '' : 'disabled'}>Usar la de Steam</button><button class="btn" data-a="coverclose">Cerrar</button></div><p class="chint">Mejor en vertical 2:3 (por ejemplo 600×900); si no, se recorta por el centro. También puedes arrastrar una imagen aquí.</p><div class="cmsg" id="cmsg" role="status">${msg || ''}</div></div></div><input type="file" id="cfile" accept="image/*" hidden>`;
  const f = m.querySelector('.primary'); if (f) f.focus();
}
function openCover(id){ covId = id; S.cmodal = true; S.nmenu = false; renderNotif(); renderCover(); }
function closeCover(){ S.cmodal = false; renderCover(); const b = document.querySelector('[data-a="optmenu"]'); if (b) b.focus(); }
function resetCover(){
  if (S.covers) delete S.covers[covId];
  COVERS[covId] = STEAMCOV[covId];
  applyCover(covId); save(); renderCover('Portada de Steam restaurada.');
}
function setCover(file){
  const msg = t => { const m = $('cmsg'); if (m) m.textContent = t; };
  if (!file || !/^image\//.test(file.type)){ msg('Ese archivo no es una imagen.'); return; }
  const rd = new FileReader();
  rd.onerror = () => msg('No se pudo leer el archivo.');
  rd.onload = () => {
    const im = new Image();
    im.onerror = () => msg('No se pudo abrir esa imagen.');
    im.onload = () => {
      const W = 600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H;
      const k = Math.max(W/im.width, H/im.height), w = im.width*k, h = im.height*k, x = c.getContext('2d');
      x.fillStyle = '#10172b'; x.fillRect(0, 0, W, H); x.drawImage(im, (W-w)/2, (H-h)/2, w, h);
      let q = .86, d = c.toDataURL('image/jpeg', q);
      while (d.length > 220000 && q > .5){ q -= .1; d = c.toDataURL('image/jpeg', q); }
      (S.covers = S.covers || {})[covId] = d; COVERS[covId] = d;
      applyCover(covId); save(); renderCover('Portada actualizada.');
    };
    im.src = rd.result;
  };
  rd.readAsDataURL(file);
}
document.addEventListener('change', e => { if (e.target.id==='cfile'){ setCover(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('dragover', e => { if (S.cmodal) e.preventDefault(); });
document.addEventListener('drop', e => { if (S.cmodal){ e.preventDefault(); setCover(e.dataTransfer.files[0]); } });
function troLock(){
  const h = document.documentElement, on = h.classList.contains('tro-on');
  if (S.tro && !on){ troY = window.scrollY; window.scrollTo({top:0, behavior:'instant'}); h.classList.add('tro-on'); }
  else if (!S.tro && on){ h.classList.remove('tro-on'); window.scrollTo({top:troY, behavior:'instant'}); }
}

function troFoot(keys, extra){
  return `<div class="tf">${keys}<span class="tnote">Datos de ejemplo.</span>${extra||''}<button class="btn" data-a="closetro">Volver</button></div>`;
}
function renderPick(){
  const el = $('tro'), g = GAMES.find(x => x.id===S.sel) || GAMES[0], tot = ACH, n = UNL[g.id]||0;
  const dl = DLCS[g.id] || [], dn = DUNL[g.id]||0, all = tot + dl.length*DT.length, un = n + dl.length*dn, pct = pctOf(un, all);
  const dt = DTRO.has(g.id);
  const row = (i, name, a, b, tier) => { const p = pctOf(a, b); return `<div class="trow gm" data-t="${i}" role="option"><span class="ti"><img class="cap" src="${capSrc(g.id)}" alt=""></span><span class="tn"><b>${name}</b><span>${a} de ${b} logros desbloqueados</span></span><span class="trr"><i><b style="width:${Math.max(p,3)}%"></b></i>${p} % completado</span><span class="tk rk"><span class="ri"></span>${tier ? `<span class="ri" title="${TIERS[tier][0]}">${TC(TIERS[tier][1],30)}<b>${a>=b ? 1 : 0}</b></span>` : '<span class="ri"></span>'}<span class="ri" title="Logros">${MD('#fff',30)}<b>${a}</b></span></span></div>`; };
  const rows = row(0, g.title, n, tot, 'plat') + dl.map((d,i) => row(i+1, 'DLC · '+d, dn, DT.length, dt ? 'dlc' : '')).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="Logros de ${g.title}: elegir juego base o contenido descargable">
    <div class="tbeam"></div>
    <div class="tin">
      <div class="thero">
        <img class="tcov" src="${capSrc(g.id)}" alt="">
        <div class="tgame"><h2>${g.title}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar ${full(g.id) ? 'full' : ''}"><b style="width:${pct}%"></b></i></div><small>${un} de ${all} logros desbloqueados · elige qué logros ver</small></div>
        <div class="tsum">${tsItem(TCS(TIERS.plat[1],40), (n>=tot?1:0), 'Trofeo')}${dt ? tsItem(TCS(TIERS.dlc[1],40), (dn>=DT.length?dl.length:0), dl.length===1 ? 'Trofeo de DLC' : 'Trofeos de DLC') : ''}${tsItem(MD('#fff',40), un, 'Logros')}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="Juego base y contenido descargable">${rows}</div>
      ${troFoot('<span><kbd>↑</kbd><kbd>↓</kbd>Navegar</span><span><kbd>Intro</kbd>Abrir</span><span><kbd>Esc</kbd>Volver</span>')}
    </div></div>`;
  $('tscr').focus();
  troSet(troI);
}
function renderDlc(){
  const el = $('tro'), g = GAMES.find(x => x.id===S.sel) || GAMES[0], name = (DLCS[g.id]||[])[S.tdlc] || 'DLC', n = DUNL[g.id]||0, tot = DT.length, pct = pctOf(n, tot);
  const dt = DTRO.has(g.id), all = n>=tot, off = dt ? 1 : 0;
  const top = dt ? `<div class="trow ${all?'':'lock'}" data-t="0" role="option"><span class="ti">${TC(TIERS.dlc[1],44)}</span><span class="tn"><b>${name} completado</b><span>Consigue todos los logros de este DLC.</span></span><span class="trr"><i><b style="width:6%"></b></i>6 % de jugadores</span><span class="tk"><b style="color:${TIERS.dlc[1]}">${TIERS.dlc[0]}</b><em>${all?'Desbloqueado':'Bloqueado'}</em></span></div>` : '';
  const rows = top + DT.map((t,i) => { const un = i<n; return `<div class="trow ${un?'':'lock'}" data-t="${i+off}" role="option"><span class="ti"><span class="tph" role="img" aria-label="Imagen del logro pendiente"></span></span><span class="tn"><b>${t[0]}</b><span>${t[1]}</span></span><span class="trr"><i><b style="width:${Math.max(t[2],3)}%"></b></i>${t[2]} % de jugadores</span><span class="tk"><b>${un?'Desbloqueado':'Bloqueado'}</b></span></div>`; }).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="Logros del DLC ${name} de ${g.title}">
    <div class="tbeam"></div>
    <div class="tin">
      <div class="thero">
        <img class="tcov" src="${capSrc(g.id)}" alt="">
        <div class="tgame"><h2>${g.title}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar ${full(g.id) ? 'full' : ''}"><b style="width:${pct}%"></b></i></div><small>DLC · ${name} · ${n} de ${tot} logros desbloqueados</small></div>
        <div class="tsum">${dt ? tsItem(TCS(TIERS.dlc[1],40), (all?1:0), 'Trofeo de DLC') : ''}${tsItem(MD('#fff',40), n, 'Logros')}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="Logros del DLC">${rows}</div>
      ${troFoot('<span><kbd>↑</kbd><kbd>↓</kbd>Navegar</span><span><kbd>Esc</kbd>Volver</span>' + (dt ? '' : '<span>El desarrollador no separa estos logros en Steam: este DLC no tiene trofeo propio.</span>'))}
    </div></div>`;
  $('tscr').focus();
  troSet(troI);
}
