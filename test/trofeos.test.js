'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { evaluar, LAGUNA } = require('../src/main/trofeos'), { crearApi } = require('../src/main/api'), { crearServidor, CLAVE } = require('./api-falsa');
const T = 1e12, L = (...q) => q.map(([ok, c]) => ({ ok: !!ok, ...(c ? { c } : {}) })), si = true, no = false;
test('sin DLC: al completar el juego base llegan el azul y el plateado', () => {
  const a = evaluar({ l: L([1], [0]), b: no, fi: si }, undefined, T); assert.deepEqual(a, { a: 0, m: {}, p: 0 });
  assert.deepEqual(evaluar({ l: L([1], [1]), b: si, fi: si }, a, T + 5), { a: T + 5, m: {}, p: T + 5 });
  assert.equal(evaluar({ l: [], fi: si }, undefined, T).p, 0, 'un juego sin logros no da nada');
});
test('logros nuevos en el juego base: Steam conserva el azul; si dijera que no, se quita, y el plateado se queda siempre', () => {
  const r = { a: T, m: {}, p: T }, l = L([1], [1], [0]);
  assert.deepEqual(evaluar({ l, b: si, fi: si }, r, T * 2), r); assert.deepEqual(evaluar({ l, b: null }, r, T * 2), r, 'sin respuesta no se toca nada');
  assert.deepEqual(evaluar({ l, b: no, fi: si }, r, T * 2), { a: 0, m: {}, p: T });
});
test('DLC con conjunto propio: morado aparte, y el plateado exige los dos', () => {
  const c = [{ g: 1, al: si, ok: no }], a = evaluar({ l: L([1], [1, 1], [0, 1]), c, b: si, fi: si }, undefined, T); assert.deepEqual(a, { a: T, m: {}, p: 0 });
  assert.deepEqual(evaluar({ l: L([1], [1, 1], [1, 1]), c, b: si, fi: si }, a, T + 9), { a: T, m: { 1: T + 9 }, p: T + 9 });
  /* primero el DLC y luego el juego base */
  assert.deepEqual(evaluar({ l: L([0], [1, 1]), c: [{ g: 1, al: si, ok: si }], b: no, fi: si }, undefined, T), { a: 0, m: { 1: T }, p: 0 });
});
test('DLC nuevo después del plateado: no quita ni el azul ni el plateado, y al completarlo da su morado', () => {
  const r = { a: T, m: {}, p: T }, c = [{ g: 1, al: si, ok: no }], b = evaluar({ l: L([1], [0, 1]), c, b: si, fi: si }, r, T * 2); assert.deepEqual(b, r);
  assert.deepEqual(evaluar({ l: L([1], [1, 1]), c: [{ ...c[0], ok: si }], b: si, fi: si }, b, T * 3), { a: T, m: { 1: T * 3 }, p: T });
});
test('DLC sin comprar no impide el plateado, pero sin saber qué DLC se tienen se espera', () => {
  const l = L([1], [0, 1]); assert.equal(evaluar({ l, c: [{ g: 1, al: no, ok: no }], b: si, fi: si }, undefined, T).p, T); assert.equal(evaluar({ l, c: [{ g: 1, al: no, ok: no }], b: null, fi: no }, undefined, T).p, 0);
});
test('recién completado: se conserva aunque Steam tarde en reflejarlo', () => {
  const r = { a: T, m: {}, p: T }, l = L([1], [0]); assert.equal(evaluar({ l, b: no, fi: si }, r, T + LAGUNA - 1).a, T); assert.equal(evaluar({ l, b: no, fi: si }, r, T + LAGUNA + 1).a, 0);
});
test('Steam: conjuntos, logros retirados, plateado permanente y aviso inmediato', async () => {
  const s = await crearServidor(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trof')), YO = '76561198000000001', op = { dir, pedir: u => fetch(u.replace('https://', s.base + '/')) }, juego = [{ id: '367520', minutes: 36, last: 5 }];
  /* cuatro logros: el 0 y el 1 del juego base, el 2 y el 3 de un DLC; el usuario tiene el primero */
  const c = { de: { 2: 7, 3: 7 }, grupos: [{ groupid: 0 }, { groupid: 7, localized_name: 'Mea <b>Culpa', dlcappid: 9001, order: 2, ispublic: true }], mios: [{ groupid: 0, is_achievable: true, is_completed: true }, { groupid: 7, is_achievable: true, is_completed: false }] };
  s.conjuntos = { 367520: c }; const api = crearApi(op); api.usar(CLAVE, YO); await api.sincronizar(juego); let d = api.datos();
  assert.deepEqual(d.conjuntos['367520'].map(x => [x.g, x.n, x.d, x.al, x.ok]), [[7, 'Mea bCulpa', '9001', true, false]]); assert.deepEqual(d.logros['367520'].map(a => a.c || 0), [0, 0, 7, 7]);
  assert.ok(d.trofeos['367520'].a, 'Steam da por completado el juego base aunque ahora falten logros'); assert.equal(d.trofeos['367520'].p, 0);
  c.mios[1].is_completed = true; await api.sincronizar(juego, true); d = api.datos(); assert.ok(d.trofeos['367520'].m[7]); const p = d.trofeos['367520'].p; assert.ok(p);
  /* sale otro DLC y, además, Steam dejara de dar por completo el juego base: el plateado sigue */
  c.grupos.push({ groupid: 8, localized_name: 'Otro', dlcappid: 9004, order: 3 }); c.de[3] = 8; c.mios = [{ groupid: 0, is_completed: false }, { groupid: 7, is_completed: true }, { groupid: 8, is_achievable: true }]; await api.sincronizar(juego, true); assert.equal(api.datos().trofeos['367520'].p, p); assert.equal(api.datos().conjuntos['367520'].length, 2);
  /* desconectar la cuenta borra los datos de Steam, no los trofeos; y cada cuenta tiene los suyos */
  api.olvidar(); const b = crearApi(op); b.usar(CLAVE, YO); s.sinMios = true; await b.sincronizar(juego); assert.equal(b.datos().trofeos['367520'].p, p); s.sinMios = false;
  assert.ok(!fs.readFileSync(path.join(dir, 'trofeos.json'), 'utf8').includes(CLAVE));
  /* retirados: desaparecen los que no se tienen; los que ve solo el desarrollador, también */
  s.conjuntos[367520] = { de: { 3: 9 }, archivados: [2], grupos: [{ groupid: 0 }, { groupid: 9, developeronly: true }], mios: [{ groupid: 0 }] }; await b.sincronizar(juego, true); assert.ok(b.datos().logros['367520'].filter(a => !a.ok).every(a => !['A2', 'A3'].includes(a.k))); assert.equal(b.datos().trofeos['367520'].p, p);
  /* un logro anunciado por Steam cuenta al momento, y no se pierde aunque su lista tarde en incluirlo */
  const f = b.datos().logros['367520'].find(a => !a.ok); assert.ok(f); assert.equal(b.conseguido('367520', f.n), true); assert.equal(b.datos().logros['367520'].find(a => a.k === f.k).ok, true); await b.refrescar('367520'); assert.equal(b.datos().logros['367520'].find(a => a.k === f.k).ok, true); assert.equal(b.conseguido('367520', 'No existe'), false);
  /* si Steam no manda los conjuntos, no se pierde lo que ya se sabía de ellos ni sus trofeos */
  c.de = { 2: 7, 3: 7 }; c.grupos.length = 2; c.mios = [{ groupid: 0, is_completed: true }, { groupid: 7, is_achievable: true, is_completed: true }]; s.conjuntos = { 367520: c }; await b.sincronizar(juego, true); const m = b.datos().trofeos['367520'].m[7]; assert.ok(m);
  s.sinLista = true; await b.sincronizar(juego, true); assert.equal(b.datos().trofeos['367520'].m[7], m); assert.equal(b.datos().conjuntos['367520'].length, 1); assert.equal(b.datos().logros['367520'][2].c, 7);
  s.cerrar();
});
