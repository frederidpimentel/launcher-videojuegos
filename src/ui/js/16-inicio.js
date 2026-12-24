function start(data){
  if (data && !data.demo3) data = {...data, pins:[], demo3:true};
  try{
    if (data && data.games && data.games.length===GAMES.length && data.v===2){
      S = data;
      if (!S.demo2) ['sotc','blasph','dg','got'].forEach(id => { const q = S.games.find(x => x.id===id); if (q) q.status = 'available'; });   /* una sola vez: ejemplos sin instalar */
      if (!REAL) S.games.forEach(x => { if (x.status==='installing'){ x.status='available'; x.progress=0; } });
    }
  }catch(e){}
  /* Al abrir, siempre en Juegos, con el primero de la fila y sin búsqueda pendiente */
  S.demo2 = true; S.demo3 = true;
  S.filter = 'installed'; S.q = '';
  S.tro = false; S.tall = false; S.from = false; S.tpick = false; S.tdlc = -1; S.menu = false; S.nmenu = false; S.fmenu = false; S.cmodal = false; S.omenu = false; S.det = false; S.dmenu = false; S.dcolv = false; S.dorg = false; S.cols = S.cols || {};
  Object.entries(S.covers || {}).forEach(([id,u]) => { if (STEAMCOV[id]) COVERS[id] = u; });
  setTimeout(() => { (REAL ? S.games.filter(x => x.status==='installed').flatMap(x => [COVERS[x.id], BANNERS[x.id]]) : Object.values(COVERS).concat(Object.values(BANNERS))).forEach(prep); }, 600);
  renderNotif(); renderFriends();
  $('q').value = '';
  { const f0 = visible()[0]; if (f0) S.sel = f0.id; }
  S.view = ''; S.sg = ''; S.sec = 'user'; S.rst = false; applyCfg(); renderView();
  render();
  if (cfg('askp')) bootStart(); else { const t0 = $('row').querySelector('.tile.sel'); if (t0) t0.focus({preventScroll:true}); stackTiles(); }
}
abrir();
