/* Mando: cruceta o stick para moverse, A para la acción principal, X para desinstalar, Y para el filtro, Options/Menú para las opciones del juego */
let pad = {};
function poll(){
  try{
    if (!document.hasFocus()){ pad = {l:1,r:1,u:1,d:1,a:1,b:1,x:1,y:1,o:1}; bootPadHeld = true; requestAnimationFrame(poll); return; }
    const p = padNow();
    if (p){
      const now = { l:p.buttons[14]?.pressed || p.axes[0]<-.6, r:p.buttons[15]?.pressed || p.axes[0]>.6, a:p.buttons[0]?.pressed, x:p.buttons[2]?.pressed, y:p.buttons[3]?.pressed, u:p.buttons[12]?.pressed || p.axes[1]<-.6, d:p.buttons[13]?.pressed || p.axes[1]>.6, b:p.buttons[1]?.pressed, o:p.buttons[9]?.pressed };
      if (padTest && !boot){ padShow(p, performance.now()); pad = {l:1,r:1,u:1,d:1,a:1,b:1,x:1,y:1,o:1}; requestAnimationFrame(poll); return; }
      if (boot){
        const any = p.buttons.some(b => b && b.pressed) || now.l || now.r || now.u || now.d;
        if (any && !bootPadHeld) bootKey(boot.st<2 ? 'Enter' : now.l ? 'ArrowLeft' : now.r ? 'ArrowRight' : now.a || p.buttons[9]?.pressed ? 'Enter' : now.b ? 'Escape' : '');
        bootPadHeld = any; pad = {...now};
        requestAnimationFrame(poll); return;
      }
      if (S.cmodal){
        const k = now.l && !pad.l ? 'ArrowLeft' : now.r && !pad.r ? 'ArrowRight' : now.u && !pad.u ? 'ArrowUp' : now.d && !pad.d ? 'ArrowDown' : '';
        if (now.b && !pad.b) closeCover(); else if (now.a && !pad.a){ const fa = document.activeElement; if (fa && $('cmodal').contains(fa)) fa.click(); } else if (k) covNav(k);
        pad = {...now}; requestAnimationFrame(poll); return;
      }
      if (now.o && !pad.o && !pinMv && !S.tro && !S.view){ pad = {...now}; opciones(); requestAnimationFrame(poll); return; }
      if (pinMv){
        if (now.l && !pad.l) pinStep(-1);
        if (now.r && !pad.r) pinStep(1);
        if (now.a && !pad.a) pinEnd(true); else if (now.b && !pad.b) pinEnd(false);
        pad = {...now}; requestAnimationFrame(poll); return;
      }
      if (S.tro){
        const u = p.buttons[12]?.pressed || p.axes[1]<-.6, d = p.buttons[13]?.pressed || p.axes[1]>.6;
        if (p.buttons[1]?.pressed && !pad.b) act('closetro');
        else if (p.buttons[0]?.pressed && !pad.a){ const fa = document.activeElement; if (fa && fa.closest && fa.closest('button,#avatar')) fa.click(); else if (S.tall) act('opengame'); }
        else if (now.l && !pad.l) troNav('ArrowLeft');
        else if (now.r && !pad.r) troNav('ArrowRight');
        else if (u && !pad.u) troNav('ArrowUp');
        else if (d && !pad.d) troNav('ArrowDown');
        pad = {b:p.buttons[1]?.pressed, u, d, l:now.l, r:now.r, a:now.a, x:now.x, y:now.y, o:now.o};
        requestAnimationFrame(poll); return;
      }
      if (S.det){
        if (p.buttons[1]?.pressed && !pad.b){ if (S.dmenu || S.dorg){ S.dmenu = false; S.dcolv = false; S.dorg = false; renderDet(); } else closeDet(); }
        else if (now.a && !pad.a){ const fa = document.activeElement; if (fa && fa.tagName==='BUTTON' && $('det').contains(fa)) fa.click(); else { const pl = $('det').querySelector('[data-dn="play"]'); if (pl) pl.focus({preventScroll:true}); } }
        else {
          if (now.l && !pad.l) dpadDet('ArrowLeft');
          if (now.r && !pad.r) dpadDet('ArrowRight');
          if (now.u && !pad.u) dpadDet('ArrowUp');
          if (now.d && !pad.d) dpadDet('ArrowDown');
        }
        pad = {...now, b:p.buttons[1]?.pressed};
        requestAnimationFrame(poll); return;
      }
      if (now.b && !pad.b){ const o = menuOwner(); if (S.lmenu){ S.lmenu = false; renderLm(); } else if (S.omenu){ S.omenu = false; renderOpt(); } else if (o){ S.menu = S.omenu = S.nmenu = S.fmenu = false; renderSort(); renderOpt(); renderNotif(); renderFriends(); o.focus({preventScroll:true}); } else if (S.view) viewBack(); }
      if (now.l && !pad.l) dpad('ArrowLeft');
      if (now.r && !pad.r) dpad('ArrowRight');
      if (now.u && !pad.u) dpad('ArrowUp');
      if (now.d && !pad.d) dpad('ArrowDown');
      if (now.a && !pad.a){ const fa = document.activeElement; if (fa && (fa.tagName==='BUTTON' || fa.id==='avatar') && !fa.classList.contains('tile')) fa.click(); else primary(); }
      if (now.x && !pad.x && !S.view && !S.lmenu && !S.omenu) act('uninstall');
      if (now.y && !pad.y && !S.view && !S.lmenu && !S.omenu) nextFilter();
      pad = now;
    }
  }catch(e){}
  requestAnimationFrame(poll);
}
requestAnimationFrame(poll);
