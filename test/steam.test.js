'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const steam = require('../src/main/steam'), { parseVdf } = require('../src/main/vdf'), { crearTienda, reducir } = require('../src/main/tienda'), { leer, guardar } = require('../src/main/estado');
const { crear } = require('./steam-falso');

test('VDF: comillas escapadas, anidado, comentarios y archivo cortado', () => {
  const o = parseVdf('"A" { "b" "x \\"y\\"" // nota\n "C" { "d" "1" } }');
  assert.equal(o.a.b, 'x "y"'); assert.equal(o.a.c.d, '1');
  assert.doesNotThrow(() => parseVdf('"A" { "b" "x'));
  assert.equal(parseVdf('"__proto__" { "x" "1" }').x, undefined); assert.equal({}.x, undefined);
});
test('biblioteca: varios discos, herramientas fuera, familia, horas y descarga', () => {
  const f = crear(), r = steam.scan(f.home), g = Object.fromEntries(r.games.map(x => [x.id, x]));
  assert.equal(r.account.name, 'Freddy "F"'); assert.equal(r.account.id32, '39734273');
  assert.deepEqual(Object.keys(g).sort(), ['1145360', '367520', '524220', '774361']);
  assert.equal(g['1145360'].minutes, 2890); assert.equal(g['1145360'].family, false);
  assert.equal(g['367520'].family, true);
  assert.equal(g['524220'].installed, true);            /* instalado con actualización pendiente */
  assert.equal(g['774361'].installed, false); assert.equal(g['774361'].progress, 42);
});
test('sin Steam no falla', () => { const h = fs.mkdtempSync(path.join(os.tmpdir(), 'x-')); assert.equal(steam.scan(h).found, false); });
test('imágenes: caché nueva, con carpeta intermedia y antigua', () => {
  const f = crear(), b = path.join(f.root, 'appcache/librarycache'), n = 'library_600x900.jpg';
  f.w(path.join(b, '1', n), ''); f.w(path.join(b, '2/abc', n), ''); f.w(path.join(b, `3_${n}`), '');
  for (const i of ['1', '2', '3']) assert.ok(steam.cachedArt(f.root, i, n), i);
  assert.equal(steam.cachedArt(f.root, '4', n), null);
});
test('fichas: sin etiquetas, con caché y sin conexión', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'f-')); let n = 0;
  const ok = async () => { n++; return { ok: true, json: async () => ({ 7: { success: true, data: { developers: ['<b>Yo</b>'], short_description: 'a <i>b</i> &amp; c', categories: [{ id: 2 }] } } }) }; };
  const a = await crearTienda({ dir: d, pedir: ok, espera: 0 }).ficha('7'); assert.equal(a.dev, 'Yo'); assert.equal(a.resumen, 'a b & c');
  const mal = crearTienda({ dir: d, pedir: async () => { throw new Error('sin red'); }, espera: 0 });
  assert.equal((await mal.ficha('7')).dev, 'Yo'); assert.equal(await mal.ficha('8'), null); assert.equal(n, 1);
  assert.deepEqual(reducir({}).cats, []);
});
test('estado: se guarda entero o no se guarda', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'e-')), 'a/estado.json');
  guardar(f, '{"a":1}'); assert.throws(() => guardar(f, '{mal')); assert.deepEqual(leer(f), { a: 1 }); assert.equal(leer(f + 'x'), null);
});
