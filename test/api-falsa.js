'use strict';
/* Servidor local que imita la API de Steam */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const CLAVE = '0123456789ABCDEF0123456789ABCDEF', H = 'a'.repeat(40);
const LOGROS = { 1145360: 3, 774361: 2, 367520: 4 };
function crearServidor(){
  const s = { privado: false, sinLogros: false, caido: false, extra: 0, pedidas: [] };
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), p = u.pathname, g = k => u.searchParams.get(k); s.pedidas.push(p);
    const j = (o, c = 200) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (s.caido) return q.socket.destroy();
    if (/\.jpg$/.test(p)){ if (/library_/.test(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'image/jpeg' }); return r.end(fs.readFileSync(path.join(__dirname, '../src/ui/img/portada-hades.jpg'))); }
    if (/appdetails/.test(p)){ const id = g('appids'); return j({ [id]: { success: true, data: { developers: ['Estudio ' + id], publishers: ['Editor'], release_date: { date: '17 SEP 2020' }, genres: [{ description: 'Acción' }, { description: 'Rol' }], short_description: 'Descripción de prueba.', categories: [{ id: 2 }, { id: 22 }, { id: 28 }] } } }); }
    if (/GetItems/.test(p)) return j({ response: {} });
    if (g('key') !== CLAVE && !/GlobalAch/.test(p)){ r.writeHead(403); return r.end('<html>Forbidden</html>'); }
    if (/GetPlayerSummaries/.test(p)) return j({ response: { players: g('steamids').split(',').map((id, i) => ({ steamid: id, personaname: i ? 'Vale <b>' : 'Andrés', avatarmedium: `https://avatars.steamstatic.com/${H}_medium.jpg`, personastate: 1, ...(i ? { gameid: '1145360', gameextrainfo: 'Hades' } : {}) })) } });
    if (/GetOwnedGames/.test(p)) return j({ response: s.privado ? {} : { game_count: 4, games: [
      { appid: 1145360, name: 'Hades', playtime_forever: 2900, rtime_last_played: Math.floor(Date.now() / 1000) - 90000 }, { appid: 524220, name: 'NieR:Automata™', playtime_forever: 0, rtime_last_played: 0 },
      { appid: 774361, name: 'Blasphemous', playtime_forever: 60, rtime_last_played: 1700000000 }, { appid: 1030300, name: 'Hollow Knight: Silksong', playtime_forever: 0, rtime_last_played: 0 }] } });
    const id = g('appid') || g('gameid'), n = LOGROS[id] || 0, l = f => Array.from({ length: n }, (_, i) => f(i)), ok = i => id === '774361' || i < 1 + s.extra;
    if (/GetPlayerAch/.test(p)){ if (s.sinLogros) return j({ playerstats: { error: 'Profile is not public', success: false } }, 403); if (!n) return j({ playerstats: { error: 'Requested app has no stats', success: false } }, 400); return j({ playerstats: { success: true, achievements: l(i => ({ apiname: 'A' + i, achieved: +ok(i), unlocktime: ok(i) ? 1700000000 + i : 0, name: 'Logro ' + i, description: '' })) } }); }
    if (/GetSchema/.test(p)) return j(n ? { game: { availableGameStats: { achievements: l(i => ({ name: 'A' + i, displayName: 'Logro ' + i, hidden: +(i === 2), description: i === 2 ? undefined : 'Haz la cosa ' + i, icon: `https://steamcdn-a.akamaihd.net/steamcommunity/public/images/apps/${id}/${i}.jpg`, icongray: `http://evil.example/${i}.jpg` })) } } } : { game: {} });
    if (/GlobalAch/.test(p)) return j({ achievementpercentages: { achievements: l(i => ({ name: 'A' + i, percent: String(90.26 - i * 30) })) } });
    if (/GetFriendList/.test(p)) return j({ friendslist: { friends: [{ steamid: '76561198000000011' }, { steamid: '76561198000000012' }] } });
    j({}, 404);
  });
  return new Promise(f => srv.listen(0, '127.0.0.1', () => f(Object.assign(s, { base: `http://127.0.0.1:${srv.address().port}`, cerrar: () => { srv.closeAllConnections(); srv.close(); } }))));
}
module.exports = { crearServidor, CLAVE };
