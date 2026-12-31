'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { crearActualizar, compara, nombreDe, REPO } = require('../src/main/actualizar'), { formatoDe, sinAppImage, alCerrar } = require('../src/main/formato'), { steamRoots } = require('../src/main/steam');
const temporal = () => fs.mkdtempSync(path.join(os.tmpdir(), 'act-')), sha = b => crypto.createHash('sha256').update(b).digest('hex'), NUEVO = Buffer.from('programa nuevo '.repeat(9000));
/* GitHub de mentira. o: v, cuerpo, huella, estado, corta */
function github(o){
  const ped = []; return { ped, pedir: async u => { ped.push(u); if (o.sinRed) throw new Error('red'); if (/api\.github/.test(u)){ if (o.estado) return new Response('{}', { status: o.estado }); const assets = ['appimage', 'deb'].map(t => ({ name: nombreDe(t, o.v), size: o.cuerpo.length, state: 'uploaded', digest: 'sha256:' + (o.huella || sha(o.cuerpo)), browser_download_url: (o.base || `https://github.com/${REPO}/releases/download/`) + `v${o.v}/` + nombreDe(t, o.v) })); return Response.json({ tag_name: 'v' + o.v, assets: o.sinArchivos ? [] : assets }); }
    return new Response(o.corta ? new ReadableStream({ start(c){ c.enqueue(o.cuerpo.subarray(0, 500)); c.error(new Error('corte')); } }) : o.cuerpo); } };
}
const datos = d => { fs.writeFileSync(d + '/trofeos.json', '{"570":{"a":1}}'); fs.writeFileSync(d + '/estado.json', '{"v":2}'); fs.writeFileSync(d + '/clave.json', 'secreta'); };
test('AppImage: baja la versión nueva, la comprueba, ocupa el sitio de la anterior y no toca los datos', async () => {
  const d = temporal(), p = d + '/mi launcher.AppImage', u = d + '/datos', o = { v: '0.14.5', cuerpo: NUEVO }, g = github(o), av = []; fs.mkdirSync(u); datos(u); fs.writeFileSync(p, 'viejo', { mode: 0o755 }); const abierto = fs.openSync(p, 'r');
  const a = crearActualizar({ version: () => '0.14.4', tipo: 'appimage', propio: p, dir: u, pedir: g.pedir, avisar: e => av.push(e.fase + ':' + e.pc) }), e = await a.sola();
  assert.equal(e.lista, '0.14.5'); assert.equal(e.hay, ''); assert.deepEqual(fs.readFileSync(p), NUEVO); assert.equal(fs.statSync(p).mode & 0o777, 0o755); assert.deepEqual(fs.readdirSync(d).sort(), ['datos', 'mi launcher.AppImage']); assert.ok(av.includes('baja:100'));
  const b = Buffer.alloc(5); fs.readSync(abierto, b, 0, 5, 0); assert.equal(String(b), 'viejo', 'el que está en marcha sigue leyendo el suyo'); fs.closeSync(abierto);
  assert.equal(fs.readFileSync(u + '/trofeos.json', 'utf8'), '{"570":{"a":1}}'); assert.deepEqual(fs.readdirSync(u + '/antes-de-actualizar').sort(), ['estado.json', 'trofeos.json'], 'la copia no lleva claves');
  const n = g.ped.length; assert.equal((await a.sola()).lista, '0.14.5'); assert.equal(g.ped.length, n + 1, 'no se baja dos veces'); o.v = '0.14.6'; assert.equal((await a.sola()).lista, '0.14.6');
});
test('actualizaciones: nada se cambia si la descarga falla, viene de otro sitio o no es más nueva', async () => {
  const d = temporal(), p = d + '/l.AppImage'; fs.writeFileSync(p, 'viejo'); const con = (o, x = {}) => crearActualizar({ version: () => '0.14.4', tipo: 'appimage', propio: p, dir: d + '/u', pedir: github({ v: '0.14.5', cuerpo: NUEVO, ...o }).pedir, ...x }); fs.mkdirSync(d + '/u');
  for (const [o, e] of [[{ huella: 'a'.repeat(64) }, 'huella'], [{ corta: true }, 'red'], [{ sinRed: true }, 'red'], [{ estado: 403 }, 'limite'], [{ estado: 500 }, 'red'], [{ sinArchivos: true }, 'incompleta'], [{ base: 'https://otro.sitio/' }, 'incompleta'], [{ v: 'x' }, 'red']]){ const r = await con(o).sola(); assert.equal(r.error, e, JSON.stringify(o)); assert.equal(r.lista, ''); }
  for (const v of ['0.14.4', '0.9.9']){ const r = await con({ v }).sola(); assert.deepEqual([r.error, r.hay, r.visto], ['', '', true]); } assert.equal((await con({ estado: 404 }).sola()).error, '');
  assert.equal((await con({}, { propio: d + '/otro.AppImage' }).sola()).error, 'movido'); const s = await con({}, { tipo: '' }).sola(); assert.deepEqual([s.hay, s.lista], ['0.14.5', '']);
  assert.equal(fs.readFileSync(p, 'utf8'), 'viejo'); assert.deepEqual(fs.readdirSync(d).sort(), ['l.AppImage', 'u']); assert.ok(compara('0.10.0', '0.9.9') > 0);
});
test('DEB: lo baja solo, pero lo instala el sistema y cuando el usuario lo pide', async () => {
  const d = temporal(), hecho = []; let codigo = 0; datos(d); const orden = async (c, x) => { if (c === 'dpkg-deb') return { ok: true, t: 'Package: launcher-videojuegos\nVersion: 0.14.5\n' }; hecho.push([c, ...x].join(' ')); return codigo ? { ok: false, codigo, t: '' } : { ok: true, t: '' }; };
  const a = crearActualizar({ version: () => '0.14.4', tipo: 'deb', dir: d, pedir: github({ v: '0.14.5', cuerpo: NUEVO }).pedir, orden }), e = await a.sola(), f = d + '/actualizaciones/launcher-videojuegos_0.14.5_amd64.deb'; assert.deepEqual([e.bajada, e.lista, hecho.length], [true, '', 0]); assert.ok(fs.existsSync(f));
  codigo = 126; assert.equal((await a.instalar()).error, 'permiso'); assert.equal(a.estado().bajada, true, 'se puede volver a intentar'); codigo = 0; assert.deepEqual(await a.instalar(), { ok: true, version: '0.14.5' }); assert.equal(hecho.at(-1), `pkexec /usr/bin/apt-get install -y ${f}`); assert.equal(fs.existsSync(f), false); assert.ok(fs.existsSync(d + '/antes-de-actualizar/trofeos.json'));
  const b = crearActualizar({ version: () => '0.14.4', tipo: 'deb', dir: d, pedir: github({ v: '0.14.5', cuerpo: NUEVO }).pedir, orden }); await b.sola(); fs.appendFileSync(f, 'x'); hecho.length = 0; assert.equal((await b.instalar()).error, 'archivo'); assert.equal(hecho.length, 0, 'si lo cambian después de bajarlo, no se instala');
});
test('formato: AppImage, DEB o código, y Steam no recibe nada del AppImage', async () => {
  const d = temporal(), f = d + '/l.AppImage'; fs.writeFileSync(f, ''); assert.deepEqual(formatoDe({ env: { APPIMAGE: f, APPDIR: '/tmp/.mount_x' }, exe: '/tmp/.mount_x/launcher-videojuegos' }), { tipo: 'appimage', propio: fs.realpathSync(f), orden: [fs.realpathSync(f)] });
  assert.equal(formatoDe({ env: { APPIMAGE: '/otro.AppImage', APPDIR: '/tmp/.mount_otro' }, exe: '/opt/L/launcher-videojuegos' }).tipo, 'deb', 'abierto desde otro AppImage'); assert.equal(formatoDe({ env: {}, exe: '/usr/bin/electron', empaquetada: false }).tipo, '');
  assert.deepEqual(sinAppImage({ HOME: '/h', APPDIR: '/m', APPIMAGE: f, LD_LIBRARY_PATH: '/m/reserva/x', LAUNCHER_LD0: '', PATH: '/usr/bin:/m/herramientas', LAUNCHER_PATH0: '/usr/bin', GSETTINGS_SCHEMA_DIR: '/m/esquemas', LAUNCHER_RESERVA: ':x' }), { HOME: '/h', PATH: '/usr/bin' }); assert.equal(sinAppImage({ LD_LIBRARY_PATH: '/a:/m', LAUNCHER_LD0: '/a' }).LD_LIBRARY_PATH, '/a'); assert.deepEqual(sinAppImage({ LD_LIBRARY_PATH: '/a' }), { LD_LIBRARY_PATH: '/a' });
  const { spawn, execFile } = require('node:child_process'), p = spawn('sleep', ['0.6']), t0 = Date.now(), [c, ...a] = alCerrar(['echo', 'con espacio'], p.pid); const t = await new Promise(r => execFile(c, a, (_, x) => r(x))); assert.equal(t, 'con espacio\n'); assert.ok(Date.now() - t0 > 500, 'espera a que se cierre');
});
test('Steam: del sistema, Flatpak o Snap; primero el que todavía se puede abrir', () => {
  const h = temporal(), s = temporal(), N = h + '/.local/share/Steam', F = h + '/.var/app/com.valvesoftware.Steam/.local/share/Steam', S = h + '/snap/steam/common/.local/share/Steam', r = () => steamRoots(h, { sis: s }); assert.deepEqual(r(), []);
  for (const d of [N, F, S]) fs.mkdirSync(d + '/steamapps', { recursive: true }); assert.deepEqual(r(), [N, F, S].map(x => fs.realpathSync(x)));
  fs.mkdirSync(s + '/snap/steam', { recursive: true }); assert.equal(r()[0], fs.realpathSync(S)); fs.mkdirSync(s + '/var/lib/flatpak/app/com.valvesoftware.Steam', { recursive: true }); assert.equal(r()[0], fs.realpathSync(F)); fs.mkdirSync(s + '/usr/bin', { recursive: true }); fs.writeFileSync(s + '/usr/bin/steam', ''); assert.equal(r()[0], fs.realpathSync(N));
});
