/* ===== Arranque del launcher ===== */
/* Perfil: neutro hasta que se conecta la cuenta de Steam; entonces toma su nombre y su foto */
const ANON = {n:tx('Jugador'), img:'', anon:true}, PROFILES = [ANON];
let boot = null, bootPadHeld = true;
const pface = q => q.img ? `<img src="${q.img}" alt="">` : q.anon ? '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M12 4.200a4.100 4.100 0 1 1 0 8.200 4.100 4.100 0 0 1 0-8.200zM4.200 20c0-3.900 3.500-6.300 7.800-6.300s7.800 2.400 7.800 6.300z"/></svg>' : q.n[0];
/* Ancho útil: sin el hueco reservado para la barra de desplazamiento */
function bootW(){ return boot.el.clientWidth; }
function bootAt(ms, f){ boot.T.push(setTimeout(f, ms)); }
function bootClear(){ boot.T.forEach(clearTimeout); boot.T = []; }
function bootFrame(r, rad, now){ const e = boot.el.querySelector('.bfr'), f = e.style;
  if (now){ f.transition = 'none'; bootFrame(r, rad); e.getBoundingClientRect(); f.transition = ''; return; }
   f.left = r.x+'px'; f.top = r.y+'px'; f.width = r.w+'px'; f.height = r.h+'px'; f.setProperty('--cr', rad+'px'); }
function bootPill(){ const b = boot.el.querySelector('.bpress'), w = b.offsetWidth, h = b.offsetHeight; return {x:bootW()/2-w/2-3, y:boot.el.clientHeight/2-h/2-3, w:w+6, h:h+6}; }
function bootClock(){ const c = boot.el.querySelector('.bclk'), o = $('clock'), r = o.getBoundingClientRect(); c.textContent = o.textContent; c.style.left = r.left+'px'; c.style.top = r.top+'px'; }   /* la hora, en el mismo sitio que en la cabecera */
function bootPlace(ya){   /* coloca el marco en el elemento de la fase actual. ya: aparece allí, sin desplazarse */
  if (!boot) return;
  bootClock();
  if (boot.st===1){ const b = bootPill(); bootFrame(b, b.h/2); }
  else if (boot.st===2){ const i = boot.el.querySelectorAll('.bpf i')[boot.i], r = i.getBoundingClientRect(), cx = r.left+r.width/2, cy = r.top+r.height/2, d = i.offsetWidth+14; bootFrame({x:cx-d/2, y:cy-d/2, w:d, h:d}, d/2, ya===true); }
  else if (boot.st===4){ const b = boot.el.querySelector('.pks .on,.pok.on'); if (b){ const r = b.getBoundingClientRect(); bootFrame({x:r.left-5, y:r.top-5, w:r.width+10, h:r.height+10}, r.height/2+5); } }
}
function bootStage(n){ bootClear(); boot.st = n; boot.el.dataset.st = n; }
function bootStart(mode){
  if (boot){ bootClear(); boot.el.remove(); }
  const el = document.createElement('div'); el.className = 'boot'; el.id = 'boot'; el.tabIndex = -1;
  el.setAttribute('role','dialog'); el.setAttribute('aria-label',tx('Inicio del launcher'));
  el.innerHTML = `<div class="bbg"></div><div class="bsc"></div><canvas class="bpo" aria-hidden="true"></canvas>
    <div class="bprof"><h2>${tx('¿Quién va a jugar?')}</h2><div class="bpfs">${PROFILES.map(q => `<button class="bpf"><i>${pface(q)}</i>${q.n}</button>`).join('')}<button class="bpf add"><i>+</i>${tx('Añadir perfil')}</button></div><p class="bnote" role="status"></p></div>
    <div class="bpress"><span>${tx('Pulsa cualquier botón')}</span></div><span class="clock bclk"></span><div class="keys bkeys">${pista(['←','→'],['dh'],tx('Elegir'))}${pista(['Enter'],['a'],tx('Entrar'))}${pista(['Esc'],['b'],tx('Volver'))}</div><div class="bfr"></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('boot-on'); $('app').inert = true;
  boot = {el, st:0, i:0, T:[]}; el.dataset.st = 0; bootPadHeld = true; el.focus({preventScroll:true});
  bootDust();
  if (mode==='who'){ bootPress(); bootProfiles(true); return; }
  if (mode==='pin'){ bootPress(); bootStage(2); boot.i = 0; bootPin(); return; }
  if (mode==='salir'){ bootPress(); return; }
  if (reduce() || (!cfg('intro') && mode!=='intro')){ bootPress(); return; }
  /* 1. Negro; una luz que se abre desde el centro; círculos desenfocados y una nube de partículas que se acerca, se abre y se reparte por la escena */
  boot.ti = 0; bootAt(1750, () => el.classList.add('scene')); bootAt(4500, bootPress);
}
/* Partículas desenfocadas: dos corrientes, una desde cada lado, que ondulan y se cruzan en el centro */
function bootDust(){
  const el = boot.el, c = el.querySelector('.bpo'), x = c.getContext('2d'), dpr = Math.min(1.5, devicePixelRatio||1);
  const base = AZUL.match(/[\d.]+/g).slice(0,3).map(Number), mix = q => base.map(v => Math.round(v+(255-v)*q)).join(','), COL = [mix(.35), mix(.1), mix(.65), '255,255,255'], SPR = COL.flatMap(k => [.15,.55,.85].map(h => {
    const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0, `rgba(${k},1)`); r.addColorStop(h, `rgba(${k},.8)`); r.addColorStop(1, `rgba(${k},0)`); g.fillStyle = r; g.fillRect(0,0,64,64); return q; }));
  const rnd = (a,b) => a+Math.random()*(b-a), gs = () => (Math.random()+Math.random()+Math.random())/1.5-1;
  const ps = Array.from({length:190}, (_,i) => { const big = Math.random()<.16; return {s:i%2 ? 1 : -1, u:Math.random(), v:rnd(.006,.02)*(big ? 1.5 : 1), o:gs(), r:big ? rnd(9,20) : rnd(1.6,6), a:big ? rnd(.12,.3) : rnd(.3,.9), p:rnd(0,6.28), w:rnd(.5,1.6), i:(Math.random()<.2 ? 3 : Math.floor(rnd(0,3)))*3 + (big ? 2 : Math.floor(rnd(0,2)))}; });
  /* Entrada: de dónde sale cada partícula y a qué distancia pasa. Las de cerca son mayores y se abren más */
  ps.forEach(q => { const an = rnd(0, 6.283), z = Math.pow(Math.random(), 1.6); q.dx = Math.cos(an)*(.12+z*.6); q.dy = Math.sin(an)*(.1+z*.5); q.z = z; q.t = rnd(0, .75); });
  const nieb = Array.from({length:9}, (_,i) => { const an = i*2.4+.6, d = .1+.36*((i*.37)%1); return {x:Math.cos(an)*d, y:Math.sin(an)*d*.75, r:.045+.055*((i*.61)%1), t:1.05+i*.06, a:.1+.12*((i*.43)%1)}; });
  const paso = (a, b, v) => { const x = Math.max(0, Math.min(1, (v-a)/(b-a))); return x*x*(3-2*x); }, disco = document.createElement('canvas'); disco.width = disco.height = 128;
  { const g = disco.getContext('2d'), r = g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0, `rgba(${mix(.25)},.75)`); r.addColorStop(.86, `rgba(${mix(.35)},.9)`); r.addColorStop(.93, `rgba(${mix(.6)},1)`); r.addColorStop(1, `rgba(${mix(.4)},0)`); g.fillStyle = r; g.fillRect(0,0,128,128); }
  let last = 0, luz = 0;
  const draw = t => {
    if (!boot || boot.el!==el) return;
    const W = bootW(), H = boot.el.clientHeight, cw = Math.round(W*dpr), ch = Math.round(H*dpr), dt = last ? Math.min(.05, (t-last)/1000) : 0; last = t;
    if (c.width!==cw || c.height!==ch){ c.width = cw; c.height = ch; }
    const entra = boot.ti!==undefined && boot.ti < 6; if (entra) boot.ti += dt*(boot.st>0 ? 4 : 1);      /* si se pulsa algo antes de tiempo, termina deprisa */
    const ti = entra ? boot.ti : 9;
    if (entra || el.classList.contains('scene')){
      luz = Math.min(1, luz+dt/1.3); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H); x.globalCompositeOperation = 'lighter';
      const T = t/1000;
      if (ti < 3.4){
        const k = paso(.1, 1.5, ti)*(1-paso(1.7, 3.2, ti)), R = Math.hypot(W, H)*(.2+.36*paso(0, 1.9, ti)), g = x.createRadialGradient(W/2, H/2, 0, W/2, H/2, R); g.addColorStop(0, `rgba(${base.join(',')},${.42*k})`); g.addColorStop(.55, `rgba(${base.join(',')},${.24*k})`); g.addColorStop(.86, `rgba(${base.join(',')},${.07*k})`); g.addColorStop(1, `rgba(${base.join(',')},0)`); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0,0,W,H);
        nieb.forEach(q => { const a = q.a*paso(q.t, q.t+.45, ti)*(1-paso(q.t+.7, q.t+1.75, ti)); if (a<.003) return; const e = .75+.75*paso(q.t, q.t+2, ti), r = q.r*W*(.7+.5*e); x.globalAlpha = a; x.drawImage(disco, W/2+q.x*W*e-r, H/2+q.y*W*e-r, r*2, r*2); });
      }
      ps.forEach(q => {
        q.u += q.v*dt; if (q.u>1.06){ q.u = -.06; q.o = gs(); }
        const u = q.u, far = Math.abs(u-.5)*2; let X = q.s>0 ? u*W : W-u*W;
        let Y = H*(.56 - .19*Math.cos(u*3.1416) + .035*Math.sin(u*7+T*.25+q.s)) + q.o*H*(.11+.2*far) + Math.sin(T*q.w*.5+q.p)*9, a = q.a*(.55+.45*Math.sin(T*q.w+q.p))*(.45+.55*far)*(entra ? 1 : luz), r = q.r;
        if (ti < 5.4){
          const e = 1-Math.pow(1-Math.max(0, Math.min(1, (ti-1.05-q.t*.5)/3)), 2.6), m = paso(2+q.t, 4.4+q.t, ti), gi = ti*.12*(1-m); const px = W/2+(q.dx*Math.cos(gi)-q.dy*Math.sin(gi))*W*e*1.15, py = H/2+(q.dy*Math.cos(gi)+q.dx*Math.sin(gi))*W*e*.8;
          X = px+(X-px)*m; Y = py+(Y-py)*m; a = a*m+Math.min(1, q.a*1.25)*(1-m)*paso(1.05+q.t*.5, 1.6+q.t*.5, ti); r = q.r*(1+(1-m)*q.z*1.1);
        }
        x.globalAlpha = a; x.drawImage(SPR[q.i], X-r, Y-r, r*2, r*2);
      });
    }
    if (!reduce()) requestAnimationFrame(draw);
  };
  if (reduce()) el.classList.add('scene');
  requestAnimationFrame(draw);
}
function bootPress(){   /* 2. Pulsa cualquier botón */
  const el = boot.el, first = boot.st===0;
  bootStage(1); el.classList.add('scene');
  el.querySelector('.bnote').textContent = '';
  bootClock();
  if (first){ const b = bootPill(); bootFrame(b, b.h/2, true); } else bootPlace();
  el.querySelector('.bfr').style.opacity = 1; el.focus({preventScroll:true});
}
function bootProfiles(ya){ bootStage(2); bootAyudas(tx('Entrar'),tx('Volver')); SND.play('open'); bootPick(0, true, ya); }   /* 3. El marco rodea la foto de perfil */
function bootPick(i, quiet, ya){
  const b = [...boot.el.querySelectorAll('.bpf')]; i = Math.max(0, Math.min(b.length-1, i));
  if (!quiet && i!==boot.i) SND.play('nav');
  boot.i = i; b.forEach((x,k) => x.classList.toggle('on', k===i)); b[i].focus({preventScroll:true}); bootPlace(ya);
  boot.el.querySelector('.bkeys .pi:nth-child(2) em').textContent = i>=PROFILES.length ? tx('Añadir') : tx('Entrar');
}
function bootEnter(){
  if (boot.i>=PROFILES.length){ SND.play('ok'); boot.el.querySelector('.bnote').textContent = tx('Por ahora el launcher usa una sola cuenta de Steam.'); return; }
  if (conPin && !boot.pinOk){ bootPin(); return; }
  /* 4. La foto viaja a la cabecera y el marco, a la portada seleccionada */
  const q = PROFILES[boot.i], el = boot.el, a = (boot.pinOk ? el.querySelector('.bpa') : el.querySelectorAll('.bpf i')[boot.i]).getBoundingClientRect(), z = $('avatar').getBoundingClientRect(), t = $('row').querySelector('.tile.sel');
  bootStage(3); SND.play('play');
  const done = () => { document.documentElement.classList.remove('boot-on'); $('app').inert = false; $('avatar').style.visibility = ''; el.remove(); boot = null; cr = null; snapT = performance.now()+120; enfocarInicio(); setTimeout(ofrecerGuia, 900); };
  $('avatar').innerHTML = pface(q); $('avatar').setAttribute('aria-label', `${tx('Perfil de {0}', q.n)}`);
  if (reduce()){ done(); return; }
  $('avatar').style.visibility = 'hidden';      /* la foto no está en su sitio hasta que llega */
  const fl = document.createElement('div'); fl.className = 'bfly'; fl.innerHTML = pface(q); Object.assign(fl.style, {left:a.left+'px', top:a.top+'px', width:a.width+'px', height:a.height+'px'}); el.appendChild(fl);
  fl.animate([{transform:'none'},{transform:`translate(${z.left-a.left}px,${z.top-a.top}px) scale(${z.width/a.width})`}], {duration:750, easing:'cubic-bezier(.5,0,.2,1)', fill:'forwards'});
  el.classList.add('leave');
  if (t){ const r = t.getBoundingClientRect(), k = r.width/t.offsetWidth; bootFrame({x:r.left-3, y:r.top-3, w:r.width+6, h:r.height+6}, 22*k+3); } else el.querySelector('.bfr').style.opacity = 0;
  stackTiles(120); bootAt(820, done);
}
function bootKey(key){   /* teclado y mando comparten estas acciones */
  if (!boot || boot.st===3) return;
  if (boot.st===4){ pinKey(key); return; }
  if (boot.st===0) bootPress();
  else if (boot.st===1) bootProfiles();
  else if (key==='ArrowLeft' || key==='ArrowRight') bootPick(boot.i + (key==='ArrowRight' ? 1 : -1));
  else if (key==='Escape' || key==='Backspace'){ SND.play('close'); bootPress(); }
  else if (key==='Enter' || key===' ') bootEnter();
}
window.addEventListener('keydown', e => {
  if (!boot || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key) || ['Shift','Control','Alt','Meta'].includes(e.key)) return;
  e.preventDefault(); e.stopImmediatePropagation(); SND.init();
  if (!e.repeat || (boot.st===4 && e.key.startsWith('Arrow') && e.timeStamp-lastMv > 85)){ lastMv = e.timeStamp; bootKey(e.key); }
}, true);
window.addEventListener('click', e => {
  if (!boot) return;
  e.preventDefault(); e.stopImmediatePropagation(); SND.init();
  if (boot.st < 2) bootKey('Enter');
  else if (boot.st===2){ const b = e.target.closest && e.target.closest('.bpf'); if (b){ bootPick([...boot.el.querySelectorAll('.bpf')].indexOf(b), true); bootEnter(); } }
  else if (boot.st===4){ const b = e.target.closest && e.target.closest('[data-pk]'); if (b){ pinFoco(b.dataset.pk==='ok' ? 12 : TECLAS.indexOf(b.dataset.pk)); pinTecla(b.dataset.pk); } }
}, true);
window.addEventListener('resize', () => bootPlace());
