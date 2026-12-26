'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const steam = require('../src/main/steam'), { crear, kv, appinfo, trozos } = require('./steam-falso'), K = require('../src/main/kvbin'), { crearMedidor, leerRegistro } = require('../src/main/descargas');
const { crearInstalador, crearAtajos, protonListo } = require('../src/main/instalar'), { elegir } = require('../src/main/ventanas');
const dep = (size, o = {}) => ({ config: { oslist: 'windows', ...o }, manifests: { public: { gid: '1', size: String(size), download: String(size / 2) } } });
const HK = { appid: 367521, common: { name: 'Hollow Knight', type: 'Game', oslist: 'windows,macos,linux' }, config: { installdir: 'Hollow Knight' }, depots: { 1: dep(9e9), 2: dep(8e9, { oslist: 'linux' }), 3: { dlcappid: '9', ...dep(5e9, { oslist: 'linux' }) }, 4: dep(1e9, { oslist: 'linux', language: 'french' }), branches: { public: { buildid: '1' } } } };
const B2 = { appid: 2114740, common: { name: 'Blasphemous 2', oslist: 'windows' }, config: { installdir: 'Blasphemous 2' }, depots: { 1: dep(4e9) } };
const L = { appid: 5, common: { name: 'Con licencia', oslist: 'linux', eulas: { 0: { id: 'x' } } }, config: { installdir: 'L' }, depots: {} };

test('appinfo: las tres versiones del formato, tamaños por sistema e idioma', () => {
  for (const v of [0x27, 0x28, 0x29]){
    const f = crear(); fs.mkdirSync(f.root + '/appcache', { recursive: true }); fs.writeFileSync(f.root + '/appcache/appinfo.vdf', appinfo({ 367521: HK, 2114740: B2 }, v));
    const a = K.paraInstalar(K.appinfo(f.root, '367521')); assert.deepEqual([a.dir, a.usa, a.tam, a.bajada, a.licencia], ['Hollow Knight', 'linux', 8e9, 4e9, false]);
    assert.equal(K.paraInstalar(K.appinfo(f.root, '367521'), true).tam, 9e9); assert.equal(K.paraInstalar(K.appinfo(f.root, '2114740')).usa, 'windows'); assert.equal(K.appinfo(f.root, '1'), null);
  }
  const f = crear(); assert.equal(K.appinfo(f.root, '1'), null); fs.mkdirSync(f.root + '/appcache', { recursive: true }); fs.writeFileSync(f.root + '/appcache/appinfo.vdf', 'basura'); assert.equal(K.appinfo(f.root, '1'), null);
});
test('descripciones guardadas por Steam en el disco, también de logros ocultos', () => {
  const f = crear(), d = (n, x) => ({ name: n, display: { name: { english: 'E', spanish: 'Ñ' }, desc: x, hidden: '1' } });
  fs.mkdirSync(f.root + '/appcache/stats', { recursive: true }); fs.writeFileSync(f.root + '/appcache/stats/UserGameStatsSchema_7.bin', kv({ 7: { gamename: 'x', stats: { 1: { type: '4', bits: { 0: d('ACH_A', { english: 'en', spanish: 'es' }), 1: d('ACH_B', { english: 'solo inglés' }) } }, 2: { type: '1', name: 'muertes' } } } }));
  const m = K.logrosLocales(f.root, '7'); assert.equal(m.get('ach_a').d, 'es'); assert.equal(m.get('ach_b').d, 'solo inglés'); assert.equal(K.logrosLocales(f.root, '8').size, 0);
});
test('progreso: se mide lo escrito aunque el appmanifest siga en cero', () => {
  const f = crear(), id = '774361', d = `${f.root}/steamapps/downloading/${id}`; f.w(`${f.root}/steamapps/appmanifest_${id}.acf`, f.acf(id, 'Blasphemous', { flags: 1026, size: 0 }));
  const M = 1024 * 1024; let t = 1e6; const med = crearMedidor(() => t), leer = () => { const l = steam.scan(f.home); med.aplicar(l); return l.games.find(g => g.id === id); };
  assert.deepEqual([leer().progress, leer().fase], [0, 'preparando']);
  f.w(`${f.root}/logs/content_log.txt`, `[2026-12-24 12:00:00] AppID ${id} state changed : Update Required,Update Queued,Update Running,Update Started,\n[2026-12-24 12:00:00] AppID ${id} update started : download 0/${8 * M}, store 0/0, reuse 0/0, delta 0/0, stage 0/${16 * M} \n[2026-12-24 12:00:00] AppID ${id} App update changed : Running Update,Downloading,Staging,\n`);
  fs.mkdirSync(d + '/sub', { recursive: true }); const g = fs.openSync(d + '/sub/datos', 'w'); fs.ftruncateSync(g, 16 * M); t += 2000; assert.equal(leer().progress, 0, 'reservar el espacio no cuenta');
  fs.writeSync(g, Buffer.alloc(8 * M, 1), 0, 8 * M, 0); fs.fsyncSync(g); t += 2000; const a = leer(); assert.deepEqual([a.progress, a.fase, a.total], [50, 'descargando', 8 * M]); assert.ok(a.vel > 0);
  fs.closeSync(g); fs.appendFileSync(`${f.root}/logs/content_log.txt`, `[x] AppID ${id} state changed : Update Required,Update Paused,Update Started,\n`); assert.equal(leer().fase, 'pausa');
  fs.appendFileSync(`${f.root}/logs/content_log.txt`, `[x] AppID ${id} state changed : Update Running,\n[x] AppID ${id} update changed : Running Update,Committing,\n`); fs.rmSync(d, { recursive: true }); assert.deepEqual([leer().progress, leer().fase], [50, 'instalando'], 'no retrocede al vaciarse la carpeta');
  assert.equal(leerRegistro('AppID 77436 update started : download 1/2, stage 1/2', '774361').bajar, 0);
});
/* Steam de mentira: vive o no, y acepta el apunte al arrancar, en marcha, nunca o cerrándose */
function montar(modo, o = {}){
  const f = crear(); fs.mkdirSync(f.root + '/appcache', { recursive: true }); fs.writeFileSync(f.root + '/appcache/appinfo.vdf', appinfo({ 367521: HK, 2114740: B2, 5: L }));
  let vivo = o.vivo ?? true; const ordenes = [], coge = () => { for (const x of fs.readdirSync(f.root + '/steamapps')) if (/_367521/.test(x)) fs.mkdirSync(f.root + '/steamapps/downloading/367521', { recursive: true }); };
  const sistema = { vivo: () => { if (modo === 'marcha' && vivo) coge(); return vivo; }, jugando: () => !!o.jugando, orden: () => ['steam'], correr: async (_c, a) => { ordenes.push(a); if (a === '-shutdown') vivo = false; else { vivo = true; if (modo === 'arranque') setTimeout(coge, 30); if (modo === 'cae') setTimeout(() => { coge(); setTimeout(() => { vivo = false; }, 30); }, 20); } return true; } };
  const inst = crearInstalador({ lib: () => steam.scan(f.home), sistema, tiempos: { abierto: 100, cierre: 100, arranque: 900, firme: 120 } }); return { f, inst, ordenes, acf: f.root + '/steamapps/appmanifest_367521.acf' };
}
test('instalar: con Steam abierto, reiniciándolo y con Steam cerrado', async () => {
  let m = montar('marcha'); assert.deepEqual(await m.inst.instalar('367521'), { ok: true }); assert.deepEqual(m.ordenes, []); const t = fs.readFileSync(m.acf, 'utf8'); assert.match(t, /"StateFlags"\t\t"1026"/); assert.match(t, /"installdir"\t\t"Hollow Knight"/); assert.equal(steam.scan(m.f.home).games.find(g => g.id === '367521').installed, false);
  m = montar('arranque'); assert.deepEqual(await m.inst.instalar('367521'), { ok: true }); assert.deepEqual(m.ordenes, ['-shutdown', '-silent']);
  m = montar('arranque', { vivo: false }); assert.deepEqual(await m.inst.instalar('367521'), { ok: true }); assert.deepEqual(m.ordenes, ['-silent']);
});
test('instalar: si Steam no lo acepta o se cierra, no queda nada a medias', async () => {
  for (const modo of ['nunca', 'cae']){ const m = montar(modo); assert.deepEqual(await m.inst.instalar('367521'), { ok: false, error: 'steam' }, modo); assert.equal(fs.existsSync(m.acf), false, modo); assert.equal(fs.existsSync(m.f.root + '/steamapps/downloading/367521'), false); }
  const j = montar('marcha', { jugando: true }); assert.equal((await j.inst.instalar('367521')).error, 'jugando'); assert.equal(fs.existsSync(j.acf), false); assert.deepEqual(j.ordenes, []);
  const y = montar('marcha'), antes = fs.readFileSync(y.f.root + '/steamapps/appmanifest_1145360.acf', 'utf8'); assert.equal((await y.inst.instalar('1145360')).error, 'ya'); assert.equal(fs.readFileSync(y.f.root + '/steamapps/appmanifest_1145360.acf', 'utf8'), antes);
});
test('instalar: licencia, Proton y datos que faltan pasan por Steam', () => {
  const m = montar('marcha'); assert.equal(m.inst.preparar('367521').motivo, ''); assert.equal(m.inst.preparar('5').motivo, 'licencia'); assert.equal(m.inst.preparar('99').motivo, 'datos');
  const p = m.inst.preparar('2114740'); assert.equal(p.motivo, 'proton'); assert.equal(p.tam, 4e9); assert.equal(p.carpetas.length, 2); assert.ok(p.carpetas[0].libre > 0 && !p.carpetas[0].dir);
  m.f.w(m.f.root + '/steamapps/appmanifest_1628350.acf', m.f.acf(1628350, 'Steam Linux Runtime 3.0 (sniper)')); assert.equal(m.inst.preparar('2114740').motivo, '');
  const d = [m.f.root + '/steamapps']; assert.equal(protonListo(m.f.root, d, 'proton_experimental'), true); assert.equal(protonListo(m.f.root, d, 'proton_9'), false); assert.equal(protonListo(m.f.root, d, 'GE-Proton10-1'), false);
});
test('accesos directos: solo los pedidos y sin pisar otros', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'at-')), a = crearAtajos({ id: '7', nombre: 'A/B: C\nExec=mal', cmd: ['/usr/games/steam'], escritorio: '', menu: d }); assert.equal(a.length, 1);
  const t = fs.readFileSync(a[0], 'utf8'); assert.match(t, /^Exec=\/usr\/games\/steam steam:\/\/rungameid\/7$/m); assert.equal(t.match(/^Exec=/mg).length, 1); assert.equal(path.dirname(a[0]), d);
  assert.deepEqual(crearAtajos({ id: '8', nombre: 'A/B: C\nExec=mal', cmd: ['steam'], menu: d }), []);
});
test('ventana de Steam que se trae al frente', () => {
  const l = [{ id: '1', titulo: 'Lista de amigos' }, { id: '2', titulo: 'Steam' }]; assert.equal(elegir(l, new Set(), false).id, '2'); assert.equal(elegir(l, new Set(['1', '2']), true).id, '2'); assert.equal(elegir([...l, { id: '3', titulo: 'Desinstalar' }], new Set(['1', '2']), true).id, '3');
});

test('appinfo repartido en 256 archivos, el formato de Steam desde finales de 2026', () => {
  assert.equal(K.trozo(0), '00'); const f = crear(), d = f.root + '/appcache/appinfo'; fs.mkdirSync(d, { recursive: true });
  for (const [n, b] of Object.entries(trozos({ 367521: HK, 2114740: B2, 5: L }, K.trozo))) fs.writeFileSync(path.join(d, n), b);
  const a = K.paraInstalar(K.appinfo(f.root, '367521')); assert.deepEqual([a.dir, a.usa, a.tam, a.bajada], ['Hollow Knight', 'linux', 8e9, 4e9]); assert.equal(K.paraInstalar(K.appinfo(f.root, '2114740')).tam, 4e9); assert.equal(K.paraInstalar(K.appinfo(f.root, '5')).licencia, true);
  const x = []; assert.equal(K.appinfo(f.root, '424242', m => x.push(m)), null); assert.equal(x.length, 2);
});
test('cancelar: borra solo esa descarga y deja Steam como estaba', async () => {
  let m = montar('marcha'); await m.inst.instalar('367521'); const s = m.f.root + '/steamapps'; m.f.w(s + '/downloading/367521/a/b', 'x'); m.f.w(s + '/downloading/state_367521_367522.patch', 'x'); m.f.w(s + '/downloading/774361/c', 'x'); fs.mkdirSync(s + '/common/Hollow Knight/vacia', { recursive: true });
  assert.deepEqual(await m.inst.cancelar('367521'), { ok: true }); assert.deepEqual(m.ordenes, ['-shutdown', '-silent']); for (const q of ['/appmanifest_367521.acf', '/downloading/367521', '/downloading/state_367521_367522.patch', '/common/Hollow Knight']) assert.equal(fs.existsSync(s + q), false, q); assert.ok(fs.existsSync(s + '/downloading/774361/c'));
  m = montar('nunca', { vivo: false }); fs.writeFileSync(m.acf, m.f.acf(367521, 'Hollow Knight', { flags: 1026 }).replace('"SizeOnDisk"', '"installdir"\t\t"Mío"\n\t"SizeOnDisk"')); m.f.w(m.f.root + '/steamapps/common/Mío/mod.txt', 'x'); assert.deepEqual(await m.inst.cancelar('367521'), { ok: true }); assert.deepEqual(m.ordenes, []); assert.ok(fs.existsSync(m.f.root + '/steamapps/common/Mío/mod.txt'), 'nunca borra archivos del juego');
  m = montar('marcha'); assert.equal((await m.inst.cancelar('1145360')).error, 'completo'); assert.ok(fs.existsSync(m.f.root + '/steamapps/appmanifest_1145360.acf')); assert.deepEqual(m.ordenes, []);
  m = montar('marcha', { jugando: true }); assert.equal((await m.inst.cancelar('774361')).error, 'jugandoC');
  m = montar('nunca'); const p = m.inst.instalar('367521'); await new Promise(r => setTimeout(r, 300)); assert.deepEqual(await m.inst.cancelar('367521'), { ok: true }); assert.equal((await p).error, 'cancelado'); assert.equal(fs.existsSync(m.acf), false);
});
test('reposo: con descargas espera y se suspende al terminar; si vuelve alguien, no', async () => {
  const { crearEnergia } = require('../src/main/energia'); let l = [], activo = true, b = 0; const o = [], correr = async (c, a) => { o.push(c + ' ' + a.at(-1)); return { ok: true, t: activo ? '(true,)' : '(false,)' }; }, bloqueo = { poner: () => { b++; }, quitar: () => { b = 0; } }, e = crearEnergia({ descargas: () => l, bloqueo, correr, paso: 20 }), z = ms => new Promise(r => setTimeout(r, ms));
  assert.deepEqual(await e.reposo(), { ok: true, modo: 'suspender' }); assert.deepEqual(o, ['systemctl suspend']); o.length = 0;
  l = [{ fase: 'descargando' }]; assert.equal((await e.reposo()).modo, 'descargando'); await z(70); assert.ok(!o.includes('systemctl suspend') && b === 1); l = []; await z(60); assert.equal(o.at(-1), 'systemctl suspend'); assert.deepEqual([e.esperando, b], [false, 0]); o.length = 0;
  l = [{ fase: 'descargando' }]; await e.reposo(); activo = false; await z(60); assert.equal(e.esperando, false); l = []; await z(60); assert.ok(!o.includes('systemctl suspend'));
});
test('abrir un juego: arranque de verdad, ventanas de Steam ocultas, preguntas según su registro y cierre', async () => {
  const { crearPartida, abierto } = require('../src/main/juego'), root = fs.mkdtempSync(path.join(os.tmpdir(), 'pa-')), log = root + '/logs/console_log.txt', z = ms => new Promise(r => setTimeout(r, ms)); fs.mkdirSync(root + '/logs');
  const di = (t, id = 5) => fs.appendFileSync(log, `[2026-12-25 19:31:08] GameAction [AppID ${id}, ActionID 1] : LaunchApp ${t}\n`); di('waiting for user response to ShowEula ""');      /* de una vez anterior: no cuenta */
  let on = false, cambio; const o = [], v = [], clase = { a: 'steamwebhelper', b: 'steam_app_5', c: 'steamwebhelper' }, ventanas = { mirarLista: f => { cambio = f; f(['x']); return () => {}; }, datosDe: async i => ({ clase: clase[i], titulo: i, steam: clase[i] === 'steamwebhelper' }), ocultar: async i => { v.push('-' + i); }, mostrar: async i => { v.push('+' + i); return true; }, cerrar: async i => { v.push('x' + i); } };
  const nueva = () => crearPartida({ avisar: (i, e, d = {}) => o.push(e + (d.tipo ? ':' + d.tipo : '') + ('hay' in d ? ':' + d.hay : '')), root: () => root, ventanas, mirar: () => on, paso: 10, firme: 60, quieto: 250, largo: 5000 }); let p = nueva();
  p.seguir('5'); await z(30); assert.deepEqual(o, []); cambio(['x', 'a']); await z(15); assert.deepEqual(v, ['-a'], 'la ventana informativa se oculta');
  di('changed task to ShowInterstitials with ""'); di('waiting for user response to ShowInterstitials ""'); di('continues with user response "ShowInterstitials"'); di('waiting for user response to ShowEula ""', 9); await z(110); assert.deepEqual(o, ['paso:ShowInterstitials'], 'lo que Steam se contesta solo no molesta');
  di('changed task to ShowEula with ""'); di('waiting for user response to ShowEula ""'); await z(130); assert.equal(o.at(-1), 'pregunta:ShowEula'); assert.equal(await p.mostrar(), true); assert.equal(v.at(-1), '+a'); cambio(['x', 'a', 'c']); await z(20); assert.ok(!v.includes('-c'), 'mientras se responde no se oculta nada');
  di('continues with user response "ShowEula"'); await z(30); assert.equal(o.at(-1), 'respondida'); assert.ok(v.includes('-c')); di('changed task to CreatingProcess with ""'); di('waiting for user response to CreatingProcess ""'); await z(100); assert.equal(o.at(-1), 'paso:CreatingProcess');
  on = true; await z(30); assert.equal(o.at(-1), 'abierto'); cambio(['x', 'b']); await z(20); assert.equal(o.at(-1), 'ventana:true'); cambio(['x']); await z(20); assert.equal(o.at(-1), 'ventana:false'); on = false; await z(30); assert.equal(o.at(-1), 'cerrado');
  o.length = v.length = 0; p.seguir('5'); await z(330); assert.deepEqual(o, ['pregunta:quieto']); cambio(['x', 'a']); await z(20); await p.descartar(); await z(20); assert.equal(o.at(-1), 'nada'); assert.equal(v.at(-1), 'xa');
  o.length = 0; on = true; p.seguir('5'); await z(60); assert.deepEqual(o.slice(0, 1), ['abierto'], 'si ya estaba abierto se reconoce'); assert.equal(p.id, '5'); on = false; await z(60); assert.equal(o.at(-1), 'cerrado'); p.parar();
  const { spawn } = require('node:child_process'), c = spawn('sh', ['-c', 'sleep 2; true', 'SteamLaunch', 'AppId=987654', '--', 'juego']), d = spawn('sh', ['-c', 'sleep 2; true', 'SteamLaunch', 'AppId=987655', '--', 'iscriptevaluator.exe']); await z(150); assert.equal(abierto('987654'), true); assert.equal(abierto('98765'), false); assert.equal(abierto('987655'), false); c.kill(); d.kill();
});
test('imágenes propias y fondos: nombres seguros, vídeo por trozos y Wallpaper Engine', async () => {
  const { crearFondos } = require('../src/main/fondos'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'fo-')), x = crearFondos({ dir: d }), j = 'data:image/jpeg;base64,' + Buffer.from('hola').toString('base64');
  assert.ok(x.guardar('7', 'banner', j)); assert.equal(fs.readFileSync(x.ruta('7', 'banner'), 'utf8'), 'hola'); for (const [i, t, q] of [['../7', 'banner', j], ['7', '../x', j], ['7', 'banner', 'data:text/html,x'], ['7', 'constructor', j]]) assert.equal(x.guardar(i, t, q), false); x.quitar('7', 'banner'); assert.equal(x.ruta('7', 'banner'), null);
  const s = d + '/steamapps', c = s + '/workshop/content/431960/11'; fs.mkdirSync(c, { recursive: true }); fs.writeFileSync(c + '/v.mp4', '0123456789'); fs.writeFileSync(c + '/project.json', JSON.stringify({ type: 'video', file: 'v.mp4', title: 'Lluvia', preview: '../../x.jpg' })); fs.mkdirSync(c + '2'); fs.writeFileSync(c + '2/project.json', JSON.stringify({ type: 'scene', file: 'scene.json' }));
  assert.deepEqual(x.wallpaperEngine([s]), [{ i: 0, n: 'Lluvia' }]); assert.equal(x.deWe(0).im, null); assert.ok(x.ponerVideo(x.deWe(0).v)); const r = x.servirVideo('bytes=2-4'); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 2-4/10'); assert.equal(await r.text(), '234'); assert.equal(x.servirVideo('bytes=99-').status, 416); assert.equal(x.ponerVideo('/etc/passwd'), false); x.ponerVideo(null); assert.equal(x.video(), null);
});
