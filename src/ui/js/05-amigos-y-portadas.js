/* Amigos de la cuenta conectada: p = jugando, on = en línea, off = desconectado */
function renderFriends(){
  const m = $('friendm'), b = $('fbtn'), fi = [...m.querySelectorAll('button')].indexOf(document.activeElement);
  m.hidden = !S.fmenu; b.setAttribute('aria-expanded', !!S.fmenu);
  if (!S.fmenu){ if (fi>=0) b.focus({preventScroll:true}); return; }
  const grp = (k, t) => { const l = FRIENDS.filter(f => f.s===k); return l.length ? `<div class="fgr">${t} (${l.length})</div>` + l.map(f => `<button class="ni ${k==='off' ? 'foff' : k==='p' ? 'fplay' : ''}" data-fr="${f.id}"><span class="fa" style="background:${f.c};--fs:${k==='off' ? '#6d7a96' : k==='p' ? '#4ade80' : '#66c0f4'}">${f.img ? `<img src="${f.img}" alt="">` : f.n[0]}</span><div><b>${f.n}</b><span>${k==='p' ? `${tx('Jugando a {0}', f.gn)}` : k==='on' ? tx('En línea') : (f.w ? `${tx('Última conexión: {0}', f.w)}` : tx('Desconectado'))}</span></div></button>`).join('') : ''; };
  m.innerHTML = `<div class="nh">${tx('Amigos')}</div>` + grp('p',tx('Jugando')) + grp('on',tx('En línea')) + grp('off',tx('Desconectados')) + `<div class="nnote" role="status">${notaAmigos()}</div>`;
  if (fi>=0){ const x = m.querySelectorAll('button')[fi]; if (x) x.focus({preventScroll:true}); }
}
function renderNotif(){
  const rd = S.nread || [], un = NOTIFS.filter(x => !rd.includes(x.id)).length;
  const d = $('ndot'); d.hidden = !un; d.textContent = un;
  const m = $('notifm'), b = $('nbtn');
  m.hidden = !S.nmenu; b.setAttribute('aria-expanded', !!S.nmenu);
  if (!S.nmenu) return;
  const baja = GAMES.filter(g => st(g.id).status==='installing'), fi = m.contains(document.activeElement) ? document.activeElement.dataset.nk : null;
  m.innerHTML = `<div class="nh">${tx('Notificaciones')}<span><button data-a="nreadall" ${un ? '' : 'disabled'}>${tx('Marcar todo como leído')}</button><button data-a="nvaciar" ${NOTIFS.length ? '' : 'disabled'}>${tx('Vaciar')}</button></span></div>` +
    baja.map(g => { const x = st(g.id); return `<div class="ndl"><img src="${COVERS[g.id]}" alt=""><div><b>${g.title}</b>${dlLinea(g.id, x)}<i class="dlb" data-dl="${g.id}" data-fase="${x.fase||'preparando'}" style="--p:${x.progress||0}%"><b></b></i></div><button data-nc="${g.id}" data-nk="c${g.id}" ${enCancelacion(g.id) ? 'disabled' : ''}>${enCancelacion(g.id) ? tx('Cancelando…') : tx('Cancelar')}</button></div>`; }).join('') +
    NOTIFS.map(x => `<button class="ni ${rd.includes(x.id) ? 'rd' : ''}" data-n="${x.id}" data-nk="${x.id}"><img src="${COVERS[x.g]}" alt=""><div><b>${x.t}</b><span>${x.m} · ${x.w}</span></div><i></i></button>`).join('') +
    `<div class="nnote">${NOTIFS.length || baja.length ? '' : tx('No hay notificaciones.')}</div>`;
  if (fi){ const b = m.querySelector(`[data-nk="${fi}"]`) || m.querySelector('button'); if (b) b.focus({preventScroll:true}); }
}

/* Borra todas las notificaciones del launcher. Las descargas en curso no son notificaciones: siguen a la vista */
function vaciarAvisos(){ S.avisos = []; S.nread = []; NOTIFS.length = 0; renderNotif(); save(); }

/* ===== Imágenes del usuario: portada, banner, imagen de logros y fondo de pantalla. Sin cambios, se usan las de Steam ===== */
let covId = null, covTipo = 'portada', covNota = '';
/* Tamaño que encaja exacto en cada sitio y tamaño al que se guarda */
const IMGS = {
  portada:{t:tx('Portada'), w:600, h:900, W:600, H:900, f:'vertical'}, banner:{t:tx('Banner'), w:1920, h:490, W:2560, H:653, f:'muy apaisada'},
  avatar:{t:tx('Foto de perfil'), w:184, h:184, W:512, H:512, f:'cuadrada'}, cabecera:{t:tx('Imagen de logros'), w:920, h:430, W:920, H:430, f:'apaisada'}, fondo:{t:tx('Fondo de pantalla'), f:'apaisada'}
};
const medidas = k => { if (k!=='fondo') return IMGS[k]; const d = devicePixelRatio || 1, w = Math.round(screen.width*d), h = Math.round(screen.height*d); return {...IMGS.fondo, w, h}; };
const imgPropia = (id, k) => k==='portada' ? !!(S.covers||{})[id] : k==='fondo' ? !!S.fondo : !!((S.imgs||{})[id]||{})[k];
const imgActual = (id, k) => k==='avatar' ? avNueva || (PROFILES[0].img || '') : k==='portada' ? COVERS[id] : k==='banner' ? BANNERS[id] : k==='cabecera' ? cabDe(id) : fondoImg();
function applyCover(id){
  const u = COVERS[id];
  document.querySelectorAll(`.tile[data-id="${id}"] img`).forEach(i => { i.src = u; });
  if (S.nmenu) renderNotif();
}
/* Imágenes propias recientes (Imágenes y Descargas), para poder elegir también con el mando */
let covImgs = null, covWe = [], avNueva = '', avVa = false, avSes = false;   /* avNueva: foto elegida, todavía sin enviar a Steam · avSes: hace falta iniciar sesión */
function renderCover(msg){
  let m = $('cmodal');
  if (!m){ m = document.createElement('div'); m.id = 'cmodal'; m.className = 'cmodal'; document.body.appendChild(m); }
  m.hidden = !S.cmodal; delete m.dataset.t;      /* lo deja puesto la última ventana propia, y el clic lo tomaría por un logro */
  if (!S.cmodal){ m.innerHTML = ''; covImgs = null; covNota = ''; avNueva = ''; avSes = false; return; }
  const k = covTipo, q = medidas(k), g = GAMES.find(x => x.id===covId) || NULO, propia = imgPropia(covId, k), ae = m.contains(document.activeElement) ? document.activeElement.dataset.cv : null, act = imgActual(covId, k), esF = k==='fondo';
  if (msg!==undefined) covNota = msg;
  const mias = covImgs===null ? '' : `<div class="cgal ${k}"><h3>${tx('Tus imágenes recientes')}</h3>${covImgs.length ? `<div class="cgr">${covImgs.map(x => `<button data-cv="i${x.i}" data-img="${x.i}" title="${escA(x.n)}" aria-label="${tx('Usar {0}', escA(x.n))}"><img src="propia/${x.i}/mini" alt="" loading="lazy"></button>`).join('')}</div>` : `<p class="chint">${tx('No hay imágenes en tus carpetas Imágenes y Descargas.')}</p>`}</div>`;
  const we = esF && covWe.length ? `<div class="cgal fondo"><h3>${tx('Vídeos de Wallpaper Engine')}</h3><div class="cgr">${covWe.map(x => `<button data-cv="w${x.i}" data-we="${x.i}" title="${escA(x.n)}" aria-label="${tx('Usar {0}', escA(x.n))}"><img src="we/${x.i}" alt="" loading="lazy"><span>${escA(x.n)}</span></button>`).join('')}</div></div>` : '';
  if (k==='avatar'){
    m.innerHTML = `<div class="cback" data-a="coverclose"></div><div class="cdlg k-avatar${covImgs ? ' gal' : ''}" role="dialog" aria-modal="true" aria-labelledby="ctitle"><div class="cprev" style="aspect-ratio:1">${act ? `<img src="${act}" alt="${avNueva ? tx('Foto nueva') : tx('Foto actual')}">` : ''}</div><div class="cbody"><h2 id="ctitle">${tx('Foto de perfil')}</h2><p>${avNueva ? tx('Al confirmar, se cambiará también en tu cuenta de Steam y la verán tus amigos.') : tx('Elige una imagen. Antes de aplicarla verás cómo queda.')}</p>
      <div class="cbtns">${avSes ? `<button class="btn primary" data-cv="avs" data-a="avsesion">${tx('Iniciar sesión en Steam')}</button>` : avNueva ? `<button class="btn primary" data-cv="avsi" data-a="avponer" ${avVa ? 'disabled' : ''}>${avVa ? tx('Enviando a Steam…') : tx('Cambiar la foto')}</button>` : ''}<button class="btn ${avNueva || avSes ? '' : 'primary'}" data-cv="mias" data-a="covermias">${avNueva ? tx('Elegir otra') : tx('Elegir de mis imágenes')}</button><button class="btn" data-cv="pc" data-a="coverpick">${tx('Buscar en el PC…')}</button><button class="btn" data-cv="x" data-a="coverclose">${tx('Cancelar')}</button></div><div class="cmsg" id="cmsg" role="status">${covNota}</div></div>${mias}</div><input type="file" id="cfile" accept="image/*" hidden>`;
    const f = (msg===undefined && ae && m.querySelector(`[data-cv="${ae}"]:not(:disabled)`)) || m.querySelector('.primary:not(:disabled)') || m.querySelector('.btn:not(:disabled)'); if (f) f.focus({preventScroll:true}); return;
  }
  m.innerHTML = `<div class="cback" data-a="coverclose"></div><div class="cdlg k-${k}${covImgs || we ? ' gal' : ''}" role="dialog" aria-modal="true" aria-labelledby="ctitle"><div class="cprev" style="aspect-ratio:${q.w}/${q.h}">${act ? `<img src="${act}" alt="${tx('Imagen actual')}">` : `<span>${tx('Sin fondo')}</span>`}</div><div class="cbody"><h2 id="ctitle">${q.t}</h2><p>${esF ? (propia ? tx('Estás usando un fondo tuyo.') : tx('Ahora no hay ninguno.')) : `${g.title}. ${propia ? tx('Imagen tuya.') : tx('Imagen de Steam.')}`}</p>
    <div class="cmed"><b>${tx('{0} × {1} píxeles', q.w, q.h)}</b><span>${esF ? tx('Es el tamaño de tu pantalla.') : `${tx('Imagen {0}. Con ese tamaño, o uno mayor de la misma proporción, encaja perfecta; si no, se recorta por el centro.', q.f)}`}</span></div>
    <div class="cbtns"><button class="btn primary" data-cv="mias" data-a="covermias">${tx('Elegir de mis imágenes')}</button><button class="btn" data-cv="pc" data-a="coverpick">${tx('Buscar en el PC…')}</button>${esF ? `<button class="btn" data-cv="vid" data-a="fondovid">${tx('Elegir un vídeo…')}</button>` : ''}<button class="btn" data-cv="st" data-a="coverreset" ${propia ? '' : 'disabled'}>${esF ? tx('Quitar el fondo') : tx('Usar la de Steam')}</button><button class="btn" data-cv="x" data-a="coverclose">${tx('Cerrar')}</button></div><div class="cmsg" id="cmsg" role="status">${covNota}</div></div>${mias}${we}</div><input type="file" id="cfile" accept="image/*" hidden>`;
  const f = (ae && m.querySelector(`[data-cv="${ae}"]:not(:disabled)`)) || m.querySelector('.primary'); if (f) f.focus({preventScroll:true});
}
async function misImagenes(){ covImgs = await window.launcher.imagenes().catch(() => []); if (!S.cmodal) return; renderCover(); const f = document.querySelector('.cgr button'); if (f){ f.focus({preventScroll:true}); f.scrollIntoView({block:'nearest'}); } }
function covNav(key){
  { const t = $('cmodal').querySelector('.wlic'), d = key==='ArrowDown' ? 1 : key==='ArrowUp' ? -1 : 0; if (t && d){ t.scrollBy({top:d*140, behavior:reduce() ? 'auto' : 'smooth'}); return; } }   /* con un texto largo, arriba y abajo lo recorren */
  const l = [...$('cmodal').querySelectorAll('button:not(:disabled),input:not([type=file])')], t = cercano(l, document.activeElement, key); if (t){ t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest', behavior: reduce() ? 'auto' : 'smooth'}); } }
function openCover(id, tipo = 'portada'){
  if (!id && tipo!=='fondo' && tipo!=='avatar') return; covId = tipo==='fondo' || tipo==='avatar' ? '0' : id; covTipo = tipo; covNota = ''; S.cmodal = true; S.nmenu = false; renderNotif(); renderCover();
  if (tipo==='fondo') window.launcher.fondos().then(l => { covWe = l; if (S.cmodal && covTipo==='fondo' && l.length) renderCover(); }).catch(() => {});
}
function closeCover(){ if (vent){ const f = vent.alSalir; cerrarVentana(); if (f) f(); return; } S.cmodal = false; renderCover(); if (S.view==='settings') renderPanel(); const b = covTipo==='avatar' && S.view!=='settings' ? $('avatar') : S.view==='settings' ? document.querySelector(`#view [data-k="${covTipo==='avatar' ? 'avatar' : 'fondo'}"]`) : S.det ? $('det').querySelector('[data-dn="gear"]') : S.filter==='library' ? $('row').querySelector('.tile.sel') : document.querySelector('#actions [data-a="optmenu"]'); if (b) b.focus({preventScroll:true}); if (S.det) renderDet(); }
function tras(id, k){   /* la imagen nueva se ve en todas partes */
  if (k==='portada') applyCover(id); else if (k==='banner'){ BANNERS[id] = imagenDe(id, 'banner'); if (S.det) renderDet(); } else if (k==='cabecera' && S.tro) renderTro();
  save();
}
/* Envía la foto a Steam con la sesión de la cuenta. Nada se cambia hasta que el usuario lo confirma aquí */
async function ponerAvatar(){
  if (!avNueva || avVa) return; avVa = true; renderCover(''); const r = await window.launcher.avatar(avNueva).catch(() => ({ok:false, error:'red'})); avVa = false; if (!S.cmodal || covTipo!=='avatar'){ vtoast(r.ok ? tx('Foto de perfil actualizada.') : tx('No se pudo cambiar la foto.')); return; }
  if (r.ok){ SND.play('done'); closeCover(); vtoast(tx('Foto de perfil actualizada, también en Steam.')); return; }
  avSes = r.error==='sesion'; renderCover({sesion:tx('Para cambiarla, Steam pide que inicies sesión en su página.'), red:tx('No hay conexión con Steam. Inténtalo de nuevo.'), formato:tx('Steam no admite esa imagen.'), cuenta:tx('Primero conecta tu cuenta en Ajustes › Cuenta.')}[r.error] || (r.texto ? `${tx('Steam no aceptó la imagen: {0}', escA(r.texto))}` : tx('Steam no aceptó la imagen.')));
}
async function sesionAvatar(){ const r = await window.launcher.entrar().catch(() => ({ok:false})); if (r.ok){ sesionT = true; if (!FAM.size) reintentarFamilia(); } if (!S.cmodal || covTipo!=='avatar') return; if (r.ok){ avSes = false; if (avNueva) ponerAvatar(); else renderCover(''); } else renderCover(r.error==='otra' ? tx('Esa no es la cuenta de este perfil.') : tx('No se inició la sesión.')); }
function resetCover(){
  const k = covTipo;
  if (k==='fondo'){ quitarFondo(); renderCover(tx('Fondo quitado.')); return; }
  if (k==='portada'){ if (S.covers) delete S.covers[covId]; COVERS[covId] = STEAMCOV[covId]; }
  else { window.launcher.imagenPropia(covId, k, null); if ((S.imgs||{})[covId]) delete S.imgs[covId][k]; }
  tras(covId, k); renderCover(tx('Vuelves a tener la de Steam.'));
}
function setCover(file){
  if (!file || !/^image\//.test(file.type)){ const m = $('cmsg'); if (m) m.textContent = tx('Ese archivo no es una imagen.'); return; }
  const u = URL.createObjectURL(file); ponerImagen(u).finally(() => URL.revokeObjectURL(u));
}
/* Qué se ha recortado, para que se sepa cómo prepararla mejor */
function encaje(im, q){
  const a = im.naturalWidth/im.naturalHeight, b = q.w/q.h, d = a/b, m = `${tx('Tu imagen mide {0} × {1}:', im.naturalWidth, im.naturalHeight)} `;
  return m + ' ' + (Math.abs(d-1) < .015 ? tx('encaja perfecta') : d>1 ? tx('se han recortado los lados (se ve el {0} %)', Math.round(100/d)) : tx('se ha recortado arriba y abajo (se ve el {0} %)', Math.round(100*d))) + (im.naturalWidth < q.w*.6 ? tx('. Es pequeña y puede verse borrosa.') : '.');
}
function ponerImagen(src){
  const k = covTipo, id = covId, q = medidas(k);
  return new Promise(fin => {
    const im = new Image();
    im.onerror = () => { const m = $('cmsg'); if (m) m.textContent = tx('No se pudo abrir esa imagen.'); fin(); };
    im.onload = async () => {
      const esc = k==='fondo' ? Math.min(1, 2560/Math.max(im.width, im.height)) : 0, W = esc ? Math.round(im.width*esc) : q.W, H = esc ? Math.round(im.height*esc) : q.H, c = document.createElement('canvas'); c.width = W; c.height = H;
      const z = Math.max(W/im.width, H/im.height), w = im.width*z, h = im.height*z, x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      x.fillStyle = '#10172b'; x.fillRect(0, 0, W, H); x.drawImage(im, (W-w)/2, (H-h)/2, w, h);
      let j = .88, d = c.toDataURL('image/jpeg', j); const max = k==='portada' ? 220000 : 3e6;
      while (d.length > max && j > .5){ j -= .1; d = c.toDataURL('image/jpeg', j); }
      if (k==='avatar'){ avNueva = d; covImgs = null; renderCover(''); fin(); return; }
      if (k==='portada'){ (S.covers = S.covers || {})[id] = d; COVERS[id] = d; }
      else if (!await window.launcher.imagenPropia(id, k, d).catch(() => false)){ renderCover(tx('No se pudo guardar la imagen en el disco.')); fin(); return; }
      if (k==='fondo'){ await fondoNuevo({t:'img', v:Date.now()}, c); renderCover(encaje(im, q)); fin(); return; }
      if (k!=='portada'){ S.imgs = S.imgs || {}; (S.imgs[id] = S.imgs[id] || {})[k] = Date.now(); }
      tras(id, k); renderCover(encaje(im, q)); fin();
    };
    im.src = src;
  });
}
document.addEventListener('click', e => { if (!e.target.closest) return; const b = e.target.closest('#cmodal [data-img]'), w = e.target.closest('#cmodal [data-we]'); if (b) ponerImagen(`propia/${b.dataset.img}`); else if (w) fondoVideo(+w.dataset.we); });
document.addEventListener('change', e => { if (e.target.id==='cfile'){ setCover(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('dragover', e => { if (S.cmodal) e.preventDefault(); });
document.addEventListener('drop', e => { if (S.cmodal){ e.preventDefault(); if (!vent) setCover(e.dataTransfer.files[0]); } });
/* Ninguna imagen que falle deja el dibujo de «imagen rota» del navegador */
document.addEventListener('error', e => { if (e.target.tagName==='IMG') e.target.classList.add('rota'); }, true);
document.addEventListener('load', e => { if (e.target.tagName==='IMG') e.target.classList.remove('rota'); }, true);
function troLock(){
  const h = document.documentElement, on = h.classList.contains('tro-on');
  if (S.tro && !on){ troY = window.scrollY; window.scrollTo({top:0, behavior:'instant'}); h.classList.add('tro-on'); }
  else if (!S.tro && on){ h.classList.remove('tro-on'); window.scrollTo({top:troY, behavior:'instant'}); }
}
