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
  /* soplo de ruido filtrado que barre en frecuencia */
  const sweep = (fa, fb, t0, dur, vol) => {
    const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random()*2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    const g = ctx.createGain(), t = ctx.currentTime + t0;
    bp.frequency.setValueAtTime(fa, t); bp.frequency.exponentialRampToValueAtTime(fb, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur*.35); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(bus); src.start(t);
  };
  /* campana: parciales inarmónicos con caída larga */
  const bell = (f, t0, dur, vol) => { tone(f, f, t0, dur, vol); tone(f*2.76, f*2.76, t0, dur*.5, vol*.35); tone(f*5.4, f*5.4, t0, dur*.25, vol*.12); };
  /* clic: ráfaga de ruido muy corta, como una tecla */
  const click = (t0, vol, fc=2600) => {
    const n = Math.floor(ctx.sampleRate*.02), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/n, 3);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = fc; hp.Q.value = .8;
    const g = ctx.createGain(); g.gain.value = vol; src.connect(hp); hp.connect(g); g.connect(bus); src.start(ctx.currentTime + t0);
  };
  const PACKS = {
    suave: { name:'1 · Suave', nav:() => { tone(1250,1180,0,.05,.05); tone(2500,2360,0,.035,.012,'triangle'); },
      ok:() => { tone(660,660,0,.09,.06,'triangle'); tone(990,990,.065,.14,.06,'triangle'); },
      back:() => { tone(720,480,0,.13,.06,'triangle'); tone(360,240,0,.13,.03); },
      open:() => { sweep(260,2400,0,.24,.05); tone(520,780,.02,.18,.04); },
      close:() => { sweep(2200,280,0,.22,.045); tone(700,430,0,.16,.035); },
      play:() => { [523,659,784,1047].forEach((f,i) => tone(f,f,i*.075,.3,.055,'triangle')); sweep(300,3000,0,.4,.035); },
      done:() => { tone(784,784,0,.16,.06,'triangle'); tone(1175,1175,.1,.34,.06,'triangle'); tone(1568,1568,.1,.3,.02); },
      tick:() => tone(900,900,0,.04,.045,'triangle') },
    cristal: { name:'2 · Cristal',
      nav:() => bell(1760,0,.16,.035), ok:() => { bell(1319,0,.25,.04); bell(1976,.07,.35,.04); },
      back:() => { bell(1175,0,.2,.035); bell(880,.07,.3,.035); },
      open:() => { bell(988,0,.3,.035); bell(1319,.06,.3,.035); bell(1760,.12,.4,.035); },
      close:() => { bell(1760,0,.25,.03); bell(1319,.06,.25,.03); bell(988,.12,.35,.03); },
      play:() => { [1047,1319,1568,2093].forEach((f,i) => bell(f,i*.07,.5,.04)); },
      done:() => { bell(1568,0,.5,.045); bell(2349,.12,.7,.045); }, tick:() => bell(1568,0,.12,.03) },
    retro: { name:'3 · Retro 8 bits',
      nav:() => tone(988,988,0,.04,.035,'square'), ok:() => { tone(523,523,0,.06,.04,'square'); tone(784,784,.06,.1,.04,'square'); },
      back:() => { tone(659,659,0,.05,.04,'square'); tone(392,392,.05,.1,.04,'square'); },
      open:() => { [392,523,659].forEach((f,i) => tone(f,f,i*.05,.07,.035,'square')); },
      close:() => { [659,523,392].forEach((f,i) => tone(f,f,i*.05,.07,.035,'square')); },
      play:() => { [262,330,392,523,659,784].forEach((f,i) => tone(f,f,i*.06,.09,.035,'square')); },
      done:() => { [523,659,784,1047].forEach((f,i) => tone(f,f,i*.08,.12,.035,'square')); tone(1047,1047,.34,.3,.035,'square'); }, tick:() => tone(1319,1319,0,.03,.03,'square') },
    grave: { name:'4 · Sintético grave',
      nav:() => { tone(220,170,0,.07,.09); tone(440,340,0,.05,.025,'triangle'); }, ok:() => { tone(165,165,0,.14,.1); tone(330,495,.03,.16,.045,'triangle'); },
      back:() => { tone(247,147,0,.18,.09); tone(123,73,0,.2,.07); },
      open:() => { sweep(120,900,0,.3,.06); tone(110,220,0,.28,.08); }, close:() => { sweep(900,120,0,.28,.055); tone(220,110,0,.25,.07); },
      play:() => { tone(82,164,0,.5,.1); sweep(150,2400,0,.5,.05); tone(330,660,.1,.4,.05,'triangle'); },
      done:() => { tone(196,196,0,.4,.08); tone(294,294,.08,.4,.06,'triangle'); tone(392,392,.16,.5,.05,'triangle'); }, tick:() => tone(196,196,0,.05,.07) },
    clics: { name:'5 · Clics mínimos',
      nav:() => click(0,.35,3200), ok:() => { click(0,.5,2200); click(.07,.4,3000); },
      back:() => { click(0,.45,1800); click(.06,.3,1200); }, open:() => { click(0,.4,2000); sweep(800,2200,0,.12,.015); },
      close:() => { click(0,.4,1600); sweep(2000,700,0,.12,.015); }, play:() => { click(0,.5,2400); click(.08,.5,2400); tone(659,880,.12,.2,.035,'triangle'); },
      done:() => { click(0,.45,2600); tone(1047,1047,.04,.25,.035,'triangle'); }, tick:() => click(0,.3,3000) },
    marimba: { name:'6 · Marimba (consola)',
      nav:() => { tone(784,784,0,.1,.06); tone(2352,2352,0,.03,.012); },
      ok:() => { tone(587,587,0,.12,.06); tone(740,740,.06,.12,.06); tone(880,880,.12,.2,.06); },
      back:() => { tone(880,880,0,.1,.055); tone(587,587,.07,.2,.055); },
      open:() => { [392,494,587].forEach((f,i) => { tone(f,f,i*.05,.16,.05); tone(f*3,f*3,i*.05,.04,.012); }); },
      close:() => { [587,494,392].forEach((f,i) => { tone(f,f,i*.05,.16,.045); }); },
      play:() => { [392,494,587,784,988].forEach((f,i) => { tone(f,f,i*.06,.22,.055); tone(f*3,f*3,i*.06,.04,.012); }); },
      done:() => { [659,784,988,1319].forEach((f,i) => tone(f,f,i*.08,.3,.055)); }, tick:() => tone(784,784,0,.07,.05) }
  };
  const packKeys = Object.keys(PACKS);
  const curPack = () => PACKS[S.pack] || PACKS.suave;
  const play = (name) => {
    const fn = curPack()[name]; if (!on() || !fn) return;
    const now = performance.now(), gap = name==='nav' ? 45 : 70;
    if (last[name] && now - last[name] < gap) return;
    last[name] = now;
    try{ if (!init() || ctx.state!=='running') return; fn(); }catch(e){}
  };
  ['pointerdown','keydown','touchstart'].forEach(ev => document.addEventListener(ev, () => { try{ init(); }catch(e){} }, {capture:true, passive:true}));
  return { play, init, vol, PACKS, packKeys };
})();

function troBack(){
  const g = GAMES.find(x => x.id===S.sel) || GAMES[0];
  const toAll = () => { S.tpick = false; S.tdlc = -1; S.tall = true; S.from = false; troI = S.back||0; renderTro(); };
  if (!S.tall){
    if (S.tpick){ if (S.from) return toAll(); }
    else if (hasDlc(g)){ S.tpick = true; troI = S.tdlc+1; S.tdlc = -1; renderTro(); return; }
    else if (S.from) return toAll();
  }
  const tab = S.tall;
  if (tab) troY = 0;
  S.tro = false; S.tall = false; S.from = false; S.tpick = false; S.tdlc = -1; renderTro();
  if (tab){   /* se entró por la pestaña: el marco pasa a la pestaña de la que se venía y los juegos vuelven a apilarse */
    if (selBk) S.sel = selBk;
    S.keepY = true; render(); S.keepY = false;
    const nb = S.view ? vtab() : document.querySelector(`.nav [data-f="${S.filter}"]`); if (S.view) viewGlow(); if (nb) nb.focus({preventScroll:true});
    stackTiles(110); return;
  }
  document.documentElement.style.setProperty('--glow', current().glow);
  const b = document.querySelector(S.det ? '#det [data-a="trophies"]' : '[data-a="trophies"]'); if (b) b.focus();
}
function troNav(key){
  const ae = document.activeElement, ok = el => el && !el.disabled && el.offsetParent!==null;
  const sm = document.querySelector('.tsw .sortm');
  if (S.tmenu && sm && !sm.hidden){
    menuNav(sm, key); return;
  }
  if (S.nmenu || S.fmenu){ dpad(key); return; }
  const navEls = [...document.querySelectorAll('.nav button'), $('fbtn'), $('nbtn'), $('sbtn'), $('avatar')].filter(ok);
  const foot = [...document.querySelectorAll('.tro .tf .sortb, .tro .tf [data-a="closetro"]')].filter(ok);
  const rows = document.querySelectorAll('.trow').length;
  const zone = navEls.includes(ae) ? 'nav' : foot.includes(ae) ? 'foot' : 'list';
  const h = key==='ArrowRight' ? 1 : key==='ArrowLeft' ? -1 : 0;
  if (zone==='nav'){
    if (h){ const i = navEls.indexOf(ae); navEls[Math.max(0, Math.min(navEls.length-1, i+h))].focus(); }
    else if (key==='ArrowDown'){ $('tscr').focus(); troSet(troI); }
    return;
  }
  if (zone==='foot'){
    if (h){ const i = foot.indexOf(ae); foot[Math.max(0, Math.min(foot.length-1, i+h))].focus(); }
    else if (key==='ArrowUp'){ $('tscr').focus(); troSet(rows-1); }
    return;
  }
  if (key==='ArrowDown'){ if (troI>=rows-1 && foot.length) foot[0].focus(); else troSet(troI+1); }
  else if (key==='ArrowUp'){ if (troI<=0){ const t = navEls.find(b => b.dataset.a==='tall') || navEls[0]; if (t) t.focus(); } else troSet(troI-1); }
}
function renderTro(){
  $('sbtn').setAttribute('aria-expanded', S.view==='settings' && !S.tro);
  renderTro0();
  /* Las filas se apilan de arriba abajo al entrar en cada pantalla de logros o al reordenarla */
  const key = !S.tro ? '' : [S.tall, S.tpick, S.tdlc, S.tall ? '' : S.sel, S.tsortA, S.tsortG].join('|');
  if (key && key!==troKey && !reduce()) [...document.querySelectorAll('#tro .trow')].forEach((r,i) => {
    if (r.animate) r.animate([{opacity:0, translate:'0 -26px'},{opacity:1, translate:'0 0'}], {duration:480, delay:Math.min(i,12)*45, easing:'cubic-bezier(.22,.8,.3,1)', fill:'backwards'});
  });
  troKey = key;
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
  if (S.tpick) return renderPick();
  if (S.tdlc>=0) return renderDlc();
  const g = GAMES.find(x => x.id===S.sel) || GAMES[0], [n, tot] = REAL ? achOf(g.id) : [UNL[g.id]||0, ACH];
  const pct = pctOf(n, tot);
  const cnt = () => baseFull(g.id) ? 1 : 0;
  const ordered = orderedTro(g.id);
  const rows = ordered.map(([t],i) => {
    const [nm, ds, tp, pc, un, idx, oc, fe] = t, plat = tp==='plat', tier = TIERS[tp] || ['','#fff'], est = un ? 'Desbloqueado' : 'Bloqueado';
    const img = plat ? TC(tier[1],44) : REAL ? `<img class="tph tpi" src="logro/${g.id}/${idx}/${un?1:0}" alt="" loading="lazy">` : '<span class="tph" role="img" aria-label="Imagen del logro pendiente"></span>';
    const raro = pc===null ? '' : `<i><b style="width:${Math.max(pc,3)}%"></b></i>${String(pc).replace('.', ',')} % de jugadores`;
    return `<div class="trow ${un?'':'lock'}" data-t="${i}" role="option"><span class="ti">${img}</span><span class="tn"><b>${nm}</b><span>${ds || (oc && !un ? 'Logro oculto: la descripción se revela al conseguirlo.' : '')}</span></span><span class="trr">${raro}</span><span class="tk">${plat ? `<b style="color:${tier[1]}">${tier[0]}</b><em>${est}</em>` : `<b>${est}</b>${fe ? `<em>${new Date(fe*1000).toLocaleDateString('es', {day:'numeric', month:'short', year:'numeric'})}</em>` : ''}`}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="tscr" id="tscr" tabindex="-1" role="dialog" aria-modal="true" aria-label="Logros de ${g.title}">
    <div class="tbg" style="background-image:url('${COVERS[g.id]}')"></div><div class="tbeam"></div>
    <div class="tin">
      
      <div class="thero">
        <img class="tcov" src="${capSrc(g.id)}" alt="">
        <div class="tgame"><h2>${g.title}</h2><div class="tprog"><span class="tpct">${pct} %</span><i class="tbar ${full(g.id) ? 'full' : ''}"><b style="width:${pct}%"></b></i></div><small>${n} de ${tot} logros desbloqueados</small></div>
        <div class="tsum">${tsItem(MD('#fff',40), n, 'Logros', 2)}${['plat'].map(k => tsItem(TCS(TIERS[k][1],40), cnt(), 'Trofeo')).join('')}</div>
      </div>
      <div class="tl" id="tl" role="listbox" aria-label="Lista de logros">${rows}</div>
      <div class="tf"><span><kbd>↑</kbd><kbd>↓</kbd>Navegar</span><span><kbd>Esc</kbd>Volver</span><span class="tnote">${REAL ? '' : 'Datos de ejemplo. '}El trofeo lo otorga el launcher al completar todos los demás.</span>${tsortW(TSG, S.tsortG||'un', 'G')}<button class="btn" data-a="closetro" id="trox">Volver</button></div>
    </div></div>`;
  $('tscr').focus();
  troSet(troI);
}
