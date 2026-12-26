/* ===== L1 y R1: el selector salta a Steam, Tienda, Juegos, Biblioteca y Logros sin mover la pantalla =====
   Se recuerda de dónde salió: abajo o Atrás lo devuelven a ese mismo sitio. */
let navR = null, navU = null;
const enTop = () => { const e = document.activeElement; return !!(e && e.closest && e.closest('.top')); };
/* Botón de la cabecera desde el que se bajó. Al volver a subir en la misma pantalla, el selector regresa a él */
const navK = () => [S.view, S.filter, S.tro, S.tall].join();
const deNav = e => { navU = {e, k:navK()}; };
const aNav = def => { const e = navU && navU.k===navK() && navU.e.isConnected && navU.e.offsetParent!==null ? navU.e : def; if (e) e.focus({preventScroll:true}); };
/* La pantalla puede redibujarse mientras tanto: el elemento se busca otra vez por su clave */
function buscador(e){
  if (!e || e===document.body) return ''; const d = e.dataset, q = (p, k, v) => `${p}[data-${k}=${JSON.stringify(v)}]`;
  return e.closest('#det') && d.dn ? q('#det ','dn',d.dn) : e.closest('#view') && d.k ? q('#view ','k',d.k) : e.closest('#actions') && d.a ? q('#actions ','a',d.a) : e.id ? '#'+CSS.escape(e.id) : '';
}
function cerrarMenus(){
  if (S.tmenu) menuTro(false); if (S.lmenu){ S.lmenu = false; renderLm(); } if (S.omenu){ S.omenu = false; renderOpt(); } if (S.menu){ S.menu = false; renderSort(); }
  if (S.nmenu){ S.nmenu = false; renderNotif(); } if (S.fmenu){ S.fmenu = false; renderFriends(); } if (S.pmenu){ S.pmenu = false; renderPerfil(); }
  if (S.dmenu || S.dorg){ S.dmenu = S.dcolv = S.dorg = false; renderDet(); }
}
const puedeSaltar = () => !(boot || S.cmodal || pinMv || padTest || lanz || S.home || capI>=0);
function saltoNav(d){
  if (!puedeSaltar()) return; const antes = document.activeElement; cerrarMenus(); const ae = document.activeElement;
  const l = [...document.querySelectorAll('.nav button')], h = document.documentElement, i = l.indexOf(ae);
  if (!enTop()) navR = {el:ae, q:buscador(ae) || buscador(antes), sort:!!ae.closest('.tsw')};
  const act = l.findIndex(b => b.classList.contains('on')), base = i>=0 ? i : act>=0 ? act : d>0 ? -1 : l.length, b = l[Math.max(0, Math.min(l.length-1, base+d))];
  /* Con la página bajada o en la ficha de un juego la cabecera no se ve: se trae mientras se usa */
  if (!S.tro && (S.det || window.scrollY>4) && !h.classList.contains('navf')){ h.style.setProperty('--tph', document.querySelector('.top').offsetHeight+'px'); h.classList.add('navf'); if (!reduce()) document.querySelector('.top').animate([{opacity:0, translate:'0 -40px'},{opacity:1, translate:'0 0'}], {duration:240, easing:'cubic-bezier(.22,.8,.3,1)'}); }
  if (i<0){ cr = null; snapT = performance.now()+260; }
  if (b===document.activeElement) return; b.focus({preventScroll:true});
}
function finNav(ya){
  navR = null; const h = document.documentElement; if (!h.classList.contains('navf') || h.classList.contains('navs')) return;
  const fin = () => h.classList.remove('navf','navs'); if (ya || reduce()){ document.querySelector('.top').getAnimations().forEach(a => a.id==='navs' && a.cancel()); fin(); return; }
  h.classList.add('navs'); const a = document.querySelector('.top').animate([{opacity:1, translate:'0 0'},{opacity:0, translate:'0 -40px'}], {duration:180, easing:'ease-in'}); a.id = 'navs'; a.onfinish = fin;
}
function volverNav(){
  const r = navR; cr = null; snapT = performance.now()+120;
  if (S.tro){ const s = r.sort && document.querySelector('.tsw .sortb'); finNav(); if (s) s.focus({preventScroll:true}); else { $('tscr').focus({preventScroll:true}); troSet(troI, true); } return; }
  const e = r.el && r.el.isConnected && r.el!==document.body && r.el.offsetParent!==null ? r.el : (r.q && document.querySelector(r.q)) || (S.det ? $('det').querySelector('[data-dn="play"]') : S.view ? vfoc($('view'))[0] : $('row').querySelector('.tile.sel'));
  finNav(); if (e) e.focus({preventScroll:true});
}
/* Mientras el selector está arriba por L1 o R1: flechas y Atrás. Devuelve si se ha encargado de la pulsación */
function navRapida(key){
  if (!navR || !enTop() || menuOwner()) return false;
  if (key==='ArrowDown' || key==='Escape' || key==='Backspace'){ volverNav(); return true; }
  if (key==='ArrowUp') return true;
  if (key!=='ArrowLeft' && key!=='ArrowRight') return false;
  const l = [...document.querySelectorAll(S.det ? '.nav button' : '.nav button,#fbtn,#nbtn,#sbtn,#avatar')].filter(e => e.offsetParent!==null), i = l.indexOf(document.activeElement);
  l[Math.max(0, Math.min(l.length-1, i+(key==='ArrowRight' ? 1 : -1)))].focus({preventScroll:true}); return true;
}
document.addEventListener('focusin', e => { if (navR && e.target.closest && !e.target.closest('.top')) finNav(); });
/* Al entrar en una sección se empieza por arriba. El botón de Steam no cambia de pantalla */
document.addEventListener('click', e => { const b = navR && e.target.closest && e.target.closest('.top button'); if (!b || b.id==='stb' || b.dataset.a==='friends' || b.dataset.a==='notif' || b.dataset.a==='perfil') return; finNav(true); if (!S.det) window.scrollTo({top:0, behavior:'instant'}); }, true);
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || boot || lanz || S.home) return;
  if (e.key==='PageUp' || e.key==='PageDown'){ if (!puedeSaltar()) return; e.preventDefault(); e.stopImmediatePropagation(); saltoNav(e.key==='PageDown' ? 1 : -1); return; }
  if (navRapida(e.key)){ e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
