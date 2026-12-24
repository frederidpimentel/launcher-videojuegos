const COVERS = {gow:'img/portada-gow.jpg', sotc:'img/portada-sotc.jpg', nier:'img/portada-nier.jpg', hades:'img/portada-hades.jpg', blasph:'img/portada-blasph.jpg',
  ff7:'img/portada-ff7.jpg',
  zzz:'img/portada-zzz.jpg',
  dg:'img/portada-dg.jpg',
  tlou:'img/portada-tlou.jpg',
  bb:'img/portada-bb.jpg',
  got:'img/portada-got.jpg'
};
const GAMES = [
  {id:'gow',title:'God of War',dev:'SANTA MONICA STUDIO',size:'70,0 GB',hours:'41 h',last:'ayer',glow:'rgba(74,144,192,.42)',status:'installed'},
  {id:'sotc',title:'Shadow of the Colossus',dev:'BLUEPOINT GAMES',size:'30,0 GB',hours:'—',last:'nunca',glow:'rgba(150,172,150,.36)',status:'available'},
  {id:'nier',title:'NieR:Automata',dev:'PLATINUMGAMES',size:'50,0 GB',hours:'63 h',last:'hace 3 días',glow:'rgba(196,184,160,.32)',status:'installed'},
  {id:'hades',title:'Hades',dev:'SUPERGIANT GAMES',size:'15,2 GB',hours:'48 h',last:'hace 2 semanas',glow:'rgba(214,69,58,.42)',status:'installed'},
  {id:'blasph',title:'Blasphemous',dev:'THE GAME KITCHEN',size:'2,0 GB',hours:'—',last:'nunca',glow:'rgba(214,170,70,.38)',status:'available'},
  {id:'ff7',title:'Final Fantasy VII Remake',dev:'SQUARE ENIX',size:'100,0 GB',hours:'32 h',last:'hace 1 semana',glow:'rgba(96,176,184,.40)',status:'installed'},
  {id:'zzz',title:'Zenless Zone Zero',dev:'HOYOVERSE',size:'55,0 GB',hours:'120 h',last:'hoy',glow:'rgba(236,190,50,.40)',status:'installed'},
  {id:'dg',title:'Days Gone',dev:'BEND STUDIO',size:'70,0 GB',hours:'27 h',last:'hace 1 mes',glow:'rgba(140,150,110,.38)',status:'available'},
  {id:'tlou',title:'The Last of Us Part I',dev:'NAUGHTY DOG',size:'100,0 GB',hours:'22 h',last:'hace 3 semanas',glow:'rgba(226,150,60,.42)',status:'installed'},
  {id:'bb',title:'Bloodborne',dev:'FROMSOFTWARE',size:'40,0 GB',hours:'58 h',last:'hace 5 días',glow:'rgba(120,134,156,.38)',status:'installed'},
  {id:'got',title:'Ghost of Tsushima',dev:'SUCKER PUNCH',size:'75,0 GB',hours:'44 h',last:'hace 2 días',glow:'rgba(206,64,52,.40)',status:'available'}
];
const ICON = {
  check:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  down:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  play:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  dl:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  trash:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>'
};
const TIERS = {plat:['Trofeo','#1a9fff'], dlc:['Trofeo de DLC','#a970ff']};
const TROPHIES = [
  ['Primeros pasos','Completa el prólogo.','',92],
  ['Explorador','Descubre todas las zonas del mapa.','',61],
  ['Coleccionista','Reúne 50 objetos coleccionables.','',34],
  ['Superviviente','Termina la historia sin rendirte.','',27],
  ['Maestro del combate','Derrota a todos los jefes opcionales.','',9],
  ['Sin mirar atrás','Completa el juego en la dificultad máxima.','',4],
  ['Todo completado','Consigue todos los logros del juego.','plat',2]
];
/* Datos de ejemplo: juegos con contenido descargable (DLC) y sus logros. Con la API de Steam saldrán de los grupos de logros de cada juego. */
const DLCS = {nier:['3C3C1D119440927'], ff7:['Intermission'], bb:['The Old Hunters'], got:['Isla de Iki'], blasph:['Strife & Ruin']};
const DUNL = {nier:1, ff7:3, bb:0, got:2, blasph:0};
/* Trofeo morado: solo en los DLC cuyo desarrollador separó sus logros en un conjunto propio de Steam (en el ejemplo, todos menos Blasphemous) */
const DTRO = new Set(['nier','ff7','bb','got']);
const DT = [['Primer contacto','Completa la primera misión del contenido adicional.',74],['Explorador adicional','Descubre todas las zonas nuevas.',41],['Desafío final','Derrota al último jefe del contenido adicional.',12]];
/* Logros de Steam del juego base: el trofeo lo otorga el launcher y no cuenta entre ellos */
const ACH = TROPHIES.filter(t => t[2]!=='plat').length;
const hasDlc = g => !!(g && DLCS[g.id]);
const capSrc = id => BANNERS[id] || COVERS[id];
const UNL = {gow:5,sotc:0,nier:4,hades:3,blasph:0,ff7:2,zzz:6,dg:1,tlou:3,bb:4,got:5};
