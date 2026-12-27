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
  assert.equal(h[0].p, 90.3); assert.equal(h[2].o, true); assert.deepEqual(h.map(a => a.d), ['Haz la cosa 0', 'Haz la cosa 1', 'Secreto 2'], 'Steam omite la descripción de los ocultos en el esquema'); assert.equal(h[0].i, undefined);
  const us = api.icono('1145360', 0, false); assert.match(us[0], /^https:\/\/shared\.fastly\.steamstatic\.com\/community_assets\/images\/apps\/1145360\/0\.jpg$/); assert.match(us.at(-1), /akamaihd/); assert.ok(!/evil/.test(api.icono('1145360', 0, true)));      /* una dirección ajena a Steam se descarta */
  assert.equal(d.amigosLista.length, 2); assert.equal(d.amigosLista[1].n, 'Vale b'); assert.equal(d.error, '');
  assert.ok(!fs.readFileSync(path.join(dir, 'steam-api.json'), 'utf8').includes(CLAVE)); assert.ok(!JSON.stringify(d).includes(CLAVE));
  const n = s.pedidas.length; await api.sincronizar([]); assert.ok(s.pedidas.length - n <= 5, 'lo reciente no se vuelve a pedir');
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
test('descripciones: ningún logro se queda sin ella si está en alguna parte', async () => {
  const { s, dir, api } = await montar({ locales: id => new Map(id === '367520' ? [['a2', { n: '', d: 'Del disco' }]] : []) }); api.usar(CLAVE, YO); s.sinLista = true;
  await api.sincronizar([{ id: '367520', minutes: 36, last: 5 }]); assert.equal(api.datos().logros['367520'][2].d, 'Del disco'); assert.equal(api.datos().logros['1145360'][2].d, '');
  /* lo guardado por versiones anteriores se vuelve a pedir */
  api.guardar(); const f = path.join(dir, 'steam-api.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); for (const v of Object.values(d.logros)) delete v.v; fs.writeFileSync(f, JSON.stringify(d)); s.sinLista = false;
  const b = crearApi({ dir, pedir: u => fetch(u.replace('https://', s.base + '/')) }); b.usar(CLAVE, YO); await b.sincronizar([{ id: '367520', minutes: 36, last: 5 }]); assert.ok(Object.values(b.datos().logros).flat().every(a => a.d)); s.cerrar();
});
test('lista de deseos: un cambio propio no se pierde si Steam todavía devuelve la lista anterior', async () => {
  const { s, api } = await montar(); api.usar(CLAVE, YO); await api.sincronizar(); assert.deepEqual(api.deseos(), ['205', '101']);
  api.ponerDeseo('7', true); api.ponerDeseo('101', false); await api.sincronizar(); assert.deepEqual(api.deseos(), ['205', '7'], 'lo nuevo va al final'); api.ponerDeseo('7', false); assert.deepEqual(api.deseos(), ['205']); s.cerrar();
});

test('imágenes de logros: varias direcciones, nombres sueltos y nada de fuera de Steam', () => {
  const D = require('../src/main/api').direccionesComunidad;
  assert.equal(D('https://steamcdn-a.akamaihd.net/steamcommunity/public/images/apps/9/ab.jpg').length, 5); assert.deepEqual(D(''), []); assert.deepEqual(D('https://evil.example/apps/9/ab.jpg'), []); assert.deepEqual(D('https://steamcdn-a.akamaihd.net/steamcommunity/public/images/apps/9/'), []);
});
test('grupo familiar, orden de la lista de deseos y datos del perfil', async () => {
  const { s, api } = await montar(); api.usar(CLAVE, YO); await api.sincronizar(); assert.equal(api.datos().ficha.nivel, 23); assert.equal(api.datos().ficha.insignias, 3); assert.match(api.ficha().fondo, /^items\//);
  assert.equal(api.familia(), null); api.ponerFamilia([{ id: '8001', name: 'X', minutes: 0, last: 0 }]); assert.equal(api.familia().l.length, 1); api.quitarFamilia(); assert.equal(api.familia(), null);
  api.ordenarDeseos(['101', '205']); assert.deepEqual(api.deseos(), ['101', '205']); await api.sincronizar(); assert.deepEqual(api.deseos(), ['101', '205'], 'Steam tarda en reflejar el orden'); assert.equal(api.deseosF()['101'], 1750000000); s.cerrar();
});
