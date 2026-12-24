/* Amigos de la cuenta conectada: p = jugando, on = en línea, off = desconectado */
function renderFriends(){
  const m = $('friendm'), b = $('fbtn'), fi = [...m.querySelectorAll('button')].indexOf(document.activeElement);
  m.hidden = !S.fmenu; b.setAttribute('aria-expanded', !!S.fmenu);
  if (!S.fmenu){ if (fi>=0) b.focus({preventScroll:true}); return; }
  const grp = (k, t) => { const l = FRIENDS.filter(f => f.s===k); return l.length ? `<div class="fgr">${t} (${l.length})</div>` + l.map(f => `<button class="ni ${k==='off' ? 'foff' : k==='p' ? 'fplay' : ''}" data-fr="${f.id}"><span class="fa" style="background:${f.c};--fs:${k==='off' ? '#6d7a96' : k==='p' ? '#4ade80' : '#66c0f4'}">${f.img ? `<img src="${f.img}" alt="">` : f.n[0]}</span><div><b>${f.n}</b><span>${k==='p' ? 'Jugando a ' + f.gn : k==='on' ? 'En línea' : (f.w ? 'Última conexión: ' + f.w : 'Desconectado')}</span></div></button>`).join('') : ''; };
  m.innerHTML = `<div class="nh">Amigos</div>` + grp('p','Jugando') + grp('on','En línea') + grp('off','Desconectados') + `<div class="nnote" role="status">${notaAmigos()}</div>`;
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
    `<div class="nnote">${NOTIFS.length ? '' : 'No hay notificaciones.'}</div>`;
}

/* Portada personalizada: por defecto la de Steam; el usuario puede sustituirla por una imagen suya */
let covId = null;
function applyCover(id){
  const u = COVERS[id];
  document.querySelectorAll(`.tile[data-id="${id}"] img`).forEach(i => { i.src = u; });
  if (S.nmenu) renderNotif();
}
/* Imágenes propias recientes (Imágenes y Descargas), para poder elegir también con el mando */
let covImgs = null;
function renderCover(msg){
  let m = $('cmodal');
  if (!m){ m = document.createElement('div'); m.id = 'cmodal'; m.className = 'cmodal'; document.body.appendChild(m); }
  m.hidden = !S.cmodal;
  if (!S.cmodal){ m.innerHTML = ''; covImgs = null; return; }
  const g = GAMES.find(x => x.id===covId) || NULO, custom = !!(S.covers && S.covers[g.id]), ae = m.contains(document.activeElement) ? document.activeElement.dataset.cv : null;
  const mias = covImgs===null ? '' : `<div class="cgal"><h3>Tus imágenes recientes</h3>${covImgs.length ? `<div class="cgr">${covImgs.map(x => `<button data-cv="i${x.i}" data-img="${x.i}" title="${escA(x.n)}" aria-label="Usar ${escA(x.n)}"><img src="propia/${x.i}/mini" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="chint">No hay imágenes en tus carpetas Imágenes y Descargas.</p>'}</div>`;
  m.innerHTML = `<div class="cback" data-a="coverclose"></div><div class="cdlg${covImgs ? ' gal' : ''}" role="dialog" aria-modal="true" aria-labelledby="ctitle"><img class="cprev" src="${COVERS[g.id]}" alt="Portada actual de ${g.title}"><div class="cbody"><h2 id="ctitle">Portada de ${g.title}</h2><p>${custom ? 'Estás usando una portada personalizada.' : 'Estás usando la portada de Steam.'}</p><div class="cbtns"><button class="btn primary" data-cv="mias" data-a="covermias">Elegir de mis imágenes</button><button class="btn" data-cv="pc" data-a="coverpick">Buscar en el PC…</button><button class="btn" data-cv="st" data-a="coverreset" ${custom ? '' : 'disabled'}>Usar la de Steam</button><button class="btn" data-cv="x" data-a="coverclose">Cerrar</button></div><p class="chint">Mejor en vertical 2:3 (por ejemplo 600×900); si no, se recorta por el centro. También puedes arrastrar una imagen aquí.</p><div class="cmsg" id="cmsg" role="status">${msg || ''}</div></div>${mias}</div><input type="file" id="cfile" accept="image/*" hidden>`;
  const f = (ae && m.querySelector(`[data-cv="${ae}"]:not(:disabled)`)) || m.querySelector('.primary'); if (f) f.focus({preventScroll:true});
}
async function misImagenes(){ covImgs = await window.launcher.imagenes().catch(() => []); if (!S.cmodal) return; renderCover(); const f = document.querySelector('.cgr button'); if (f) f.focus({preventScroll:true}); }
function covNav(key){ const l = [...$('cmodal').querySelectorAll('button:not(:disabled)')], t = cercano(l, document.activeElement, key); if (t){ t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'}); } }
function openCover(id){ if (!id) return; covId = id; S.cmodal = true; S.nmenu = false; renderNotif(); renderCover(); }
function closeCover(){ if (vent){ cerrarVentana(); return; } S.cmodal = false; renderCover(); const b = S.det ? $('det').querySelector('[data-dn="gear"]') : S.filter==='library' ? $('row').querySelector('.tile.sel') : document.querySelector('#actions [data-a="optmenu"]'); if (b) b.focus({preventScroll:true}); if (S.det) renderDet(); }
function resetCover(){
  if (S.covers) delete S.covers[covId];
  COVERS[covId] = STEAMCOV[covId];
  applyCover(covId); save(); renderCover('Portada de Steam restaurada.');
}
function setCover(file){
  if (!file || !/^image\//.test(file.type)){ const m = $('cmsg'); if (m) m.textContent = 'Ese archivo no es una imagen.'; return; }
  const u = URL.createObjectURL(file); ponerPortada(u).finally(() => URL.revokeObjectURL(u));
}
function ponerPortada(src){
  return new Promise(fin => {
    const im = new Image();
    im.onerror = () => { const m = $('cmsg'); if (m) m.textContent = 'No se pudo abrir esa imagen.'; fin(); };
    im.onload = () => {
      const W = 600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H;
      const k = Math.max(W/im.width, H/im.height), w = im.width*k, h = im.height*k, x = c.getContext('2d');
      x.fillStyle = '#10172b'; x.fillRect(0, 0, W, H); x.drawImage(im, (W-w)/2, (H-h)/2, w, h);
      let q = .86, d = c.toDataURL('image/jpeg', q);
      while (d.length > 220000 && q > .5){ q -= .1; d = c.toDataURL('image/jpeg', q); }
      (S.covers = S.covers || {})[covId] = d; COVERS[covId] = d;
      applyCover(covId); save(); renderCover('Portada actualizada.'); fin();
    };
    im.src = src;
  });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#cmodal [data-img]'); if (b) ponerPortada(`propia/${b.dataset.img}`); });
document.addEventListener('change', e => { if (e.target.id==='cfile'){ setCover(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('dragover', e => { if (S.cmodal) e.preventDefault(); });
document.addEventListener('drop', e => { if (S.cmodal){ e.preventDefault(); setCover(e.dataTransfer.files[0]); } });
function troLock(){
  const h = document.documentElement, on = h.classList.contains('tro-on');
  if (S.tro && !on){ troY = window.scrollY; window.scrollTo({top:0, behavior:'instant'}); h.classList.add('tro-on'); }
  else if (!S.tro && on){ h.classList.remove('tro-on'); window.scrollTo({top:troY, behavior:'instant'}); }
}
