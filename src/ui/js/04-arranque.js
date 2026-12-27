/* ===== Arranque del launcher ===== */
/* Perfil: neutro hasta que se conecta la cuenta de Steam; entonces toma su nombre y su foto */
const ANON = {n:'Jugador', img:'', anon:true}, PROFILES = [ANON];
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
  el.setAttribute('role','dialog'); el.setAttribute('aria-label','Inicio del launcher');
  el.innerHTML = `<div class="bbg"></div><div class="bsc"><canvas></canvas></div><svg class="bdraw" aria-hidden="true"></svg>
    <div class="bprof"><h2>¿Quién va a jugar?</h2><div class="bpfs">${PROFILES.map(q => `<button class="bpf"><i>${pface(q)}</i>${q.n}</button>`).join('')}<button class="bpf add"><i>+</i>Añadir perfil</button></div><p class="bnote" role="status"></p></div>
    <div class="bpress"><span>Pulsa cualquier botón</span></div><span class="clock bclk"></span><div class="keys bkeys">${pista(['←','→'],['dh'],'Elegir')}${pista(['Enter'],['a'],'Entrar')}${pista(['Esc'],['b'],'Volver')}</div><div class="bfr"></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('boot-on'); $('app').inert = true;
  boot = {el, st:0, i:0, T:[]}; el.dataset.st = 0; bootPadHeld = true; el.focus({preventScroll:true});
  bootDust();
  if (mode==='who'){ bootPress(); bootProfiles(true); return; }
  if (mode==='pin'){ bootPress(); bootStage(2); boot.i = 0; bootPin(); return; }
  if (mode==='salir'){ bootPress(); return; }
  if (reduce() || (!cfg('intro') && mode!=='intro')){ bootPress(); return; }
  /* 1. Dos estelas rectas: la izquierda entra a la altura del borde superior y la derecha a la del inferior; al llegar al centro, cada una traza media silueta del mando */
  const NS = 'http://www.w3.org/2000/svg', sv = el.querySelector('.bdraw'), k = Math.min(.8, bootW()*.5/280), W = bootW()/2/k + 20;
  const mk = (t, at, par) => { const e = document.createElementNS(NS, t); Object.entries(at).forEach(([n,v]) => e.setAttribute(n, v)); par.appendChild(e); return e; };
  const root = mk('g', {transform:`translate(${bootW()/2} ${boot.el.clientHeight/2}) scale(${k}) translate(0 -${PADY})`}, sv);
  const half = mk('path', {d:'M'+PADH, opacity:0}, root), O = half.getTotalLength(), E = W, P = E+O, D = 1700;
  [`M${-W},-52 L${PADH}`, `M${W},34 L${PADL}`].forEach(d => {
    const win = (x, y) => ({strokeDasharray:`${Math.max(.01, y-x)*k} ${P*2*k}`, strokeDashoffset:-x*k});   /* el trazo no escala con el dibujo: sus medidas van en píxeles */
    const tr = mk('path', {d, 'stroke-width':3}, root), o = {duration:D, delay:300, easing:'cubic-bezier(.4,.1,.25,1)', fill:'both'}, m = E/P, T = Math.min(300, E*.5);
    tr.animate([{...win(0,0), opacity:0},{...win(0,T), opacity:1, offset:m*T/E},{...win(E-T,E), opacity:1, offset:m},{...win(E,P), opacity:1}], o);
  });
  const det = mk('g', {'stroke-width':3}, root), bits = [ ['path',{d:'M-68,-24 v26 M-81,-11 h26'}], ['circle',{cx:58, cy:-3, r:5.5}], ['circle',{cx:78, cy:-19, r:5.5}] ];
  bits.forEach(([t,at],i) => { const e = mk(t, at, det); e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center'; e.animate([{opacity:0, transform:'scale(.3)'},{opacity:1, transform:'scale(1)'}], {duration:420, delay:300+D*.88+i*90, easing:'cubic-bezier(.2,1.3,.4,1)', fill:'both'}); });
  /* El contorno del mando se transforma en el botón */
  bootAt(300+D+850, () => {
    const N = 80, A = [], b = bootPill(), hw = (b.w-4)/2/k, hh = (b.h-4)/2/k, st0 = hw-hh, arc = Math.PI*hh, L = 2*st0+arc, B = [];
    for (let i = 0; i <= N; i++){
      const q = half.getPointAtLength(O*i/N); A.push([q.x, q.y]);
      const u = L*i/N; B.push(u<st0 ? [u, -hh+PADY] : u<st0+arc ? [st0+Math.sin((u-st0)/hh)*hh, -Math.cos((u-st0)/hh)*hh+PADY] : [st0-(u-st0-arc), hh+PADY]);
    }
    [...root.children].forEach(c => { if (c!==det) c.style.display = 'none'; });
    det.animate([{opacity:1},{opacity:0}], {duration:260, fill:'forwards'});
    const mo = mk('path', {'stroke-width':3}, root); el.classList.add('scene');
    let t0 = 0; const run = t => {
      if (!boot || boot.el!==el || boot.st!==0) return;
      if (!t0) t0 = t; const x = Math.min(1, (t-t0)/720), e = x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2;
      const R = A.map((q,i) => [q[0]+(B[i][0]-q[0])*e, q[1]+(B[i][1]-q[1])*e]);
      mo.setAttribute('d', 'M' + R.concat(R.slice(1,-1).reverse().map(q => [-q[0], q[1]])).map(q => q[0].toFixed(1)+','+q[1].toFixed(1)).join('L') + 'Z');
      if (x<1) requestAnimationFrame(run); else bootPress();
    };
    requestAnimationFrame(run);
  });
}
/* Silueta del mando: PADH es la mitad derecha (de arriba al centro a abajo al centro) y PADL la izquierda, en sentido contrario. PADY es su centro vertical. */
const PADH = '0,-52 L64,-52 C102,-52 119,-32 127,2 C135,36 142,58 131,71 C119,84 101,75 89,56 C79,40 71,34 54,34 L0,34';
const PADL = '0,34 L-54,34 C-71,34 -79,40 -89,56 C-101,75 -119,84 -131,71 C-142,58 -135,36 -127,2 C-119,-32 -102,-52 -64,-52 L0,-52';
const PADY = 12;
/* Partículas desenfocadas: dos corrientes, una desde cada lado, que ondulan y se cruzan en el centro */
function bootDust(){
  const el = boot.el, c = el.querySelector('.bsc canvas'), x = c.getContext('2d'), dpr = Math.min(1.5, devicePixelRatio||1);
  const base = AZUL.match(/[\d.]+/g).slice(0,3).map(Number), mix = q => base.map(v => Math.round(v+(255-v)*q)).join(','), COL = [mix(.35), mix(.1), mix(.65), '255,255,255'], SPR = COL.flatMap(k => [.15,.55,.85].map(h => {
    const q = document.createElement('canvas'); q.width = q.height = 64; const g = q.getContext('2d'), r = g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0, `rgba(${k},1)`); r.addColorStop(h, `rgba(${k},.8)`); r.addColorStop(1, `rgba(${k},0)`); g.fillStyle = r; g.fillRect(0,0,64,64); return q; }));
  const rnd = (a,b) => a+Math.random()*(b-a), gs = () => (Math.random()+Math.random()+Math.random())/1.5-1;
  const ps = Array.from({length:190}, (_,i) => { const big = Math.random()<.16; return {s:i%2 ? 1 : -1, u:Math.random(), v:rnd(.006,.02)*(big ? 1.5 : 1), o:gs(), r:big ? rnd(9,20) : rnd(1.6,6), a:big ? rnd(.12,.3) : rnd(.3,.9), p:rnd(0,6.28), w:rnd(.5,1.6), i:(Math.random()<.2 ? 3 : Math.floor(rnd(0,3)))*3 + (big ? 2 : Math.floor(rnd(0,2)))}; });
  let last = 0;
  const draw = t => {
    if (!boot || boot.el!==el) return;
    const W = bootW(), H = boot.el.clientHeight, cw = Math.round(W*dpr), ch = Math.round(H*dpr), dt = last ? Math.min(.05, (t-last)/1000) : 0; last = t;
    if (c.width!==cw || c.height!==ch){ c.width = cw; c.height = ch; }
    if (el.classList.contains('scene')){
      x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,W,H); x.globalCompositeOperation = 'lighter';
      const T = t/1000;
      ps.forEach(q => {
        q.u += q.v*dt; if (q.u>1.06){ q.u = -.06; q.o = gs(); }
        const u = q.u, far = Math.abs(u-.5)*2, X = q.s>0 ? u*W : W-u*W;
        const Y = H*(.56 - .19*Math.cos(u*3.1416) + .035*Math.sin(u*7+T*.25+q.s)) + q.o*H*(.11+.2*far) + Math.sin(T*q.w*.5+q.p)*9;
        x.globalAlpha = q.a*(.55+.45*Math.sin(T*q.w+q.p))*(.45+.55*far); x.drawImage(SPR[q.i], X-q.r, Y-q.r, q.r*2, q.r*2);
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
  if (first){ const b = bootPill(); bootFrame(b, b.h/2, true); const d = el.querySelector('.bdraw'); d.style.opacity = 0; setTimeout(() => d.remove(), 350); } else bootPlace();
  el.querySelector('.bfr').style.opacity = 1; el.focus({preventScroll:true});
}
function bootProfiles(ya){ bootStage(2); bootAyudas('Entrar','Volver'); SND.play('open'); bootPick(0, true, ya); }   /* 3. El marco rodea la foto de perfil */
function bootPick(i, quiet, ya){
  const b = [...boot.el.querySelectorAll('.bpf')]; i = Math.max(0, Math.min(b.length-1, i));
  if (!quiet && i!==boot.i) SND.play('nav');
  boot.i = i; b.forEach((x,k) => x.classList.toggle('on', k===i)); b[i].focus({preventScroll:true}); bootPlace(ya);
  boot.el.querySelector('.bkeys .pi:nth-child(2) em').textContent = i>=PROFILES.length ? 'Añadir' : 'Entrar';
}
function bootEnter(){
  if (boot.i>=PROFILES.length){ SND.play('ok'); boot.el.querySelector('.bnote').textContent = 'Por ahora el launcher usa una sola cuenta de Steam.'; return; }
  if (conPin && !boot.pinOk){ bootPin(); return; }
  /* 4. La foto viaja a la cabecera y el marco, a la portada seleccionada */
  const q = PROFILES[boot.i], el = boot.el, a = (boot.pinOk ? el.querySelector('.bpa') : el.querySelectorAll('.bpf i')[boot.i]).getBoundingClientRect(), z = $('avatar').getBoundingClientRect(), t = $('row').querySelector('.tile.sel');
  bootStage(3); SND.play('play');
  const done = () => { document.documentElement.classList.remove('boot-on'); $('app').inert = false; $('avatar').style.visibility = ''; el.remove(); boot = null; cr = null; snapT = performance.now()+120; enfocarInicio(); setTimeout(ofrecerGuia, 900); };
  $('avatar').innerHTML = pface(q); $('avatar').setAttribute('aria-label', 'Perfil de '+q.n);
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
