'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { crearTienda } = require('../src/main/tienda'), { crearSesion } = require('../src/main/sesion'), { crearCarrito } = require('../src/main/carrito'), { crearServidor } = require('./api-falsa');
/* Sesión de Electron de mentira: guarda galletas y las manda al servidor de prueba */
async function montar(){
  const s = await crearServidor(), g = new Map(), notas = [];
  const pedir = async (u, o = {}) => { const r = await fetch(u.replace('https://', s.base + '/'), { method: o.method, body: o.body, headers: { ...(o.headers || {}), ...(o.credentials ? { cookie: [...g].map(([k, v]) => `${k}=${v}`).join('; ') } : {}) } }); for (const c of r.headers.getSetCookie()){ const [k, v] = c.split(';')[0].split('='); g.set(k, v); } return r; };
  const ses = { setPermissionRequestHandler(){}, fetch: pedir, cookies: { get: async ({ name }) => g.has(name) ? [{ value: g.get(name) }] : [], set: async ({ name, value }) => g.set(name, value), flushStore: async () => {} }, clearStorageData: async () => g.clear() };
  const sesion = crearSesion({ ses, BrowserWindow: null, base: '' }), tienda = crearTienda({ dir: fs.mkdtempSync(path.join(os.tmpdir(), 'c-')), espera: 0, pedir: u => pedir(u) });
  return { s, sesion, tienda, notas, carrito: crearCarrito({ sesion, tienda, anotar: t => notas.push(t) }), entrar: () => pedir('https://store.steampowered.com/login/', { credentials: 'include' }) };
}
test('carrito: sin sesión se pide; con ella se lee, se añade, se quita y se vacía', async () => {
  const { s, carrito, entrar, notas } = await montar(); assert.deepEqual(await carrito.ver(), { ok: false, error: 'sesion' }); await entrar();
  const a = await carrito.ver(); assert.equal(a.ok, true); assert.deepEqual([a.v.items.length, a.v.items[0].id, a.v.items[0].p, a.v.items[0].p0, a.v.items[0].off, a.v.total], [1, '205', '$9.99', '$19.99', 50, '$9.99']);
  const b = await carrito.poner('9002'); assert.equal(b.ok, true); assert.equal(b.v.items[1].id, '9002'); assert.equal(b.v.total, '$19.98');
  const n = s.cesta.at(-1); assert.deepEqual([n[1], n[2].items[0].packageid, n[2].user_country, n[2].items[0].flags.is_gift], ['POST', 10002, 'VE', false]);
  assert.deepEqual(await carrito.poner('9003'), { ok: false, error: 'gratis' }); assert.equal((await carrito.quitar('11')).v.items.length, 1); assert.equal((await carrito.quitar('11; x')).ok, false); assert.deepEqual((await carrito.vaciar()).v.items, []);
  s.noCarro = true; assert.equal((await carrito.ver()).error, 'rechazo'); assert.ok(!/\.x|access/.test(notas.join()), 'la credencial no aparece en el registro'); s.cerrar();
});
test('DLC: del más conocido al menos, con precio y sin etiquetas; lo que ya se tiene', async () => {
  const { s, sesion, tienda, entrar } = await montar(), l = await tienda.dlc('774361', 'VE');
  assert.deepEqual(l.map(x => x.id), ['9001', '9002', '9003', '9004']); assert.equal(l[1].t, 'Banda sonora'); assert.deepEqual([l[2].gratis, l[2].venta, l[2].p], [true, false, 'Gratis']); assert.deepEqual([l[0].venta, l[0].p], [true, '$9.99']); assert.deepEqual(await tienda.dlc('205', 'VE'), []);
  assert.equal(await sesion.propias(), null); await entrar(); assert.deepEqual([...await sesion.propias()], ['774361', '9001']); assert.equal(await sesion.pais(), 'VE'); s.cerrar();
});
test('imágenes cuadradas: la propia, la de SteamGridDB con clave y los juegos que no tienen', async () => {
  const { crearCuadros } = require('../src/main/cuadros'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'q-')), ped = []; let k = '', vale = true;
  const c = crearCuadros({ dir, clave: () => k, encoger: b => b.length > 3 ? b : null, pedir: async (u, o = {}) => { ped.push(u); if (/api\/v2/.test(u)){ if ((o.headers || {}).authorization !== 'Bearer buena' || !vale) return { ok: false, status: 401 }; return { ok: true, status: 200, json: async () => ({ data: /\/7\?/.test(u) ? [] : [{ thumb: 'https://evil.example/a.jpg', score: 99 }, { thumb: 'https://cdn2.steamgriddb.com/thumb/b.jpg', score: 1 }] }) }; } return { ok: true, arrayBuffer: async () => Buffer.from('imagen de fuera') }; } });
  assert.equal(await c.cual('5'), ''); assert.equal(c.poner('5', 'data:image/jpeg;base64,' + Buffer.from('compuesta').toString('base64')), true); assert.equal(c.poner('../5', 'x'), false); assert.equal(await c.cual('5'), 'p'); assert.equal(ped.length, 0, 'sin clave no se pregunta a nadie');
  k = 'buena'; assert.equal(await c.cual('5'), 's'); assert.equal(ped.at(-1), 'https://cdn2.steamgriddb.com/thumb/b.jpg', 'solo de su servidor'); assert.match(c.ruta('5'), /5\.s\.jpg$/); assert.equal(await c.cual('7'), ''); const n = ped.length; await c.cual('7'); assert.equal(ped.length, n); k = ''; assert.match(c.ruta('5'), /5\.p\.jpg$/);
  assert.equal(await c.probar('mala'), 'no'); assert.equal(await c.probar('buena'), 'si');
});
test('actualizaciones: solo un instalador del launcher más nuevo, comprobado por dentro', async () => {
  const { crearActualizar, compara } = require('../src/main/actualizar'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'v-')), hecho = [], de = { '0.12.0': 'launcher-videojuegos', '0.13.0': 'launcher-videojuegos', '0.20.0': 'otra-cosa' }; let codigo = 0;
  for (const v of ['0.9.0', '0.12.0', '0.13.0', '0.20.0']) fs.writeFileSync(`${d}/launcher-videojuegos_${v}_amd64.deb`, 'x'); fs.writeFileSync(d + '/launcher-videojuegos_9.9.9_amd64.deb.exe', 'x'); fs.writeFileSync(d + '/launcher-videojuegos_0.13.0_amd64 (1).deb', 'x');
  const a = crearActualizar({ carpeta: () => d, version: () => '0.12.0', orden: async (c, x) => { if (c === 'dpkg-deb'){ const v = x[1].match(/_([\d.]+)_/)[1]; return { ok: true, t: `Package: ${de[v] || 'launcher-videojuegos'}\nVersion: ${v}\nArchitecture: amd64\n` }; } hecho.push([c, ...x].join(' ')); return codigo ? { ok: false, codigo, t: '' } : { ok: true, t: '' }; } });
  assert.equal((await a.buscar()).hay.version, '0.13.0'); assert.deepEqual(await a.instalar('../x.deb'), { ok: false, error: 'archivo' }); assert.deepEqual(await a.instalar('launcher-videojuegos_0.20.0_amd64.deb'), { ok: false, error: 'archivo' }); assert.deepEqual(await a.instalar('launcher-videojuegos_0.9.0_amd64.deb'), { ok: false, error: 'archivo' }); assert.equal(hecho.length, 0);
  assert.deepEqual(await a.instalar('launcher-videojuegos_0.13.0_amd64.deb'), { ok: true, version: '0.13.0' }); assert.equal(hecho[0], `pkexec /usr/bin/apt-get install -y ${d}/launcher-videojuegos_0.13.0_amd64.deb`); codigo = 126; assert.equal((await a.instalar('launcher-videojuegos_0.13.0_amd64.deb')).error, 'permiso'); assert.ok(compara('0.10.0', '0.9.9') > 0);
});
