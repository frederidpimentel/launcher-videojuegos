'use strict';
/* API web de Steam: biblioteca, logros y amigos. Todo lo recibido se copia en disco para abrir al instante y sin conexión.
   La clave nunca aparece en errores, registros ni en lo que se envía a la interfaz. */
const idioma = require('./idioma'), { tx } = idioma;
const fs = require('node:fs');
const path = require('node:path');
const { evaluar } = require('./trofeos');
const { unir } = require('./copia');
const HORA = 36e5, DIA = 24 * HORA;
const API = 'https://api.steampowered.com/';
const limpio = t => String(t || '').replace(/[<>]/g, '').trim();

class ErrorSteam extends Error { constructor(tipo){ super(tipo); this.tipo = tipo; } }   /* clave · privado · limite · red */

/* Steam guarda las imágenes de su comunidad en varios servidores, y no todas están en todos: las de los juegos nuevos faltan en el que
   indica la propia API. Se devuelven las direcciones posibles, de más a menos probable, y al final la original. */
function direccionesComunidad(u){
  const m = String(u || '').match(/^https?:\/\/[\w.-]+\.(?:akamaihd\.net|steamstatic\.com|steamcommunity\.com)\/(?:steamcommunity\/public\/images|community_assets\/images|public\/images)\/((?:apps|items)\/\d+\/[\w.-]+\.(?:jpg|png|gif|webp))/i);
  if (!m) return /^https?:\/\/[\w.-]+\.(akamaihd\.net|steamstatic\.com|steamcommunity\.com)\/[^?#]+\.\w{3,4}/.test(u || '') ? [u.replace(/^http:/, 'https:')] : [];
  return [`https://shared.fastly.steamstatic.com/community_assets/images/${m[1]}`, `https://shared.akamai.steamstatic.com/community_assets/images/${m[1]}`,
    `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/${m[1]}`, `https://cdn.akamai.steamstatic.com/steamcommunity/public/images/${m[1]}`, u.replace(/^http:/, 'https:')];
}
const FORMATO = 4;                                             /* al subirlo se vuelven a pedir los logros guardados */

/* locales(id): textos de los logros que Steam guarda en el disco */
function crearApi({ copia = null, dir, pedir, avisar = () => {}, ahora = Date.now, locales: enDisco = () => new Map() }){
  const file = path.join(dir, 'steam-api.json');
  let d = null; try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* primera vez */ }
  const vacio = () => ({ cuenta: '', t: 0, juegos: [], logros: {}, amigos: [], amigosT: 0, perfil: null, deseos: [], deseosF: {}, familia: null, ficha: null });
  if (!d || typeof d !== 'object' || !d.logros) d = vacio();
  /* Con otro idioma, los textos guardados se vuelven a pedir */
  const alDia = () => { const antes = d.idi || 'spanish'; d.idi = idioma.id; if (antes === idioma.id) return false; for (const e of Object.values(d.logros)) e.t = 0; d.ficha = null; return true; }; alDia();
  let clave = '', cuenta = '', estado = { conectada: false, trabajando: false, error: '' }, turno = 0, gT = null;

  const guardar = () => { clearTimeout(gT); gT = null; try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(d)); fs.renameSync(file + '.tmp', file); } catch { /* disco lleno: se reintenta en el próximo cambio */ } };
  const guardarLuego = () => { if (!gT) gT = setTimeout(guardar, 800); };

  async function llamar(metodo, params, k = clave){
    const u = new URL(API + metodo); for (const [a, b] of Object.entries({ key: k, format: 'json', ...params })) u.searchParams.set(a, b);
    let r; try { r = await pedir(u.toString()); } catch { throw new ErrorSteam('red'); }
    if (r.status === 401 || r.status === 403) throw new ErrorSteam('clave');
    if (r.status === 429) throw new ErrorSteam('limite');
    let j = null; try { j = await r.json(); } catch { /* respuesta vacía */ }
    if (!r.ok && r.status >= 500) throw new ErrorSteam('red');
    return { ok: r.ok, j: j || {} };
  }

  const perfilDe = q => q ? { estado: +q.personastate || 0, juego: limpio(q.gameextrainfo), n: limpio(q.personaname) || tx('Jugador'), foto: (String(q.avatarfull || q.avatarmedium || q.avatar || '').match(/([0-9a-f]{40})(_\w+)?\.jpg$/) || [])[1] || '' } : null;
  /* Comprueba una clave antes de guardarla y devuelve el perfil de la cuenta */
  async function probar(k, id){
    const { j } = await llamar('ISteamUser/GetPlayerSummaries/v2/', { steamids: id }, k);
    if (!j.response || !Array.isArray(j.response.players)) throw new ErrorSteam('clave');
    return perfilDe(j.response.players[0]);
  }
  function usar(k, id, perfil){
    clave = k; cuenta = id; turno++;
    if (d.cuenta !== id) d = { ...vacio(), cuenta: id };
    if (perfil) d.perfil = perfil;
    estado = { conectada: !!k, trabajando: false, error: '' };
  }
  function olvidar(){ clave = ''; turno++; d = vacio(); estado = { conectada: false, trabajando: false, error: '' }; guardar(); }

  async function traerJuegos(){
    const { j } = await llamar('IPlayerService/GetOwnedGames/v1/', { steamid: cuenta, include_appinfo: 1, include_played_free_games: 1, skip_unvetted_apps: false, l: idioma.id });
    const l = j.response && j.response.games;
    if (!Array.isArray(l)) throw new ErrorSteam('privado');           /* Steam responde vacío si la biblioteca es privada */
    return l.filter(g => g.appid && g.name).map(g => ({ id: String(g.appid), name: limpio(g.name), minutes: +g.playtime_forever || 0, last: +g.rtime_last_played > 86400 ? +g.rtime_last_played : 0 }));
  }

  /* Registro de trofeos de esta cuenta. Va en su propio archivo: el plateado no lo guarda nadie más */
  const fileT = path.join(dir, 'trofeos.json'); let trof = {}; try { trof = JSON.parse(fs.readFileSync(fileT, 'utf8')) || {}; } catch { /* todavía no hay */ }
  if (copia) trof = unir(trof, copia.traer());
  const guardarT = () => { if (copia){ trof = unir(trof, copia.traer()); copia.poner(trof); } try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(fileT + '.tmp', JSON.stringify(trof)); fs.renameSync(fileT + '.tmp', fileT); } catch { /* se repetirá al cambiar algo */ } };
  function revisarTrofeos(id){
    const e = d.logros[id]; if (!e || e.v !== FORMATO || !cuenta) return; const m = trof[cuenta] = trof[cuenta] || {}, antes = m[id], n = evaluar(e, antes, ahora(), d.juegos.some(g => g.id === id));
    if (JSON.stringify(n) !== JSON.stringify(antes)){ m[id] = n; guardarT(); }
  }
  /* Todos los logros de un juego con sus textos, y los conjuntos en que los reparte Steam */
  async function listaCompleta(id, language){
    const { j } = await llamar('IPlayerService/GetGameAchievements/v1/', { appid: id, language }).catch(() => ({ j: {} })), q = j.response || {};
    const m = new Map((q.achievements || []).filter(a => a.internal_name).map(a => [String(a.internal_name).toLowerCase(), { n: a.localized_name, d: a.localized_desc, i: a.icon, g: a.icon_gray, c: +a.groupid || 0, x: !!a.archived }]));
    m.grupos = (Array.isArray(q.groups) ? q.groups : []).map(g => ({ g: +g.groupid || 0, n: limpio(g.localized_name), d: +g.dlcappid || 0, x: !!g.archived, no: !!g.developeronly || g.ispublic === false, o: +g.order || 0 })); return m;
  }
  /* Cómo va esta cuenta en cada conjunto. null si Steam no contesta */
  async function misConjuntos(id){
    const { j } = await llamar('IPlayerService/GetUserAchievements/v1/', { steamid: cuenta, appid: id }).catch(() => ({ j: {} })), g = (j.response || {}).groups;
    return Array.isArray(g) && g.length ? new Map(g.map(x => [+x.groupid || 0, { al: x.is_achievable, ok: x.is_completed === true || x.is_completed === 1 }])) : null;
  }
  /* Reparte los logros: los de cada DLC, con su conjunto; el resto es el juego base, aunque el desarrollador lo haya dividido en varios */
  function repartir(l, lista, mios, antes){
    /* Steam no ha contestado con los conjuntos: se conservan los que se conocían */
    if ((!lista.size || !lista.grupos.length) && antes && ((antes.c && antes.c.length) || (antes.s && antes.s.length))){ const de = new Map(antes.l.map(a => [a.k, { ...(a.c ? { c: a.c } : {}), ...(a.s ? { s: a.s } : {}) }])); for (const a of l) if (de.get(a.k)) Object.assign(a, de.get(a.k)); return { l, c: antes.c, s: antes.s || [], b: null, fi: false }; }
    const previo = g => ((antes && antes.c) || []).find(x => x.g === g);
    const G = new Map(lista.grupos.map(g => [g.g, g])), de = a => lista.get(a.k.toLowerCase()) || {};
    l = l.filter(a => { const g = G.get(de(a).c); return a.ok || !(de(a).x || (g && (g.no || g.x))); });      /* lo retirado y lo que solo ve el desarrollador */
    for (const a of l){ const g = G.get(de(a).c); if (g && g.d) a.c = g.g; }
    const c = lista.grupos.filter(g => g.d && l.some(a => a.c === g.g)).sort((a, b) => a.o - b.o).map(g => { const m = mios && mios.get(g.g); const p = previo(g.g); return { g: g.g, n: g.n, d: String(g.d), al: (mios ? !!(m && m.al !== false) : !p || p.al) || l.some(a => a.c === g.g && a.ok), ok: !!(m && m.ok), ti: !m || g.x || typeof m.al !== 'boolean' ? null : m.al }; });
    const base = lista.grupos.filter(g => !g.d && l.some(a => !a.c && (de(a).c || 0) === g.g));
    const varios = base.length > 1; if (varios) for (const a of l) if (!a.c && de(a).c) a.s = de(a).c;
    const s = varios ? base.sort((a, b) => a.o - b.o).map(g => ({ g: g.g, n: g.n, ok: !!(mios && (mios.get(g.g) || {}).ok) })) : [];
    return { l, c, s, b: mios && base.length ? base.every(g => (mios.get(g.g) || {}).ok) : null, fi: !!mios };
  }
  async function traerLogros(id){
    const [p, s, g, todos, mios] = await Promise.all([
      llamar('ISteamUserStats/GetPlayerAchievements/v1/', { steamid: cuenta, appid: id, l: idioma.id }).catch(e => { if (e.tipo === 'clave') throw new ErrorSteam('privado'); throw e; }),
      llamar('ISteamUserStats/GetSchemaForGame/v2/', { appid: id, l: idioma.id }).catch(e => { if (e.tipo === 'clave') return { j: {} }; throw e; }),
      llamar('ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/', { gameid: id }).catch(() => ({ j: {} })), listaCompleta(id, idioma.id), misConjuntos(id)
    ]);
    const ps = p.j.playerstats || {}, lista = Array.isArray(ps.achievements) ? ps.achievements : [];
    const sch = ((s.j.game || {}).availableGameStats || {}).achievements || [], mio = new Map(lista.map(a => [a.apiname, a]));
    const pct = new Map((((g.j.achievementpercentages || {}).achievements) || []).map(a => [a.name, +a.percent]));
    const base = sch.length ? sch : lista.map(a => ({ name: a.apiname, displayName: a.name, description: a.description }));
    /* Steam deja en blanco la descripción de los logros ocultos en estas respuestas, aunque ya se hayan conseguido. Se busca en la lista
       completa de Steam, luego en el disco y, si no está traducida, en inglés. */
    const extra = new Map(), falta = a => !limpio(a.description || (mio.get(a.name) || {}).description) && !(extra.get(String(a.name).toLowerCase()) || {}).d;
    const sumar = m => { for (const [k, v] of m) if (!(extra.get(k) || {}).d && (v.d || !extra.has(k))) extra.set(k, { ...extra.get(k), ...v }); }, sinImagen = a => !direccionesComunidad(a.icon).length;
    if (base.some(a => falta(a) || sinImagen(a))) sumar(todos);
    if (base.some(falta)) sumar(enDisco(id));
    if (base.some(falta)) sumar(await listaCompleta(id, 'english'));
    const icono = v => /^[0-9a-f]{40}\.\w{3,4}$/i.test(v || '') ? `https://shared.fastly.steamstatic.com/community_assets/images/apps/${id}/${v}` : v || '';
    return repartir(base.map(a => { const m = mio.get(a.name) || {}, x = extra.get(String(a.name).toLowerCase()) || {};
      return { k: String(a.name), n: limpio(a.displayName || m.name || x.n || a.name), d: limpio(a.description || m.description || x.d), o: !!a.hidden, i: sinImagen(a) ? icono(x.i) : a.icon, g: direccionesComunidad(a.icongray).length ? a.icongray : icono(x.g),
        p: Number.isFinite(pct.get(a.name)) ? Math.round(pct.get(a.name) * 10) / 10 : null, ok: +m.achieved === 1, u: +m.unlocktime || 0 }; }), todos, mios, (d.logros[id] || {}).v === FORMATO ? d.logros[id] : null);
  }

  async function traerAmigos(){
    let l;
    try { const { j } = await llamar('ISteamUser/GetFriendList/v1/', { steamid: cuenta, relationship: 'friend' }); l = (j.friendslist || {}).friends || []; }
    catch (e){ if (e.tipo === 'clave') throw new ErrorSteam('privado'); throw e; }
    const ids = l.map(f => f.steamid).filter(i => /^\d{17}$/.test(i)), out = [];
    for (let i = 0; i < ids.length; i += 100){
      const { j } = await llamar('ISteamUser/GetPlayerSummaries/v2/', { steamids: ids.slice(i, i + 100).join(',') });
      for (const q of (j.response || {}).players || []) out.push({ id: q.steamid, n: limpio(q.personaname) || tx('Sin nombre'), foto: (String(q.avatarmedium || '').match(/([0-9a-f]{40})_medium\.jpg$/) || [])[1] || '',
        s: q.gameid ? 'p' : +q.personastate > 0 ? 'on' : 'off', j: limpio(q.gameextrainfo), jid: q.gameid && /^\d{1,10}$/.test(q.gameid) ? q.gameid : '', t: +q.lastlogoff || 0 });
    }
    return out;
  }

  /* Lo que no se ha clasificado (puesto 0) va al final, y lo último que se añadió, lo último */
  async function traerDeseos(){
    const { ok, j } = await llamar('IWishlistService/GetWishlist/v1/', { steamid: cuenta }); if (!ok) return null;
    const l = ((j.response || {}).items || []).filter(x => /^\d{1,10}$/.test(String(x.appid))).sort((a, b) => (a.priority || 1e9) - (b.priority || 1e9) || (a.date_added || 0) - (b.date_added || 0)).slice(0, 2000);
    return { l: l.map(x => String(x.appid)), f: Object.fromEntries(l.map(x => [x.appid, +x.date_added || 0])) };
  }
  /* Lo que Steam acaba de anunciar puede tardar en salir en su lista: mientras, se conserva */
  const recien = new Map(), relojes = new Map();
  function poner(id, q){
    const m = recien.get(id); if (m) for (const a of q.l){ const t = m.get(a.k); if (t && !a.ok && ahora() - t < 10 * 6e4){ a.ok = true; a.u = Math.floor(t / 1000); } }
    d.logros[id] = { t: ahora(), v: FORMATO, ...q }; revisarTrofeos(id);
  }
  /* Un logro recién conseguido, dicho por Steam: cuenta al momento y poco después se vuelve a leer el juego */
  function conseguido(id, nombre){
    const e = d.logros[id], q = e ? e.l.filter(x => x.n === nombre && !x.ok) : [], a = q.length === 1 && q[0];      /* con dos del mismo nombre no se sabe cuál es: lo dirá la lista de Steam */
    if (a){ a.ok = true; a.u = Math.floor(ahora() / 1000); (recien.get(id) || recien.set(id, new Map()).get(id)).set(a.k, ahora()); revisarTrofeos(id); guardarLuego(); avisar(); }
    clearTimeout(relojes.get(id)); const r = setTimeout(() => { relojes.delete(id); refrescar(id).catch(() => {}); }, 15000); if (r.unref) r.unref(); relojes.set(id, r); return !!a;
  }
  async function refrescar(id){ if (!clave) return; const mi = clave, q = await traerLogros(id); if (mi !== clave) return; poner(id, q); guardarLuego(); avisar(); }
  const caduco = (g, forzar) => { const c = d.logros[g.id]; return forzar || !c || c.v !== FORMATO || ahora() - c.t > DIA || g.last * 1000 > c.t - 5 * 6e4; };

  /* locales: juegos instalados según el disco; incluye los prestados por la familia, que la API no devuelve entre los propios */
  async function sincronizar(locales = [], forzar = false){
    if (!clave || estado.trabajando) return;
    const mi = ++turno, vivo = () => mi === turno; let ultimo = 0;
    const cambio = f => { if (vivo() && (f || ahora() - ultimo > 1200)){ ultimo = ahora(); avisar(); } };
    estado = { ...estado, trabajando: true, error: '' }; cambio(true);
    let error = '';
    try {
      await probar(clave, cuenta).then(q => { if (q && vivo()) d.perfil = q; }).catch(e => { if (e.tipo === 'clave') throw e; });
      const js = await traerJuegos(); if (!vivo()) return;
      d.juegos = js; d.t = ahora(); guardarLuego(); cambio(true);
      const todos = new Map(js.map(g => [g.id, g])); for (const g of locales) if (!todos.has(g.id)) todos.set(g.id, g);
      const cola = [...todos.values()].filter(g => (g.minutes > 0 || g.last > 0) && caduco(g, forzar)).sort((a, b) => b.last - a.last);
      let i = 0, ultimoError = '', bien = 0;
      const obrero = async () => { while (i < cola.length && vivo()){
        const g = cola[i++];
        try { const q = await traerLogros(g.id); if (!vivo()) return; poner(g.id, q); bien++; guardarLuego(); cambio(); }
        catch (e){ ultimoError = e.tipo || 'red'; if (ultimoError === 'limite') i = cola.length; }
      } };
      await Promise.all([obrero(), obrero(), obrero(), obrero()]); if (!vivo()) return;
      if (ultimoError && !bien && cola.length) error = ultimoError === 'privado' ? 'logros' : ultimoError;
      await amigos(true).catch(() => {});
      await traerDeseos().then(q => { if (!q || !vivo()) return; d.deseosF = q.f; d.deseos = conRecientes(ahora() - ordenT < 5 * 6e4 ? segun(q.l, d.deseos) : q.l); }).catch(() => {});
      if (forzar || !d.ficha || ahora() - (d.ficha.t || 0) > 6 * HORA) await traerPerfil().catch(() => {});
    } catch (e){ error = e.tipo || 'red'; }
    if (!vivo()) return;
    estado = { ...estado, trabajando: false, error }; guardar(); cambio(true);
  }
  async function amigos(forzar = false){
    if (!clave || (!forzar && ahora() - d.amigosT < 6e4)) return;
    const mi = clave; d.amigosT = ahora();
    try { const l = await traerAmigos(); if (mi !== clave) return; d.amigos = l; estado.amigos = ''; }
    catch (e){ estado.amigos = e.tipo || 'red'; }
    guardarLuego(); avisar();
  }

  /* Refleja al momento un cambio hecho en la lista de deseos */
  const recientes = new Map();                                 /* id → [en la lista, cuándo] */
  const conRecientes = l => { for (const [id, [on, t]] of recientes){ if (ahora() - t > 5 * 6e4) recientes.delete(id); else if (l.includes(id) !== on) l = on ? [...l, id] : l.filter(x => x !== id); } return l; };   /* Steam tarda un poco en reflejarlo en su lista */
  /* Orden recién cambiado desde aquí: se respeta unos minutos, mientras Steam lo reparte */
  let ordenT = 0; const segun = (l, orden) => [...orden.filter(x => l.includes(x)), ...l.filter(x => !orden.includes(x))];
  function ordenarDeseos(l){ ordenT = ahora(); d.deseos = segun(d.deseos || [], l); guardarLuego(); avisar(); }
  /* Juegos que presta el grupo familiar. La clave de la API no los da: llegan con la sesión de la tienda */
  function ponerFamilia(l){ d.familia = { t: ahora(), l }; guardarLuego(); avisar(); }
  function quitarFamilia(){ d.familia = null; guardarLuego(); avisar(); }
  /* Datos del perfil público: nivel, antigüedad, fondo y marco de la foto */
  async function traerPerfil(){
    const [n, b, e, r] = await Promise.all([llamar('IPlayerService/GetSteamLevel/v1/', { steamid: cuenta }), llamar('IPlayerService/GetBadges/v1/', { steamid: cuenta }), llamar('IPlayerService/GetProfileItemsEquipped/v1/', { steamid: cuenta, language: 'spanish' }), llamar('ISteamUser/GetPlayerSummaries/v2/', { steamids: cuenta })].map(p => p.catch(() => ({ j: {} }))));
    const q = ((r.j.response || {}).players || [])[0] || {}, it = e.j.response || {}, img = x => /^items\/\d+\/[0-9a-f]{40}\.(jpg|png|gif)$/.test((x || {}).image_large || '') ? x.image_large : '';
    d.ficha = { t: ahora(), nivel: +(n.j.response || {}).player_level || 0, insignias: ((b.j.response || {}).badges || []).length, xp: +(b.j.response || {}).player_xp || 0, creada: +q.timecreated || 0, pais: /^[A-Z]{2}$/.test(q.loccountrycode || '') ? q.loccountrycode : '', fondo: img(it.profile_background), marco: img(it.avatar_frame) };
  }
  function ponerDeseo(id, on){ recientes.set(id, [on, ahora()]); d.deseos = conRecientes(d.deseos || []); guardarLuego(); avisar(); }

  /* Foto recién cambiada desde el launcher: no hace falta esperar a la próxima sincronización */
  function ponerRetrato(h){ if (d.perfil && /^[0-9a-f]{40}$/.test(h)){ d.perfil = { ...d.perfil, foto: h }; guardarLuego(); } }

  return { otroIdioma: () => { if (alDia()) guardarLuego(); }, copiar: guardarT, conseguido, refrescar, ponerRetrato, ponerDeseo, ordenarDeseos, ponerFamilia, quitarFamilia, probar, usar, olvidar, sincronizar, amigos, guardar,
    get conectada(){ return !!clave; },
    juegos: () => clave ? d.juegos : [], perfil: () => clave ? d.perfil : null, deseos: () => clave ? d.deseos || [] : [], deseosF: () => d.deseosF || {}, familia: () => clave && d.familia ? d.familia : null, ficha: () => clave ? d.ficha : null,
    /* Direcciones posibles de la imagen de un logro, a partir de la que Steam dio para ese logro */
    icono: (id, n, gris) => {
      const a = ((d.logros[id] || {}).l || [])[n] || {}, l = gris && direccionesComunidad(a.g).length ? a.g : a.i; return direccionesComunidad(l);
    },
    retrato: () => clave && d.perfil && d.perfil.foto ? `https://avatars.steamstatic.com/${d.perfil.foto}_full.jpg` : null,
    foto: h => /^[0-9a-f]{40}$/.test(h) ? `https://avatars.steamstatic.com/${h}_medium.jpg` : null,
    datos: () => clave ? { ...estado, t: d.t, amigosLista: d.amigos, deseos: d.deseos || [], deseosF: d.deseosF || {}, familia: d.familia ? d.familia.t : 0, ficha: d.ficha && { ...d.ficha, estado: (d.perfil || {}).estado || 0, juego: (d.perfil || {}).juego || '' }, logros: Object.fromEntries(Object.entries(d.logros).map(([id, v]) => [id, v.l.map(({ i, g, ...a }) => a)])),
      bases: Object.fromEntries(Object.entries(d.logros).filter(([, v]) => v.s && v.s.length).map(([id, v]) => [id, v.s])),
      conjuntos: Object.fromEntries(Object.entries(d.logros).filter(([, v]) => v.c && v.c.length).map(([id, v]) => [id, v.c])), trofeos: Object.fromEntries(Object.entries(d.logros).filter(([, v]) => v.v === FORMATO).map(([id]) => { const r = (trof[cuenta] || {})[id]; return [id, !r ? { a: 0, m: {}, p: 0 } : r.s ? { ...r, p: 0 } : r]; })) } : { ...estado } };
}
module.exports = { crearApi, direccionesComunidad, ErrorSteam };
