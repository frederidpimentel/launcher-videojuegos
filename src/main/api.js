'use strict';
/* API web de Steam: biblioteca, logros y amigos. Todo lo recibido se copia en disco para abrir al instante y sin conexión.
   La clave nunca aparece en errores, registros ni en lo que se envía a la interfaz. */
const fs = require('node:fs');
const path = require('node:path');
const HORA = 36e5, DIA = 24 * HORA;
const API = 'https://api.steampowered.com/';
const limpio = t => String(t || '').replace(/[<>]/g, '').trim();

class ErrorSteam extends Error { constructor(tipo){ super(tipo); this.tipo = tipo; } }   /* clave · privado · limite · red */

const FORMATO = 2;                                             /* al subirlo se vuelven a pedir los logros guardados */

/* locales(id): textos de los logros que Steam guarda en el disco */
function crearApi({ dir, pedir, avisar = () => {}, ahora = Date.now, locales: enDisco = () => new Map() }){
  const file = path.join(dir, 'steam-api.json');
  let d = null; try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* primera vez */ }
  const vacio = () => ({ cuenta: '', t: 0, juegos: [], logros: {}, amigos: [], amigosT: 0, perfil: null, deseos: [] });
  if (!d || typeof d !== 'object' || !d.logros) d = vacio();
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

  const perfilDe = q => q ? { n: limpio(q.personaname) || 'Jugador', foto: (String(q.avatarfull || q.avatarmedium || q.avatar || '').match(/([0-9a-f]{40})(_\w+)?\.jpg$/) || [])[1] || '' } : null;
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
    const { j } = await llamar('IPlayerService/GetOwnedGames/v1/', { steamid: cuenta, include_appinfo: 1, include_played_free_games: 1, skip_unvetted_apps: false, l: 'spanish' });
    const l = j.response && j.response.games;
    if (!Array.isArray(l)) throw new ErrorSteam('privado');           /* Steam responde vacío si la biblioteca es privada */
    return l.filter(g => g.appid && g.name).map(g => ({ id: String(g.appid), name: limpio(g.name), minutes: +g.playtime_forever || 0, last: +g.rtime_last_played > 86400 ? +g.rtime_last_played : 0 }));
  }

  async function listaCompleta(id, language){
    const { j } = await llamar('IPlayerService/GetGameAchievements/v1/', { appid: id, language }).catch(() => ({ j: {} }));
    return new Map((((j.response || {}).achievements) || []).filter(a => a.internal_name).map(a => [String(a.internal_name).toLowerCase(), { n: a.localized_name, d: a.localized_desc }]));
  }
  async function traerLogros(id){
    const [p, s, g] = await Promise.all([
      llamar('ISteamUserStats/GetPlayerAchievements/v1/', { steamid: cuenta, appid: id, l: 'spanish' }).catch(e => { if (e.tipo === 'clave') throw new ErrorSteam('privado'); throw e; }),
      llamar('ISteamUserStats/GetSchemaForGame/v2/', { appid: id, l: 'spanish' }).catch(e => { if (e.tipo === 'clave') return { j: {} }; throw e; }),
      llamar('ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/', { gameid: id }).catch(() => ({ j: {} }))
    ]);
    const ps = p.j.playerstats || {}, lista = Array.isArray(ps.achievements) ? ps.achievements : [];
    const sch = ((s.j.game || {}).availableGameStats || {}).achievements || [], mio = new Map(lista.map(a => [a.apiname, a]));
    const pct = new Map((((g.j.achievementpercentages || {}).achievements) || []).map(a => [a.name, +a.percent]));
    const base = sch.length ? sch : lista.map(a => ({ name: a.apiname, displayName: a.name, description: a.description }));
    /* Steam deja en blanco la descripción de los logros ocultos en estas respuestas, aunque ya se hayan conseguido. Se busca en la lista
       completa de Steam, luego en el disco y, si no está traducida, en inglés. */
    const extra = new Map(), falta = a => !limpio(a.description || (mio.get(a.name) || {}).description) && !(extra.get(String(a.name).toLowerCase()) || {}).d;
    const sumar = m => { for (const [k, v] of m) if (!(extra.get(k) || {}).d && v.d) extra.set(k, v); };
    if (base.some(falta)) sumar(await listaCompleta(id, 'spanish'));
    if (base.some(falta)) sumar(enDisco(id));
    if (base.some(falta)) sumar(await listaCompleta(id, 'english'));
    return base.map(a => { const m = mio.get(a.name) || {}, x = extra.get(String(a.name).toLowerCase()) || {};
      return { k: String(a.name), n: limpio(a.displayName || m.name || x.n || a.name), d: limpio(a.description || m.description || x.d), o: !!a.hidden, i: a.icon || '', g: a.icongray || '',
        p: Number.isFinite(pct.get(a.name)) ? Math.round(pct.get(a.name) * 10) / 10 : null, ok: +m.achieved === 1, u: +m.unlocktime || 0 }; });
  }

  async function traerAmigos(){
    let l;
    try { const { j } = await llamar('ISteamUser/GetFriendList/v1/', { steamid: cuenta, relationship: 'friend' }); l = (j.friendslist || {}).friends || []; }
    catch (e){ if (e.tipo === 'clave') throw new ErrorSteam('privado'); throw e; }
    const ids = l.map(f => f.steamid).filter(i => /^\d{17}$/.test(i)), out = [];
    for (let i = 0; i < ids.length; i += 100){
      const { j } = await llamar('ISteamUser/GetPlayerSummaries/v2/', { steamids: ids.slice(i, i + 100).join(',') });
      for (const q of (j.response || {}).players || []) out.push({ id: q.steamid, n: limpio(q.personaname) || 'Sin nombre', foto: (String(q.avatarmedium || '').match(/([0-9a-f]{40})_medium\.jpg$/) || [])[1] || '',
        s: q.gameid ? 'p' : +q.personastate > 0 ? 'on' : 'off', j: limpio(q.gameextrainfo), jid: q.gameid && /^\d{1,10}$/.test(q.gameid) ? q.gameid : '', t: +q.lastlogoff || 0 });
    }
    return out;
  }

  async function traerDeseos(){
    const { ok, j } = await llamar('IWishlistService/GetWishlist/v1/', { steamid: cuenta }); if (!ok) return null;
    return ((j.response || {}).items || []).slice().sort((a, b) => (a.priority || 1e9) - (b.priority || 1e9)).map(x => String(x.appid)).filter(x => /^\d{1,10}$/.test(x)).slice(0, 2000);
  }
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
        try { const l = await traerLogros(g.id); if (!vivo()) return; d.logros[g.id] = { t: ahora(), v: FORMATO, l }; bien++; guardarLuego(); cambio(); }
        catch (e){ ultimoError = e.tipo || 'red'; if (ultimoError === 'limite') i = cola.length; }
      } };
      await Promise.all([obrero(), obrero(), obrero(), obrero()]); if (!vivo()) return;
      if (ultimoError && !bien && cola.length) error = ultimoError === 'privado' ? 'logros' : ultimoError;
      await amigos(true).catch(() => {});
      await traerDeseos().then(l => { if (l && vivo()) d.deseos = conRecientes(l); }).catch(() => {});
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
  const conRecientes = l => { for (const [id, [on, t]] of recientes){ if (ahora() - t > 5 * 6e4) recientes.delete(id); else if (l.includes(id) !== on) l = on ? [id, ...l] : l.filter(x => x !== id); } return l; };   /* Steam tarda un poco en reflejarlo en su lista */
  function ponerDeseo(id, on){ recientes.set(id, [on, ahora()]); d.deseos = conRecientes(d.deseos || []); guardarLuego(); avisar(); }

  return { ponerDeseo, probar, usar, olvidar, sincronizar, amigos, guardar,
    get conectada(){ return !!clave; },
    juegos: () => clave ? d.juegos : [], perfil: () => clave ? d.perfil : null, deseos: () => clave ? d.deseos || [] : [],
    /* Imagen de un logro: solo la dirección que Steam dio para ese logro */
    icono: (id, n, gris) => {
      const a = ((d.logros[id] || {}).l || [])[n], u = a && (gris ? [a.g, a.i] : [a.i]).find(x => /^https?:\/\/[\w.-]+\.(akamaihd\.net|steamstatic\.com|steamcommunity\.com)\//.test(x || ''));
      return u ? u.replace(/^http:/, 'https:') : null;
    },
    retrato: () => clave && d.perfil && d.perfil.foto ? `https://avatars.steamstatic.com/${d.perfil.foto}_full.jpg` : null,
    foto: h => /^[0-9a-f]{40}$/.test(h) ? `https://avatars.steamstatic.com/${h}_medium.jpg` : null,
    datos: () => clave ? { ...estado, t: d.t, amigosLista: d.amigos, deseos: d.deseos || [], logros: Object.fromEntries(Object.entries(d.logros).map(([id, v]) => [id, v.l.map(({ i, g, ...a }) => a)])) } : { ...estado } };
}
module.exports = { crearApi, ErrorSteam };
