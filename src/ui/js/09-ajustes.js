/* ===== Ajustes ===== */
const SECS = [['user','Cuenta'],['look','Pantalla'],['snd','Sonido'],['pad','Mando'],['disk','Almacenamiento'],['sys','Sistema']];
let padTest = false, padHold = 0;
const vrow = (t, d, c) => `<div class="vr" data-z="p"><div><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div><div class="vctl">${c}</div></div>`;
const vtog = (k, on) => `<button class="vtog" role="switch" aria-checked="${!!on}" data-x="tog:${k}" data-k="${k}"></button>`;
const vseg = (k, cur, o) => o.map(([v,l]) => `<button class="vchip${String(cur)===String(v) ? ' on' : ''}" aria-pressed="${String(cur)===String(v)}" data-x="seg:${k}:${v}" data-k="${k}-${v}">${l}</button>`).join('');
const vbtn = (x, l) => `<button class="vchip" data-x="${x}" data-k="${x}">${l}</button>`;
const sizeOf = g => parseFloat(g.size.replace(',','.')) || 0;
const PBN = {xbox:['A','B','X','Y','LB','RB','LT','RT','Ver','Menú','L3','R3','↑','↓','←','→'], ps:['✕','○','□','△','L1','R1','L2','R2','Crear','Opc.','L3','R3','↑','↓','←','→']};
function panelBody(k){
  if (k==='user'){ const q = PROFILES[0]; return `<h2>Cuenta</h2><p class="lead">Tu perfil y la conexión con Steam.</p>`
    + `<div class="vr" data-z="p"><div class="vusr"><i>${pface(q)}</i><div><b>${q.n}</b><span>${REAL ? 'Cuenta de Steam usada en este PC' : 'Datos de ejemplo'}</span></div></div><div class="vctl">${vbtn('who','Cambiar de perfil')}</div></div>`
    + (REAL ? panelSteam() : vrow('Conexión con Steam','No encuentro juegos de Steam en este PC. Instala uno para conectar tu cuenta.',''))
    + vrow('Preguntar quién juega al abrir','Si lo desactivas, el launcher entra directo a Juegos.', vtog('askp', cfg('askp'))); }
  if (k==='look') return `<h2>Pantalla</h2><p class="lead">Los cambios se ven al momento.</p>`
    + vrow('Animación de entrada','Las estelas que dibujan el mando al abrir.', vbtn('intro','Ver') + vtog('intro', cfg('intro')))
    + vrow('Color de fondo según el juego','El resplandor toma el tono de la portada.', vtog('glowbg', cfg('glowbg')))
    + vrow('Portadas por fila en Biblioteca','', vseg('cols', cfg('cols'), [[5,'5'],[6,'6'],[7,'7'],[8,'8']]))
    + vrow('Reducir animaciones','Quita transiciones y brillos en movimiento.', vtog('calm', cfg('calm')))
    + vrow('Formato de hora','', vseg('h12', cfg('h12'), [[false,'24 horas'],[true,'12 horas']]));
  if (k==='snd') return `<h2>Sonido</h2><p class="lead">Sonidos al navegar por el launcher.</p>`
    + vrow('Sonidos de la interfaz','También con la tecla M.', vtog('snd', S.snd!==false))
    + vrow('Volumen','', `<button class="vstep" data-x="vol:-10" data-k="vol-" aria-label="Bajar volumen">−</button><div class="vlev"><i style="width:${cfg('vol')}%"></i></div><span class="vval">${cfg('vol')} %</span><button class="vstep" data-x="vol:10" data-k="vol+" aria-label="Subir volumen">+</button>`)
    + `<div class="vr" data-z="p" style="grid-template-columns:1fr"><div><b>Paquete de sonidos</b><span>Elige uno para oírlo.</span></div><div class="vctl" style="justify-content:flex-start">${vseg('pack', S.pack||'suave', SND.packKeys.map(p => [p, SND.PACKS[p].name.replace(/^\d+ · /,'')]))}</div></div>`
    + vrow('Escuchar uno a uno','', [['nav','Navegar'],['ok','Confirmar'],['back','Volver'],['open','Abrir'],['play','Jugar'],['done','Instalado']].map(([v,l]) => vbtn('hear:'+v, l)).join(''));
  if (k==='pad'){ const p = padNow(); return `<h2>Mando</h2><p class="lead" id="padst">${padText(p)}</p>`
    + vrow('Nombres de los botones','', vseg('pads', cfg('pads'), [['xbox','A · B · X · Y'],['ps','✕ · ○ · □ · △']]))
    + vrow('Probar botones','Mientras dura la prueba, el mando no mueve el launcher. Para salir, mantén pulsado el segundo botón (B u ○) o pulsa Esc.', vbtn('padtest', padTest ? 'Terminar' : 'Empezar'))
    + `<div class="vpad"><div class="vpb">${PBN[cfg('pads')].map((b,i) => `<span data-pb="${i}">${b}</span>`).join('')}</div><div class="vst"><i data-st="0"></i></div><div class="vst"><i data-st="1"></i></div></div>`
    + vrow('Vibración','', vbtn('rumble','Probar vibración')); }
  if (k==='disk'){ const l = GAMES.filter(g => st(g.id).status!=='available').sort((a,b) => sizeOf(b)-sizeOf(a)), av = GAMES.filter(g => st(g.id).status==='available'), tot = l.reduce((a,g) => a+sizeOf(g), 0), f = n => n.toFixed(1).replace('.',',');
    const it = g => { const x = st(g.id); return `<div class="vr" data-z="p"><div class="vgm"><img src="${COVERS[g.id]}" alt=""><div><b>${g.title}</b><span>${x.status==='installing' ? 'Instalando… '+x.progress+' %' : g.size}</span></div></div><div class="vctl">${x.status==='installing' ? vbtn('stop:'+g.id,'Cancelar') : x.status==='available' ? vbtn('inst:'+g.id,'Instalar') : vbtn('un:'+g.id,'Desinstalar')}</div></div>`; };
    return `<h2>Almacenamiento</h2><p class="lead">${DISCO ? `${f(tot)} GB en juegos · ${f(DISCO.libre/1e9)} GB libres de ${f(DISCO.total/1e9)} GB` : `${f(tot)} GB en juegos de un disco de ejemplo de 1000 GB.`}</p><div class="vdisk"><i style="width:${DISCO ? tot*1e11/DISCO.total : tot/10}%"></i></div>`
    + (REAL ? '' : vrow('Límite de descarga','Se aplicará cuando el launcher gestione descargas reales.', vseg('limit', cfg('limit'), [['none','Sin límite'],['50','50 Mb/s'],['20','20 Mb/s']]))) + l.map(it).join('') + av.map(it).join(''); }
  return `<h2>Sistema</h2><p class="lead">Opciones del launcher en este PC.</p>`
    + vrow('Abrir al encender el PC','Arranca el launcher al iniciar sesión.', vtog('autostart', cfg('autostart')))
    + vrow('Añadir juegos nuevos solos','Vigila la carpeta steamapps y añade lo que instales.', vtog('autodl', cfg('autodl')))
    + vrow('Restablecer ajustes','No afecta a tus juegos, fijados ni colecciones.', vbtn('reset', S.rst ? '¿Seguro? Pulsa otra vez' : 'Restablecer'))
    + vrow('Versión','Beta 2, en desarrollo', `<span class="vval">${VERSION}</span>`);
}
function renderPanel(){ const p = document.querySelector('.vpan'); if (!p) return; const k = p.contains(document.activeElement) ? document.activeElement.dataset.k : null; p.innerHTML = panelBody(S.sec); if (k){ const e = [...p.querySelectorAll('[data-k]')].find(x => x.dataset.k===k) || vfoc(p)[0]; if (e) e.focus({preventScroll:true}); } }
function setSec(k){ if (S.sec===k) return; S.sec = k; S.rst = false; padTest = false; document.querySelectorAll('.vcol button').forEach(b => b.classList.toggle('on', b.dataset.k===k)); renderPanel(); stackView(document.querySelectorAll('.vpan>*')); }

/* ===== Marco común de Tienda y Ajustes ===== */
const vfoc = z => [...z.querySelectorAll('button:not(:disabled),input')].filter(e => e.offsetParent!==null);
const vtab = () => document.querySelector(`.top [data-v="${S.view}"]`);
function stackView(l){ if (!reduce()) [...l].forEach((e,i) => e.animate([{opacity:0, translate:'0 22px'},{opacity:1, translate:'0 0'}], {duration:460, delay:Math.min(i,8)*45, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'})); }
function viewGlow(){ const a = document.activeElement, g = a && a.dataset && a.dataset.glow && $('view').contains(a) ? a.dataset.glow : S.view==='store' ? (S.sg ? SHOP.find(x => x.id===S.sg).glow : HERO[heroI].glow) : 'rgba(74,112,160,.34)'; document.documentElement.style.setProperty('--glow', g); }
function renderView(anim){
  const v = $('view'), on = !!S.view; v.hidden = !on; document.documentElement.classList.toggle('view-on', on); $('sbtn').setAttribute('aria-expanded', S.view==='settings'); document.documentElement.classList.toggle('vdet', S.view==='store' && !!S.sg);
  if (!on){ v.innerHTML = ''; return; }
  if (S.view==='settings') v.innerHTML = `<div class="vset"><div class="vcol" data-col="1">${SECS.map(([k,l]) => `<button data-x="sec:${k}" data-k="${k}" class="${S.sec===k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="vpan">${panelBody(S.sec)}</div></div>`;
  else if (S.sg) v.innerHTML = gameBody(SHOP.find(g => g.id===S.sg));
  else v.innerHTML = `<div class="vbar" data-z="bar"><label class="srch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="sq" type="search" placeholder="Buscar en la tienda" aria-label="Buscar en la tienda" autocomplete="off" value="${escA(S.sq||'')}"></label>${SF.map(([k,l]) => `<button class="vchip${(S.sfil||'home')===k ? ' on' : ''}" data-x="fil:${k}" data-k="f-${k}">${l}</button>`).join('')}<span class="vright"><button class="vchip vic${S.sfil==='wish' ? ' on' : ''}" data-x="fil:wish" data-k="f-wish" aria-label="Lista de deseos" title="Lista de deseos">${STAR(false)}</button><button class="vchip vic${S.sfil==='cart' ? ' on' : ''}" data-x="fil:cart" data-k="f-cart" aria-label="Carrito de compras" title="Carrito de compras">${CARTSVG}<i class="ndot" id="cdot" ${(S.cart||[]).length ? '' : 'hidden'}>${(S.cart||[]).length}</i></button></span></div><div id="vbody">${storeBody()}</div>`;
  viewGlow(); vfades(); if (anim) stackView(S.view==='settings' ? v.querySelectorAll('.vcol button,.vpan>*') : S.sg ? v.querySelectorAll('.vinf>*,.vsec') : v.querySelectorAll('.vbar,.vhero,.vsec,.vres'));
}
function vfade(r){ const m = r.scrollWidth-r.clientWidth; r.style.setProperty('--fl', Math.min(90, r.scrollLeft)+'px'); r.style.setProperty('--fr', Math.min(90, Math.max(0, m-r.scrollLeft))+'px'); }
function vfades(){ document.querySelectorAll('.vrow').forEach(vfade); }
/* Al cerrar Ajustes se vuelve a la sección desde la que se abrió */
function closeSet(){ if (S.vp==='store') setView('store'); else setFilter(S.vp || 'installed'); }
function setView(k){
  if (k==='settings' && S.view!=='settings') S.vp = S.view || S.filter;
  if (S.tro){ S.tro = S.tall = S.from = S.tpick = false; S.tdlc = -1; troY = 0; renderTro(); }
  S.omenu = false; S.menu = false; S.toast = ''; S.view = k; S.sg = ''; S.sfil = 'home'; S.sq = ''; S.sec = S.sec || 'user'; S.rst = false; padTest = false;
  window.scrollTo({top:0, behavior:'instant'}); renderView(true);
}
function leaveView(){ if (!S.view) return; S.view = ''; S.sg = ''; padTest = false; sc = null; renderView(); }
function openShop(id, from){ S.sgb = from || S.sgb || ''; S.sg = id; window.scrollTo({top:0, behavior:'instant'}); renderView(true); const b = document.querySelector('[data-k="buy"]'); if (b) b.focus({preventScroll:true}); cr = null; snapT = performance.now()+520; viewGlow(); }
function viewBack(){
  if (padTest){ padTest = false; renderPanel(); return; }
  if (S.sg){ const k = S.sgb; S.sg = ''; S.sgb = ''; renderView(true); const e = [...document.querySelectorAll('#view [data-k]')].find(x => x.dataset.k===k) || vtab(); e.focus({preventScroll:true}); if ($('view').contains(e)) e.scrollIntoView({block:'center', inline:'center', behavior:'instant'}); cr = null; snapT = performance.now()+520; viewGlow(); return; }
  if (S.view==='settings' && document.activeElement.closest && document.activeElement.closest('.vpan')){ vgo(document.querySelector('.vcol .on')); return; }
  if (document.activeElement!==vtab()){ vtab().focus({preventScroll:true}); toTop(); viewGlow(); } else if (S.view==='settings'){ closeSet(); const t = S.view ? vtab() : document.querySelector(`.nav [data-f="${S.filter}"]`); if (t) t.focus({preventScroll:true}); } else setFilter('installed'), document.querySelector('.nav [data-f="installed"]').focus({preventScroll:true});
}
function viewAct(x, el){
  const i = x.indexOf(':'), k = i<0 ? x : x.slice(0,i), v = i<0 ? '' : x.slice(i+1), re = () => renderPanel();
  if (k!=='reset' && S.rst){ S.rst = false; }
  if (k==='game'){ openShop(v, S.sg ? S.sgb : el.dataset.k); return; }
  if (k==='dot'){ const d = +v-heroI; if (d) heroGo(d); return; }
  if (k==='gen'){ S.sgen = v; $('vbody').innerHTML = storeBody(); vfades(); const b = $('vbody').querySelector(`[data-k="gen-${v}"]`); if (b) b.focus({preventScroll:true}); return; }
  if (k==='fil'){ S.sfil = v; S.sq = ''; $('sq').value = ''; document.querySelectorAll('.vbar .vchip').forEach(b => b.classList.toggle('on', b===el)); $('vbody').innerHTML = storeBody(); vfades(); stackView(document.querySelectorAll('#vbody>.vhero,#vbody>.vsec,#vbody .vgrid>*,#vbody .vcart>*')); return; }
  if (k==='cart'){
    if (!inCart(S.sg)){ (S.cart = S.cart || []).push(S.sg); el.textContent = 'Ver carrito'; vtoast('Añadido al carrito.'); save(); return; }
    S.sg = ''; S.sgb = ''; S.sq = ''; S.sfil = 'cart'; window.scrollTo({top:0, behavior:'instant'}); renderView(true);
    document.querySelector('[data-k="f-cart"]').focus({preventScroll:true}); cr = null; snapT = performance.now()+520; viewGlow(); return;
  }
  if (k==='uncart'){
    const n = S.cart.indexOf(v); if (n<0) return; S.cart.splice(n,1); $('vbody').innerHTML = cartBody(); cartDot(); save();
    const r = document.querySelectorAll('[data-x^="uncart:"]'); vgo(r[Math.min(n, r.length-1)] || document.querySelector('[data-k="f-cart"]')); return;
  }
  if (k==='pay'){
    const c = S.cart || [], t = c.reduce((a,id) => a+fin(SHOP.find(g => g.id===id)), 0); if (!c.length) return;
    S.owned = (S.owned || []).concat(c); S.wish = (S.wish || []).filter(id => !c.includes(id)); S.cart = [];
    $('vbody').innerHTML = cartBody(`Compra simulada completada: ${c.length} ${c.length===1 ? 'juego' : 'juegos'} por ${usd(t)}. No se ha cobrado nada.`); cartDot(); save(); SND.play('done');
    vgo(document.querySelector('[data-k="f-cart"]')); return;
  }
  if (k==='buy'){ if (owned(S.sg)){ vtoast('Ya compraste este juego en la simulación.'); return; } vtoast(`Se abrirá la página de «${SHOP.find(g => g.id===S.sg).t}» en Steam para completar la compra.`); return; }
  if (k==='wish'){ const w = S.wish = S.wish || [], n = w.indexOf(S.sg); if (n>=0) w.splice(n,1); else w.push(S.sg); el.innerHTML = STAR(n<0); el.setAttribute('aria-pressed', n<0); vtoast(n<0 ? 'Añadido a tu lista de deseos.' : 'Quitado de tu lista de deseos.'); save(); return; }
  if (k==='back'){ viewBack(); return; }
  if (k==='sec'){ setSec(v); return; }
  if (k==='soon'){ vtoast(v); return; }
  if (k==='conectar'){ conectarSteam(); return; }
  if (k==='clave'){ pedirSteam('clave', undefined, 'Abriendo la página en el navegador…'); return; }
  if (k==='sincro'){ window.launcher.sincronizar(); return; }
  if (k==='desconectar'){ desconectarSteam(); return; }
  if (k==='who'){ setFilter('installed'); bootStart('who'); return; }
  if (k==='intro'){ setFilter('installed'); bootStart('intro'); return; }
  if (k==='tog' && v==='autostart'){ window.launcher.autoinicio(!cfg('autostart')).then(on => { setCfg('autostart', on); re(); }); return; }
  if (k==='tog'){ if (v==='snd'){ S.snd = S.snd===false; save(); if (S.snd) SND.play('ok'); } else setCfg(v, !cfg(v)); el.setAttribute('aria-checked', el.getAttribute('aria-checked')!=='true'); viewGlow(); return; }
  if (k==='seg'){ const j = v.indexOf(':'), n = v.slice(0,j), q = v.slice(j+1); if (n==='pack'){ S.pack = q; save(); } else setCfg(n, n==='cols' ? +q : n==='h12' ? q==='true' : q); re(); return; }
  if (k==='vol'){ setCfg('vol', Math.max(0, Math.min(100, cfg('vol') + +v))); re(); return; }
  if (k==='hear'){ SND.play(v); return; }
  if (k==='padtest'){ padTest = !padTest; padHold = 0; re(); if (padTest && !padNow()) vtoast('No detecto ningún mando. Conéctalo y pulsa uno de sus botones.'); return; }
  if (k==='rumble'){ const p = padNow(), a = p && p.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', {duration:450, strongMagnitude:.8, weakMagnitude:.6}).catch(() => vtoast('Este mando o navegador no permite la vibración.')); else vtoast(p ? 'Este mando o navegador no permite la vibración.' : 'No detecto ningún mando.'); return; }
  if (REAL && ['un','inst','stop'].includes(k)){ const g = GAMES.find(x => x.id===v); accionReal({un:'uninstall', inst:'install', stop:'cancel'}[k], g, st(v)); return; }
  if (k==='un'){ st(v).status = 'available'; render(); vtoast(`${GAMES.find(g => g.id===v).title} desinstalado. Sigue en tu biblioteca.`); return; }
  if (k==='inst'){ install(v); return; }
  if (k==='stop'){ clearInterval(timers[v]); st(v).status = 'available'; st(v).progress = 0; render(); return; }
  if (k==='reset'){ if (!S.rst){ S.rst = true; re(); return; } S.rst = false; S.set = {}; S.snd = true; S.pack = 'suave'; applyCfg(); save(); re(); vtoast('Ajustes restablecidos.'); }
}
function vgo(el){
  if (!el) return; el.focus({preventScroll:true}); viewGlow();
  if (el.closest('[data-z="bar"],[data-z="hero"],[data-z="act"],.vcol')) toTop();
  else if (S.view==='settings' && document.querySelector('.vpan [data-z]')===el.closest('[data-z]')) toTop();
  else { const b = reduce() ? 'auto' : 'smooth', r = el.closest('.vrow'), q = el.getBoundingClientRect(); if (r) r.scrollTo({left:r.scrollLeft + q.left + q.width/2 - r.clientWidth/2, behavior:b}); window.scrollTo({top:window.scrollY + q.top + q.height/2 - innerHeight/2, behavior:b}); }
}
function dpadView(key){
  const v = $('view'), ae = document.activeElement, h = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0, d = key==='ArrowDown' ? 1 : -1;
  const nav = [...document.querySelectorAll('.nav button'), $('fbtn'), $('nbtn'), $('sbtn'), $('avatar')].filter(e => e.offsetParent!==null), toTab = () => { vtab().focus({preventScroll:true}); toTop(); viewGlow(); };
  if (!v.contains(ae)){
    if (h){ const i = nav.indexOf(ae); nav[Math.max(0, Math.min(nav.length-1, (i<0 ? nav.indexOf(vtab()) : i)+h))].focus({preventScroll:true}); }
    else if (d>0) vgo(S.view==='settings' ? v.querySelector('.vcol .on') : v.querySelector('.vbar .on,[data-k="buy"]') || vfoc(v)[0]);
    return;
  }
  const near = (l, x) => l.reduce((b,e) => { const r = e.getBoundingClientRect(), q = Math.abs(r.left+r.width/2-x); return !b || q<b[1] ? [e,q] : b; }, null)[0];
  const a = ae.getBoundingClientRect(), cx = a.left+a.width/2, col = ae.closest('[data-col]');
  if (col){
    const l = vfoc(col), i = l.indexOf(ae);
    if (h>0){ const f = vfoc(v.querySelector('.vpan'))[0]; if (f) vgo(f); } else if (!h){ if (i+d<0) toTab(); else if (l[i+d]){ vgo(l[i+d]); setSec(l[i+d].dataset.k); } }
    return;
  }
  const zs = [...v.querySelectorAll('[data-z]')].filter(z => vfoc(z).length), z = ae.closest('[data-z]'), zi = zs.indexOf(z), l = z ? vfoc(z) : [];
  if (h){
    if (z && z.dataset.z==='hero'){ heroGo(h); return; }
    const s = l.filter(e => { const r = e.getBoundingClientRect(); return Math.abs(r.top+r.height/2-a.top-a.height/2) < 24; }), t = s[s.indexOf(ae)+h];
    if (t) vgo(t); else if (h<0 && S.view==='settings') vgo(v.querySelector('.vcol .on'));
    return;
  }
  const edge = (c, down) => { const y = e => { const r = e.getBoundingClientRect(); return r.top+r.height/2; }, m = (down ? Math.min : Math.max)(...c.map(y)); return c.filter(e => Math.abs(y(e)-m) < 24); };
  const same = l.filter(e => { const r = e.getBoundingClientRect(); return d>0 ? r.top >= a.bottom-4 : r.bottom <= a.top+4; });
  if (same.length){ vgo(near(edge(same, d>0), cx)); return; }
  const nz = zs[zi+d]; if (!nz){ if (d<0) toTab(); return; }
  vgo(near(edge(vfoc(nz), d>0), cx));
}
$('view').addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('vrow')) vfade(e.target); }, true);
$('view').addEventListener('input', e => { if (e.target.id!=='sq') return; S.sq = e.target.value; if (S.sq && S.sfil!=='home'){ S.sfil = 'home'; document.querySelectorAll('.vbar .vchip').forEach(b => b.classList.toggle('on', b.dataset.k==='f-home')); } $('vbody').innerHTML = storeBody(); vfades(); });
$('view').addEventListener('focusin', viewGlow);
/* Mando: estado y prueba de botones */
const padNow = () => { try{ return [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) || null; }catch(e){ return null; } };
const padText = p => p ? 'Conectado: ' + escA(String(p.id).replace(/\s*\(.*$/,'')) + '.' : 'Ningún mando detectado. Conéctalo y pulsa uno de sus botones.';
function padShow(p, now){
  document.querySelectorAll('[data-pb]').forEach(e => { const b = p.buttons[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15][+e.dataset.pb]]; e.classList.toggle('on', !!(b && b.pressed)); });
  document.querySelectorAll('[data-st]').forEach(e => { const i = +e.dataset.st*2; e.style.transform = `translate(${(p.axes[i]||0)*30}px,${(p.axes[i+1]||0)*30}px)`; });
  if (p.buttons[1] && p.buttons[1].pressed){ if (!padHold) padHold = now; else if (now-padHold > 1200){ padTest = false; padHold = 0; renderPanel(); } } else padHold = 0;
}
['gamepadconnected','gamepaddisconnected'].forEach(n => window.addEventListener(n, () => { const e = $('padst'); if (e) e.innerHTML = padText(padNow()); }));

const FILTERS = [['installed','Instalados'],['library','Biblioteca']];

const SORTS = [['recent','Recién jugados'],['bought','Recién agregados'],['az','Nombre (A–Z)'],['size','Tamaño (mayor)'],['hours','Horas jugadas (mayor)']];
const REVL = {recent:'Jugados hace más tiempo', bought:'Agregados hace más tiempo', az:'Nombre (Z–A)', size:'Tamaño (menor)', hours:'Horas jugadas (menor)'};
const RVSVG = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
function sortRows(sk, detail){
  return SORTS.map(([k,l]) => {
    const rv = !!(S.rev||{})[k], lab = rv && REVL[k] ? REVL[k] : l, on = sk===k;
    const b = detail ? `<button role="menuitemradio" aria-checked="${on}" class="${on ? 'on' : ''}" data-dn="o-${k}" data-s="${k}">${lab}</button>` : `<button data-s="${k}" class="${on?'on':''}">${lab}</button>`;
    if (!REVL[k]) return b;
    return `<div class="srow">${b}<button class="rv ${rv?'flip':''}" data-rv="${k}" ${detail ? `data-dn="rv-${k}"` : ''} aria-label="Invertir orden: ${rv ? l : REVL[k]}" title="Invertir orden">${RVSVG}</button></div>`;
  }).join('');
}
