/* Mando: cruceta o stick para moverse, L1 y R1 para saltar entre secciones, A para la acción principal, X para desinstalar, Y para el filtro, Options/Menú para las opciones del juego */
let pad = {}, rafaga = false;   /* rafaga: el movimiento viene de mantener una dirección, no de una pulsación nueva */
/* Mantener la cruceta o el stick repite el movimiento, cada vez más deprisa en las listas largas */
let repD = '', repT = 0, repN = 0;
function repetir(now){
  const t = performance.now(), d = now.u ? 'u' : now.d ? 'd' : now.l ? 'l' : now.r ? 'r' : ''; rafaga = false;
  const go = { l:now.l && !pad.l, r:now.r && !pad.r, u:now.u && !pad.u, d:now.d && !pad.d };
  if (d!==repD){ repD = d; repN = 0; repT = t+(hayMenu() ? 280 : 360); }
  else if (d && t>=repT && !go[d]){ go[d] = rafaga = true; repN++; repT = t + (hayMenu() ? 75 : S.tro ? Math.max(34, 110-repN*9) : 105); }
  return go;
}
/* En una barra de búsqueda, A no abre nada: el cursor se queda ahí para escribir con el teclado */
const enTexto = e => !!e && e.tagName==='INPUT';
/* Solo cuentan los cambios: hay mandos con ejes que en reposo ya marcan un valor, y ocultarían el puntero para siempre */
let botA = [], ejeA = null;
function usado(p){
  const b = p.buttons.map(x => !!(x && x.pressed)), e = [0,1,2,3].map(i => p.axes[i]||0), si = b.some((x,i) => x && !botA[i]) || (!!ejeA && e.some((x,i) => Math.abs(x-ejeA[i]) > .5)); botA = b;
  if (!ejeA || si) ejeA = e; return si;
}
function poll(){
  try{
    /* Con el menú encima del juego, los botones llegan por otro camino (alTecla) */
    if (!document.hasFocus() || homeS){ pad = {l:1,r:1,u:1,d:1,a:1,b:1,x:1,y:1,o:1,L:1,R:1,h:0}; bootPadHeld = true; requestAnimationFrame(poll); return; }
    const p = padNow();
    if (p){
      if (usado(p)) ponerModo('mando', p);
      const now = { l:p.buttons[14]?.pressed || p.axes[0]<-.6, r:p.buttons[15]?.pressed || p.axes[0]>.6, a:p.buttons[0]?.pressed, x:p.buttons[2]?.pressed, y:p.buttons[3]?.pressed, u:p.buttons[12]?.pressed || p.axes[1]<-.6, d:p.buttons[13]?.pressed || p.axes[1]>.6, b:p.buttons[1]?.pressed, o:p.buttons[9]?.pressed, L:p.buttons[4]?.pressed, R:p.buttons[5]?.pressed };
      /* Botón central: lo avisa src/main, también con el juego delante. Aquí solo si el sistema no deja leerlo */
      now.h = p.buttons[16]?.pressed; if (!now.h && pad.h && !boot && !mandosL.some(m => m.boton)){ if (S.home) cerrarHome(); else abrirHome(); pad = {...now}; requestAnimationFrame(poll); return; }
      if (S.home){
        const go = repetir(now), k = go.l ? 'ArrowLeft' : go.r ? 'ArrowRight' : go.u ? 'ArrowUp' : go.d ? 'ArrowDown' : '';
        if (now.b && !pad.b) atrasHome(); else if (now.a && !pad.a){ const f = document.activeElement; if (f && f.dataset && f.dataset.h) f.click(); } else if (k) navHome(k);
        pad = {...now}; requestAnimationFrame(poll); return;
      }
      if (lanz){ if (Object.keys(now).some(k => k!=='h' && now[k] && !pad[k])) tocarLanzamiento(); pad = {...now}; requestAnimationFrame(poll); return; }
      if (padTest && !boot){ padShow(p, performance.now()); pad = {l:1,r:1,u:1,d:1,a:1,b:1,x:1,y:1,o:1,L:1,R:1}; requestAnimationFrame(poll); return; }
      /* PIN: cada botón cuenta por separado y mantener una dirección la repite, como en el resto del launcher */
      if (boot && boot.st===4 && !bootPadHeld){
        const go = repetir(now), k = go.l ? 'ArrowLeft' : go.r ? 'ArrowRight' : go.u ? 'ArrowUp' : go.d ? 'ArrowDown' : now.a && !pad.a ? ' ' : now.b && !pad.b ? 'Escape' : now.o && !pad.o ? 'ok' : ''; pad = {...now}; if (k) pinKey(k);
        requestAnimationFrame(poll); return;
      }
      if (boot){
        const any = p.buttons.some(b => b && b.pressed) || now.l || now.r || now.u || now.d;
        if (any && !bootPadHeld) bootKey(boot.st<2 ? 'Enter' : now.l ? 'ArrowLeft' : now.r ? 'ArrowRight' : now.u ? 'ArrowUp' : now.d ? 'ArrowDown' : now.a || p.buttons[9]?.pressed ? 'Enter' : now.b ? 'Escape' : '');
        bootPadHeld = any; pad = {...now};
        requestAnimationFrame(poll); return;
      }
      const go = repetir(now);
      if (S.cmodal){
        const k = go.l ? 'ArrowLeft' : go.r ? 'ArrowRight' : go.u ? 'ArrowUp' : go.d ? 'ArrowDown' : '';
        if (now.b && !pad.b) closeCover(); else if (now.o && !pad.o && vent && vent.tipo==='pin') teclaVent('ok'); else if (now.a && !pad.a){ const fa = document.activeElement; if (fa && $('cmodal').contains(fa)) fa.click(); } else if (k) covNav(k);
        pad = {...now}; requestAnimationFrame(poll); return;
      }
      if (!pinMv && ((now.L && !pad.L) || (now.R && !pad.R))){ const d = now.R && !pad.R ? 1 : -1; pad = {...now}; saltoNav(d); requestAnimationFrame(poll); return; }
      if (navR && enTop() && !menuOwner()){
        const k = go.l ? 'ArrowLeft' : go.r ? 'ArrowRight' : go.d ? 'ArrowDown' : go.u ? 'ArrowUp' : now.b && !pad.b ? 'Escape' : '', a = now.a && !pad.a;
        if (k || a){ pad = {...now}; if (k) navRapida(k); else document.activeElement.click(); requestAnimationFrame(poll); return; }
      }
      if (now.o && !pad.o && !pinMv && !S.tro && !S.view){ pad = {...now}; opciones(); requestAnimationFrame(poll); return; }
      if (pinMv){
        const k = go.l ? 'ArrowLeft' : go.r ? 'ArrowRight' : go.u ? 'ArrowUp' : go.d ? 'ArrowDown' : ''; if (k) pinTecla(k);
        if (now.a && !pad.a) pinEnd(true); else if (now.b && !pad.b) pinEnd(false);
        pad = {...now}; requestAnimationFrame(poll); return;
      }
      if (S.tro){
        if (p.buttons[1]?.pressed && !pad.b){ const o = menuOwner(); if (S.nmenu || S.fmenu || S.pmenu){ S.nmenu = S.fmenu = S.pmenu = false; renderNotif(); renderFriends(); renderPerfil(); o.focus({preventScroll:true}); } else if (S.tmenu){ menuTro(false); const tb = document.querySelector('.tsw .sortb'); if (tb) tb.focus({preventScroll:true}); } else act('closetro'); }
        else if (p.buttons[0]?.pressed && !pad.a){ const fa = document.activeElement; if (fa && fa.closest && fa.closest('button,#avatar')) fa.click(); else if (S.tall) act('opengame'); else if (eligiendo()) act('conjunto'); }
        else if (now.x && !pad.x) revelar();
        else if (go.l) troNav('ArrowLeft');
        else if (go.r) troNav('ArrowRight');
        else if (go.u) troNav('ArrowUp');
        else if (go.d) troNav('ArrowDown');
        pad = {...now};
        requestAnimationFrame(poll); return;
      }
      if (S.det){
        if (p.buttons[1]?.pressed && !pad.b){ if (S.dmenu || S.dorg){ const o = menuOwner(), q = o && o.dataset.dn; S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); const b = q && $('det').querySelector(`[data-dn="${q}"]`); if (b) b.focus({preventScroll:true}); } else closeDet(); }
        else if (now.a && !pad.a){ const fa = document.activeElement; if (enTexto(fa)) fa.focus(); else if (fa && fa.tagName==='BUTTON' && $('det').contains(fa)) fa.click(); else if (!fa || !$('det').contains(fa)){ const pl = $('det').querySelector('[data-dn="play"]'); if (pl) pl.focus({preventScroll:true}); } }
        else {
          if (go.l) dpadDet('ArrowLeft');
          if (go.r) dpadDet('ArrowRight');
          if (go.u) dpadDet('ArrowUp');
          if (go.d) dpadDet('ArrowDown');
        }
        pad = {...now, b:p.buttons[1]?.pressed};
        requestAnimationFrame(poll); return;
      }
      if (now.b && !pad.b){ const o = menuOwner(); if (S.lmenu){ S.lmenu = false; renderLm(); } else if (S.omenu){ S.omenu = false; renderOpt(); } else if (o){ S.menu = S.omenu = S.nmenu = S.fmenu = S.pmenu = false; renderSort(); renderOpt(); renderNotif(); renderFriends(); renderPerfil(); o.focus({preventScroll:true}); } else if (S.view) viewBack(); else if (enCol()){ SND.play('back'); cerrarCol(); } }
      if (go.l) dpad('ArrowLeft');
      if (go.r) dpad('ArrowRight');
      if (go.u) dpad('ArrowUp');
      if (go.d) dpad('ArrowDown');
      if (now.a && !pad.a){ const fa = document.activeElement; if (enTexto(fa)) fa.focus(); else if (fa && (fa.tagName==='BUTTON' || fa.id==='avatar') && !fa.classList.contains('tile')) fa.click(); else primary(); }
      if (now.x && !pad.x && !S.view && !esCol(current().id) && !S.lmenu && !S.omenu) act('uninstall');
      if (now.y && !pad.y && !S.view && !S.lmenu && !S.omenu) nextFilter();
      pad = now;
    }
  }catch(e){}
  requestAnimationFrame(poll);
}
requestAnimationFrame(poll);
