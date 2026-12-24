/* Fondo con la portada del juego seleccionado (dos capas que se funden) */
let bgI = 0, bgId = null;
function setBg(id, force){
  const ls = [$('bg1'), $('bg2')];
  if (!id){ bgId = null; ls.forEach(l => l.classList.remove('on')); return; }
  if (id===bgId){ if (force) ls[bgI].style.backgroundImage = `url('${COVERS[id]}')`; return; }
  bgId = id;
  const next = ls[bgI^1], prev = ls[bgI];
  next.style.backgroundImage = `url('${COVERS[id]}')`;
  next.classList.add('on'); prev.classList.remove('on'); bgI ^= 1;
}

/* Notificaciones (datos de ejemplo) */
const NOTIFS = [
  {id:'n1', g:'zzz', t:'Zenless Zone Zero', m:'Actualización disponible · 3,4 GB', w:'hace 12 min'},
  {id:'n2', g:'got', t:'Ghost of Tsushima', m:'Logro desbloqueado: Explorador', w:'hace 1 h'},
  {id:'n3', g:'hades', t:'Hades', m:'Instalación completada', w:'hace 3 h'},
  {id:'n4', g:'ff7', t:'Final Fantasy VII Remake', m:'Oferta en tu lista de deseos: −40 %', w:'ayer'},
  {id:'n5', g:'gow', t:'God of War', m:'Partidas guardadas sincronizadas con la nube', w:'hace 2 d'}
];
