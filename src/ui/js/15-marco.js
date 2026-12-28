/* Marco hueco por encima de los juegos: se desliza hasta el seleccionado */
/* Un solo bucle mueve la fila y el marco. La fila se centra con suavizado exponencial (sin desplazamiento nativo,
   que se reiniciaba con cada repetición de tecla). El marco se calcula en coordenadas del contenido de la fila, así que
   viaja pegado al desplazamiento y solo suaviza el salto entre juegos; su retraso máximo está limitado. */
let snapT = 0, hvs = [];
/* Al cambiar de pantalla el marco aparece ya colocado en su nuevo sitio, sin cruzar la ventana */
function soltarMarco(ms = 420){ cr = null; snapT = performance.now()+ms*.76; if (!reduce()) $('cur').animate([{opacity:0},{opacity:0, offset:.5},{opacity:1}], {duration:ms, fill:'backwards'}); }
let navT = -1e9; document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.top .nav button:not(.stb)')) navT = performance.now(); }, true);
let sndFk = null, sndLv = null, sndChg = 0, calla = 0;
/* Lo próximo que haga el selector no suena. Se cuenta en fotogramas porque, con un juego delante, la interfaz está parada */
const callarFoco = () => { calla = 24; };
let cr = null, lastT = 0, sc = null, userT = -1e9, cm = 'row', curFixed = false;
let indOn = false;
function navInd(){
  const bs = [...document.querySelectorAll('.nav button')];
  const act = (S.tro && (S.tall || S.from)) ? bs.find(b => b.dataset.a==='tall') : S.view ? bs.find(b => b.dataset.v===S.view) : bs.find(b => b.dataset.f===S.filter);
  bs.forEach(b => b.classList.toggle('on', b===act));
  const i = $('ind'); if (!act || !i) return;
  if (!indOn){ i.style.transition = 'none'; }
  i.style.transform = `translateX(${act.offsetLeft}px)`; i.style.width = act.offsetWidth+'px';
  if (!indOn){ i.getBoundingClientRect(); i.style.transition = reduce() ? 'none' : 'transform .4s cubic-bezier(.22,.8,.3,1),width .4s cubic-bezier(.22,.8,.3,1)'; indOn = true; }
}
/* Luz de la esquina superior izquierda. Toma el color del juego solo mientras el marco está en él (portada, sus botones, su ficha o su fila de logros); en lo demás, el azul de Steam */
let luzK = '', luzA = '';
function ponerLuz(v){ if (v!==luzA){ luzA = v; document.documentElement.style.setProperty('--glow', v); } }
function luz(){
  if (S.view && !S.tro) return;                       /* Tienda y Ajustes: viewGlow */
  const ae = document.activeElement, fuera = !!(ae && ae.closest && ae.closest('.nav,.right,#filters,.vacio')) && !S.det, k = [S.view,S.det,S.tro,S.tall,troI,S.sel,fuera].join('|');
  if (k===luzK) return; luzK = k;
  if (fuera && !(S.tro && !ae.closest('.nav,.right'))){ ponerLuz(AZUL); return; }
  const g = S.tro && S.tall ? orderedGames()[troI] : current(); if (g && g.id) colorDe(g.id); ponerLuz(g ? g.glow : AZUL);
}
/* Biblioteca con muchos juegos: difuminado arriba y abajo de la ventana, solo por el lado en el que quedan juegos fuera */
let bordeK = '';
function bordesRejilla(row, rr){
  const on = S.filter==='library' && !S.view, f = 110, y = window.scrollY, h = innerHeight, max = document.documentElement.scrollHeight - h;
  const a = Math.min(f, Math.max(0, y)), b = Math.min(f, Math.max(0, max-y)), k = on ? [Math.round(-rr.top), Math.round(a), Math.round(b), h].join() : ''; if (k===bordeK) return; bordeK = k;
  if (!on){ row.style.removeProperty('--va'); return; }
  row.style.setProperty('--va', Math.max(0, -rr.top)+'px'); row.style.setProperty('--vb', (h-rr.top)+'px'); row.style.setProperty('--fa', (rr.top < f ? a : 0)+'px'); row.style.setProperty('--fb', b+'px');
}
function chase(t){
  if (S.home){ lastT = t; requestAnimationFrame(chase); return; }      /* con el menú Home abierto, el selector, la portada y la luz se quedan como estaban */
  navInd(); luz();
  const c = $('cur'), row = $('row'), tile = row.querySelector('.tile.sel');
  const dt = Math.min(t-lastT, 50)/1000, fast = reduce();
  const rr = row.getBoundingClientRect(); bordesRejilla(row, rr);
  if (tile){
    const max = Math.max(0, row.scrollWidth - row.clientWidth);
    let tgt = Math.max(0, Math.min(max, tile.offsetLeft - row.offsetLeft + tile.offsetWidth/2 - row.clientWidth/2));
    if (hovSel && sc!==null){   /* con el ratón la fila no se recentra: solo se mueve lo justo si la portada queda cortada */
      const l = tile.offsetLeft - row.offsetLeft, m = Math.min(160, row.clientWidth*.12);
      tgt = Math.max(0, Math.min(max, Math.max(l + tile.offsetWidth + m - row.clientWidth, Math.min(l - m, sc))));
    }
    if (sc===null || fast) sc = tgt;
    else if (t-userT < 900) sc = row.scrollLeft;
    else sc += (tgt-sc)*(1-Math.exp(-dt*9));
    if (Math.abs(tgt-sc) < .4) sc = tgt;
    if (Math.abs(row.scrollLeft-sc) > .01) row.scrollLeft = sc;
    rowMov = Math.abs(tgt-sc) > 3;
    row.style.setProperty('--fl', Math.min(130, row.scrollLeft)+'px'); row.style.setProperty('--fr', Math.min(130, Math.max(0, max-row.scrollLeft))+'px');
  }
  /* El marco sigue al elemento enfocado con el teclado o el mando; si no hay ninguno, al juego seleccionado */
  const af = document.activeElement, own = menuOwner(), ae = own || af;
  let ft = null, fmode = 'row';
  const gen = !!own || (ae && ae!==document.body && ae.matches && ae.matches('button,input,[tabindex]') && !ae.classList.contains('tile')
    && !ae.closest('.optm,.sortm,.notifm,.cmodal,.boot') && (!ae.closest('.tro') || !!ae.closest('.tsw')) && ae.offsetParent!==null);
  { const nh = [own, af].filter((x,i,l) => x && x.matches && x.matches('button:not(.tile)') && l.indexOf(x)===i);
    hvs.forEach(x => { if (!nh.includes(x)) x.classList.remove('hv'); }); nh.forEach(x => { if (!x.classList.contains('hv')) x.classList.add('hv'); }); hvs = nh; }
  if (gen){ ft = ae.closest('.srch') || ae.querySelector('.fimg') || ae; fmode = 'vp'; }
  else if (tile && !S.det && !S.tro && !S.view) ft = tile;
  /* Listas de logros: el marco es uno solo y pasa de fila en fila. Mientras la lista se desplaza se queda dentro de ella, sin perderse por el borde */
  let fila = null; const tl = S.tro && !own && af && af.id==='tscr' && document.getElementById('tl');
  if (tl){ const f = tl.querySelector('.trow.on'); if (f){ const a = tl.getBoundingClientRect(), b = f.getBoundingClientRect(), fuera = Math.max(a.top-b.top, b.bottom-a.bottom); if (b.height && (tl._y!==undefined || fuera < b.height/2)){ ft = f; fmode = 'vp'; fila = {left:b.left, width:b.width, height:b.height, top:Math.max(a.top+2, Math.min(a.bottom-b.height-2, b.top))}; } } }
  document.documentElement.classList.toggle('fr', !!ft);
  $('cur').classList.toggle('fila', !!fila); $('cur').classList.toggle('thin', !!ft && ft.matches('.dgi'));   /* borde fino en la lista de Biblioteca 2 */
  document.documentElement.classList.toggle('nb', !!ft && (ft===$('nbtn') || ft===$('fbtn')));
  /* Sonidos: foco que se mueve, y pantallas o menús que se abren o se cierran */
  { const lv = (S.det?1:0)+(S.tro ? (!S.tall && S.from ? 2 : 1) + (!S.tall && conjunto() ? 1 : 0) : 0)+(S.cmodal?1:0)+(S.menu?1:0)+(S.nmenu?1:0)+(S.fmenu?1:0)+(S.pmenu?1:0)+(S.tmenu?1:0)+(S.dabout && !abCierra?1:0)+(S.view==='settings'||S.view==='perfil'?1:0)+(S.omenu?1:0)+(S.lmenu?1:0)+(S.dmenu?1:0)+(S.dorg?1:0)+(S.dcolv?1:0);
    const fk = fila ? 'fila:'+troI : ft ? (ft===tile ? 'tile:'+S.sel : (ft.dataset.a||ft.dataset.dn||ft.dataset.f||ft.id||ft.className)+':'+(ft.dataset.a==='play' ? '' : (ft.textContent||'').slice(0,16))) : '';
    /* Entrar o salir de una lista de logros ya tiene su sonido. Dentro de ella, cada fila suena más bajo */
    const entra = lv!==sndLv && (fila || ((sndFk||'').startsWith('fila:') && performance.now()-navT >= 500));
    if (calla) calla--; if (!calla && sndFk!==null && fk && fk!==sndFk && !entra) SND.play(fila ? 'lista' : 'nav');
    sndFk = fk || sndFk;
    if (performance.now()-navT < 500) sndLv = lv;   /* cambiar de pestaña no es abrir ni retroceder */
    if (!calla && sndLv!==null && lv!==sndLv){ SND.play(lv>sndLv ? 'open' : 'close'); sndChg = performance.now(); }
    sndLv = lv; }
  /* La portada se queda agrandada si el marco está en Jugar/Instalar, Logros o los tres puntos; con cualquier otro control se encoge */
  const keepBig = !!(gen && ae.matches('[data-a="play"],[data-a="install"],[data-a="cancel"],[data-a="trophies"],[data-a="optmenu"]') && ae.closest('.actions'));
  document.documentElement.classList.toggle('offt', !!gen && !S.det && !keepBig);
  document.documentElement.classList.toggle('kb', keepBig && !S.det && !S.tro);
  if (ft){
    const r = fila || ft.getBoundingClientRect(), sl = row.scrollLeft, fixed = !!S.det, sy = fixed ? 0 : window.scrollY;
    if (fixed !== curFixed){ cr = null; curFixed = fixed; c.style.position = fixed ? 'fixed' : 'absolute'; }
    c.style.zIndex = fixed && !S.tro ? 45 : '';
    const nv = false, th = ft.matches('.dgi') ? 1 : 3, px = nv ? 16 : th, py = nv ? 7 : th;
    const g = fmode==='row' ? { x:r.left-rr.left+sl-3, y:r.top+sy-3, w:r.width+6, h:r.height+6 } : { x:r.left-px, y:r.top+sy-py, w:r.width+2*px, h:r.height+2*py };
    if (cr && cm!==fmode){ if (fmode==='vp') cr.x = rr.left + cr.x - sl; else cr.x = cr.x - rr.left + sl; }
    cm = fmode;
    if (!cr || fast || t < snapT || pinMv) cr = {...g};   /* al colocar un fijado, el borde va pegado a la portada */
    else {
      const k = 1 - Math.exp(-dt*16);
      cr.x += (g.x-cr.x)*k; cr.y += (g.y-cr.y)*k; cr.w += (g.w-cr.w)*k; cr.h += (g.h-cr.h)*k;
      const lag = 230;
      if (Math.abs(g.x-cr.x) > lag) cr.x = g.x + Math.sign(cr.x-g.x)*lag;
    }
    const tx = fmode==='row' ? rr.left + cr.x - sl : cr.x;
    c.style.transform = `translate(${tx}px,${cr.y}px)`;
    c.style.width = cr.w+'px'; c.style.height = cr.h+'px';
    const rad = ft===tile ? 22*(r.width/tile.offsetWidth) : Math.min(parseFloat(getComputedStyle(ft).borderTopLeftRadius) || 0, r.height/2, r.width/2);
    c.style.setProperty('--cr', (nv ? (r.height+2*py)/2 : rad+3)+'px');
    c.style.opacity = 1;
  } else { c.style.opacity = 0; cr = null; }     /* sin sitio propio; al volver aparece ya colocado */
  lastT = t;
  requestAnimationFrame(chase);
}
$('row').addEventListener('wheel', () => { userT = performance.now(); }, {passive:true});
$('row').addEventListener('touchstart', () => { userT = performance.now(); }, {passive:true});
$('row').addEventListener('pointerdown', () => { userT = performance.now(); }, {passive:true});
requestAnimationFrame(chase);

function tick(){ const d = new Date(), h = d.getHours(), m = String(d.getMinutes()).padStart(2,'0'); $('clock').textContent = cfg('h12') ? (h%12||12)+':'+m+(h<12 ? ' a. m.' : ' p. m.') : String(h).padStart(2,'0')+':'+m; if (boot) bootClock(); }
tick(); setInterval(tick, 20000);
/* Todas las estelas giratorias (marco y estelas de la portada) comparten el mismo origen de tiempo: van siempre en fase y al volver el marco se funde con las estelas */
setInterval(() => { try{ document.getAnimations().forEach(a => { if (a.animationName==='spin' && a.startTime!==0) a.startTime = 0; }); }catch(e){} }, 120);
