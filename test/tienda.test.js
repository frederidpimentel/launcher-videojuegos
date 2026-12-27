'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { crearTienda, leerResultados, limpio } = require('../src/main/tienda'), { crearServidor } = require('./api-falsa');
const montar = async (dir = fs.mkdtempSync(path.join(os.tmpdir(), 't-'))) => { const s = await crearServidor(); return { s, dir, t: crearTienda({ dir, espera: 0, pedir: u => fetch(u.replace('https://', s.base + '/')) }) }; };

test('textos: sin etiquetas ni entidades peligrosas', () => {
  assert.equal(limpio('A &amp; B &lt;img src=x&gt; <b>c</b>&#39;'), "A & B img src=x c '"); assert.deepEqual(leerResultados('basura'), []); assert.deepEqual(leerResultados(null), []);
});
test('listas: precio, descuento, gratis, reseñas, plataforma y sin lotes', async () => {
  const { s, t } = await montar(), o = await t.lista('ofertas');
  assert.equal(o.length, 14); assert.equal(o[0].t, 'Oferta & 0 b'); assert.deepEqual([o[0].off, o[0].p, o[0].p0, o[0].rate], [35, '$38.99', '$59.99', 97]); assert.equal(o[1].linux, true); assert.equal(o[0].d, 'Una descripción corta.');
  const n = await t.lista('novedades'); assert.equal(n[3].p, 'Gratis'); assert.equal(n[0].off, 0);
  const f = await t.lista('proximos'); assert.equal(f[0].p, ''); assert.equal(f[0].date, '9 FEB 2027');
  const k = s.pedidas.length; await t.lista('ofertas'); assert.equal(s.pedidas.length, k, 'lo reciente no se vuelve a pedir'); s.cerrar();
});
test('portada: recomienda sin repetir lo que ya se tiene y guarda copia para abrir sin conexión', async () => {
  const { s, dir, t } = await montar(), h = await t.inicio([{ id: '1145360', name: 'Hades' }], new Set(['1145360', '501']));
  assert.equal(h.porqueDe, 'Hades'); assert.ok(h.porque.length && !h.porque.some(g => ['1145360', '501'].includes(g.id))); assert.equal(h.rot.length, 6);
  s.caido = true; const b = crearTienda({ dir, espera: 0, pedir: async () => { throw new Error('sin red'); } }); assert.equal((await b.inicio()).viejo, true);
  const c = crearTienda({ dir: dir + 'x', espera: 0, pedir: async () => { throw new Error('sin red'); } }); assert.equal(await c.inicio(), null); await assert.rejects(c.lista('ofertas')); s.cerrar();
});
test('fichas: idioma, sistema y etiquetas de la biblioteca', async () => {
  const { reducir } = require('../src/main/tienda'), e = t => reducir({ supported_languages: t }).esp; assert.equal(e('Inglés<strong>*</strong>, Español de España<strong>*</strong>, Francés<br><strong>*</strong>idiomas con localización de audio'), 2); assert.equal(e('Inglés<strong>*</strong>, Español de Hispanoamérica, Francés<br><strong>*</strong>español'), 1); assert.equal(e('Inglés<strong>*</strong>'), 0); assert.equal(e(undefined), 0); assert.equal(reducir({ platforms: { linux: true } }).lin, true);
  const { s, t } = await montar(), m = await t.marcas(['205', '101']); assert.deepEqual(m['205'].et, ['Metroidvania', 'Acción']); s.cerrar();
});
test('ficha, capturas, deseos e imágenes con y sin datos de GetItems', async () => {
  const { s, t } = await montar(), g = await t.juego('774361');
  assert.deepEqual([g.p, g.p0, g.off, g.tam, g.rate, g.caps, g.et, g.linux], ['$38.99', '$59.99', 35, '5 GB', 94, 4, '19,122', true]);
  assert.match(t.captura('774361', 0, true), /ss0\.jpg$/); assert.equal(t.captura('774361', 9), null); assert.equal(t.captura('1', 0), null);
  assert.deepEqual((await t.deseos(['205', '101'])).map(x => x.id), ['205', '101']);
  s.sinItems = true; const r = []; for (const f of await t.direcciones('999', 'cabecera')) r.push(await f()); assert.equal(r[1], 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/999/header.jpg');
  assert.equal((await t.deseos(['300'])).length, 1); s.cerrar();
});
