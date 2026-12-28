/* Estructuras de la biblioteca. Empiezan vacías y solo se llenan con lo que hay en Steam (15b-datos-steam.js). */
let DISCO = null, VERSION = '', STEAM = false;
/* Hasta que no se carga el estado guardado no se escribe nada, para no pisarlo */
let abierto = false;
const GAMES = [], COVERS = {}, STEAMCOV = {}, BANNERS = {}, INFO = {}, FICHA = {}, FEATS = {}, AGO = {}, BOUGHT = [], FAM = new Set(), NOTIFS = [], FRIENDS = [];
/* Azul de Steam: color del launcher cuando no hay ningún juego elegido */
const AZUL0 = 'rgba(26,140,222,.42)'; let AZUL = AZUL0;                 /* con un fondo de pantalla propio pasa a ser su color */
/* «Ningún juego»: evita casos especiales cuando la biblioteca está vacía */
const NULO = {id:'', title:'', dev:'', size:'—', hours:'—', last:'—', glow:AZUL};
const ICON = {
  check:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  down:'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  play:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  dl:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  trash:'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>'
};
const TIERS = {plat:[tx('Trofeo del juego base'),'#1a9fff'], dlc:[tx('Trofeo de DLC'),'#a970ff']};
const capSrc = id => BANNERS[id] || COVERS[id];
/* Banner e imagen de logros: los que haya puesto el usuario o, si no, los de Steam */
const imagenDe = (id, tipo, datos = S) => { const v = ((datos.imgs || {})[id] || {})[tipo]; return v ? `mia/${id}/${tipo}?v=${v}` : `arte/${id}/${tipo}`; };
const cabDe = id => imagenDe(id, 'cabecera');
