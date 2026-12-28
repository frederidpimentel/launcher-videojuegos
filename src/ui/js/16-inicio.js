function start(data){
  S = data; ['owned','cart','wish','demo2','demo3'].forEach(k => delete S[k]);      /* restos de la versión de prueba */
  /* Al abrir, siempre en Juegos, con el primero de la fila y sin búsqueda pendiente */
  S.filter = 'installed'; S.q = S.q2 = '';
  /* Filtros y orden de cada biblioteca. La primera vez se heredan los que había, que eran comunes */
  { const viejo = {fil:S.onlyfav ? 'fav' : ({in:'fam', out:'mine', fam:'fam', mine:'mine'})[S.dfam] || 'all', col:'', sort:S.sort==='za' ? 'az' : S.sort || 'bought', rev:{...S.rev, ...(S.sort==='za' ? {az:true} : {})}};
    S.b1 = S.b1 || JSON.parse(JSON.stringify(viejo)); S.b2 = S.b2 || {...JSON.parse(JSON.stringify(viejo)), fil:S.dfil==='inst' ? 'inst' : S.dfil==='avail' ? 'avail' : viejo.fil, col:(S.cols||{})[S.dcolf] ? S.dcolf : ''};
    ['sort','rev','dfam','onlyfav','dfil','dcolf'].forEach(k => delete S[k]); ['b1','b2'].forEach(k => { if (S[k].col && !(S.cols||{})[S[k].col]) S[k].col = ''; pasarFiltros(S[k]); }); S.orden = Array.isArray(S.orden) ? S.orden : []; }
  ['tro','tall','from','menu','nmenu','fmenu','pmenu','cmodal','omenu','lmenu','det','dmenu','dcolv','dorg','home'].forEach(k => { S[k] = false; }); S.cols = S.cols || {};
  setTimeout(() => { S.games.filter(x => x.status==='installed').forEach(x => { prep(COVERS[x.id]); prep(BANNERS[x.id]); }); }, 600);
  renderNotif(); renderFriends();
  $('q').value = '';
  { const f0 = visible()[0]; if (f0) S.sel = f0.id; }
  S.view = ''; S.sg = ''; S.sec = 'user'; S.rst = false; applyCfg(); renderView();
  render();
  const vuelve = (() => { try { const x = sessionStorage.getItem('vuelve'); sessionStorage.removeItem('vuelve'); return x; } catch { return ''; } })();      /* recargado para cambiar de idioma: se sigue donde se estaba */
  if (vuelve){ if (vuelve==='lang'){ S.view = 'settings'; S.sec = 'lang'; renderView(); render(); } enfocarInicio(); stackTiles(); } else if (cfg('askp') || conPin) bootStart(cfg('askp') ? undefined : 'pin'); else { enfocarInicio(); stackTiles(); }
  /* Todo está en su sitio: se descubre la interfaz y se pide que aparezca la ventana */
  document.documentElement.classList.remove('cargando');
  requestAnimationFrame(() => requestAnimationFrame(() => window.launcher.lista())); arranque = performance.now(); leerGuia(); if (cfg('enlace')) window.launcher.enlace('on').catch(() => {});
}
abrir();
