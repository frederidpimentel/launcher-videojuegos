function start(data){
  S = data; ['owned','cart','wish','demo2','demo3'].forEach(k => delete S[k]);      /* restos de la versión de prueba */
  /* Al abrir, siempre en Juegos, con el primero de la fila y sin búsqueda pendiente */
  S.filter = 'installed'; S.q = '';
  ['tro','tall','from','menu','nmenu','fmenu','pmenu','cmodal','omenu','lmenu','det','dmenu','dcolv','dorg'].forEach(k => { S[k] = false; }); S.cols = S.cols || {};
  setTimeout(() => { S.games.filter(x => x.status==='installed').forEach(x => { prep(COVERS[x.id]); prep(BANNERS[x.id]); }); }, 600);
  renderNotif(); renderFriends();
  $('q').value = '';
  { const f0 = visible()[0]; if (f0) S.sel = f0.id; }
  S.view = ''; S.sg = ''; S.sec = 'user'; S.rst = false; applyCfg(); renderView();
  render();
  if (cfg('askp')) bootStart(); else { enfocarInicio(); stackTiles(); }
  /* Todo está en su sitio: se descubre la interfaz y se pide que aparezca la ventana */
  document.documentElement.classList.remove('cargando');
  requestAnimationFrame(() => requestAnimationFrame(() => window.launcher.lista()));
}
abrir();
