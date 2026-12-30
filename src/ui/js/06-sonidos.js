/* ===== Sonidos de interfaz (síntesis con Web Audio; nada se descarga) ===== */
const SND = (() => {
  let volume = .8; const vol = v => { volume = v; if (bus) bus.gain.value = .9*v; };
  let ctx = null, bus = null, last = {};
  const on = () => S.snd !== false;
  const init = () => {
    if (ctx){ if (ctx.state==='suspended') ctx.resume().catch(()=>{}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    bus = ctx.createGain(); bus.gain.value = .9*volume;
    const dl = ctx.createDelay(.5); dl.delayTime.value = .17;
    const fb = ctx.createGain(); fb.gain.value = .28;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    const wet = ctx.createGain(); wet.gain.value = .3;
    bus.connect(comp); bus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(comp);
    comp.connect(ctx.destination);
    return ctx;
  };
  /* un tono con envolvente corta y deslizamiento de frecuencia */
  const tone = (f0, f1, t0, dur, vol, type='sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .02);
  };
  /* Marimba, el sonido del launcher */
  const SONIDOS = {
      nav:() => { tone(784,784,0,.1,.06); tone(2352,2352,0,.03,.012); },
      lista:() => tone(740,740,0,.07,.02),      /* el mismo toque, corto y muy suave: en las listas de logros suena muchas veces seguidas */
      ok:() => { tone(587,587,0,.12,.06); tone(740,740,.06,.12,.06); tone(880,880,.12,.2,.06); },
      back:() => { tone(880,880,0,.1,.055); tone(587,587,.07,.2,.055); },
      open:() => { [392,494,587].forEach((f,i) => { tone(f,f,i*.05,.16,.05); tone(f*3,f*3,i*.05,.04,.012); }); },
      close:() => { [587,494,392].forEach((f,i) => { tone(f,f,i*.05,.16,.045); }); },
      play:() => { [392,494,587,784,988].forEach((f,i) => { tone(f,f,i*.06,.22,.055); tone(f*3,f*3,i*.06,.04,.012); }); },
      done:() => { [659,784,988,1319].forEach((f,i) => tone(f,f,i*.08,.3,.055)); }, tick:() => tone(784,784,0,.07,.05)
  };
  const play = (name) => {
    const fn = SONIDOS[name]; if (!on() || !fn) return;
    const now = performance.now(), gap = name==='nav' || name==='lista' ? 45 : 70;
    if (last[name] && now - last[name] < gap) return;
    last[name] = now;
    try{ if (!init() || ctx.state!=='running') return; fn(); }catch(e){}
  };
  ['pointerdown','keydown','touchstart'].forEach(ev => document.addEventListener(ev, () => { try{ init(); }catch(e){} }, {capture:true, passive:true}));
  /* Sonidos grabados de los logros y los trofeos. prepara() los deja decodificados; muestras() los programa en su segundo exacto; calla() los apaga */
  const buf = {}; let sm = null;
  const bytes = async n => { const q = window.SONIDOS_LOGRO; if (q) return Uint8Array.from(atob(q[n]), c => c.charCodeAt(0)).buffer; return (await fetch(`audio/logros/${n}.mp3`)).arrayBuffer(); };
  const prepara = async l => { if (!on() || !init()) return; await Promise.all(l.map(async n => { if (!buf[n]) buf[n] = await ctx.decodeAudioData(await bytes(n)); })).catch(() => {}); };
  const muestras = l => {
    if (!on() || !init() || ctx.state!=='running') return; const g = ctx.createGain(), h = ctx.currentTime; g.gain.value = volume; g.connect(ctx.destination);
    sm = {g, s:l.filter(([n]) => buf[n]).map(([n,t]) => { const s = ctx.createBufferSource(); s.buffer = buf[n]; s.connect(g); s.start(h+t); return s; })};
  };
  const calla = () => { if (!sm || !ctx) return; const {g, s} = sm, t = ctx.currentTime; sm = null; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t+.35); s.forEach(x => { try { x.stop(t+.4); } catch { /* ya terminó */ } }); };
  return { play, init, vol, prepara, muestras, calla };
})();

function troBack(){
  if (!S.tall && S.tset && dividido(S.sel)){ troI = Math.max(0, filasConj(S.sel).indexOf(S.tset)); S.tset = ''; renderTro(); return; }      /* de los logros a la elección */
  if (!S.tall && S.from){ S.tall = true; S.from = false; troI = S.back||0; renderTro(); return; }
  const tab = S.tall; soltarMarco();
  if (tab) troY = 0;
  S.tro = false; S.tall = false; S.from = false; renderTro();
  if (tab){   /* se entró por la pestaña: el marco pasa a la pestaña de la que se venía y los juegos vuelven a apilarse */
    if (selBk) S.sel = selBk;
    S.keepY = true; render(); S.keepY = false;
    const nb = S.view ? vtab() : document.querySelector(`.nav [data-f="${S.filter}"]`); if (S.view) viewGlow(); if (nb) nb.focus({preventScroll:true});
    stackTiles(110); return;
  }
  const b = document.querySelector(S.det ? '#det [data-a="trophies"]' : '[data-a="trophies"]'); if (b) b.focus();
}
function troNav(key){
  const ae = document.activeElement, ok = el => el && !el.disabled && el.offsetParent!==null;
  const sm = document.querySelector('.tsw .sortm');
  if (S.tmenu && sm && !sm.hidden){
    menuNav(sm, key); return;
  }
  if (S.nmenu || S.fmenu || S.pmenu){ dpad(key); return; }
  const navEls = [...document.querySelectorAll('.nav button'), $('fbtn'), $('nbtn'), $('sbtn'), $('avatar')].filter(ok);
  const orden = document.querySelector('.tro .tsw .sortb');
  const rows = document.querySelectorAll('.trow').length;
  const zone = navEls.includes(ae) ? 'nav' : ae===orden ? 'orden' : 'list';
  const h = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0;
  if (zone==='nav'){
    if (h){ const i = navEls.indexOf(ae); navEls[Math.max(0, Math.min(navEls.length-1, i+h))].focus(); }
    else if (key==='ArrowDown'){ deNav(ae); if (ok(orden)) orden.focus({preventScroll:true}); else { $('tscr').focus({preventScroll:true}); troSet(troI); } }
    return;
  }
  if (zone==='orden'){
    if (key==='ArrowDown' && rows){ $('tscr').focus({preventScroll:true}); troSet(troI); }
    else if (key==='ArrowUp') aNav(document.querySelector('.nav .on') || navEls[0]);     /* al botón del que se bajó */
    return;
  }
  if (key==='ArrowDown'){ troSet(troI+1); }
  else if (key==='ArrowUp'){ if (troI<=0){ if (!rafaga && ok(orden)) orden.focus({preventScroll:true}); } else troSet(troI-1); }
}
function renderTro(){
  $('sbtn').setAttribute('aria-expanded', S.view==='settings' && !S.tro);
  const key0 = !S.tro ? '' : [S.tall, S.tall ? '' : S.sel, S.tall ? '' : eligiendo() ? 'elige' : conjunto(), S.tsortA, S.tsortG].join('|'), l0 = document.getElementById('tl');
  troQ = key0 && key0===troKey && l0 ? {y:l0._y ?? l0.scrollTop, sort:!!(document.activeElement.closest && document.activeElement.closest('.tsw'))} : null;
  renderTro0(); troQ = null;
  /* Las filas se apilan de arriba abajo al entrar en cada pantalla de logros o al reordenarla */
  const key = key0;
  if (key && key!==troKey && !reduce()) [...document.querySelectorAll('#tro .trow')].forEach((r,i) => {
    if (r.animate) r.animate([{opacity:0, translate:'0 -26px'},{opacity:1, translate:'0 0'}], {duration:480, delay:Math.min(i,12)*45, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'});
  });
  if (key && key!==troKey && document.activeElement===$('tscr')) soltarMarco();
  troKey = key;
}
/* Los contadores de un juego son los mismos en la elección y en cada lista */
const sumaJuego = id => sumaTro(plata(id), azul(id), dlcDe(id).length ? morados(id) : null, achOf(id)[0]);
/* Juegos con logros de DLC aparte: primero se elige qué logros ver */
function renderElige(){
  const el = $('tro'), g = GAMES.find(x => x.id===S.sel) || NULO, [n, tot] = achOf(g.id), pct = pctOf(n, tot);
  const rows = filasConj(g.id).map((c,i) => { const [a, b] = achOf(g.id, c), p = pctOf(a, b), base = typeof c==='string', t = TROF[g.id] || {m:{}}; return `<div class="trow gm" data-t="${i}" role="option"><span class="ti"><img class="cap" src="${cabDe(g.id)}" alt=""></span><span class="tn"><b>${nombreConj(g.id, c)}</b><span>${tx('{0} de {1} logros desbloqueados', a, b)}${sinTener(g.id, c) ? ' · '+tx('No lo tienes') : ''}</span></span><span class="trr"><i class="${a>=b ? 'full' : ''}"><b style="width:${Math.max(p,3)}%"></b></i>${tx('{0} % completado', p)}</span>${filaTro(null, base ? azulDe(g.id, c) : null, base ? null : t.m[c] ? 1 : 0, a)}</div>`; }).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="${tx('Logros de {0}: elegir juego base o DLC', g.title)}">
    <div class="tbg" style="background-image:url('${COVERS[g.id]}')"></div><div class="tbeam"></div>
    <div class="tin">
      
      <div class="thero">
        <img class="tcov" src="${cabDe(g.id)}" alt="">
        <div class="tgame"><h2>${g.title}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar ${full(g.id) ? 'full' : ''}"><b style="width:${pct}%"></b></i></div><small>${tx('{0} de {1} logros desbloqueados · elige cuáles quieres ver', n, tot)}</small></div>
        <div class="tsum">${sumaJuego(g.id)}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="${tx('Juego base y DLC')}">${rows}</div>
      <div class="tf"></div>
    </div></div>`;
  troListo();
}
function renderTro0(){
  troLock();
  const el = $('tro');
  if (!S.tro){
    if (el.firstChild && !el.classList.contains('out')){
      clearTimeout(troTo);
      if (reduce()) el.innerHTML = '';
      else { el.classList.add('out'); troTo = setTimeout(() => { el.classList.remove('out'); if (!S.tro) el.innerHTML = ''; }, 240); }
    }
    return;
  }
  clearTimeout(troTo); el.classList.remove('out');
  el.style.top = '0px'; el.style.setProperty('--th', Math.max(0, document.querySelector('.top').getBoundingClientRect().bottom) + 'px');
  if (S.tall) return renderAll();
  if (eligiendo()) return renderElige();
  const g = GAMES.find(x => x.id===S.sel) || NULO, cj = conjunto(), [n, tot] = achOf(g.id, cj), que = cj===undefined ? '' : nombreConj(g.id, cj);
  const pct = pctOf(n, tot);
  const ordered = orderedTro(g.id, cj);
  const rows = ordered.map(([t],i) => {
    const [nm, ds, , pc, un, idx, oc, fe] = t, est = un ? tx('Desbloqueado') : tx('Bloqueado');
    const img = `<span class="tim${esRaro(pc) ? ' oro' : ''}"><img class="tph tpi" src="logro/${g.id}/${idx}/${un?1:0}" alt="" loading="lazy"></span>`;
    return `<div class="trow ${un?'':'lock'}" data-t="${i}" role="option"><span class="ti">${img}</span><span class="tn"><b>${nm}</b>${oc && !un ? descOculta(g.id, idx) : `<span>${ds || SIN_D}</span>`}</span><span class="trr">${rareza(pc)}</span><span class="tk"><b>${est}</b>${fe ? `<em>${fechaN(fe)}</em>` : ''}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="${tx('Logros de {0}', g.title)}${que ? ': ' + que : ''}">
    <div class="tbg" style="background-image:url('${COVERS[g.id]}')"></div><div class="tbeam"></div>
    <div class="tin">
      
      <div class="thero">
        <img class="tcov" src="${cabDe(g.id)}" alt="">
        <div class="tgame"><h2>${g.title}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar ${full(g.id, cj) ? 'full' : ''}"><b style="width:${pct}%"></b></i>${tsortW(TSG, S.tsortG||'un', 'G')}</div><small>${que ? que + ' · ' : ''}${tx('{0} de {1} logros desbloqueados', n, tot)}</small></div>
        <div class="tsum">${sumaJuego(g.id)}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="${tx('Lista de logros')}">${rows}</div>
      <div class="tf"></div>
    </div></div>`;
  troListo();
}
