/* ===== Música del menú =====
   Una pieza original (herramientas/musica.py) que suena solo con el launcher delante. Al abrir un juego o pasar a otra ventana se apaga
   poco a poco, y al volver sigue por donde iba. Dos reproductores se relevan para que no haya un corte al repetirla. */
const MUS = {ctx:null, bus:null, l:[], cual:0, on:false, para:0};
const RELEVO = 8.5, musGan = () => Math.pow(cfg('musVol')/100, 1.5)*.75;
const tocaMusica = () => !!(abierto && cfg('musica') && cfg('musVol')>0 && document.hasFocus() && !document.hidden && !enJuego && !abriendo && !lanz);
function musMontar(){
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; MUS.ctx = new AC(); MUS.bus = MUS.ctx.createGain(); MUS.bus.gain.value = 0; MUS.bus.connect(MUS.ctx.destination);
  for (let i = 0; i < 2; i++){ const a = new Audio('audio/menu.ogg'); a.preload = 'auto'; MUS.ctx.createMediaElementSource(a).connect(MUS.bus); const releva = () => { if (!MUS.on || MUS.cual!==i) return; MUS.cual = 1-i; const b = MUS.l[1-i]; b.currentTime = 0; b.play().catch(() => {}); };
    a.addEventListener('timeupdate', () => { if (isFinite(a.duration) && a.duration > 60 && a.duration-a.currentTime < RELEVO) releva(); }); a.addEventListener('ended', releva); MUS.l.push(a); }
  return true;
}
function musSubir(a, seg){ const g = MUS.bus.gain, t = MUS.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(a, t+seg); }
function musica(){
  const on = tocaMusica(); if (on===MUS.on) return; if (on && !MUS.ctx && !musMontar()) return; MUS.on = on; clearTimeout(MUS.para);
  if (on){ MUS.ctx.resume().catch(() => {}); MUS.l[MUS.cual].play().catch(() => { MUS.on = false; }); musSubir(musGan(), 2.6); }
  else { musSubir(0, enJuego || lanz || abriendo ? 1.6 : .9); MUS.para = setTimeout(() => { if (!MUS.on){ MUS.l.forEach(a => a.pause()); MUS.ctx.suspend().catch(() => {}); } }, 1900); }
}
setInterval(musica, 400); ['focus','blur'].forEach(n => window.addEventListener(n, () => setTimeout(musica, 30))); document.addEventListener('visibilitychange', musica);
