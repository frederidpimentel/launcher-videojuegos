/* Llena la biblioteca con lo que hay en Steam: lo instalado (disco) y lo comprado (API) */
const limpio = t => String(t || '').replace(/[<>]/g, '').replace(/"/g, '”');
const gbTxt = b => b > 0 ? dec((b/1e9).toFixed(1)) + ' GB' : '—';
const horasTxt = m => !m ? '—' : m >= 60 ? Math.floor(m/60) + ' h' : dec((m/60).toFixed(1)) + ' h';
const diasDesde = seg => { const a = new Date(), b = new Date(seg*1000); a.setHours(0,0,0,0); b.setHours(0,0,0,0); return Math.max(0, Math.round((a-b)/864e5)); };
function haceTxt(seg){
  if (!seg) return tx('nunca');
  const d = diasDesde(seg);
  return d===0 ? tx('hoy') : d===1 ? tx('ayer') : d<7 ? txp(d,'hace {0} día','hace {0} días') : d<30 ? txp(Math.floor(d/7),'hace {0} semana','hace {0} semanas') : d<365 ? txp(Math.floor(d/30),'hace {0} mes','hace {0} meses') : txp(Math.floor(d/365),'hace {0} año','hace {0} años');
}
const vaciar = o => { for (const k of Object.keys(o)) delete o[k]; };
const FICHA_DEV = {}, TAMF = {}, GLOWS = {}, PEDIDAS = new Set();
/* Color de la luz: media de la imagen, dando más peso a lo más vivo */
function colorImg(src){
  return new Promise(fin => {
    const im = new Image(); im.onerror = () => fin('');
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 24; c.height = 36; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 24, 36);
      const d = x.getImageData(0, 0, 24, 36).data; let r = 0, g = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4){ const mx = Math.max(d[i],d[i+1],d[i+2]), k = .02 + (mx ? (mx-Math.min(d[i],d[i+1],d[i+2]))/mx : 0) * mx/255; r += d[i]*k; g += d[i+1]*k; b += d[i+2]*k; w += k; }
      const f = 200/Math.max(60, r/w, g/w, b/w); fin(`rgba(${[r,g,b].map(v => Math.round(Math.min(255, v/w*f))).join(',')},.40)`);
    };
    im.src = src;
  });
}
function colorDe(id){
  if (!STEAMCOV[id]) return;
  if (GLOWS[id]) return; GLOWS[id] = 'rgba(120,134,156,.38)';
  colorImg(STEAMCOV[id]).then(c => { if (!c) return; GLOWS[id] = c; const q = GAMES.find(z => z.id===id); if (q){ q.glow = c; luzK = ''; } });
}
/* Lo que Steam indica en la tienda: 2 un jugador, 1 multijugador, 9 cooperativo, 22 logros, 23 nube, 62 préstamo familiar, 18 y 28 mando */
const CATS = [[[2],'M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z',tx('Un jugador')],
  [[1,9],'M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-3.3 2.7-6 6-6s6 2.7 6 6zM15.5 19c0-2.2-.8-4.2-2.2-5.6A6 6 0 0 1 22 19z',tx('Multijugador')],
  [[22],'logros',tx('Logros')], [[23],'M7 19a5 5 0 0 1-.6-9.96 6 6 0 0 1 11.5 1.5A4.25 4.25 0 0 1 17.5 19z',tx('Partidas guardadas en la nube')],
  [[62],'M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 19c0-3.3 2.7-6 6-6s6 2.7 6 6zM15.5 19c0-2.2-.8-4.2-2.2-5.6A6 6 0 0 1 22 19z',tx('Préstamo familiar')], [[18,28],DPAD,tx('Compatibilidad con mando')]];
function ponerFicha(id, f){
  if (!f) return;
  const g = GAMES.find(x => x.id===id), anio = (String(f.fecha).match(/\d{4}/) || ['—'])[0];
  INFO[id] = [f.generos.join(' y ') || '—', anio, f.resumen]; FICHA[id] = [f.editor || '—', f.fecha || '—'];
  IDIOMA[id] = f.esp || 0; if (f.lin) LINUX.add(id); CATID[id] = f.cats; GENS[id] = (f.gens || f.generos).filter(Boolean);
  FEATS[id] = CATS.filter(c => c[0].some(k => f.cats.includes(k))).map(c => [c[1], c[2]]);
  FICHA_DEV[id] = limpio(f.dev).toUpperCase(); if (f.tam) TAMF[id] = `${tx('Unos {0}', f.tam)}`; if (g){ g.dev = FICHA_DEV[id]; if (g.size==='—' && f.tam) g.size = TAMF[id]; }
}
/* Las fichas llegan de una en una: primero la del juego elegido, luego los instalados y después el resto */
let fichando = false;
async function pedirFichas(){
  if (fichando) return; fichando = true;
  for (;;){
    const falta = g => g && !PEDIDAS.has(g.id), g = [current()].find(x => /^\d+$/.test(x.id) && falta(x)) || GAMES.find(x => falta(x) && st(x.id).status==='installed') || GAMES.find(falta);
    if (!g) break;
    PEDIDAS.add(g.id); ponerFicha(g.id, await window.launcher.ficha(g.id));
    if (current().id===g.id && !ocupado()){ cardId = ''; S.keepY = true; render(); S.keepY = false; }
  }
  fichando = false;
}
/* juegos: los instalados según Steam. Los que se desinstalan siguen en la Biblioteca (S.conocidos). */
function ponerBiblioteca(p, datos){
  const antes = datos.games || [], con = datos.conocidos = datos.conocidos || {}, hay = new Set(p.juegos.map(g => g.id)); delete datos.visto; delete datos.vistoApi;
  p.juegos.filter(g => !g.fuera).forEach(g => { con[g.id] = {id:g.id, name:g.name, size:g.size || (con[g.id]||{}).size || 0, minutes:g.minutes, last:g.last, family:g.family, added:g.added}; });
  const todos = p.juegos.concat(Object.values(con).filter(g => !hay.has(g.id)).map(g => ({...g, installed:false, fuera:true})));
  GAMES.length = 0; vaciar(AGO); FAM.clear();
  todos.forEach(g => {
    if (!STEAMCOV[g.id]) STEAMCOV[g.id] = `arte/${g.id}/portada`;
    COVERS[g.id] = (datos.covers||{})[g.id] || STEAMCOV[g.id]; BANNERS[g.id] = imagenDe(g.id, 'banner', datos);
    if (g.last) AGO[g.id] = Date.now()/864e5 - g.last/86400;
    if (g.family) FAM.add(g.id);
    GAMES.push({id:g.id, title:limpio(g.name), dev:FICHA_DEV[g.id] || '', size:g.size>0 ? gbTxt(g.size) : TAMF[g.id] || '—', min:g.minutes||0, hours:horasTxt(g.minutes), last:haceTxt(g.last), glow:GLOWS[g.id] || 'rgba(120,134,156,.38)'});
    
  });
  BOUGHT.length = 0; BOUGHT.push(...[...todos].sort((a,b) => (b.added||0)-(a.added||0)).map(g => g.id));
  datos.games = todos.map(g => ({id:g.id, status: g.installed ? 'installed' : g.fuera ? 'available' : 'installing', progress:g.progress||0, fase:g.fase, bajado:g.bajado, total:g.total, vel:g.vel}));
  if (S.games.length) datos.games = datos.games.map(x => cancelando.has(x.id) ? {...(antes.find(y => y.id===x.id) || x), status:'installing', fase:'cancelando', vel:0} : x);
  DISCO = p.disco; STEAM = p.steam; p.juegos.filter(g => !g.fuera).forEach(g => colorDe(g.id));
  ponerApi(p, datos);
}
function accionReal(a, g, x){
  if (a==='play' && x.status==='installed'){
    if (enJuego===g.id) volverAlJuego(); else if (enJuego) abrirVentana({tipo:'otro', id:g.id, volver:S.det ? '#det [data-dn="play"]' : '#row .tile.sel'});
    else if (S.filter==='library' && !lanz && abriendo!==g.id) abrirVentana({tipo:'jugar', id:g.id, volver:S.det ? '#det [data-dn="play"]' : '#row .tile.sel'});      /* en Biblioteca se confirma; en Juegos se abre directamente */
    else empezarJuego(g.id);
  }
  else if (a==='install' && x.status==='available') abrirInstalar(g);
  else if (a==='cancel') pedirCancelar(g.id, S.det ? '#det [data-dn="play"]' : S.filter==='library' ? '#row .tile.sel' : '#actions [data-a="cancel"],#actions .btn');
  else if (a==='uninstall' && x.status==='installed') if (enJuego===g.id) vtoast(tx('Cierra el juego antes de desinstalarlo.')); else pedirDesinstalar(g.id);
}
/* Cambios en las carpetas de Steam mientras el launcher está abierto */
let pendiente = null, previa = '', ultimoP = null;
/* Al acabar de cancelar se pasa de una vez al estado real. Si salió bien, un paquete anterior al borrado no puede devolver la descarga */
function terminarCancelacion(id, ok){
  previa = ''; if (ultimoP) alCambiar(ok ? {...ultimoP, juegos:ultimoP.juegos.filter(g => g.id!==id || g.installed || g.fuera)} : ultimoP); else { if (ok) Object.assign(st(id), {status:'available', fase:''}); S.keepY = true; render(); S.keepY = false; }
}
const ocupado = () => !!(boot || pinMv || S.cmodal || S.home || S.omenu || S.dmenu || S.dorg || S.menu || S.lmenu || S.pmenu);   /* no se redibuja en mitad de una acción */
function alCambiar(p){
  ultimoP = p;
  avisosDescarga(p.juegos, S);
  /* El avance de una descarga se pinta siempre, aunque haya un menú abierto, y no obliga a redibujar */
  p.juegos.forEach(g => { const x = S.games.find(y => y.id===g.id); if (x && x.status==='installing' && !g.installed && !cancelando.has(g.id)) Object.assign(x, {progress:g.progress||0, fase:g.fase, bajado:g.bajado, total:g.total, vel:g.vel}); }); pintarDescargas();
  if (ocupado()){ pendiente = p; return; }
  pendiente = null;
  if (!cfg('autodl')) p = {...p, juegos:p.juegos.filter(g => g.fuera || STEAMCOV[g.id])};
  if (S.nmenu && document.activeElement.closest && !document.activeElement.closest('.ndl,.ni')) renderNotif();
  const firma = JSON.stringify([p.familia, p.juegos.map(({progress, fase, bajado, total, vel, ...g}) => g), p.api.logros]), igual = firma===previa; previa = firma;
  const lista = () => (APIS.deseos || []).join(), listaAntes = lista();
  if (igual) ponerApi(p, S);
  else {
    ponerBiblioteca(p, S);
    cardId = ''; S.keepY = true; render(); S.keepY = false; pedirFichas();
    if (S.tro){ if (document.activeElement.closest('.nav') && S.tall) troNavF = true; renderTro(); }
  }
  if (S.view==='store' && !S.tro && lista()!==listaAntes) pintarTienda();
  renderNotif(); if (S.fmenu) renderFriends();
  if (S.view==='settings' && S.sec==='user') panelUsuario();
  if (S.view==='perfil' && !igual) refrescarPerfil();
}
setInterval(() => { if (pendiente) alCambiar(pendiente); }, 1000);
async function abrir(){
  const p = await window.launcher.inicio(); IDIE = p.idioma || null; conPin = await window.launcher.pin('hay').catch(() => false); const d = {...(p.estado || {}), v:2, sel:'', toast:''}; VERSION = p.version;
  d.avisos = (d.avisos || []).filter(x => !/^Trofeo conseguido/.test(x.m)); d.pins = d.pins || []; delete d.pack; avisosDescarga(p.juegos, d, true); ponerBiblioteca(p, d);
  d.set = {...d.set, autostart:p.autoinicio};
  start(d); abierto = true;
  window.launcher.alCambiar(alCambiar); pedirFichas(); window.launcher.sesion().then(on => { sesionT = on; }).catch(() => {});
}
