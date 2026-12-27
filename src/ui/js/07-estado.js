const $ = (id) => document.getElementById(id);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!cfg('calm');
let S = { v:2, filter:'installed', sel:'', toast:'', games:[] };
const st = (id) => S.games.find(x => x.id === id) || {id, status:'none', progress:0};
/* ===== Preferencias (Ajustes) ===== */
const DEF = {intro:true, askp:true, glowbg:true, calm:false, cols:6, h12:false, vol:80, pads:'auto', fondoOsc:'medio', fondoCol:true, autodl:true, autostart:false, pausaj:true, enlace:false, sinmando:false};
const cfg = k => (S.set && S.set[k]!==undefined) ? S.set[k] : DEF[k];
function setCfg(k, v){ (S.set = S.set || {})[k] = v; applyCfg(); save(); }
function applyCfg(){
  const h = document.documentElement;
  h.classList.toggle('noglow', !cfg('glowbg')); h.classList.toggle('calm', !!cfg('calm')); h.style.setProperty('--cols', cfg('cols'));
  window.launcher.pausarJuego(!!cfg('pausaj')); SND.vol(cfg('vol')/100); tick(); estiloMando(); ponerFondo();
}
let vtT = 0;
function vtoast(t){ let e = $('vtoast'); if (!e){ e = document.createElement('div'); e.id = 'vtoast'; e.className = 'vtoast'; e.setAttribute('role','status'); document.body.appendChild(e); } e.textContent = t; e.getBoundingClientRect(); e.classList.add('on'); clearTimeout(vtT); vtT = setTimeout(() => e.classList.remove('on'), Math.max(3200, t.length*60)); }
