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
test('plateado: exige también los DLC con logros que no se tienen, y todos los logros que haya ahora', () => {
  const c = [{ g: 1, al: no, ok: no }], a = evaluar({ l: L([1], [0, 1]), c, b: si, fi: si }, undefined, T); assert.deepEqual(a, { a: T, m: {}, p: 0 });
  assert.equal(evaluar({ l: L([1], [1, 1]), c: [{ g: 1, al: si, ok: si }], b: si, fi: si }, a, T + 9).p, T + 9);
  assert.deepEqual(evaluar({ l: L([1], [0]), b: si, fi: si }, undefined, T), { a: T, m: {}, p: 0 }, 'Steam conserva el azul con logros nuevos, pero el plateado no se estrena sin ellos');
  assert.equal(evaluar({ l: L([1], [0, 1]), c, b: si, fi: si }, { a: T, m: {}, p: T }, T * 2).p, T, 'el que ya se tenía se queda');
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
  c.mios[1].is_completed = true; await api.sincronizar(juego, true); d = api.datos(); assert.ok(d.trofeos['367520'].m[7]); assert.equal(d.trofeos['367520'].p, 0, 'faltan logros'); s.todos = true; await api.sincronizar(juego, true); s.todos = false; d = api.datos(); const p = d.trofeos['367520'].p; assert.ok(p);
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

test('juego base en varios conjuntos: un azul por cada uno, y el plateado cuando están todos', () => {
  const l = [{ ok: si }, { ok: si, s: 5 }, { ok: no, s: 5 }], s = q => [{ g: 0, ok: si }, { g: 5, ok: q }], a = evaluar({ l, s: s(no), b: no, fi: si }, undefined, T); assert.deepEqual(a, { a: 0, m: {}, p: 0, b: { 0: T } });
  assert.deepEqual(evaluar({ l: l.map(x => ({ ...x, ok: si })), s: s(si), b: si, fi: si }, a, T + 5), { a: T + 5, m: {}, p: T + 5, b: { 0: T, 5: T + 5 } });
});
test('copia: el plateado se recupera tras perder la configuración, y una unidad sin conectar no se sustituye', async () => {
  const { crearCopia, unir, NOMBRE } = require('../src/main/copia'), s = await crearServidor(), raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'copia')), YO = '76561198000000001', doc = path.join(raiz, 'doc'), pedir = u => fetch(u.replace('https://', s.base + '/'));
  const nuevo = n => { const dir = path.join(raiz, n); fs.mkdirSync(dir); const copia = crearCopia({ propia: doc, archivo: path.join(dir, 'copia.json') }); return { copia, api: crearApi({ copia, dir, pedir }) }; };
  const g = [{ id: '774361', minutes: 5, last: 5 }], uno = nuevo('uno'); uno.api.usar(CLAVE, YO); await uno.api.sincronizar(g); const p = uno.api.datos().trofeos['774361'].p; assert.ok(p); assert.ok(!fs.readFileSync(path.join(doc, NOMBRE), 'utf8').includes(CLAVE));
  /* al juego le añaden un DLC sin completar y, además, se pierde la configuración */
  s.conjuntos = { 774361: { de: { 1: 7 }, grupos: [{ groupid: 0 }, { groupid: 7, dlcappid: 9, localized_name: 'X' }], mios: [{ groupid: 0, is_completed: false }, { groupid: 7, is_achievable: true, is_completed: false }] } };
  const dos = nuevo('dos'); dos.api.usar(CLAVE, YO); await dos.api.sincronizar(g); assert.equal(dos.api.datos().trofeos['774361'].p, p);
  const usb = path.join(raiz, 'usb'); dos.copia.elegir(usb); dos.api.copiar(); assert.equal(dos.copia.estado().error, 'falta'); assert.ok(!fs.existsSync(usb)); fs.mkdirSync(usb); fs.writeFileSync(path.join(usb, NOMBRE), 'roto'); dos.api.copiar(); assert.equal(dos.copia.estado().error, ''); assert.equal(dos.copia.traer()[YO]['774361'].p, p);
  assert.deepEqual(unir({ [YO]: { 1: { a: 0, m: {}, p: 0 } } }, { [YO]: { 1: { a: 5, m: {}, p: 7 } }, malo: 3 }), { [YO]: { 1: { a: 0, m: {}, p: 7 } } }); s.cerrar();
});

test('DLC devuelto después del plateado: se retira pasados dos días, vuelve al recuperarlo, y no afecta a lo que nunca se tuvo ni a lo prestado', () => {
  const { DEVUELTO } = require('../src/main/trofeos'), l = L([1], [1, 1]), e = (ti, ok = si, fi = si) => ({ l: ok ? l : L([1], [0, 1]), c: [{ g: 1, al: si, ok, ti }], b: si, fi });
  const a = evaluar(e(si), undefined, T); assert.equal(a.p, T); assert.deepEqual(a.v, { 1: 1 });
  const b = evaluar(e(no), a, T + 10); assert.ok(!b.s); assert.deepEqual(b.x, { 1: T + 10 }); assert.ok(evaluar(e(null, si, no), b, T + 20).x, 'sin respuesta se mantiene la espera');
  const c = evaluar(e(no), b, T + 10 + DEVUELTO); assert.ok(c.s); assert.equal(c.p, T, 'queda anotado'); const d = evaluar(e(si), c, T * 2); assert.ok(!d.s && !d.x); assert.equal(d.p, T);
  /* un fallo pasajero de Steam no cuenta */
  assert.ok(!evaluar(e(si), b, T + 20).x);
  /* prestado por la familia; y un DLC nuevo que nunca se ha tenido */
  assert.ok(!evaluar(e(no), a, T + 10, false).x); assert.ok(!evaluar(e(no, no), { a: T, m: {}, p: T }, T * 2).x);
  /* devuelto antes de tener el plateado: aunque Steam conserve los logros del DLC, no sale */
  const q = evaluar({ l: L([0], [1, 1]), c: [{ g: 1, al: si, ok: si, ti: si }], b: no, fi: si }, undefined, T), w = evaluar(e(no), q, T + 5); assert.equal(w.p, 0); assert.equal(evaluar(e(si), w, T + 9).p, T + 9);
});
test('copia: conserva si el plateado está retirado', () => { const { limpia } = require('../src/main/copia'), r = { a: 1, b: {}, m: { 1: 5 }, p: 7, v: { 1: 1 }, x: { 1: 8 }, s: 9 }; assert.deepEqual(limpia({ '76561198000000001': { 5: r } })['76561198000000001'][5], r); });
