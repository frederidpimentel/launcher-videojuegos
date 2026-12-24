const $ = (id) => document.getElementById(id);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!cfg('calm');
const timers = {};
let S = { v:2, filter:'installed', sel:'gow', toast:'', games:GAMES.map(g => ({id:g.id,status:g.status,progress:0})) };
const st = (id) => S.games.find(x => x.id === id);
/* ===== Preferencias (Ajustes) ===== */
const DEF = {intro:true, askp:true, glowbg:true, calm:false, cols:6, h12:false, vol:80, pads:'xbox', autodl:true, autostart:false, limit:'none'};
const cfg = k => (S.set && S.set[k]!==undefined) ? S.set[k] : DEF[k];
function setCfg(k, v){ (S.set = S.set || {})[k] = v; applyCfg(); save(); }
function applyCfg(){
  const h = document.documentElement;
  h.classList.toggle('noglow', !cfg('glowbg')); h.classList.toggle('calm', !!cfg('calm')); h.style.setProperty('--cols', cfg('cols'));
  SND.vol(cfg('vol')/100); tick();
}
let vtT = 0;
function vtoast(t){ let e = $('vtoast'); if (!e){ e = document.createElement('div'); e.id = 'vtoast'; e.className = 'vtoast'; e.setAttribute('role','status'); document.body.appendChild(e); } e.textContent = t; e.getBoundingClientRect(); e.classList.add('on'); clearTimeout(vtT); vtT = setTimeout(() => e.classList.remove('on'), 3200); }
