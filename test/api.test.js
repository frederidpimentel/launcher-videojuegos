'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { crearApi } = require('../src/main/api'), { crearServidor, CLAVE } = require('./api-falsa');
const YO = '76561198000000001', tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'api-'));
const montar = async (o = {}) => { const s = await crearServidor(), dir = o.dir || tmp(); return { s, dir, api: crearApi({ dir, pedir: u => fetch(u.replace('https://', s.base + '/')), ...o }) }; };

test('clave mala, clave buena y sin red', async () => {
  const { s, api } = await montar();
  await assert.rejects(api.probar('F'.repeat(32), YO), e => e.tipo === 'clave' && !/FFFF/.test(e.message + e.stack));
  await api.probar(CLAVE, YO); s.caido = true; await assert.rejects(api.probar(CLAVE, YO), { tipo: 'red' }); s.cerrar();
});
test('biblioteca, logros y amigos; solo consulta juegos jugados', async () => {
  const { s, dir, api } = await montar(); api.usar(CLAVE, YO);
  await api.sincronizar([{ id: '367520', minutes: 36, last: 5 }]); const d = api.datos();
  assert.equal(api.juegos().length, 4); assert.deepEqual(Object.keys(d.logros).sort(), ['1145360', '367520', '774361']);
  const h = d.logros['1145360']; assert.equal(h.length, 3); assert.deepEqual(h.map(a => a.ok), [true, false, false]);
  assert.equal(h[0].p, 90.3); assert.equal(h[2].o, true); assert.equal(h[0].i, undefined);
  assert.ok(api.icono('1145360', 0, false)); assert.ok(!/evil/.test(api.icono('1145360', 0, true)));      /* una dirección ajena a Steam se descarta */
  assert.equal(d.amigosLista.length, 2); assert.equal(d.amigosLista[1].n, 'Vale b'); assert.equal(d.error, '');
  assert.ok(!fs.readFileSync(path.join(dir, 'steam-api.json'), 'utf8').includes(CLAVE)); assert.ok(!JSON.stringify(d).includes(CLAVE));
  const n = s.pedidas.length; await api.sincronizar([]); assert.ok(s.pedidas.length - n <= 3, 'lo reciente no se vuelve a pedir');
  /* sin conexión se conserva lo guardado */
  s.caido = true; await api.sincronizar([]); assert.equal(api.datos().error, 'red'); assert.equal(api.juegos().length, 4);
  const b = crearApi({ dir, pedir: fetch }); assert.equal(b.juegos().length, 0); b.usar(CLAVE, YO); assert.equal(b.juegos().length, 4);
  b.usar(CLAVE, '76561198000000002'); assert.equal(b.juegos().length, 0, 'otra cuenta no ve los datos anteriores');
  s.cerrar();
});
test('perfil privado', async () => {
  const { s, api } = await montar(); api.usar(CLAVE, YO); s.privado = true; await api.sincronizar(); assert.equal(api.datos().error, 'privado');
  s.privado = false; s.sinLogros = true; await api.sincronizar(); assert.equal(api.datos().error, 'logros'); assert.equal(api.juegos().length, 4); s.cerrar();
});
test('desconectar borra los datos aunque haya una sincronización en marcha', async () => {
  const { s, dir, api } = await montar(); api.usar(CLAVE, YO); const p = api.sincronizar(); api.olvidar(); await p;
  assert.equal(api.conectada, false); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'steam-api.json'))).juegos, []); s.cerrar();
});
