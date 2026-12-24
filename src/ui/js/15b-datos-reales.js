/* Sustituye los datos de ejemplo por los de Steam. Las estructuras son las mismas que usa el resto de la interfaz. */
const limpio = t => String(t || '').replace(/[<>]/g, '').replace(/"/g, '”');
const gbTxt = b => b > 0 ? (b/1e9).toFixed(1).replace('.', ',') + ' GB' : '—';
const horasTxt = m => !m ? '—' : m >= 60 ? Math.floor(m/60) + ' h' : (m/60).toFixed(1).replace('.', ',') + ' h';
const diasDesde = seg => { const a = new Date(), b = new Date(seg*1000); a.setHours(0,0,0,0); b.setHours(0,0,0,0); return Math.max(0, Math.round((a-b)/864e5)); };
function haceTxt(seg){
  if (!seg) return 'nunca';
  const d = diasDesde(seg), p = (n, u, us) => `hace ${n} ${n===1 ? u : us}`;
  return d===0 ? 'hoy' : d===1 ? 'ayer' : d<7 ? p(d,'día','días') : d<30 ? p(Math.floor(d/7),'semana','semanas') : d<365 ? p(Math.floor(d/30),'mes','meses') : p(Math.floor(d/365),'año','años');
}
const vaciar = o => { for (const k of Object.keys(o)) delete o[k]; };
const FICHA_DEV = {}, GLOWS = {}, PEDIDAS = new Set();
/* Color del resplandor: media de la portada, dando más peso a lo más vivo */
function colorDe(id){
  if (GLOWS[id]) return; GLOWS[id] = 'rgba(120,134,156,.38)';
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = 24; c.height = 36; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 36);
    const d = x.getImageData(0, 0, 24, 36).data; let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4){ const mx = Math.max(d[i],d[i+1],d[i+2]), k = .02 + (mx ? (mx-Math.min(d[i],d[i+1],d[i+2]))/mx : 0) * mx/255; r += d[i]*k; g += d[i+1]*k; b += d[i+2]*k; w += k; }
    const f = 200/Math.max(60, r/w, g/w, b/w);
    GLOWS[id] = `rgba(${[r,g,b].map(v => Math.round(Math.min(255, v/w*f))).join(',')},.40)`;
    const q = GAMES.find(z => z.id===id); if (q){ q.glow = GLOWS[id]; if (current()===q && !S.view) document.documentElement.style.setProperty('--glow', q.glow); }
  };
  im.src = STEAMCOV[id];
}
/* Lo que Steam indica en la tienda: 2 un jugador, 1 multijugador, 9 cooperativo, 22 logros, 23 nube, 62 préstamo familiar, 18 y 28 mando */
const CATS = [[[2],'M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z','Un jugador'],
  [[1,9],'M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-3.3 2.7-6 6-6s6 2.7 6 6zM15.5 19c0-2.2-.8-4.2-2.2-5.6A6 6 0 0 1 22 19z','Multijugador'],
  [[22],'logros','Logros'], [[23],'M7 19a5 5 0 0 1-.6-9.96 6 6 0 0 1 11.5 1.5A4.25 4.25 0 0 1 17.5 19z','Partidas guardadas en la nube'],
  [[62],'M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-3.3 2.7-6 6-6s6 2.7 6 6zM15.5 19c0-2.2-.8-4.2-2.2-5.6A6 6 0 0 1 22 19z','Préstamo familiar'], [[18,28],DPAD,'Compatibilidad con mando']];
function ponerFicha(id, f){
  if (!f) return;
  const g = GAMES.find(x => x.id===id), anio = (String(f.fecha).match(/\d{4}/) || ['—'])[0];
  INFO[id] = [f.generos.join(' y ') || '—', anio, f.resumen]; FICHA[id] = [f.editor || '—', f.fecha || '—'];
  FEATS[id] = CATS.filter(c => c[0].some(k => f.cats.includes(k))).map(c => [c[1], c[2]]);
  FICHA_DEV[id] = limpio(f.dev).toUpperCase(); if (g) g.dev = FICHA_DEV[id];
}
/* Las fichas llegan de una en una; la del juego elegido se redibuja en cuanto llega */
async function pedirFichas(){
  const l = [current(), ...GAMES].filter(g => !PEDIDAS.has(g.id)); l.forEach(g => PEDIDAS.add(g.id));
  for (const g of new Set(l)){
    ponerFicha(g.id, await window.launcher.ficha(g.id));
    if (current().id===g.id && !pinMv && !S.omenu && !S.dmenu && !S.dorg){ cardId = ''; S.keepY = true; render(); S.keepY = false; }
  }
}
/* juegos: los instalados según Steam. Los que se desinstalan siguen en la Biblioteca (S.conocidos). */
function ponerBiblioteca(p, datos){
  const con = datos.conocidos = datos.conocidos || {}, hay = new Set(p.juegos.map(g => g.id));
  p.juegos.forEach(g => { con[g.id] = {id:g.id, name:g.name, size:g.size || (con[g.id]||{}).size || 0, minutes:g.minutes, last:g.last, family:g.family, added:g.added}; });
  const todos = p.juegos.concat(Object.values(con).filter(g => !hay.has(g.id)).map(g => ({...g, installed:false, fuera:true})));
  GAMES.length = 0; vaciar(AGO); FAM.clear();
  todos.forEach(g => {
    if (!STEAMCOV[g.id]) STEAMCOV[g.id] = `arte/${g.id}/portada`;
    COVERS[g.id] = (datos.covers||{})[g.id] || STEAMCOV[g.id]; BANNERS[g.id] = `arte/${g.id}/banner`;
    if (g.last) AGO[g.id] = Date.now()/864e5 - g.last/86400;
    if (g.family) FAM.add(g.id);
    GAMES.push({id:g.id, title:limpio(g.name), dev:FICHA_DEV[g.id] || '', size:gbTxt(g.size), hours:horasTxt(g.minutes), last:haceTxt(g.last), glow:GLOWS[g.id] || 'rgba(120,134,156,.38)'});
    
  });
  BOUGHT.length = 0; BOUGHT.push(...[...todos].sort((a,b) => (b.added||0)-(a.added||0)).map(g => g.id));
  datos.games = todos.map(g => ({id:g.id, status: g.installed ? 'installed' : g.fuera ? 'available' : 'installing', progress:g.progress||0}));
  DISCO = p.disco; GAMES.forEach(g => colorDe(g.id));
  $('sync').textContent = `${p.juegos.filter(g => g.installed).length} juegos en este PC`;
}
function accionReal(a, g, x){
  if (a==='play' && x.status==='installed'){ (S.played = S.played || {})[g.id] = 1; save(); pedirSteam('jugar', g.id, `Iniciando ${g.title} con Steam…`); }
  else if (a==='install' && x.status==='available') pedirSteam('instalar', g.id, 'Steam te preguntará dónde instalarlo.');
  else if (a==='cancel') pedirSteam('descargas', undefined, 'La descarga se gestiona desde Steam.');
  else if (a==='uninstall' && x.status==='installed') pedirSteam('desinstalar', g.id, 'Steam te pedirá confirmación.');
}
/* Cambios en las carpetas de Steam mientras el launcher está abierto */
let pendiente = null;
function alCambiar(p){
  if (!REAL || !cfg('autodl')) return;
  if (boot || pinMv || S.cmodal || S.omenu || S.dmenu || S.dorg){ pendiente = p; return; }   /* no se redibuja en mitad de una acción */
  pendiente = null;
  const antes = new Map(S.games.map(g => [g.id, g.status])); ponerBiblioteca(p, S);
  const listo = S.games.find(g => g.status==='installed' && antes.get(g.id)==='installing');
  if (listo){ SND.play('done'); vtoast(`${GAMES.find(g => g.id===listo.id).title} está listo para jugar.`); }
  S.keepY = true; render(); S.keepY = false; pedirFichas();
}
setInterval(() => { if (pendiente) alCambiar(pendiente); }, 1000);
async function abrir(){
  const p = await window.launcher.inicio(); let d = p.estado || {};
  REAL = p.real; VERSION = p.version;
  if (REAL){
    [COVERS, STEAMCOV, BANNERS, INFO, FICHA, DLCS, DUNL, UNL].forEach(vaciar); DTRO.clear(); EPIC.clear(); NOTIFS.length = 0; FRIENDS.length = 0;
    d = {...d, v:2, demo2:true, demo3:true, sel:'', toast:''}; ponerBiblioteca(p, d);
    if (p.cuenta) PROFILES[0] = {n:limpio(p.cuenta.nombre), img:p.cuenta.foto};
    $('avatar').innerHTML = pface(PROFILES[0]);
  } else $('sync').textContent = 'Datos de ejemplo';
  d.set = {...d.set, autostart:p.autoinicio};
  start(d); abierto = true;
  if (REAL){ window.launcher.alCambiar(alCambiar); pedirFichas(); }
  else if (p.encontrado) vtoast('Steam no tiene juegos instalados: se muestran datos de ejemplo.');
}
